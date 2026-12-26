---
icon: floppy-disk
description: "Keep data in files, players, entities and items."
---

# Storing data

{% hint style="info" %}
The snippets follow the contract. They have not been compiled or run on a server yet, including file access from Wasm plugins.
{% endhint %}

You have two places: your own folder, and persistent data on game objects.

## Your folder

The folder is `plugins/data/<name>` on the server. A Wasm plugin needs `fs.read.data` or `fs.write.data` in its metadata. Without it the plugin has no files at all, and the server does not create the folder. With one of them, the server creates the folder when the plugin loads.

Inside the sandbox the folder is called `data`. For a Wasm plugin, `context.get-data-folder` returns that name, not the path on the server. Use it as the start of a file path, such as `data/count.txt`, as the examples below do.

Lua plugins have no file access at all. They keep their data in persistent data, as described below.

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{Context, Result};

// metadata: permissions: vec!["fs.write.data".into()]
fn load_count(context: &Context) -> Result<()> {
    let path = format!("{}/count.txt", context.get_data_folder());
    let count: u32 = std::fs::read_to_string(&path)
        .ok()
        .and_then(|text| text.trim().parse().ok())
        .unwrap_or(0);
    std::fs::write(&path, (count + 1).to_string()).map_err(|e| e.to_string())
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
# metadata: permissions ["fs.write.data"]
def load_count(context):
    path = f"{context.get_data_folder()}/count.txt"
    try:
        with open(path) as file:
            count = int(file.read())
    except (OSError, ValueError):
        count = 0
    with open(path, "w") as file:
        file.write(str(count + 1))
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
// In metadata.getMetadata(): permissions: ['fs.write.data']
// In onLoad(context):
const dataFolder = context.getDataFolder(); // "data" inside the Wasm sandbox
```

The QuickJS build command in [JavaScript](../languages/javascript.md) passes `--backend-qjs-stub-wasi`, which replaces WASI filesystem imports with trapping stubs. Use persistent data on game objects if you build with `--backend-qjs-stub-wasi`, or omit that flag and import `wasi:filesystem` (untested).
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
Without `fs.read.data` or `fs.write.data` in plugin metadata, the sandbox has no directory access at all. Keep the folder path from `on-load` if you need it later, because `context` is only passed to `on-load` and `on-unload`.
{% endhint %}

## Persistent data

Entities, players, items, block entities, chunks and worlds hold NBT values under a namespace and a key. They are saved with the object.

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{PersistentDataHolder, Player};

async fn add_kill(player: &Player) {
    let kills = player.get_int("my_plugin", "kills").await.unwrap_or(0);
    player.set_int("my_plugin", "kills", kills + 1).await;
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
A player is reached through its entity.

```python
from wit.imports.lodatium.plugin_v0_2.common import NbtTag_Int, NbtTree

def add_kill(player):
    entity = player.as_entity()
    tree = entity.get_custom_data("my_plugin", "kills")
    kills = tree.tags[tree.root].value if tree else 0
    entity.set_custom_data("my_plugin", "kills", NbtTree(0, [NbtTag_Int(kills + 1)]))
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
A player is reached through its entity.

```js
function addKill(player) {
  const entity = player.asEntity();
  const tree = entity.getCustomData('my_plugin', 'kills');
  const kills = tree ? tree.tags[tree.root].val : 0;
  entity.setCustomData('my_plugin', 'kills', {
    root: 0,
    tags: [{ tag: 'int', val: kills + 1 }],
  });
}
```
{% endtab %}

{% tab title="Lua" icon="lua" %}
A player is reached through its entity. Lua has no file access, so this is where its data lives. This stores a string:

```lua
player:as_entity():set_custom_data("my_plugin", "home", {
    root = 0,
    tags = { { tag = "string-tag", val = "my value" } },
})
```

The [Lua page](../languages/lua.md#store-data) has a save and a load function you can copy.
{% endtab %}
{% endtabs %}


On an item stack these functions are `async`, so `await` them in Rust, Python and JavaScript.

## Notes

- Use your plugin name as the namespace.
- The WIT names are `set-custom-data`, `get-custom-data`, `has-custom-data`, `remove-custom-data`.
- Save your files when something changes. Do not rely only on `on-unload`.

{% content-ref url="../reference/api/entity.md" %}
[entity.md](../reference/api/entity.md)
{% endcontent-ref %}

{% content-ref url="../reference/api/context.md" %}
[context.md](../reference/api/context.md)
{% endcontent-ref %}
