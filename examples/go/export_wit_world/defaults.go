package export_wit_world

import (
	types "go.bytecodealliance.org/pkg/wit/types"
	command "wit_component/lodatium_plugin_command"
	server "wit_component/lodatium_plugin_server"
	world "wit_component/lodatium_plugin_world"
)

// Callbacks this plugin does not use. Move one to your own file when you need it.

func InitPlugin() {}
func HandleCommandSuggestion(id uint32, sender *command.CommandSender, srv *server.Server, request command.SuggestionRequest) command.CommandSuggestions {
	return command.CommandSuggestions{Start: request.Start}
}
func HandleTask(id uint32, srv *server.Server) {}
func HandleIpcMessage(sender string, message []uint8) types.Result[[]uint8, string] {
	return types.Ok[[]uint8, string](nil)
}
func HandleAiGoalCanStart(id uint32, srv *server.Server, entity *world.Entity) bool { return false }
func HandleAiGoalShouldContinue(id uint32, srv *server.Server, entity *world.Entity) bool {
	return false
}
func HandleAiGoalStart(id uint32, srv *server.Server, entity *world.Entity) {}
func HandleAiGoalTick(id uint32, srv *server.Server, entity *world.Entity)  {}
func HandleAiGoalStop(id uint32, srv *server.Server, entity *world.Entity)  {}
func HandleGeneratePhase(id uint32, phase uint8, chunk *world.ChunkBuffer)  {}
