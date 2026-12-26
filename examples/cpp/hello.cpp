#include "plugin.h"
#include <string>

namespace {
constexpr uint32_t JOIN = 1, BROADCAST = 2, HELLO = 1;

// Borrowed view for arguments: the string must outlive the call.
plugin_string_t view(const std::string &s) {
    return {reinterpret_cast<uint8_t *>(const_cast<char *>(s.data())), s.size()};
}

// Owned copy for returned values: the bindings free it.
plugin_string_t copy(const std::string &s) {
    plugin_string_t out;
    plugin_string_dup_n(&out, s.data(), s.size());
    return out;
}

void info(const std::string &message) {
    auto text = view(message);
    lodatium_plugin_logging_log(LODATIUM_PLUGIN_LOGGING_LEVEL_INFO, &text);
}

lodatium_plugin_text_own_text_component_t text(const std::string &message) {
    auto plain = view(message);
    return lodatium_plugin_text_static_text_component_text(&plain);
}
} // namespace

extern "C" {
void exports_lodatium_plugin_metadata_get_metadata(exports_lodatium_plugin_metadata_plugin_metadata_t *ret) {
    *ret = {};
    ret->name = copy("hello-cpp");
    ret->version = copy("0.1.0");
    ret->description = copy("C++ example");
}

plugin_callback_code_t exports_plugin_on_load(plugin_own_context_t context) {
    auto ctx = lodatium_plugin_context_borrow_context(context);
    lodatium_plugin_context_method_context_register_event(ctx, JOIN, LODATIUM_PLUGIN_EVENT_EVENT_TYPE_PLAYER_JOIN, LODATIUM_PLUGIN_EVENT_EVENT_PRIORITY_NORMAL, true);
    lodatium_plugin_context_method_context_register_event(ctx, BROADCAST, LODATIUM_PLUGIN_EVENT_EVENT_TYPE_SERVER_BROADCAST, LODATIUM_PLUGIN_EVENT_EVENT_PRIORITY_NORMAL, true);
    lodatium_plugin_context_context_drop_own(context);
    info("hello-cpp loaded");
    exports_plugin_on_load_return({});
    return PLUGIN_CALLBACK_CODE_EXIT;
}

plugin_callback_code_t exports_plugin_handle_event(uint32_t id, plugin_own_server_instance_t server, plugin_borrow_event_t event) {
    if (id == JOIN) {
        lodatium_plugin_event_player_join_event_t data;
        if (lodatium_plugin_event_method_event_get_player_join(event, &data)) {
            lodatium_plugin_player_method_player_send_system_message(lodatium_plugin_player_borrow_player(data.player), text("Hello from C++!"), false);
            lodatium_plugin_event_method_event_set_player_join(event, &data);
        }
    } else if (id == BROADCAST) {
        info("hello-cpp saw a broadcast");
    }
    lodatium_plugin_server_server_drop_own(server);
    lodatium_plugin_event_event_drop_borrow(event);
    exports_plugin_handle_event_return();
    return PLUGIN_CALLBACK_CODE_EXIT;
}
}
