---
icon: play
description: "Build the server, install a plugin and choose what it is allowed to do."
cover: .gitbook/assets/cover-start.jpg
coverY: 0
---

# Getting started

{% hint style="warning" %}
This book describes the plugin API that is being finished on a development branch. It is not on Lodatium's `master` branch yet, so some examples do not compile against `master` today.
{% endhint %}

{% stepper %}
{% step %}
## Build and run the server

Lodatium has no published binaries yet, so you build it from source. You need Rust 1.97 or newer, Git and a C compiler. The first build downloads the Minecraft server jar from Mojang.

```sh
git clone https://github.com/psymariux/Lodatium.git
cd Lodatium
cargo build --release -p lodatium

mkdir server
cd server
../target/release/lodatium
```

The server reads and writes its config, world and plugins in the current folder. Type `stop` in the console to shut it down. Running a Minecraft server means you accept the Minecraft EULA.
{% endstep %}

{% step %}
## Drop a plugin into `plugins/`

Put the plugin file in the `plugins/` folder, then start the server.

```
server/
  lodatium.toml
  plugins/
    hello.wasm
    data/hello-python/    the plugin's private folder
    cache/                compiled plugins
```

- `.wasm` files are WebAssembly plugins.
- `.so`, `.dll` and `.dylib` files are native plugins.
- Files ending in `.deactivated` are skipped. Folders are skipped.

The first load compiles the component. Large components take a long time once, then the compiled output is cached in `plugins/cache`.
{% endstep %}

{% step %}
## Approve sandbox permissions

When a `.wasm` plugin requests permissions for the first time at startup, confirm them in the console (or pre-approve them in `lodatium.toml` under `[plugins.overrides.<name>]`).
{% endstep %}
{% endstepper %}

## Configuration

Plugin settings are in the `[plugins]` table of `lodatium.toml`.

| Key | Default | Meaning |
| :-- | :-- | :-- |
| `enabled` | `true` | Load plugins at all. |
| `hot_reload` | `false` | Watch `plugins/` and reload changed files. For development. |
| `ask_permission_confirmation` | `true` | Ask in the console when a plugin requests new permissions. If `false`, every requested permission that is not blocked is **approved without asking**. |
| `allow_unsigned` | `true` | Load plugins without a valid signature. |
| `verify_signatures` | `true` | Check signatures of Wasm plugins. |
| `trusted_public_key` | none | Hex Ed25519 key that signatures are checked against. Without it no plugin counts as signed. |
| `allowed_permissions` | `[]` | Permissions approved for every plugin without asking. |
| `blocked_permissions` | `[]` | Permissions no plugin gets. |
| `inherit_env` | `false` | Pass the host's environment variables to plugins. |
| `loopback_only` | `false` | Limit plugin sockets to localhost. |
| `max_memory_mb` | none | Memory limit per plugin. |

You can override settings for one plugin. The key is the plugin's name from its metadata, not its file name.

```toml
[plugins.overrides.my_plugin]
enabled = true
allow_unsigned = true
max_memory_mb = 128
allowed_permissions = ["fs.read.data", "fs.write.data"]
blocked_permissions = ["network.outbound"]
loopback_only = true

[plugins.overrides.my_plugin.environment]
MY_API_KEY = "secret_key"
```

## Permissions of a plugin

A plugin lists the sandbox permissions it needs in its metadata. These are not player permissions.

| Permission | Allows |
| :-- | :-- |
| `fs.read.data` | Read its own folder `plugins/data/<name>`. |
| `fs.write.data` | Read and write that folder. |
| `network.dns` | Resolve host names. |
| `network.tcp`, `network.udp` | Use TCP or UDP sockets. |
| `network.tcp.connect`, `network.tcp.bind` | Connect or listen over TCP. |
| `network.udp.connect`, `network.udp.bind`, `network.udp.outgoingdatagram` | Parts of UDP. |
| `network.outbound` | Outbound TCP and UDP. Powerful. |
| `network.loopback` | Restrict networking to localhost. |
| `http.outbound` | Outbound HTTP through `wasi:http`. |
| `sys.env`, `sys.env.<NAME>` | Read environment variables. |
| `sys.info`, `sys.info.cpu`, `sys.info.ram`, `sys.info.os` | Read system information. |
| `server.shutdown` | Shut the server down. |

When a plugin asks for a permission for the first time, the server prompts in the console:

```
[a]llow all / [d]eny all and don't load / [R]eview each:
```

The answer is remembered for that exact file, so a rebuilt plugin is asked about again. The prompt only works at startup. A plugin loaded later (hot reload, `/plugin load`) must already be approved, for example with `allowed_permissions`.

Native plugins are not sandboxed. These permissions do not limit them.

## Unsigned plugins

While `verify_signatures` is on, the server warns:

```
Plugin '...' is unsigned. Unsigned plugins may come from untrusted sources.
```

Your own plugins are unsigned, so this is expected. If you set `allow_unsigned = false`, they are skipped. Native libraries always count as unsigned.

## Commands

| Command | Does |
| :-- | :-- |
| `/plugins` | Lists plugins. |
| `/plugin list` | Lists loaded plugins with version, authors and permissions. |
| `/plugin load <file>` | Loads a plugin file. |
| `/plugin unload <name>` | Unloads a plugin by its name. |
| `/plugin hotreload enable` | Starts watching `plugins/`. |
| `/plugin hotreload disable` | Stops watching. |

They need operator level 3. The node for `/plugin` is `lodatium:command.plugin`.

{% hint style="info" %}
`/plugin load` takes the file name inside `plugins/`, for example `/plugin load hello.wasm`. Live `/plugin load` behavior on this branch has not been tested on a running server yet.
{% endhint %}

{% content-ref url="how-plugins-work.md" %}
[how-plugins-work.md](how-plugins-work.md)
{% endcontent-ref %}
