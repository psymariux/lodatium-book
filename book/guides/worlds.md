---
icon: earth-europe
description: "Read and change blocks, time, weather and entities."
---

# Worlds and blocks

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

Get a world from a player (`player.get-world`) or from the server (`get-all-worlds`, `get-world-by-name`).

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    BlockStateTypeExt, EntityType, Player,
    common::BlockPos,
    world::BlockFlags,
};

async fn gild(player: &Player) {
    let world = player.get_world();
    let (x, y, z) = player.get_position();
    let below = BlockPos {
        x: x.floor() as i32,
        y: y.floor() as i32 - 1,
        z: z.floor() as i32,
    };

    if world.get_block_state(below).matches_block("grass_block") {
        world
            .set_block_by_name(
                below,
                "minecraft:gold_block".to_string(),
                BlockFlags::NOTIFY_NEIGHBORS | BlockFlags::NOTIFY_LISTENERS,
            )
            .await;
        world.spawn_entity(EntityType::Zombie, (x, y, z)).await;
    }
    world.set_time_of_day(6000);
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
import math

from wit.imports.lodatium.plugin_v0_2.common import BlockPos
from wit.imports.lodatium.plugin_v0_2.entity_types import EntityType
from wit.imports.lodatium.plugin_v0_2.world import BlockFlags

async def gild(player):
    world = player.get_world()
    x, y, z = player.get_position()
    below = BlockPos(math.floor(x), math.floor(y) - 1, math.floor(z))

    if world.get_block_state(below).block_name.endswith("grass_block"):
        await world.set_block_by_name(
            below, "minecraft:gold_block",
            BlockFlags.NOTIFY_NEIGHBORS | BlockFlags.NOTIFY_LISTENERS)
        await world.spawn_entity(EntityType.ZOMBIE, (x, y, z))
    world.set_time_of_day(6000)
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
async function gild(player) {
  const world = player.getWorld();
  const [x, y, z] = player.getPosition();
  const below = {
    x: Math.floor(x),
    y: Math.floor(y) - 1,
    z: Math.floor(z),
  };

  if (world.getBlockState(below).blockName.endsWith('grass_block')) {
    await world.setBlockByName(below, 'minecraft:gold_block', {
      notifyNeighbors: true,
      notifyListeners: true,
    });
    await world.spawnEntity('zombie', [x, y, z]);
  }
  world.setTimeOfDay(6000n);
}
```
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Check `is-chunk-loaded` and call `load-chunk` before reading or changing blocks far from players.
{% endhint %}

## Notes

- `set-block-by-name` returns a boolean.
- Block flags control what happens around the change: `notify-neighbors`, `notify-listeners`, `force-state`, `skip-drops` and others.
- Also on a world: `break-block`, `drop-item`, `strike-lightning`, `create-explosion`, `set-raining`, `spawn-particle`, `play-sound`, `get-entities`, `get-game-rule`.
- Chunks: `is-chunk-loaded`, `load-chunk`, `get-chunk`. Do not assume a chunk is loaded.
- A new world: `server.create-world(name, dimension)`.
- Other languages: `setBlockByName` in JavaScript, `SetBlockByName` in Go. In JavaScript, `setTimeOfDay` takes a `BigInt` (`6000n`) because `time` is `u64`.

{% content-ref url="../reference/api/world.md" %}
[world.md](../reference/api/world.md)
{% endcontent-ref %}
