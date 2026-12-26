---
icon: screwdriver-wrench
description: "Error messages, what causes them and how to fix them."
---

# Troubleshooting

{% hint style="info" %}
Start with the server console and `/plugin list`. Every failed plugin logs either `Failed to load plugin from ...` or `Failed to initialize plugin ...` with the exact cause.
{% endhint %}

## Loading errors

| Message | Cause and fix |
| :-- | :-- |
| `Could not identify the plugin API version (does not export lodatium:plugin/metadata?)` | The file is not a Lodatium component, or the metadata export is missing. |
| `Plugin is built against an unsupported version of the API: ...` | The server needs `0.2.x`. Generate bindings from its `wit` folder and rebuild. |
| `Plugin was built against a different iteration of the API: ...` | The contract changed. Regenerate and rebuild against this server. |
| `Failed to load plugin as component: ...` | Not a valid component. A plain core `.wasm` module does not work. |
| `Failed to instantiate plugin: ...` | The component needs something the server does not provide. With C, check that you built for `wasm32-wasip2`. |
| ``Calling `init_plugin` failed: ...`` | The plugin trapped in `init-plugin`. |
| ``Calling `get_metadata` failed: ...`` | `get-metadata` trapped or called the server. |
| `Invalid plugin name ...` | Use ASCII letters, digits, `_` and `-`, at most 64. |
| `Failed to read plugin file: ...` | Check the path and the file permissions. |
| `Failed to create cache data for plugin: ...`, `Failed to write cache file for plugin: ...` | Check `plugins/cache` and the disk space. |

## Skipped plugins

| Message | Cause and fix |
| :-- | :-- |
| `... is unsigned or invalid and allow_unsigned is disabled in configuration, skipping.` | Set `allow_unsigned`, or sign the plugin. |
| `Permission denied for plugin "...", skipping loading.` | You refused its permissions, or there was no console to ask. |
| `No interactive console to confirm permissions for plugin "..."` | Add them to `allowed_permissions` in `[plugins.overrides."<name>"]`. |
| `Plugin "..." is disabled in configuration, skipping.` | `enabled = false` in its override. |
| `Skipping plugin ...: another file declares the name "..."` | Two files have the same plugin name. Delete one. |
| `dependency ... is not active` | A plugin in `dependencies` is missing or failed. |

## Errors while running

| Symptom | Cause and fix |
| :-- | :-- |
| `Initialization failed: ...` | `on-load` returned an error or panicked. |
| `Permission ... must use the plugin's namespace (...)` | The node must start with your plugin name and `:`. |
| `Wasm event dispatch failed` | Your handler trapped. The log line has the error. |
| Your command only works in the console | The permission node is not registered. See [Permissions](guides/permissions.md). |
| A change to an event has no effect | Call the setter, and register as blocking. |
| A handler is never called | Check the event type and the handler id. The [event list](reference/events/README.md) says which ones the server does not fire yet. |
| No files in the plugin folder | Add `fs.read.data` or `fs.write.data` to the metadata. |
