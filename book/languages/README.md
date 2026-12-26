---
icon: language
description: "Seven languages, one contract. Pick the one you already know."
cover: ../.gitbook/assets/cover-languages.svg
coverY: 0
---

# Languages

Every language uses the same contract, so every event and call is there in all of them. What changes is the tool that builds the plugin and the size of the file.

<table data-view="cards"><thead><tr><th></th><th></th><th data-hidden data-card-cover data-type="image"></th><th data-hidden data-card-target data-type="content-ref"></th></tr></thead><tbody>
<tr><td><strong>Rust</strong></td><td>The official SDK. Handlers are plain types and the unused callbacks are filled in for you.</td><td></td><td><a href="rust.md">rust.md</a></td></tr>
<tr><td><strong>Python</strong></td><td>The quickest to write. The file is large because it carries Python with it.</td><td></td><td><a href="python.md">python.md</a></td></tr>
<tr><td><strong>JavaScript</strong></td><td>Familiar syntax and a file about ten times smaller than Python.</td><td></td><td><a href="javascript.md">javascript.md</a></td></tr>
<tr><td><strong>Go</strong></td><td>One command builds it, with typed bindings.</td><td></td><td><a href="go.md">go.md</a></td></tr>
<tr><td><strong>Lua</strong></td><td>Small scripting syntax, no async/await boilerplate, and sub-second rebuilds.</td><td></td><td><a href="lua.md">lua.md</a></td></tr>
<tr><td><strong>C</strong></td><td>The smallest files. You free every handle yourself.</td><td></td><td><a href="c.md">c.md</a></td></tr>
<tr><td><strong>C++</strong></td><td>C++20 over the C bindings (`std::string`, namespaces, same handle rules as C).</td><td></td><td><a href="cpp.md">cpp.md</a></td></tr>
</tbody></table>

## Compared

| Language | Tool | Hello plugin | Tested |
| :-- | :-- | :-- | :-- |
| [Rust](rust.md) | SDK `lodatium-plugin-api` (`wasm32-wasip3`) | ~272 KB | live server: loads, events, commands |
| [Python](python.md) | componentize-py 0.26.0 | ~40 MB | live server: loads, events, commands |
| [JavaScript](javascript.md) | jco 1.44.0 (`--backend qjs`) | ~4.1 MB | live server: loads, events, commands |
| [TypeScript](javascript.md#typescript) | jco 1.44.0 (direct `.ts`, no `tsc`) | ~4.1 MB | live server: loads, events, commands |
| [Go](go.md) | componentize-go 0.5.4 + wit-bindgen 0.64.1 | ~2.7 MB | Wasmtime 51 (WASI 0.2+0.3): loads, events, commands |
| [Lua](lua.md) | componentize-lua (Lua 5.4.7 + wit-dylib) | ~2.4 MB | live server: loads, events, commands |
| [C](c.md) | wit-bindgen 0.64.1, wasi-sdk 35 | ~85 KB | live server: loads, events |
| [C++](cpp.md) | wit-bindgen 0.64.1, wasi-sdk 35 | ~331 KB | Wasmtime 51 (WASI 0.2+0.3): loads, events |

The live server tests ran from the server console with no player connected. Go and C++ require the host's WASI 0.2 linker support (enabled on this branch in `lodatium-wasm-host`) and were verified on Wasmtime 51 with WASI 0.2 + 0.3 linked.

## Other languages

Every callback in `lodatium:plugin@0.2.1` uses WebAssembly Component Model **`async func`** (WASI 0.3 Canonical ABI), which limits which toolchains work today:

- **Java and Kotlin**: `wit-bindgen` 0.64 has no Java or Kotlin backend. Legacy `wit-bindgen-teavm-java` predates Component Model async, and Kotlin/Wasm (`wasmWasi`) relies on WasmGC with only early internal component-model hooks so far. Neither can compile against Lodatium's async WIT contract yet.
- **MoonBit**: `wit-bindgen` 0.64 generates async bindings (`moonbit` target), but we have not built or tested a plugin with it yet.
- **C#**: `wit-bindgen` 0.64 has a `csharp` generator, but requires an external runtime setup we have not tested yet.
- **Swift and Zig**: no working Component Model async toolchain found yet.
