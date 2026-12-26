#!/usr/bin/env python3
"""
componentize-lua.py — Build a Lodatium WebAssembly component (.wasm) from a Lua 5.4 script.

Uses `wasm-tools wit-dylib` + `wasi-sdk` + Lua 5.4.7 + `lua_wit_rt.c` to produce a
self-contained, zero-WASI WebAssembly component with full WIT and Component Model
async support (`lodatium:plugin@0.2.1`).

Example:
  python3 tools/lua/componentize-lua.py hello.lua \
    --wit ../Lodatium/crates/lodatium-plugin-wit/v0.2 \
    -o hello_lua.wasm
"""

import argparse
import hashlib
import os
import shutil
import subprocess
import sys
import tarfile
import urllib.request
from pathlib import Path

LUA_VERSION = "5.4.7"
LUA_URL = f"https://www.lua.org/ftp/lua-{LUA_VERSION}.tar.gz"
SKIP_LUA_SOURCES = {"lua", "luac", "onelua", "loslib", "liolib", "loadlib", "linit"}
TOOL_DIR = Path(__file__).resolve().parent


def find_wasm_tools(explicit: str | None) -> Path:
    candidates = [
        explicit,
        os.environ.get("WASM_TOOLS"),
        shutil.which("wasm-tools"),
        str(Path.home() / ".cache/lodatium-plugin-langs/wasm-tools/wasm-tools"),
    ]
    for c in candidates:
        if c and Path(c).is_file():
            return Path(c).resolve()
    sys.exit("error: wasm-tools (>= 1.264.0) not found. Install it or pass --wasm-tools <path>.")


def find_wasi_sdk(explicit: str | None) -> Path:
    candidates = [
        explicit,
        os.environ.get("WASI_SDK_PATH"),
        os.environ.get("WASI_SDK"),
        "/opt/wasi-sdk",
        str(Path.home() / ".cache/lodatium-plugin-langs/wasi-sdk"),
    ]
    for c in candidates:
        if c and (Path(c) / "bin/clang").is_file():
            return Path(c).resolve()
    sys.exit("error: wasi-sdk (>= 35) not found. Set WASI_SDK_PATH or pass --wasi-sdk <dir>.")


def run(cmd: list[str], env: dict[str, str], label: str) -> None:
    res = subprocess.run(cmd, env=env, text=True, capture_output=True)
    if res.returncode != 0:
        sys.stderr.write(f"error during {label}:\n")
        if res.stdout:
            sys.stderr.write(res.stdout)
        if res.stderr:
            sys.stderr.write(res.stderr)
        sys.exit(res.returncode)


def ensure_lua_source(cache_dir: Path) -> Path:
    src_dir = cache_dir / f"lua-{LUA_VERSION}" / "src"
    if (src_dir / "lua.h").is_file():
        return src_dir
    # Reuse pre-downloaded tarball/directory if present in local cache
    alt = Path.home() / ".cache/lodatium-plugin-langs/lua-builder" / f"lua-{LUA_VERSION}" / "src"
    if (alt / "lua.h").is_file():
        return alt
    tar_path = cache_dir / f"lua-{LUA_VERSION}.tar.gz"
    cache_dir.mkdir(parents=True, exist_ok=True)
    print(f"Downloading Lua {LUA_VERSION}...", file=sys.stderr)
    urllib.request.urlretrieve(LUA_URL, tar_path)
    with tarfile.open(tar_path, "r:gz") as tf:
        tf.extractall(cache_dir)
    tar_path.unlink(missing_ok=True)
    return src_dir


def wit_fingerprint(wit_dir: Path) -> str:
    h = hashlib.sha256()
    for p in sorted(wit_dir.rglob("*.wit")):
        h.update(str(p.relative_to(wit_dir)).encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:12]


def find_lto_lib_dir(wasi_sdk: Path) -> Path:
    base = wasi_sdk / "share/wasi-sysroot/lib/wasm32-wasip2/llvm-lto"
    if base.is_dir():
        for child in sorted(base.iterdir()):
            if (child / "libc.a").is_file():
                return child
    sys.exit(f"error: could not find LTO libc.a under {base}")


