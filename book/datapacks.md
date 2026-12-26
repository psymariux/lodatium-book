---
icon: box-archive
description: "Use official Minecraft datapacks in a Lodatium world. No code needed."
---

# Datapacks

Official Minecraft datapacks work in a Lodatium world. You do not need a plugin.

## Where they go

```
world/
  datapacks/
    my_pack/
      pack.mcmeta
      data/
        my_pack/
          function/hello.mcfunction
```

A folder counts as a pack only if it has a `pack.mcmeta` with a `description`.

```json
{
  "pack": {
    "pack_format": 61,
    "description": "My pack"
  }
}
```

A pack can also be a `.zip` file in `datapacks/`, such as `my_pack.zip`. Its id is `file/my_pack.zip`.

{% hint style="info" %}
Zip pack support is new in this branch and has not been verified on a running server yet.
{% endhint %}

- `pack.mcmeta` must be at the root of the zip.
- Only `pack.mcmeta` and `data/` are read.
- The server extracts the zip into `datapacks/.extracted/`.
- A zip is refused if it has unsafe paths or symbolic links, more than 65536 entries, or more than 256 MB of content.

`/datapack create <id> <description>` makes an empty pack folder for you.

## Commands

| Command | Does |
| :-- | :-- |
| `/datapack list` | All packs. Also `list enabled` and `list available`. |
| `/datapack enable <name>` | Enables a pack. Optional: `first`, `last`, `before <pack>`, `after <pack>`. |
| `/datapack disable <name>` | Disables a pack. |
| `/datapack create <id> <description>` | Creates a pack. |
| `/reload` | Loads the enabled packs again and runs `#minecraft:load`. |
| `/function <name>` | Runs a function or a function tag. |
| `/schedule function <name> <time>` | Runs a function later. Also `append`, `replace` and `/schedule clear`. |

They need operator level 2. A pack in the folder `my_pack` has the id `file/my_pack`. The short name works too.

{% hint style="warning" %}
Scheduled functions are not saved to disk. They are lost when the server stops.
{% endhint %}

## New worlds

In `lodatium.toml`:

```toml
initial_enabled_packs = ["vanilla", "minecart_improvements"]
initial_disabled_packs = ["trade_rebalance"]
```

These only apply when a world is created. An existing world keeps the packs in its `level.dat`.

## What works

- Functions and function tags
- Tags
- Recipes
- Loot tables
- Advancements
- Predicates
- Item modifiers
- Structures
- Damage types
- Villager trades
- GameTest instances

## What does not work

- **Custom terrain generation.** Noise settings, features and density functions are read but not used.
- **Dimensions** from a pack are applied only when they use the flat generator.
- `overlays` and `filter` in `pack.mcmeta` are ignored.
- `pack_format` is not checked. A pack for another version loads without a warning.
- **Recipe override order differs from vanilla.** When two packs define the same recipe id, the first one wins. Elsewhere the later pack wins.

Damage types and other registries that clients sync are read when the server starts. Restart after you change them.

## Using datapacks from a plugin

`server.get-datapack-manager` lists packs, enables and disables them, reloads and runs functions.

{% hint style="info" %}
The snippets below follow the contract. They have not been compiled or run on a server yet.
{% endhint %}

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{EnablePosition, Result, Server};

async fn use_pack(server: &Server) -> Result<()> {
    let manager = server.get_datapack_manager();
    for pack in manager.list_all_packs() {
        tracing::info!("{} enabled={}", pack.id, pack.is_enabled);
    }
    manager
        .enable_pack("file/my_pack".to_string(), EnablePosition::Last)
        .await?;
    manager.execute_function("my_pack:hello".to_string()).await?;
    Ok(())
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.datapack import EnablePosition_Last

async def use_pack(server):
    manager = server.get_datapack_manager()
    if not manager.is_enabled("file/my_pack"):
        await manager.enable_pack("file/my_pack", EnablePosition_Last())
    await manager.execute_function("my_pack:hello")
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
async function usePack(server) {
  const manager = server.getDatapackManager();
  if (!manager.isEnabled('file/my_pack')) {
    await manager.enablePack('file/my_pack', { tag: 'last' });
  }
  await manager.executeFunction('my_pack:hello');
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
Enabling a pack that is already enabled returns an error. Both `enable-pack` and `disable-pack` reload datapacks automatically.
{% endhint %}

{% content-ref url="reference/api/registries.md" %}
[registries.md](reference/api/registries.md)
{% endcontent-ref %}
