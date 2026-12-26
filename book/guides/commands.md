---
icon: terminal
description: "Add commands with typed arguments and suggestions."
---

# Commands

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

A command is a tree. The root has a name and aliases. Each node is a literal word or a typed argument. Register commands in `on-load`.

This one is `/greet <target> <message>`.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Context, Result, Server, TextComponent,
    command::{
        Arg, ArgumentType, Command, CommandError, CommandNode, CommandSender, ConsumedArgs,
        StringType,
    },
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
};

struct Greet;

impl CommandHandler for Greet {
    async fn handle(
        &self,
        _sender: CommandSender,
        _server: Server,
        args: ConsumedArgs,
    ) -> std::result::Result<i32, CommandError> {
        let (Arg::Players(players), Arg::Simple(message)) =
            (args.get_value("target"), args.get_value("message"))
        else {
            return Err(CommandError::CommandFailed(TextComponent::text(
                "bad arguments",
            )));
        };
        for player in &players {
            player.send_system_message(TextComponent::text(&message), false);
        }
        Ok(players.len() as i32)
    }
}

// call from on_load
async fn register(context: &Context) -> Result<()> {
    context.register_permission(&Permission {
        node: "my_plugin:command.greet".into(),
        description: "Use /greet".into(),
        default: PermissionDefault::Allow,
        children: Vec::new(),
    })?;

    let message = CommandNode::argument("message", &ArgumentType::String(StringType::Greedy))
        .execute(Greet);
    let target = CommandNode::argument("target", &ArgumentType::Players).then(message);
    let command = Command::new(&["greet".to_string()], "Send a message").then(target);

    context
        .register_command(command, "my_plugin:command.greet".to_string())
        .await;
    Ok(())
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from componentize_py_types import Err
from wit.imports.lodatium.plugin_v0_2.command import (
    ArgumentType_Players, ArgumentType_String, Arg_Players, Arg_Simple,
    Command, CommandError_CommandFailed, CommandNode, StringType,
)
from wit.imports.lodatium.plugin_v0_2.permission import Permission, PermissionDefault_Allow
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

GREET = 1

# in on_load
context.register_permission(Permission(
    "my_plugin:command.greet", "Use /greet", PermissionDefault_Allow(), []))
message = CommandNode.argument("message", ArgumentType_String(StringType.GREEDY))
message.execute_with_handler_id(GREET)
target = CommandNode.argument("target", ArgumentType_Players())
target.then(message)
command = Command(["greet"], "Send a message")
command.then(target)
await context.register_command(command, "my_plugin:command.greet")

# in your plugin class
async def handle_command(self, command_id, sender, server, args):
    target = args.get_value("target")
    message = args.get_value("message")
    if not (isinstance(target, Arg_Players) and isinstance(message, Arg_Simple)):
        raise Err(CommandError_CommandFailed(TextComponent.text("bad arguments")))
    for player in target.value:
        player.send_system_message(TextComponent.text(message.value), False)
    return len(target.value)
```

`my_plugin` must be your plugin's name.
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { Command, CommandNode } from 'lodatium:plugin/command@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

const GREET = 1;

// in onLoad(context)
context.registerPermission({
  node: 'my_plugin:command.greet',
  description: 'Use /greet',
  default: { tag: 'allow' },
  children: [],
});
const message = CommandNode.argument('message', { tag: 'string', val: 'greedy' });
message.executeWithHandlerId(GREET);
const target = CommandNode.argument('target', { tag: 'players' });
target.then(message);
const command = new Command(['greet'], 'Send a message');
command.then(target);
await context.registerCommand(command, 'my_plugin:command.greet');

// in handleCommand(commandId, sender, server, args)
export async function handleCommand(commandId, sender, server, args) {
  const target = args.getValue('target');
  const message = args.getValue('message');
  if (target.tag !== 'players' || message.tag !== 'simple') {
    throw { tag: 'command-failed', val: TextComponent.text('bad arguments') };
  }
  for (const player of target.val) {
    player.sendSystemMessage(TextComponent.text(message.val), false);
  }
  return target.val.length;
}
```

`my_plugin` must be your plugin's name.
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
Register the permission node before registering the command, or only the console can run it. Also build leaf nodes first: `then` consumes the child node handle.
{% endhint %}

## Notes

- `then` takes the node away from you. Build the leaves first.
- The permission string without `:` gets your plugin name in front.
- Register the permission node, or only the console can run the command.
- String arguments arrive as `simple`, player lists as `players`, numbers as `num`. A number is a result: the value, or the broken bound. In Rust: `Arg::Num(Ok(Number::Int32(n)))`, with `Number` from `lodatium_plugin_api::command_wit`.
- Argument types include `integer`, `bool`, `block-pos`, `item`, `entities`, `gamemode` and more. See `command.wit`.
- Tab completion: `suggest-with-handler-id` on an argument node, answered by `handle-command-suggestion`. In Rust, implement `CommandSuggestionHandler` and call `.suggest(...)`.
- To test a sender: `sender.is-player`, `sender.as-player`, `sender.has-permission`.

## Other languages

`execute-with-handler-id` is `executeWithHandlerId` in JavaScript and `ExecuteWithHandlerId` in Go. `new Command(['greet'], '...')` in JavaScript, `command.MakeCommand` in Go.

{% content-ref url="../reference/api/command.md" %}
[command.md](../reference/api/command.md)
{% endcontent-ref %}
