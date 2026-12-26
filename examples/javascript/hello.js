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
