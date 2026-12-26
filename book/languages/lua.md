---
icon: lua
description: "Write plugins in Lua 5.4 with componentize-lua."
---

# Lua

{% hint style="success" %}
**Tested on the server:** the example loads, receives events and answers `/hello`. Rebuilds take under a second once the Lua runtime is cached.
{% endhint %}

## Install

Install [wasm-tools](https://github.com/bytecodealliance/wasm-tools/releases) (1.264.0 or newer), [wasi-sdk](https://github.com/WebAssembly/wasi-sdk/releases) (35 or newer), and Python 3.

The build script finds the two tools in this order:

- wasm-tools: the `--wasm-tools <path>` flag, then the `WASM_TOOLS` variable, then `wasm-tools` on your `PATH`.
- wasi-sdk: the `--wasi-sdk <dir>` flag, then `WASI_SDK_PATH`, then `WASI_SDK`, then `/opt/wasi-sdk`. The folder must contain `bin/clang`.

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository. The build script [`tools/lua/componentize-lua.py`](https://github.com/psymariux/lodatium-book/blob/main/tools/lua/componentize-lua.py), in the repository of this book, downloads Lua 5.4.7 once into `~/.cache/lodatium-lua-builder` and caches the compiled runtime across rebuilds. Use `--cache-dir <dir>` to choose another folder.

## Hello plugin

{% code title="hello.lua" %}
```lua
local logging = lodatium.logging
local TextComponent = lodatium.text.TextComponent
local Command = lodatium.command.Command

local JOIN = 1
local BROADCAST = 2
local HELLO = 1
local PERMISSION = "hello-lua:command.hello"

local plugin = {}

function plugin.get_metadata()
    return {
        name = "hello-lua",
        version = "0.1.0",
        authors = { "Lodatium" },
        description = "Lua example",
        dependencies = {},
        permissions = {},
    }
end

function plugin.on_load(context)
    context:register_event(JOIN, "player-join", "normal", true)
    context:register_event(BROADCAST, "server-broadcast", "normal", true)
    context:register_permission({
        node = PERMISSION,
        description = "Use /hello",
        default = "allow",
        children = {},
    })
    local command = Command.new({ "hello" }, "Says hello from Lua")
    command:execute_with_handler_id(HELLO)
    context:register_command(command, PERMISSION)
    logging.log("info", "hello-lua loaded")
end

function plugin.handle_event(event_id, server, event)
    if event_id == JOIN then
        local data = event:get_player_join()
        data.player:send_system_message(TextComponent.text("Hello from Lua!"), false)
        event:set_player_join(data)
    elseif event_id == BROADCAST then
        logging.log("info", "hello-lua saw a broadcast")
    end
end

function plugin.handle_command(command_id, sender, server, args)
    sender:send_message(TextComponent.text("Hello from Lua!"))
    return 1
end

return plugin
```
{% endcode %}

You do not need a boilerplate file. The build exports every callback, including `on_unload`, `handle_task` and `handle_ai_goal_*`. A callback you leave out is skipped: the runtime does not call it, and it returns `nil` for the result.

The server checks the command's permission node. An unregistered node is refused for players, so the example registers it and allows everyone. See [Permissions](../guides/permissions.md).

## Build

Get the build script with `git clone https://github.com/psymariux/lodatium-book.git`, next to your plugin.

```sh
python3 lodatium-book/tools/lua/componentize-lua.py hello.lua \
  -w <wit> \
  -o hello_lua.wasm
```

The tools are found as described under Install. Pass `--wasi-sdk <dir>` or `--wasm-tools <path>` to choose them yourself.

The first build compiles Lua 5.4.7 and the WIT adapter into `~/.cache/lodatium-lua-builder`. Subsequent builds only recompile your script and relink (~0.2 seconds).

The resulting component is about 2.4 MB and has zero WASI imports, so it runs on any Lodatium server build matching the WIT version.

## Install in the server

Copy `hello_lua.wasm` to `plugins/`.

## Store data

A Lua plugin cannot use the plugin's data folder, because the component has no file access (see Build). Keep the value in the player's custom data instead. Minecraft saves it with the player. The [storage guide](../guides/storage.md#persistent-data) explains the idea for the other languages.

```lua
-- Saves a string on the player.
local function save_text(player, text)
    player:as_entity():set_custom_data("my_plugin", "home", {
        root = 0,
        tags = { { tag = "string-tag", val = text } },
    })
end

-- Reads it back, or returns nil when nothing is saved.
local function load_text(player)
    local tree = player:as_entity():get_custom_data("my_plugin", "home")
    if tree == nil then
        return nil
    end
    -- Lua lists start at 1, while the root index counts from 0.
    local tag = tree.tags[tree.root + 1]
    if tag == nil or tag.tag ~= "string-tag" then
        return nil
    end
    return tag.val
end
```

## Common errors

- `wasm-tools not found` or `wasi-sdk not found`: add them to `PATH`, set `WASI_SDK_PATH`, or pass `--wasm-tools` and `--wasi-sdk`.
- `clang` says it cannot open `libtinfo.so.6`: your system lacks that library. Install the package that provides it. Do not copy libraries into the build folders.
- `Calling get_metadata failed`: `get_metadata` must return a plain table and must not call host imports (including `print`).
- A setter raises an error: the event handler was registered as non-blocking (`false`). Pass `true` as the fourth argument to `context:register_event` when you need to mutate an event.

## Idioms

- **Namespace:** every WIT interface is available under `lodatium.<interface>` in `snake_case` (`lodatium.logging`, `lodatium.text`, `lodatium.command`, `lodatium.player`).
- **Resources:** constructors and static functions live on PascalCase class tables (`Command.new(...)`, `TextComponent.text(...)`). Instance methods use colon syntax (`context:register_command(...)`, `sender:send_message(...)`).
- **No `async` or `await`:** every async callback runs inside a Lua coroutine. Calling an async server function such as `context:register_command` suspends and resumes transparently.
- **Handles:** borrowed handles (like `event` in `handle_event`) are released automatically before the handler returns. Owned handles are freed by Lua's garbage collector, when moved into a host call, or immediately via `:drop()`.
- **Logging:** `print(...)` formats its arguments and writes directly to the Lodatium server log at `info` level.
- **Enums and variants:** enums are strings matching the WIT names (`"player-join"`, `"normal"`, `"info"`). Unit variant cases accept a bare string (`"allow"`) or `{ tag = "allow" }`; payload cases use `{ tag = "op", val = 4 }`.
- **Results and errors:** WIT calls returning `result<T, E>` unwrap `ok` directly and raise a Lua error on `err` (catchable with `pcall`). Returning `{ err = "message" }` or calling `error("message")` from `on_load` or `handle_command` reports the failure cleanly to the server.
- **Tuples and positions:** a tuple is a Lua table whose items start at index 1. `player:get_position()` returns `{ x, y, z }`, so read `pos[1]`, `pos[2]` and `pos[3]`. Pass a position the same way, for example `player:teleport({ x, y, z }, yaw, pitch, world)`.
- **NBT trees:** the `root` of a tree counts from 0, while Lua lists count from 1. The root tag is `tree.tags[tree.root + 1]`.
