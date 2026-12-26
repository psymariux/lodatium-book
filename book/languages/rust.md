---
icon: rust
description: "The official SDK. The shortest path to a fast plugin."
---

# Rust

Rust has an official SDK, `lodatium-plugin-api`. It hides handler ids and fills in unused callbacks for you.

{% hint style="success" %}
**Tested on the server:** builds to ~272 KB with `cargo build --release --target wasm32-wasip3`, loads, receives events, and answers `/hello`.
{% endhint %}

## Install

You need Rust 1.97 or newer. Check with `rustc --version`, then add the Wasm target:

```sh
rustup target add wasm32-wasip3
```

The target belongs to one toolchain. If your default toolchain is older than 1.97, add the target to `stable` with `rustup target add --toolchain stable wasm32-wasip3` and build with `cargo +stable`.

The SDK is not on crates.io. Depend on it through Git, at the revision of the Lodatium repository that has the API this book describes. It is licensed MIT OR Apache-2.0.

## Project layout

```
hello-rust/
  Cargo.toml
  src/lib.rs
```

```toml
[package]
name = "hello-rust"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
lodatium-plugin-api = { git = "https://github.com/psymariux/Lodatium" }
tracing = "0.1"

# Keeps cargo from looking for a parent workspace.
[workspace]
```

## Hello plugin

It greets a joining player and adds `/hello`.

```rust
use lodatium_plugin_api::{
    Context, EventPriority, Plugin, PluginMetadata, Result, Server, TextComponent,
    command::{Command, CommandError, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    events::{EventHandler, EventRef, PlayerJoinEvent},
    permission::{Permission, PermissionDefault},
    register_plugin,
};

struct Join;

impl EventHandler<PlayerJoinEvent> for Join {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let Ok(join) = event.get() else { return };
        join.player
            .send_system_message(TextComponent::text("Hello from Rust!"), false);
    }
}

struct Hello;

impl CommandHandler for Hello {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        sender.send_message(TextComponent::text("Hello from Rust!"));
        Ok(1)
    }
}

struct HelloPlugin;

impl Plugin for HelloPlugin {
    fn new() -> Self {
        Self
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "hello-rust".into(),
            version: "0.1.0".into(),
            authors: vec!["Lodatium".into()],
            description: "Rust example".into(),
            dependencies: Vec::new(),
            permissions: Vec::new(),
        }
    }

    async fn on_load(&self, context: Context) -> Result<()> {
        context.register_event_handler::<PlayerJoinEvent, _>(Join, EventPriority::Normal, true);

        context.register_permission(&Permission {
            node: "hello-rust:command.hello".into(),
            description: "Use /hello".into(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;
        let command =
            Command::new(&["hello".to_string()], "Says hello from Rust").execute(Hello);
        context
            .register_command(command, "hello-rust:command.hello".to_string())
            .await;

        tracing::info!("hello-rust loaded");
        Ok(())
    }
}

register_plugin!(HelloPlugin);
```

## Play a sound

The sound enums are in `lodatium_plugin_api::host::sounds`. Inside a handler that has a `player`:

```rust
use lodatium_plugin_api::host::sounds::{Sound, SoundCategory};

player.play_sound(Sound::EntityEndermanTeleport, SoundCategory::Players, 1.0, 1.0);
```

## Build

```sh
cargo build --release --target wasm32-wasip3
```

The plugin is `target/wasm32-wasip3/release/hello_rust.wasm` (about 272 KB in release mode).

## Install in the server

```sh
cp target/wasm32-wasip3/release/hello_rust.wasm /path/to/server/plugins/
```

## Common errors

- `can't find crate for core`: the target is missing. Run `rustup target add wasm32-wasip3`.
- `the event is a different kind or cannot be edited by this handler` (`EventAccessError`): you registered as non-blocking and called `set`, or asked for another event type.
- `Permission ... must use the plugin's namespace (...)`: the node must start with your plugin name and `:`.

## Idioms

- One type per handler: `EventHandler<PlayerJoinEvent>`, `CommandHandler`, `CommandSuggestionHandler`.
- Handlers take `&self`. Use atomics or a `Mutex` for state. Never hold the lock across an `await`.
- `event.update(|data| data.cancelled = true)` reads, edits and writes back.
- Functions that are `async` in the contract take owned values (`String`). Synchronous ones usually borrow (`&str`).
- `tracing::info!` writes to the server log. The SDK sets it up.
- The plugin crates report `Result<T, String>`. Use `?` in `on_load`.

## More

- `crates/lodatium-plugin-api/examples/sdk_helpers.rs`: recipe and enchantment builders.
- `crates/lodatium-plugin-api/src/lib.rs`: the `Plugin` trait.

## Native libraries

The server also loads Rust libraries (`.so`, `.dll`, `.dylib`). Read `crates/lodatium-core/src/plugin/loader/native.rs` before you use one. A native plugin has the server's full permissions. It is not sandboxed. You must rebuild it for each server build. Only Rust can do this. Prefer Wasm.
