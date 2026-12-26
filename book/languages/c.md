---
icon: c
description: "Tiny plugins in C with wit-bindgen and the WASI SDK."
---

# C

{% hint style="success" %}
**Tested on the server:** the example loads and receives events (it does not register a command).
{% endhint %}

## Install

- `wit-bindgen` 0.64.1.
- wasi-sdk 35. `clang` below is the one inside it.

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository.

## Project layout

The files are in [`examples/c/`](https://github.com/psymariux/lodatium-book/tree/main/examples/c).

```
examples/c/
  hello.c       your plugin
  defaults.c    empty (weak) versions of every callback
```

The generator adds `plugin.h`, `plugin.c` and `plugin_component_type.o`.

## Hello plugin

{% code title="hello.c" %}
```c
#include "plugin.h"

enum { JOIN = 1, BROADCAST = 2 };

static void info(const char *message) {
    plugin_string_t text;
    plugin_string_set(&text, message);
    lodatium_plugin_logging_log(LODATIUM_PLUGIN_LOGGING_LEVEL_INFO, &text);
}

void exports_lodatium_plugin_metadata_get_metadata(exports_lodatium_plugin_metadata_plugin_metadata_t *ret) {
    *ret = (exports_lodatium_plugin_metadata_plugin_metadata_t){0};
    plugin_string_dup(&ret->name, "hello-c");
    plugin_string_dup(&ret->version, "0.1.0");
    plugin_string_dup(&ret->description, "C example");
}

plugin_callback_code_t exports_plugin_on_load(plugin_own_context_t context) {
    lodatium_plugin_context_borrow_context_t ctx = lodatium_plugin_context_borrow_context(context);
    lodatium_plugin_context_method_context_register_event(ctx, JOIN, LODATIUM_PLUGIN_EVENT_EVENT_TYPE_PLAYER_JOIN, LODATIUM_PLUGIN_EVENT_EVENT_PRIORITY_NORMAL, true);
    lodatium_plugin_context_method_context_register_event(ctx, BROADCAST, LODATIUM_PLUGIN_EVENT_EVENT_TYPE_SERVER_BROADCAST, LODATIUM_PLUGIN_EVENT_EVENT_PRIORITY_NORMAL, true);
    lodatium_plugin_context_context_drop_own(context);
    info("hello-c loaded");
    exports_plugin_on_load_return((lodatium_plugin_enchantments_result_void_string_t){0});
    return PLUGIN_CALLBACK_CODE_EXIT;
}

plugin_callback_code_t exports_plugin_handle_event(uint32_t id, plugin_own_server_instance_t server, plugin_borrow_event_t event) {
    if (id == JOIN) {
        lodatium_plugin_event_player_join_event_t data;
        if (lodatium_plugin_event_method_event_get_player_join(event, &data)) {
            plugin_string_t text;
            plugin_string_set(&text, "Hello from C!");
            lodatium_plugin_player_method_player_send_system_message(
                lodatium_plugin_player_borrow_player(data.player),
                lodatium_plugin_text_static_text_component_text(&text), false);
            lodatium_plugin_event_method_event_set_player_join(event, &data);
        }
    } else if (id == BROADCAST) {
        info("hello-c saw a broadcast");
    }
    lodatium_plugin_server_server_drop_own(server);
    lodatium_plugin_event_event_drop_borrow(event);
    exports_plugin_handle_event_return();
    return PLUGIN_CALLBACK_CODE_EXIT;
}
```
{% endcode %}

{% code title="defaults.c" %}
```c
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
```
{% endcode %}

## Build

```sh
wit-bindgen c <wit> --world plugin --out-dir .
clang --target=wasm32-wasip2 -Os -mexec-model=reactor hello.c defaults.c plugin.c plugin_component_type.o -o hello_c.wasm
```

Do not use `wasm32-wasip3` with wasi-sdk 35. It needs the cooperative threads feature, which the server does not enable.

The file is about 85 KB.

## Install in the server

Copy `hello_c.wasm` to `plugins/`.

## Common errors

- The component fails to load after a `wasm32-wasip3` build: use `wasm32-wasip2`.
- A trap or a leak around handles: see the rules below.

## Idioms

- Imports are `lodatium_plugin_<interface>_...`. Exports are `exports_plugin_...`.
- An async export has a second function, `..._callback`. It returns `PLUGIN_CALLBACK_CODE_EXIT` when the work is done. `defaults.c` provides the ones you do not write.
- An async export reports its result with `..._return(...)`, not with `return`.
- Drop what you own (`..._drop_own`) and the borrowed event (`..._event_drop_borrow`), as `handle_event` does above.
- `plugin_string_set` points at your memory. `plugin_string_dup` copies. Use `dup` for values you return.
- Calling an `async` import needs the async subtask handling of the C bindings. This book has no tested example of it.
