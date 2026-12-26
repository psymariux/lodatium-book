---
icon: house
description: "Build anything on a Minecraft server written in Rust, in the language you like."
cover: .gitbook/assets/cover-home-docs.svg
coverY: 0
---

# Lodatium plugins

{% hint style="warning" %}
This book describes the plugin API that is being finished on a development branch. It is not on Lodatium's `master` branch yet, so some examples do not compile against `master` today.
{% endhint %}

A plugin listens to the game, adds commands, runs tasks and changes the world. Lodatium runs each one in its own sandbox and lets you write it in Rust, Python, JavaScript, Go, Lua, C or C++.

<a href="getting-started.md" class="button primary">Get started</a> <a href="reference/events/README.md" class="button secondary">See all 349 events</a>

## Greet a player who joins

{% tabs %}
{% tab title="Python" icon="python" %}
```python
async def handle_event(self, event_id, server, event):
    if event_id == JOIN:
        data = event.get_player_join()
        data.player.send_system_message(TextComponent.text("Hello from Python!"), False)
```
{% endtab %}
{% tab title="JavaScript" icon="js" %}
```js
export async function handleEvent(eventId, server, event) {
  if (eventId === JOIN) {
    const data = event.getPlayerJoin();
    data.player.sendSystemMessage(TextComponent.text('Hello from JavaScript!'), false);
  }
}
```
{% endtab %}
{% tab title="Lua" icon="lua" %}
```lua
function plugin.handle_event(event_id, server, event)
    if event_id == JOIN then
        local data = event:get_player_join()
        data.player:send_system_message(TextComponent.text("Hello from Lua!"), false)
    end
end
```
{% endtab %}
{% tab title="Rust" icon="rust" %}
```rust
impl EventHandler<PlayerJoinEvent> for Join {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let Ok(join) = event.get() else { return };
        join.player
            .send_system_message(TextComponent::text("Hello from Rust!"), false);
    }
}
```
{% endtab %}
{% endtabs %}

The [language pages](languages/README.md) have the complete plugin for each one, with the build command.

## Find your way

<table data-view="cards"><thead><tr><th></th><th></th><th data-hidden data-card-cover data-type="image"></th><th data-hidden data-card-target data-type="content-ref"></th></tr></thead><tbody>
<tr><td><strong>Languages</strong></td><td>Pick one, copy its first plugin and build it.</td><td></td><td><a href="languages/README.md">languages/README.md</a></td></tr>
<tr><td><strong>Guides</strong></td><td>Commands, menus, worlds, storage and more, step by step.</td><td></td><td><a href="guides/README.md">guides/README.md</a></td></tr>
<tr><td><strong>All events</strong></td><td>349 events, what each one does and its Bukkit name.</td><td></td><td><a href="reference/events/README.md">reference/events/README.md</a></td></tr>
<tr><td><strong>All calls</strong></td><td>1375 calls on players, worlds, entities and items.</td><td></td><td><a href="reference/api/README.md">reference/api/README.md</a></td></tr>
<tr><td><strong>Datapacks</strong></td><td>Official Minecraft datapacks, without writing a plugin.</td><td></td><td><a href="datapacks.md">datapacks.md</a></td></tr>
<tr><td><strong>Something broke</strong></td><td>Error messages and how to fix them.</td><td></td><td><a href="troubleshooting.md">troubleshooting.md</a></td></tr>
</tbody></table>

## Good to know

- **Java Edition 26.4.1** with Bedrock cross-play support.
- **Sandboxed by default:** every `.wasm` plugin declares its own file, network and memory permissions before loading.
- **Familiar mental model:** `.jar` files from Bukkit, Spigot or Paper do not load, but event and API names stay close. See [Coming from Bukkit, Spigot or Paper](bukkit.md).
- **Contract `lodatium:plugin@0.2.1`:** the API is still evolving, so rebuild plugins when updating the server.

There are two kinds of plugin:

| | WebAssembly component | Native library |
| :-- | :-- | :-- |
| File | `.wasm` | `.so`, `.dll`, `.dylib` |
| Languages | Rust, Python, JavaScript, Go, Lua, C, C++ | Rust |
| Runs | in a sandbox, with the permissions you grant | with the server's full permissions |
| Rebuild | when the contract changes | for every server build |

This book is mostly about the first kind.
