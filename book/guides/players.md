---
icon: users
description: "Messages, titles, teleports and everything about a player."
---

# Players and messages

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

Find players with `server.get-all-players`, `get-player-by-name` and `get-player-by-uuid`. Events also carry them.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{Server, TextComponent, common::{GameMode, NamedColor}};

async fn welcome(server: &Server) {
    let Some(player) = server.get_player_by_name("Notch") else {
        return;
    };

    let text = TextComponent::text("Welcome")
        .color_named(NamedColor::Gold)
        .bold(true);
    player.send_system_message(text, false);
    player.show_title(TextComponent::text("Hello"));
    player.show_actionbar(TextComponent::text("Have fun"));

    player.set_gamemode(GameMode::Creative).await;
    let (x, y, z) = player.get_position();
    player
        .teleport((x, y + 10.0, z), None, None, player.get_world())
        .await;

    server
        .broadcast_message(
            TextComponent::text("Welcome them"),
            TextComponent::text("Server"),
        )
        .await;
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.common import GameMode, NamedColor
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

async def welcome(server):
    player = server.get_player_by_name("Notch")
    if player is None:
        return

    text = TextComponent.text("Welcome")
    text.color_named(NamedColor.GOLD)
    text.bold(True)
    player.send_system_message(text, False)
    player.show_title(TextComponent.text("Hello"))
    player.show_actionbar(TextComponent.text("Have fun"))

    await player.set_gamemode(GameMode.CREATIVE)
    x, y, z = player.get_position()
    await player.teleport((x, y + 10, z), None, None, player.get_world())

    await server.broadcast_message(
        TextComponent.text("Welcome them"), TextComponent.text("Server"))
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

async function welcome(server) {
  const player = server.getPlayerByName('Notch');
  if (!player) return;

  const text = TextComponent.text('Welcome');
  text.colorNamed('gold');
  text.bold(true);
  player.sendSystemMessage(text, false);
  player.showTitle(TextComponent.text('Hello'));
  player.showActionbar(TextComponent.text('Have fun'));

  await player.setGamemode('creative');
  const [x, y, z] = player.getPosition();
  await player.teleport([x, y + 10, z], undefined, undefined, player.getWorld());

  await server.broadcastMessage(
    TextComponent.text('Welcome them'),
    TextComponent.text('Server'),
  );
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
Passing a `TextComponent` to a function consumes the handle. Create a new component for each call.
{% endhint %}

## Notes

- `send-system-message(text, overlay)`: `overlay` true shows it above the hotbar.
- A text component given to a function is gone. Make a new one for each call.
- In Rust the style methods return the component, so you can chain them. In Python and JavaScript they return nothing.
- `text-component.from-legacy-string` reads legacy color codes.
- A position is three numbers: `(x, y, z)`.
- Java-only features (packets, dialogs, resource packs, `kick`) are on `player.as-java`. Bedrock forms are on `player.as-bedrock`.
- Other languages: `showTitle`, `setGamemode` in JavaScript; `ShowTitle`, `SetGamemode` in Go.

{% content-ref url="../reference/api/player.md" %}
[player.md](../reference/api/player.md)
{% endcontent-ref %}
