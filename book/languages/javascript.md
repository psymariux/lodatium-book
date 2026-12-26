---
icon: js
description: "Write plugins in JavaScript with jco."
---

# JavaScript

{% hint style="success" %}
**Tested on the server:** the example loads, receives events and answers a command.
{% endhint %}

## Install

In your project folder:

```sh
npm install @bytecodealliance/jco@1.44.0 @bytecodealliance/componentize-js
```

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository.

## Project layout

The files are in [`examples/javascript/`](https://github.com/psymariux/lodatium-book/tree/main/examples/javascript).

```
examples/javascript/
  lodatium-base.js    empty versions of the callbacks
  hello.js            your plugin
```

## Hello plugin

{% code title="hello.js" %}
```js
import { log } from 'lodatium:plugin/logging@0.2.1';
import { TextComponent } from 'lodatium:plugin/text@0.2.1';
import { Command } from 'lodatium:plugin/command@0.2.1';
export * from './lodatium-base.js';

const JOIN = 1, BROADCAST = 2, HELLO = 1;
const PERMISSION = 'hello-js:command.hello';

export const metadata = {
  getMetadata: () => ({
    name: 'hello-js', version: '0.1.0', authors: ['Lodatium'],
    description: 'JavaScript example', dependencies: [], permissions: [],
  }),
};

export async function onLoad(context) {
  context.registerEvent(JOIN, 'player-join', 'normal', true);
  context.registerEvent(BROADCAST, 'server-broadcast', 'normal', true);
  context.registerPermission({
    node: PERMISSION, description: 'Use /hello', default: { tag: 'allow' }, children: [],
  });
  const command = new Command(['hello'], 'Says hello from JavaScript');
  command.executeWithHandlerId(HELLO);
  await context.registerCommand(command, PERMISSION);
  log('info', 'hello-js loaded');
}

export async function handleEvent(eventId, server, event) {
  if (eventId === JOIN) {
    const data = event.getPlayerJoin();
    data.player.sendSystemMessage(TextComponent.text('Hello from JavaScript!'), false);
    event.setPlayerJoin(data);
  } else if (eventId === BROADCAST) {
    log('info', 'hello-js saw a broadcast');
  }
}

export async function handleCommand(commandId, sender, server, args) {
  sender.sendMessage(TextComponent.text('Hello from JavaScript!'));
  return 1;
}
```
{% endcode %}

{% code title="lodatium-base.js" %}
```js
// Defaults for the callbacks a plugin does not use. Re-export them and define only what you need.
export function initPlugin() {}
export async function onUnload(context) {}
export async function handleCommand(commandId, sender, server, args) { return 0; }
export async function handleCommandSuggestion(handlerId, sender, server, request) {
  return { start: request.start, length: 0, values: [] };
}
export async function handleTask(handlerId, server) {}
export async function handleIpcMessage(sender, message) { return new Uint8Array(); }
export async function handleAiGoalCanStart(goalId, server, entity) { return false; }
export async function handleAiGoalShouldContinue(goalId, server, entity) { return false; }
export async function handleAiGoalStart(goalId, server, entity) {}
export async function handleAiGoalTick(goalId, server, entity) {}
export async function handleAiGoalStop(goalId, server, entity) {}
export async function handleGeneratePhase(generatorId, phase, chunk) {}
export const gametestCallbacks = {
  invokeVoid(callback) {},
  invokeTest(callback, test) {},
  async invokeAsyncTest(callback, test) {},
  invokeBlockPredicate(callback, permutation) { return false; },
  invokeEntityPredicate(callback, entity) { return false; },
};
```
{% endcode %}

What you define in `hello.js` replaces the same name from `export * from`.

The server checks the command's permission node. An unregistered node is refused for players, so the example registers it and allows everyone. See [Permissions](../guides/permissions.md).

## Build

```sh
npx jco componentize hello.js --backend qjs --backend-qjs-stub-wasi --bundle -w <wit> -n plugin -o hello_js.wasm
```

You will see "unresolved import" notes for `lodatium:plugin/...`. They are expected: the server provides those modules.

Keep `--backend qjs`. The default backend has no async imports.

The file is about 4.1 MB.

## Install in the server

Copy `hello_js.wasm` to `plugins/`.

## Common errors

- Async imports fail to build: you left out `--backend qjs`.
- `Calling get_metadata failed`: `getMetadata` must not call the server.
- A setter throws: the handler was registered as non-blocking.

## Idioms

- Imports are named `lodatium:plugin/<interface>@0.2.1`.
- Functions and fields are `camelCase`. Resources are classes: `new Command(['hello'], '...')`.
- Enum values are the WIT names as strings: `'player-join'`, `'normal'`, `'info'`.
- `await` functions that are `async` in the contract.
- A variant is an object with `tag` and `val` (command arguments from JavaScript have not been tested on a live server yet).

## TypeScript

{% hint style="success" %}
**Tested on the server:** `jco componentize hello.ts` compiles TypeScript directly to a ~4.1 MB `.wasm` component with no separate `tsc` step. The test plugin loads, receives events, and answers `/hello`.
{% endhint %}

Pass your `.ts` entry file directly to the same `jco componentize` command:

```sh
npx jco componentize hello.ts --backend qjs --backend-qjs-stub-wasi --bundle -w <wit> -n plugin -o hello_ts.wasm
```
