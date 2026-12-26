---
icon: trophy
description: "Sidebars, teams and boss bars."
---

# Scoreboard and boss bars

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

A world has a scoreboard (`world.get-scoreboard`). A Java player can have their own (`as-java`, then `get-scoreboard`). A boss bar is an object you create.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Player, TextComponent,
    boss_bar::{BossBar, BossBarColor, BossBarDivision},
    scoreboard::{DisplaySlot, RenderType},
};

async fn show(player: Player) {
    let board = player.get_world().get_scoreboard();
    if !board.has_objective("kills") {
        board.add_objective("kills", TextComponent::text("Kills"), RenderType::Integer, None);
        board.set_display_slot(DisplaySlot::Sidebar, "kills");
    }
    board.update_score(&player.get_name(), "kills", 1, None);

    let bar = BossBar::new(
        TextComponent::text("Raid"),
        BossBarColor::Red,
        BossBarDivision::NoDivision,
    );
    bar.set_health(0.5).await;
    bar.add_player(player).await; // the handle is gone now
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.boss_bar import BossBar, BossBarColor, BossBarDivision
from wit.imports.lodatium.plugin_v0_2.scoreboard import DisplaySlot, RenderType
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

async def show(player):
    board = player.get_world().get_scoreboard()
    if not board.has_objective("kills"):
        board.add_objective("kills", TextComponent.text("Kills"), RenderType.INTEGER, None)
        board.set_display_slot(DisplaySlot.SIDEBAR, "kills")
    board.update_score(player.get_name(), "kills", 1, None)

    bar = BossBar(TextComponent.text("Raid"), BossBarColor.RED, BossBarDivision.NO_DIVISION)
    await bar.set_health(0.5)
    await bar.add_player(player)  # the handle is gone now
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { BossBar } from 'lodatium:plugin/boss-bar@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

async function show(player) {
  const board = player.getWorld().getScoreboard();
  if (!board.hasObjective('kills')) {
    board.addObjective('kills', TextComponent.text('Kills'), 'integer', undefined);
    board.setDisplaySlot('sidebar', 'kills');
  }
  board.updateScore(player.getName(), 'kills', 1, undefined);

  const bar = new BossBar(TextComponent.text('Raid'), 'red', 'no-division');
  await bar.setHealth(0.5);
  await bar.addPlayer(player); // the player handle is gone now
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
`bar.add-player(player)` consumes the `player` handle. Get a fresh handle from `server` if you need the player afterward.
{% endhint %}

## Notes

- Keep the `bar` if you want to change or remove it later: `remove-all`, `remove-player`.
- Health goes from 0.0 to 1.0.
- Teams: `create-team`, `add-player-to-team`. The Rust SDK has `TeamSettingsBuilder` and `ScoreboardTeamExt`.
- Bedrock players use `bedrock-scoreboard`.
- Other languages: `addObjective`, `updateScore` in JavaScript; `AddObjective`, `UpdateScore` in Go.

{% content-ref url="../reference/api/scoreboard.md" %}
[scoreboard.md](../reference/api/scoreboard.md)
{% endcontent-ref %}
