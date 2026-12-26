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
