---
icon: comments
description: "Let two plugins call each other."
---

# Talking to other plugins

{% hint style="info" %}
The snippets follow the contract. They have not been run on a server yet.
{% endhint %}

A plugin sends bytes to another plugin by name and waits for the answer. The format of the bytes is up to you. It works across languages.

Put the other plugin in `dependencies` if you need it loaded first.

## Example

{% tabs %}
{% tab title="Rust" icon="rust" %}
```rust
use lodatium_plugin_api::{IpcMessage, Plugin, PluginId, ipc};

// send
async fn ping() {
    match ipc::send_ipc_message("other_plugin".to_string(), b"ping".to_vec()).await {
        Ok(Ok(reply)) => tracing::info!("got {} bytes", reply.len()),
        Ok(Err(error)) => tracing::warn!("refused: {error}"),
        Err(()) => tracing::warn!("no such plugin"),
    }
}

// receive: a method of your `impl Plugin`
async fn handle_ipc_message(
    &self,
    sender: PluginId,
    message: IpcMessage,
) -> Result<IpcMessage, String> {
    Ok(message)
}
```
{% endtab %}

{% tab title="Python" icon="python" %}
```python
from componentize_py_types import Err, Ok
from wit.imports.lodatium.plugin_v0_2 import ipc, logging
from wit.imports.lodatium.plugin_v0_2.logging import Level

async def ping():
    try:
        reply = await ipc.send_ipc_message("other_plugin", b"ping")
    except Err:
        logging.log(Level.WARN, "no such plugin")
        return
    if isinstance(reply, Ok):
        logging.log(Level.INFO, f"got {len(reply.value)} bytes")

# in your plugin class
async def handle_ipc_message(self, sender, message):
    return message  # or: raise Err("reason")
```
{% endtab %}

{% tab title="JavaScript" icon="js" %}
```js
import { sendIpcMessage } from 'lodatium:plugin/ipc@0.2.1';
import { log } from 'lodatium:plugin/logging@0.2.1';

// send
async function ping() {
  let reply;
  try {
    reply = await sendIpcMessage(
      'other_plugin',
      Uint8Array.from('ping', (c) => c.charCodeAt(0)),
    );
  } catch {
    log('warn', 'no such plugin');
    return;
  }
  if (reply.tag === 'ok') {
    log('info', `got ${reply.val.length} bytes`);
  } else {
    log('warn', `refused: ${reply.val}`);
  }
}

// receive: export from your plugin
export async function handleIpcMessage(sender, message) {
  return message; // or: throw 'reason';
}
```
{% endtab %}
{% endtabs %}

{% hint style="info" %}
`send-ipc-message` is `async` and waits while the recipient handles the call. Always `await` it.
{% endhint %}

## Notes

- The send fails if the recipient is not loaded, or if it is you.
- The Rust default rejects every message.
- Other languages: `handleIpcMessage` in JavaScript, `HandleIpcMessage` in Go.

{% content-ref url="../reference/api/context.md" %}
[context.md](../reference/api/context.md)
{% endcontent-ref %}
