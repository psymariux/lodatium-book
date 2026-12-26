---
icon: scroll
description: "Add crafting recipes and your own enchantments."
---

# Recipes and enchantments

{% hint style="info" %}
The Rust registration code follows `examples/sdk_helpers.rs`. The snippets have not been compiled or run on a server yet.
{% endhint %}

Register in `on-load`.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Context, ItemStack, ItemStackExt, Result, TextComponent,
    enchantment::EnchantmentBuilder,
    recipe::ShapedRecipeBuilder,
};

async fn register(context: &Context) -> Result<()> {
    ShapedRecipeBuilder::new("my_plugin:diamond", ItemStack::of("diamond", 1))
        .pattern(["CC", "CC"])
        .key('C', "minecraft:coal")
        .register_to_context(context)
        .await
        .map_err(|error| error.to_string())?;

    EnchantmentBuilder::new("my_plugin:example", TextComponent::text("Example"))
        .max_level(3)
        .register_to_context(context)
        .await
        .map_err(|error| error.to_string())
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2.enchantments import AttributeModifierSlot, CustomEnchantment
from wit.imports.lodatium.plugin_v0_2.item_stack import ItemStack
from wit.imports.lodatium.plugin_v0_2.recipe import Ingredient_Item, ShapedRecipe
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

async def register(context):
    server = context.get_server()

    await server.get_recipe_manager().register_shaped("my_plugin:diamond", ShapedRecipe(
        pattern=["CC", "CC"],
        key=[("C", Ingredient_Item("minecraft:coal"))],
        output=ItemStack("minecraft:diamond", 1),
        group=None,
        category=None,
        show_notification=None,
    ))

    await server.get_enchantment_manager().register_enchantment(CustomEnchantment(
        id="my_plugin:example",
        description=TextComponent.text("Example"),
        max_level=3,
        anvil_cost=1,
        supported_items="#minecraft:enchantable/weapon",
        weight=5,
        slots=[AttributeModifierSlot.MAIN_HAND],
        exclusive_set=[],
    ))
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { ItemStack } from 'lodatium:plugin/item-stack@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

async function register(context) {
  const server = context.getServer();

  await server.getRecipeManager().registerShaped('my_plugin:diamond', {
    pattern: ['CC', 'CC'],
    key: [['C', { tag: 'item', val: 'minecraft:coal' }]],
    output: new ItemStack('minecraft:diamond', 1),
    group: undefined,
    category: undefined,
    showNotification: undefined,
  });

  await server.getEnchantmentManager().registerEnchantment({
    id: 'my_plugin:example',
    description: TextComponent.text('Example'),
    maxLevel: 3,
    anvilCost: 1,
    supportedItems: '#minecraft:enchantable/weapon',
    weight: 5,
    slots: ['main-hand'],
    exclusiveSet: [],
  });
}
```
{% endtab %}
{% endtabs %}

{% hint style="info" %}
`register-enchantment` only registers the enchantment metadata. Put gameplay effects in your event handlers.
{% endhint %}

## Notes

- Ingredients are one item, one tag or a list of items.
- Also: `register-shapeless` and `register-cooking` (smelting, blasting, smoking, campfire).
- Put a custom enchantment on an item with `add-custom-enchantment(id, level)`. What it does in play is up to your event handlers.
- A recipe can also come from a [datapack](../datapacks.md).

{% content-ref url="../reference/api/registries.md" %}
[registries.md](../reference/api/registries.md)
{% endcontent-ref %}
