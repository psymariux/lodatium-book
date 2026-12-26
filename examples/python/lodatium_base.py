"""Defaults for the callbacks a plugin does not use. Subclass `Plugin` and override what you need."""
from wit import WorldExports
from wit.exports.lodatium import plugin_v0_2 as exports
from wit.exports.lodatium.plugin_v0_2.gametest_callbacks import guest as _gametest
from wit.imports.lodatium.plugin_v0_2.command import CommandSuggestions


class Plugin(WorldExports):
    def init_plugin(self): pass
    async def on_load(self, context): pass
    async def on_unload(self, context): pass
    async def handle_event(self, event_id, server, event): pass
    async def handle_command(self, command_id, sender, server, args): return 0
    async def handle_command_suggestion(self, handler_id, sender, server, request):
        return CommandSuggestions(request.start, 0, [])
    async def handle_task(self, handler_id, server): pass
    async def handle_ipc_message(self, sender, message): return b""
    async def handle_ai_goal_can_start(self, goal_id, server, entity): return False
    async def handle_ai_goal_should_continue(self, goal_id, server, entity): return False
    async def handle_ai_goal_start(self, goal_id, server, entity): pass
    async def handle_ai_goal_tick(self, goal_id, server, entity): pass
    async def handle_ai_goal_stop(self, goal_id, server, entity): pass
    async def handle_generate_phase(self, generator_id, phase, chunk): pass


@_gametest
class _Gametests(exports.GametestCallbacks):
    def invoke_void(self, callback): pass
    def invoke_test(self, callback, test): pass
    async def invoke_async_test(self, callback, test): pass
    def invoke_block_predicate(self, callback, permutation): return False
    def invoke_entity_predicate(self, callback, entity): return False
