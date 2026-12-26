---
icon: bolt
description: "Listen to the game, change what happens, or stop it."
---

# Events

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

See [How a plugin works](../how-plugins-work.md#events) for blocking and priorities, and the [event reference](../reference/events/README.md) for every field.

## Cancel a block break

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Context, EventPriority, Server,
    events::{BlockBreakEvent, EventHandler, EventRef},
};

struct ProtectOres;

impl EventHandler<BlockBreakEvent> for ProtectOres {
    async fn handle(&self, _server: Server, event: EventRef<'_, BlockBreakEvent>) {
        let Ok(mut data) = event.get() else { return };
        if data.block.ends_with("diamond_ore") {
            data.cancelled = true;
            let _ = event.set(data);
        }
    }
}

// in on_load
fn register(context: &Context) {
    context.register_event_handler::<BlockBreakEvent, _>(ProtectOres, EventPriority::Normal, true);
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.event import EventPriority, EventType

BREAK = 10

# in on_load
context.register_event(BREAK, EventType.BLOCK_BREAK, EventPriority.NORMAL, True)

# in your plugin class
async def handle_event(self, event_id, server, event):
    if event_id == BREAK:
        data = event.get_block_break()
        if data.block.endswith("diamond_ore"):
            data.cancelled = True
            event.set_block_break(data)
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
const BREAK = 10;

// in onLoad(context)
context.registerEvent(BREAK, 'block-break', 'normal', true);

// in handleEvent(eventId, server, event)
export async function handleEvent(eventId, server, event) {
  if (eventId === BREAK) {
    const data = event.getBlockBreak();
    if (data.block.endsWith('diamond_ore')) {
      data.cancelled = true;
      event.setBlockBreak(data);
    }
  }
}
```
{% endtab %}
{% endtabs %}


## Change chat

A handler can `await` before it decides.

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Server,
    events::{EventHandler, EventRef, PlayerChatEvent},
};

struct ChatGuard;

impl EventHandler<PlayerChatEvent> for ChatGuard {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerChatEvent>) {
        let Ok(mut chat) = event.get() else { return };
        if !chat.player.has_permission("my_plugin:chat".to_string()).await {
            chat.cancelled = true;
            let _ = event.set(chat);
        }
    }
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
if event_id == CHAT:
    chat = event.get_player_chat()
    if not await chat.player.has_permission("my_plugin:chat"):
        chat.cancelled = True
        event.set_player_chat(chat)
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
const CHAT = 11;

// in onLoad(context)
context.registerEvent(CHAT, 'player-chat', 'normal', true);

// inside handleEvent(eventId, server, event)
if (eventId === CHAT) {
  const chat = event.getPlayerChat();
  if (!(await chat.player.hasPermission('my_plugin:chat'))) {
    chat.cancelled = true;
    event.setPlayerChat(chat);
  }
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
Editing the copy returned by `get-<event>` does nothing on its own. Call `set-<event>` to apply changes, and register the handler with `blocking = true` (non-blocking handlers ignore changes and their setter returns an error).
{% endhint %}


Register `my_plugin:chat` first. An unregistered node is false for players. See [Permissions](permissions.md).

## Other languages

| Step | Rust | Python | JavaScript | Go | C |
| :-- | :-- | :-- | :-- | :-- | :-- |
| Read | `event.get()` | `event.get_block_break()` | `event.getBlockBreak()` | `ev.GetBlockBreak()` | `..._method_event_get_block_break` |
| Write | `event.set(data)` | `event.set_block_break(data)` | `event.setBlockBreak(data)` | `ev.SetBlockBreak(data)` | `..._method_event_set_block_break` |

{% content-ref url="../reference/api/context.md" %}
[context.md](../reference/api/context.md)
{% endcontent-ref %}
