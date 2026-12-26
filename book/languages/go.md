---
icon: golang
description: "Write plugins in Go with componentize-go."
---

# Go

{% hint style="success" %}
**Tested on Wasmtime 51 (WASI 0.2 + 0.3):** builds to ~2.7 MB (`componentize-go 0.5.4`), loads, registers events and commands, handles broadcast events, and answers `/hello`. Requires a server build that links WASI 0.2 (enabled on this branch).
{% endhint %}

## Install

- Go.
- `componentize-go` 0.5.4. It downloads a patched Go by itself for async support.
- `wit-bindgen` 0.64.1.
- `perl`, used by the fix script below.

`<wit>` below is the folder `crates/lodatium-plugin-wit/v0.2` of the Lodatium repository.

## Project layout

Copy [`examples/go/`](https://github.com/psymariux/lodatium-book/tree/main/examples/go). These files are yours:

```
export_wit_world/hello.go         your plugin
export_wit_world/defaults.go      empty versions of unused callbacks
export_lodatium_plugin_metadata/metadata.go
export_lodatium_plugin_gametest_callbacks/callbacks.go
fix-go-bindings.sh
```

The bindings generator adds `go.mod`, `wit_exports.go`, `wit_world/` and one `lodatium_plugin_*` folder per interface.

## Hello plugin

{% code title="export_wit_world/hello.go" %}
```go
package export_wit_world

import (
	types "go.bytecodealliance.org/pkg/wit/types"
	command "wit_component/lodatium_plugin_command"
	context "wit_component/lodatium_plugin_context"
	event "wit_component/lodatium_plugin_event"
	logging "wit_component/lodatium_plugin_logging"
	permission "wit_component/lodatium_plugin_permission"
	server "wit_component/lodatium_plugin_server"
	text "wit_component/lodatium_plugin_text"
)

const (
	join = iota + 1
	broadcast
)

const hello = 1

const helloPermission = "hello-go:command.hello"

func OnLoad(ctx *context.Context) types.Result[types.Unit, string] {
	ctx.RegisterEvent(join, event.EventType_PlayerJoin, event.EventPriority_Normal, true)
	ctx.RegisterEvent(broadcast, event.EventType_ServerBroadcast, event.EventPriority_Normal, true)
	ctx.RegisterPermission(permission.Permission{
		Node: helloPermission, Description: "Use /hello", Default: permission.MakePermissionDefaultAllow(),
	})
	cmd := command.MakeCommand([]string{"hello"}, "Says hello from Go")
	cmd.ExecuteWithHandlerId(hello)
	ctx.RegisterCommand(cmd, helloPermission)
	logging.Log(logging.Level_Info, "hello-go loaded")
	return types.Ok[types.Unit, string](types.Unit{})
}

func OnUnload(ctx *context.Context) types.Result[types.Unit, string] {
	return types.Ok[types.Unit, string](types.Unit{})
}

func HandleEvent(id uint32, srv *server.Server, ev *event.Event) {
	defer ev.Drop()
	switch id {
	case join:
		if result := ev.GetPlayerJoin(); result.IsOk() {
			data := result.Ok()
			data.Player.SendSystemMessage(text.TextComponentText("Hello from Go!"), false)
			ev.SetPlayerJoin(data)
		}
	case broadcast:
		logging.Log(logging.Level_Info, "hello-go saw a broadcast")
	}
}

func HandleCommand(id uint32, sender *command.CommandSender, srv *server.Server, args *command.ConsumedArgs) types.Result[int32, command.CommandError] {
	sender.SendMessage(text.TextComponentText("Hello from Go!"))
	return types.Ok[int32, command.CommandError](1)
}
```
{% endcode %}

{% code title="export_lodatium_plugin_metadata/metadata.go" %}
```go
package export_lodatium_plugin_metadata

import "wit_component/lodatium_plugin_metadata"

func GetMetadata() lodatium_plugin_metadata.PluginMetadata {
	return lodatium_plugin_metadata.PluginMetadata{
		Name: "hello-go", Version: "0.1.0", Authors: []string{"Lodatium"}, Description: "Go example",
	}
}
```
{% endcode %}

The server checks the command's permission node. An unregistered node is refused for players, so the example registers it and allows everyone. See [Permissions](../guides/permissions.md).

## Build

```sh
wit-bindgen go <wit> --world plugin --out-dir .
./fix-go-bindings.sh .
go mod tidy
componentize-go -d <wit> -w plugin build -o hello_go.wasm
```

The fix script is needed because the generator writes constants above 127 as `int8`, which Go rejects:

```sh
#!/bin/sh
# wit-bindgen 0.64 writes variant tags above 127 as int8 constants, which Go rejects. Same byte, signed form.
find "${1:-.}" -name '*.go' -exec perl -pi -e 's/\bint8\(int32\((\d+)\)\)/$1 > 127 && $1 < 256 ? "int8(int32(".($1-256)."))" : $&/ge' {} +
```

The file is about 2.7 MB.

## Install in the server

Copy `hello_go.wasm` to `plugins/`.

## Common errors

- A constant overflows `int8`: run `fix-go-bindings.sh` again after each generation.
- `borrow handles still remain at the end of the call`: always call `defer ev.Drop()` inside `HandleEvent` (and `Drop()` on any borrowed resource handle) before the callback returns, because Go's GC does not run finalizers before the Wasm call exits.
- A missing function in `export_wit_world`: every callback needs a body. Keep `defaults.go`, and move a function to your file when you need it.

## Idioms

- One Go package per interface: `lodatium_plugin_event`, `lodatium_plugin_text`.
- A `result` is `types.Result`. Check `IsOk()` before `Ok()`.
- Names are `PascalCase`: `ctx.RegisterEvent`, `event.EventType_PlayerJoin`.
- The demo calls `RegisterCommand`, which is async in the contract, like a normal function.
