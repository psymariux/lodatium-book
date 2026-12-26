---
icon: python
description: "Write plugins in Python with componentize-py."
---

# Python

{% hint style="success" %}
**Tested on the server:** the example loads, receives events and answers a command.
{% endhint %}

## Install

```sh
pip install componentize-py==0.26.0
```

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository.

## Project layout

The files are in [`examples/python/`](https://github.com/psymariux/lodatium-book/tree/main/examples/python).

```
examples/python/
  lodatium_base.py    empty versions of every callback
  hello_python.py     your plugin
```

## Hello plugin

{% code title="hello_python.py" %}
```python
from lodatium_base import Plugin
from wit import guest
from wit.exports.lodatium.plugin_v0_2 import Metadata as MetadataExports
from wit.exports.lodatium.plugin_v0_2.metadata import PluginMetadata, guest as metadata
from wit.imports.lodatium.plugin_v0_2 import logging
from wit.imports.lodatium.plugin_v0_2.command import Command
from wit.imports.lodatium.plugin_v0_2.event import EventPriority, EventType
from wit.imports.lodatium.plugin_v0_2.logging import Level
from wit.imports.lodatium.plugin_v0_2.permission import Permission, PermissionDefault_Allow
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

JOIN, BROADCAST = 1, 2
HELLO = 1
PERMISSION = "hello-python:command.hello"


@metadata
class Metadata(MetadataExports):
    def get_metadata(self):
        return PluginMetadata("hello-python", "0.1.0", ["Lodatium"], "Python example", [], [])


@guest
class Hello(Plugin):
    async def on_load(self, context):
        context.register_event(JOIN, EventType.PLAYER_JOIN, EventPriority.NORMAL, True)
        context.register_event(BROADCAST, EventType.SERVER_BROADCAST, EventPriority.NORMAL, True)
        context.register_permission(Permission(PERMISSION, "Use /hello", PermissionDefault_Allow(), []))
        command = Command(["hello"], "Says hello from Python")
        command.execute_with_handler_id(HELLO)
        await context.register_command(command, PERMISSION)
        logging.log(Level.INFO, "hello-python loaded")

    async def handle_event(self, event_id, server, event):
        if event_id == JOIN:
            data = event.get_player_join()
            data.player.send_system_message(TextComponent.text("Hello from Python!"), False)
            event.set_player_join(data)
        elif event_id == BROADCAST:
            logging.log(Level.INFO, "hello-python saw a broadcast")

    async def handle_command(self, command_id, sender, server, args):
        sender.send_message(TextComponent.text("Hello from Python!"))
        return 1
```
{% endcode %}

{% code title="lodatium_base.py" %}
```python
"""Defaults for the callbacks a plugin does not use. Subclass `Plugin` and override what you need."""
from wit import WorldExports
from wit.exports.lodatium import plugin_v0_2 as exports
from wit.exports.lodatium.plugin_v0_2.gametest_callbacks import guest as _gametest
from wit.imports.lodatium.plugin_v0_2.command import CommandSuggestions


class Plugin(WorldExports):
    def init_plugin(self): pass
    async def on_load(self, context): pass
    async def on_unload(self, context): pass
    async def handle_event(self, event_id, server, event): pass
    async def handle_command(self, command_id, sender, server, args): return 0
    async def handle_command_suggestion(self, handler_id, sender, server, request):
        return CommandSuggestions(request.start, 0, [])
    async def handle_task(self, handler_id, server): pass
    async def handle_ipc_message(self, sender, message): return b""
    async def handle_ai_goal_can_start(self, goal_id, server, entity): return False
    async def handle_ai_goal_should_continue(self, goal_id, server, entity): return False
    async def handle_ai_goal_start(self, goal_id, server, entity): pass
    async def handle_ai_goal_tick(self, goal_id, server, entity): pass
    async def handle_ai_goal_stop(self, goal_id, server, entity): pass
    async def handle_generate_phase(self, generator_id, phase, chunk): pass


@_gametest
class _Gametests(exports.GametestCallbacks):
    def invoke_void(self, callback): pass
    def invoke_test(self, callback, test): pass
    async def invoke_async_test(self, callback, test): pass
    def invoke_block_predicate(self, callback, permutation): return False
    def invoke_entity_predicate(self, callback, entity): return False
```
{% endcode %}

`@guest` marks the class that holds the callbacks. `@metadata` marks the class that returns the metadata.

The server checks the command's permission node. An unregistered node is refused for players, so the example registers it and allows everyone. See [Permissions](../guides/permissions.md).

## Editor stubs

The `wit` package you import is generated. Generate it into your project folder, the folder your editor opens, so that `wit` sits at the top of the import path:

```sh
componentize-py -d <wit> -w plugin bindings .
```

This also writes `componentize_py_async_support/`, `componentize_py_types.py` and a few other helper files next to your plugin. They are generated, so do not edit them. Leave them out of git.

## Build

Run this in the folder with your `.py` files.

```sh
componentize-py -d <wit> -w plugin componentize hello_python -p . -o hello_python.wasm
```

The file is about 40 MB, because it contains Python.

## Install in the server

Copy `hello_python.wasm` to `plugins/`. The first load compiles for a long time. It is then cached in `plugins/cache`.

## Common errors

- `ModuleNotFoundError` for `wit` in your editor: generate the stubs in the project folder, as in [Editor stubs](#editor-stubs). It does not affect the build.
- `Calling get_metadata failed`: `get_metadata` must not call the server.
- A setter raises: the handler was registered as non-blocking.
- An error about a handle after `set_...` or a similar call: you used a value you had already given away.

## Idioms

- Names are `snake_case`. Enums are upper case: `EventType.PLAYER_JOIN`.
- `async def` for callbacks. `await` functions that are `async` in the contract.
- A `result` returns its value or raises `Err` from `componentize_py_types`.
- A `variant` is a dataclass per case: `ArgumentType_Players()`, `Arg_Simple`.
- Functions of an interface are imported as a module: `from wit.imports.lodatium.plugin_v0_2 import scheduler`.
- **Shared state:** keep it in a module-level variable that `on_load` sets. It is still there in later callbacks. It is lost when the server stops, so write what must last to a file (see [Storing data](../guides/storage.md)).
