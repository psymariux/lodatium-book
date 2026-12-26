---
icon: gears
description: "The life of a plugin, events, handles and async, explained once for every language."
---

# How a plugin works

This page applies to every language. Names are written as in the WIT contract.

<figure>
  <img src=".gitbook/assets/diagram-architecture.svg" alt="Lodatium plugin architecture showing Minecraft clients connected to the Rust server core and isolated WebAssembly plugin sandboxes across the WIT contract">
  <figcaption>Each WebAssembly plugin runs in its own sandbox behind the <code>lodatium:plugin@0.2.1</code> contract.</figcaption>
</figure>

## Life cycle

The plugin exports functions. The server calls them.

1. `init-plugin`: called once. Synchronous. Only set up your own objects.
2. `get-metadata`: the server reads your name, version and so on. It must not call the server or do I/O.
3. `on-load`: register events, commands, tasks and permissions here. Returning an error fails the load.
4. `handle-event`, `handle-command`, `handle-task` and others: called while the plugin runs.
5. `on-unload`: save data and clean up. It also runs after a failed `on-load`.

Every callback in the contract must be exported, even the ones you do not use. Who does that depends on the language. The Rust SDK does it for you. The Lua build exports every callback, and skips one you leave out (see [Lua](languages/lua.md)). C, C++, Go, JavaScript and Python need a helper file with an empty version of each callback. Their language pages show it.

## Metadata

| Field | Type | Note |
| :-- | :-- | :-- |
| `name` | string | ASCII letters, digits, `_` and `-`. At most 64. Not `minecraft` or `lodatium`. |
| `version` | string | Semver. |
| `authors` | list of strings | |
| `description` | string | |
| `dependencies` | list of strings | Names of plugins that must load first. |
| `permissions` | list of strings | [Sandbox permissions](getting-started.md#permissions-of-a-plugin). |

If two files declare the same name, only one loads.

## Handler ids

The server cannot hold a function pointer into your plugin. You pick a number, register it, and the server sends the number back.

| Register with | Called back as |
| :-- | :-- |
| `context.register-event(handler-id, ...)` | `handle-event` |
| `command.execute-with-handler-id(handler-id)` | `handle-command` |
| `command-node.suggest-with-handler-id(handler-id)` | `handle-command-suggestion` |
| `scheduler.schedule-delayed-task(handler-id, ...)` | `handle-task` |

The Rust SDK picks ids for you. In other languages, keep a constant per handler.

## Events

You register for one event type with a priority and a `blocking` flag.

<figure>
  <img src=".gitbook/assets/diagram-event-flow.svg" alt="Event dispatch pipeline from lowest to highest blocking priority, followed by parallel non-blocking observers and final cancel check">
  <figcaption>Blocking handlers run sequentially from <code>lowest</code> to <code>highest</code>; non-blocking observers inspect the result afterwards.</figcaption>
</figure>

| | Blocking | Non-blocking |
| :-- | :-- | :-- |
| Read the event | yes | yes |
| Change or cancel it | yes | no, the setter returns an error |
| Order | one after another | together, after all blocking handlers |
| Effect on the server | waits for your handler | waits too, but ignores changes |

Priorities are `lowest`, `low`, `normal`, `high`, `highest`. As in Bukkit, `lowest` runs first and `highest` runs last, so `highest` has the final word. Handlers with the same priority run in the order they were registered.

To change an event:

1. Call `event.get-<name>()`. You get a copy.
2. Edit the copy.
3. Call `event.set-<name>(copy)`.

Editing the copy alone does nothing. To cancel, set `cancelled` to true and write it back. Not every event has `cancelled`. See the [event reference](reference/events/README.md).

## Handles

Players, worlds, entities, text components, items and GUIs are **resources**. Your plugin holds a handle, not the object.

- The `event` passed to `handle-event` is borrowed. Do not keep it after the handler returns.
- What a `get-` call returns is yours. You may keep it.
- A function that takes a resource by value takes it away from you (`boss-bar.add-player(player)`, `player.open-gui(gui)`, `player.teleport(..., world)`). Get a new handle if you need the object again.
- A function that takes `borrow<...>` only looks at it.

In C you must drop the handles you own. In the other languages the bindings or the garbage collector do it.

## Async

Some server functions are `async`. In Rust, Python and JavaScript you `await` them. In the WIT file they are marked `async func`.

While your callback waits, the server may call another callback of the same plugin. Do not hold a lock or a mutable borrow across an `await`.

## What not to do

{% hint style="warning" %}
- **Do not block the tick.** A blocking handler delays the thing that fired the event. Keep it short and never wait for a slow network answer there.
- Do not run long loops in a handler or a task.
- Do not keep the `event` handle after `handle-event` returns.
- Do not use a handle after you gave it away.
- Do not count on work finishing because you dropped its future. What the server already did stays done.
{% endhint %}

## Names in each language

| WIT | Rust | Python | JavaScript | Go | Lua | C |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| `on-load` | `on_load` | `on_load` | `onLoad` | `OnLoad` | `on_load` | `exports_plugin_on_load` |
| `register-event` | `register_event` | `register_event` | `registerEvent` | `RegisterEvent` | `register_event` | `lodatium_plugin_context_method_context_register_event` |
| `event-type.player-join` | `EventType::PlayerJoin` | `EventType.PLAYER_JOIN` | `'player-join'` | `event.EventType_PlayerJoin` | `"player-join"` | `LODATIUM_PLUGIN_EVENT_EVENT_TYPE_PLAYER_JOIN` |
| `send-system-message` | `send_system_message` | `send_system_message` | `sendSystemMessage` | `SendSystemMessage` | `send_system_message` | `lodatium_plugin_player_method_player_send_system_message` |
| `text-component.text` | `TextComponent::text` | `TextComponent.text` | `TextComponent.text` | `text.TextComponentText` | `TextComponent.text` | `lodatium_plugin_text_static_text_component_text` |

For any other name, generate the bindings and search them.
