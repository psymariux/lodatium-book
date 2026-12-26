---
icon: box-open
description: "Build menus, react to clicks and hand out items."
---

# Inventories, GUIs and items

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

An item is an `item-stack` resource: a registry key and a count. A GUI is a `gui` resource: a screen type and a title.

## Open a menu and give an item

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Enchantment, ItemStack, Player, Screen, TextComponent, gui::Gui,
};

async fn open_shop(player: &Player) {
    let gui = Gui::new(Screen::Generic9x3, TextComponent::text("Shop"));
    gui.set_allow_grab_items(false).await;
    gui.set_allow_put_items(false).await;
    gui.set_item(13, ItemStack::new("minecraft:diamond", 1)).await;
    player.open_gui(gui).await;
}

async fn give_sword(player: &Player) {
    let sword = ItemStack::new("minecraft:diamond_sword", 1);
    sword
        .set_custom_name(Some(TextComponent::text("Excalibur")))
        .await;
    sword.add_enchantment(Enchantment::Sharpness, 5).await;
    player.get_inventory().give_item(sword, true).await;
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.enchantments import Enchantment
from wit.imports.lodatium.plugin_v0_2.gui import Gui
from wit.imports.lodatium.plugin_v0_2.item_stack import ItemStack
from wit.imports.lodatium.plugin_v0_2.screens import Screen
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

async def open_shop(player):
    gui = Gui(Screen.GENERIC_9X3, TextComponent.text("Shop"))
    await gui.set_allow_grab_items(False)
    await gui.set_allow_put_items(False)
    await gui.set_item(13, ItemStack("minecraft:diamond", 1))
    await player.open_gui(gui)

async def give_sword(player):
    sword = ItemStack("minecraft:diamond_sword", 1)
    await sword.set_custom_name(TextComponent.text("Excalibur"))
    await sword.add_enchantment(Enchantment.SHARPNESS, 5)
    await player.get_inventory().give_item(sword, True)
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { Gui } from 'lodatium:plugin/gui@0.2.1';
import { ItemStack } from 'lodatium:plugin/item-stack@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

async function openShop(player) {
  const gui = new Gui('generic-9x3', TextComponent.text('Shop'));
  await gui.setAllowGrabItems(false);
  await gui.setAllowPutItems(false);
  await gui.setItem(13, new ItemStack('minecraft:diamond', 1));
  await player.openGui(gui);
}

async function giveSword(player) {
  const sword = new ItemStack('minecraft:diamond_sword', 1);
  await sword.setCustomName(TextComponent.text('Excalibur'));
  await sword.addEnchantment('sharpness', 5);
  await player.getInventory().giveItem(sword, true);
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
`open-gui` takes ownership of the `Gui` handle. Set its items and flags before opening it, or grab `gui.get-inventory` first.
{% endhint %}


## React to clicks

Listen to `inventory-click`. Fields: `player`, `window-type`, `click-type`, `slot`, `raw-slot`, `clicked-item`, `cursor`, `hotbar-button`, `cancelled`.

The event has no GUI handle. Use `window-type`, the clicked item or your own list of players with an open menu.

## Notes

- `open-gui` takes the GUI. Change the items before you open it, or keep the inventory from `gui.get-inventory`.
- `give-item(item, drop-leftover)` returns what did not fit.
- Player inventory: `get-main-hand`, `set-helmet`, `set-off-hand`, `clear-all` and more. `as-inventory` gives the slots.
- Inventory: `get-item`, `set-item`, `add-item`, `count-item`, `first-empty`, `clear`.
- Items also have lore, damage, attribute modifiers, data components and [custom data](storage.md).
- Rust has `ItemStack::of("diamond", 1)` through `ItemStackExt`.

{% content-ref url="../reference/api/inventory.md" %}
[inventory.md](../reference/api/inventory.md)
{% endcontent-ref %}

{% content-ref url="../reference/api/item-stack.md" %}
[item-stack.md](../reference/api/item-stack.md)
{% endcontent-ref %}
