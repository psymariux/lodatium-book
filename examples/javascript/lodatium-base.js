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
