---
icon: code
description: "Plugins in C++ with wit-bindgen and the WASI SDK."
---

# C++

{% hint style="success" %}
**Tested on Wasmtime 51 (WASI 0.2 + 0.3):** builds to ~331 KB using the C bindings (`wasi-sdk 35`), loads, registers events, and handles broadcast events. Requires a server build that links WASI 0.2 (enabled on this branch).
{% endhint %}

## Install

Same as [C](c.md): `wit-bindgen` 0.64.1 and wasi-sdk 35.

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository.

## Project layout

The files are in [`examples/cpp/`](https://github.com/psymariux/lodatium-book/tree/main/examples/cpp).

```
examples/cpp/
  hello.cpp     your plugin
  defaults.c    empty (weak) versions of every callback
```

## Hello plugin

{% code title="hello.cpp" %}
```cpp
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
```
{% endcode %}

`defaults.c` is the same file as in [C](c.md).

## Build

Compile the C files with `clang` and your C++ with `clang++`.

```sh
wit-bindgen c <wit> --world plugin --out-dir .
clang --target=wasm32-wasip2 -Os -c defaults.c plugin.c
clang++ --target=wasm32-wasip2 -Os -std=c++20 -fno-exceptions -c hello.cpp
clang++ --target=wasm32-wasip2 -mexec-model=reactor hello.o defaults.o plugin.o plugin_component_type.o -o hello_cpp.wasm
```

Do not use `wasm32-wasip3` with wasi-sdk 35. The file is about 331 KB.

## Install in the server

Copy `hello_cpp.wasm` to `plugins/`.

## Common errors

- Undefined `exports_plugin_...` symbols: your definitions need `extern "C"`.
- Exceptions: the build uses `-fno-exceptions`.

## Idioms

- Keep your own code in a namespace and the exports in one `extern "C"` block.
- A borrowed string view (`view` above) is for arguments. A copy (`copy`) is for returned values.
- The handle rules are the same as in [C](c.md#idioms).