def build_runtime(cache_dir: Path, wasi_sdk: Path, env: dict[str, str]) -> Path:
    rt_src = TOOL_DIR / "lua_wit_rt.c"
    hdr = TOOL_DIR / "wit_dylib.h"
    rt_hash = hashlib.sha256(rt_src.read_bytes() + hdr.read_bytes()).hexdigest()[:12]
    rt_so = cache_dir / f"liblua_rt-{LUA_VERSION}-{rt_hash}.so"
    if rt_so.is_file():
        return rt_so

    lua_src = ensure_lua_source(cache_dir)
    clang = str(wasi_sdk / "bin/clang")
    wasm_ld = str(wasi_sdk / "bin/wasm-ld")
    lto_dir = find_lto_lib_dir(wasi_sdk)

    obj_dir = cache_dir / f"lua-obj-{LUA_VERSION}"
    obj_dir.mkdir(parents=True, exist_ok=True)
    lua_objs: list[str] = []
    for c_file in sorted(lua_src.glob("*.c")):
        if c_file.stem in SKIP_LUA_SOURCES:
            continue
        obj = obj_dir / f"{c_file.stem}.o"
        if not obj.is_file():
            run(
                [
                    clang, "--target=wasm32-wasip2", "-fPIC", "-Os", "-flto",
                    "-D_WASI_EMULATED_SIGNAL", "-D_WASI_EMULATED_PROCESS_CLOCKS",
                    "-mllvm", "-wasm-enable-sjlj", "-fwasm-exceptions",
                    "-mllvm", "-wasm-use-legacy-eh=false",
                    "-c", str(c_file), "-o", str(obj),
                ],
                env,
                f"compile {c_file.name}",
            )
        lua_objs.append(str(obj))

    rt_obj = cache_dir / f"lua_wit_rt-{rt_hash}.o"
    run(
        [
            clang, "--target=wasm32-wasip2", "-fPIC", "-fvisibility=default", "-Os",
            f"-I{TOOL_DIR}", f"-I{lua_src}",
            "-mllvm", "-wasm-enable-sjlj", "-fwasm-exceptions",
            "-mllvm", "-wasm-use-legacy-eh=false",
            "-c", str(rt_src), "-o", str(rt_obj),
        ],
        env,
        "compile lua_wit_rt.c",
    )

    import re
    exports = sorted(set(re.findall(r"wit_dylib_[a-z0-9_]+", rt_src.read_text())))
    export_flags = [f"--export={e}" for e in exports] + ["--export=cabi_realloc"]

    run(
        [
            wasm_ld, "--experimental-pic", "-shared", "--export-dynamic",
            "--allow-undefined", "--gc-sections", "--allow-multiple-definition",
            "-mllvm", "-wasm-enable-sjlj", "-mllvm", "-wasm-use-legacy-eh=false",
            *export_flags,
            str(rt_obj), *lua_objs,
            f"-L{lto_dir}", "-lc", "-lsetjmp",
            "-o", str(rt_so),
        ],
        env,
        "link liblua_rt.so",
    )
    return rt_so


def build_wit_dylib(cache_dir: Path, wasm_tools: Path, wit_dir: Path, world: str, env: dict[str, str]) -> Path:
    fp = wit_fingerprint(wit_dir)
    dylib = cache_dir / f"wit_dylib-{world}-{fp}.wasm"
    if not dylib.is_file():
        cache_dir.mkdir(parents=True, exist_ok=True)
        run(
            [
                str(wasm_tools), "wit-dylib", str(wit_dir),
                "--world", world,
                "--interpreter", "liblua_rt.so",
                "-o", str(dylib),
            ],
            env,
            "wasm-tools wit-dylib",
        )
    return dylib


