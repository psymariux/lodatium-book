// Empty versions of every callback the contract requires. Define the ones you need in your own file.
#include "plugin.h"
#define DEFAULT __attribute__((weak))
#define DONE(name) DEFAULT plugin_callback_code_t name##_callback(plugin_event_t *event) { (void)event; return PLUGIN_CALLBACK_CODE_EXIT; }
#define ASYNC(name, args, reply) DEFAULT plugin_callback_code_t name args { reply; return PLUGIN_CALLBACK_CODE_EXIT; } DONE(name)
typedef plugin_own_server_instance_t server_t;
typedef plugin_own_entity_t entity_t;

DEFAULT void exports_plugin_init_plugin(void) {}
DONE(exports_plugin_on_load)
ASYNC(exports_plugin_on_unload, (plugin_own_context_t c), (void)c; exports_plugin_on_unload_return((lodatium_plugin_enchantments_result_void_string_t){0}))
ASYNC(exports_plugin_handle_event, (uint32_t id, server_t s, plugin_borrow_event_t e), (void)id; (void)s; lodatium_plugin_event_event_drop_borrow(e); exports_plugin_handle_event_return())
ASYNC(exports_plugin_handle_command, (uint32_t id, plugin_own_command_sender_t c, server_t s, plugin_own_consumed_args_t a), (void)id; (void)c; (void)s; (void)a; exports_plugin_handle_command_return((plugin_result_s32_command_error_t){0}))
ASYNC(exports_plugin_handle_command_suggestion, (uint32_t id, plugin_own_command_sender_t c, server_t s, plugin_suggestion_request_t *r), (void)id; (void)c; (void)s; (void)r; exports_plugin_handle_command_suggestion_return((plugin_command_suggestions_t){0}))
ASYNC(exports_plugin_handle_task, (uint32_t id, server_t s), (void)id; (void)s; exports_plugin_handle_task_return())
ASYNC(exports_plugin_handle_ipc_message, (plugin_plugin_id_t *p, plugin_ipc_message_t *m), (void)p; (void)m; exports_plugin_handle_ipc_message_return((plugin_result_ipc_message_string_t){0}))
ASYNC(exports_plugin_handle_ai_goal_can_start, (uint32_t id, server_t s, entity_t e), (void)id; (void)s; (void)e; exports_plugin_handle_ai_goal_can_start_return(false))
ASYNC(exports_plugin_handle_ai_goal_should_continue, (uint32_t id, server_t s, entity_t e), (void)id; (void)s; (void)e; exports_plugin_handle_ai_goal_should_continue_return(false))
ASYNC(exports_plugin_handle_ai_goal_start, (uint32_t id, server_t s, entity_t e), (void)id; (void)s; (void)e; exports_plugin_handle_ai_goal_start_return())
ASYNC(exports_plugin_handle_ai_goal_tick, (uint32_t id, server_t s, entity_t e), (void)id; (void)s; (void)e; exports_plugin_handle_ai_goal_tick_return())
ASYNC(exports_plugin_handle_ai_goal_stop, (uint32_t id, server_t s, entity_t e), (void)id; (void)s; (void)e; exports_plugin_handle_ai_goal_stop_return())
ASYNC(exports_plugin_handle_generate_phase, (uint32_t id, plugin_generation_phase_t p, plugin_own_chunk_buffer_t c), (void)id; (void)p; (void)c; exports_plugin_handle_generate_phase_return())

#define GAMETEST(name) exports_lodatium_plugin_gametest_callbacks_##name
DEFAULT void GAMETEST(invoke_void)(GAMETEST(void_callback_id_t) *c) { (void)c; }
DEFAULT void GAMETEST(invoke_test)(GAMETEST(test_callback_id_t) *c, GAMETEST(own_test_t) t) { (void)c; (void)t; }
ASYNC(GAMETEST(invoke_async_test), (GAMETEST(async_test_callback_id_t) *c, GAMETEST(own_test_t) t), (void)c; (void)t; GAMETEST(invoke_async_test_return)())
DEFAULT bool GAMETEST(invoke_block_predicate)(GAMETEST(block_predicate_callback_id_t) *c, GAMETEST(block_permutation_t) *p) { (void)c; (void)p; return false; }
DEFAULT bool GAMETEST(invoke_entity_predicate)(GAMETEST(entity_predicate_callback_id_t) *c, GAMETEST(borrow_entity_t) e) { (void)c; (void)e; return false; }
