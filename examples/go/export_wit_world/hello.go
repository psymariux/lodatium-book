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