def build_script_module(lua_path: Path, cache_dir: Path, wasi_sdk: Path, env: dict[str, str]) -> Path:
    data = lua_path.read_bytes()
    h = hashlib.sha256(data).hexdigest()[:12]
    c_path = cache_dir / f"script-{h}.c"
    o_path = cache_dir / f"script-{h}.o"
    so_path = cache_dir / f"script-{h}.so"

    hex_bytes = ", ".join(str(b) for b in data)
    c_path.write_text(
        f"#include <stddef.h>\n"
        f"static const unsigned char SRC[] = {{{hex_bytes}, 0}};\n"
        f"const char *lodatium_lua_source(size_t *out_len) {{\n"
        f"    if (out_len) *out_len = {len(data)};\n"
        f"    return (const char *)SRC;\n"
        f"}}\n"
    )
    run(
        [str(wasi_sdk / "bin/clang"), "--target=wasm32-wasip2", "-fPIC", "-Os", "-c", str(c_path), "-o", str(o_path)],
        env,
        f"compile {lua_path.name}",
    )
    run(
        [str(wasi_sdk / "bin/wasm-ld"), "--experimental-pic", "-shared", "--export=lodatium_lua_source", str(o_path), "-o", str(so_path)],
        env,
        f"link {lua_path.name}",
    )
    return so_path


def main() -> None:
    ap = argparse.ArgumentParser(description="Compile a Lua 5.4 script into a Lodatium .wasm plugin component.")
    ap.add_argument("script", type=Path, help="Path to your plugin .lua file")
    ap.add_argument("-w", "--wit", type=Path, required=True, help="Path to Lodatium WIT directory (e.g. crates/lodatium-plugin-wit/v0.2)")
    ap.add_argument("-n", "--world", default="plugin", help="WIT world name (default: plugin)")
    ap.add_argument("-o", "--output", type=Path, required=True, help="Output .wasm component path")
    ap.add_argument("--wasi-sdk", default=None, help="Path to wasi-sdk (>= 35)")
    ap.add_argument("--wasm-tools", default=None, help="Path to wasm-tools (>= 1.264.0)")
    ap.add_argument("--no-strip", action="store_true", help="Keep debug/name sections in output .wasm")
    ap.add_argument("--cache-dir", type=Path, default=Path.home() / ".cache/lodatium-lua-builder", help="Build cache directory")
    args = ap.parse_args()

    if not args.script.is_file():
        sys.exit(f"error: Lua script not found: {args.script}")
    if not args.wit.exists():
        sys.exit(f"error: WIT path not found: {args.wit}")

    wasm_tools = find_wasm_tools(args.wasm_tools)
    wasi_sdk = find_wasi_sdk(args.wasi_sdk)

    env = os.environ.copy()
    extra_lib = Path.home() / ".cache/lodatium-plugin-langs/lib"
    if extra_lib.is_dir():
        env["LD_LIBRARY_PATH"] = f"{extra_lib}:{env.get('LD_LIBRARY_PATH', '')}".rstrip(":")

    args.cache_dir.mkdir(parents=True, exist_ok=True)
    rt_so = build_runtime(args.cache_dir, wasi_sdk, env)
    wit_dylib = build_wit_dylib(args.cache_dir, wasm_tools, args.wit, args.world, env)
    script_so = build_script_module(args.script, args.cache_dir, wasi_sdk, env)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    # Link liblua_rt.so FIRST so its real cabi_realloc takes precedence over wit-dylib's forwarding export
    run(
        [
            str(wasm_tools), "component", "link",
            f"liblua_rt.so={rt_so}",
            f"lod_dylib.wasm={wit_dylib}",
            f"plugin_script.so={script_so}",
            "-o", str(args.output),
        ],
        env,
        "wasm-tools component link",
    )
    if not args.no_strip:
        run([str(wasm_tools), "strip", str(args.output), "-o", str(args.output)], env, "wasm-tools strip")

    size = args.output.stat().st_size
    print(f"Built {args.output} ({size:,} bytes, ~{size / (1024 * 1024):.1f} MB)")


if __name__ == "__main__":
    main()
