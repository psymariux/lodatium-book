---
icon: key
description: "Decide who may use what."
---

# Permissions

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

These are player permissions. Sandbox permissions for the plugin itself are in [Getting started](../getting-started.md#permissions-of-a-plugin).

A node is `plugin_name:some.node`. You can only register nodes under your own name.

Defaults: `deny`, `allow`, or `op(level)` with level `zero` to `four`.

**A node that is not registered is false for players.** The console has every permission.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Context, Player, Result,
    permission::{Permission, PermissionDefault, PermissionLevel},
};

fn register(context: &Context) -> Result<()> {
    context.register_permission(&Permission {
        node: "my_plugin:admin".into(),
        description: "Admin features".into(),
        default: PermissionDefault::Op(PermissionLevel::Two),
        children: Vec::new(),
    })
}

async fn check(player: &Player) -> bool {
    player.has_permission("my_plugin:admin".to_string()).await
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.permission import (
    Permission, PermissionDefault_Op, PermissionLevel,
)

# in on_load
context.register_permission(Permission(
    "my_plugin:admin", "Admin features", PermissionDefault_Op(PermissionLevel.TWO), []))

async def check(player):
    return await player.has_permission("my_plugin:admin")
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
// in onLoad(context)
context.registerPermission({
  node: 'my_plugin:admin',
  description: 'Admin features',
  default: { tag: 'op', val: 'two' },
  children: [],
});

async function check(player) {
  return await player.hasPermission('my_plugin:admin');
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
An unregistered permission node evaluates to `false` for all players. Register every node in `on-load` before checking it.
{% endhint %}

## Notes

- `player.set-permission(node, value)` and `unset-permission(node)` change one player.
- `children` grants or removes other nodes with this one.
- A listener on `player-permission-check` can change the result of a check.
- Operators: `server.get-op-manager`.
- Other languages: `registerPermission`, `hasPermission` in JavaScript; `RegisterPermission`, `HasPermission` in Go.

{% content-ref url="../reference/api/player.md" %}
[player.md](../reference/api/player.md)
{% endcontent-ref %}
