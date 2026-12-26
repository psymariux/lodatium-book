---
icon: stopwatch
description: "Run something later, or again and again."
---

# Scheduler

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

Times are in game ticks. 20 ticks are one second at the normal tick rate.

| Function | Does |
| :-- | :-- |
| `schedule-delayed-task(handler-id, delay)` | Runs once. |
| `schedule-repeating-task(handler-id, delay, period)` | Runs after `delay`, then every `period`. |
| `cancel-task(task-id)` | Stops future runs. |

Both scheduling functions return a task id.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{
    Server, TextComponent,
    scheduler::{cancel_task, schedule_delayed_task, schedule_repeating_task},
};

fn start() {
    let task = schedule_repeating_task(20, 20 * 60, |server: Server| async move {
        server
            .broadcast_message(
                TextComponent::text("Another minute"),
                TextComponent::text("Server"),
            )
            .await;
    });

    schedule_delayed_task(20 * 300, move |_server| async move {
        cancel_task(task);
    });
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from wit.imports.lodatium.plugin_v0_2 import scheduler
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

EVERY_MINUTE = 1

# in on_load
self.task = scheduler.schedule_repeating_task(EVERY_MINUTE, 20, 20 * 60)

# in your plugin class
async def handle_task(self, handler_id, server):
    if handler_id == EVERY_MINUTE:
        await server.broadcast_message(
            TextComponent.text("Another minute"), TextComponent.text("Server"))
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { scheduleRepeatingTask } from 'lodatium:plugin/scheduler@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';

const EVERY_MINUTE = 1;
let taskId;

// in onLoad(context)
taskId = scheduleRepeatingTask(EVERY_MINUTE, 20n, 20n * 60n);

// in handleTask(handlerId, server)
export async function handleTask(handlerId, server) {
  if (handlerId === EVERY_MINUTE) {
    await server.broadcastMessage(
      TextComponent.text('Another minute'),
      TextComponent.text('Server'),
    );
  }
}
```
{% endtab %}
{% endtabs %}

{% hint style="warning" %}
`cancel-task` stops future runs only; a run that has already started keeps going, and a slow `await` can overlap with the next tick of a repeating task.
{% endhint %}

## Notes

- A run of a repeating task can start while the earlier one is still waiting on an `await`.
- `cancel-task` does not stop a run that has started.
- There is no separate "async task". Every task callback may `await`.
- In JavaScript the functions are `scheduleRepeatingTask`, `scheduleDelayedTask` and `cancelTask` from `lodatium:plugin/scheduler@0.2.1`. Tick counts are `u64`, so pass `BigInt` values like `20n`.

{% content-ref url="../reference/api/context.md" %}
[context.md](../reference/api/context.md)
{% endcontent-ref %}
