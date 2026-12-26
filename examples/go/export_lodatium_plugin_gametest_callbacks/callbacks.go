// Package export_lodatium_plugin_gametest_callbacks is required by the contract and unused here.
package export_lodatium_plugin_gametest_callbacks

import (
	gametest "wit_component/lodatium_plugin_gametest"
	world "wit_component/lodatium_plugin_world"
)

func InvokeVoid(gametest.VoidCallbackId)                                            {}
func InvokeTest(gametest.TestCallbackId, *gametest.Test)                            {}
func InvokeAsyncTest(gametest.AsyncTestCallbackId, *gametest.Test)                  {}
func InvokeBlockPredicate(gametest.BlockPredicateCallbackId, world.BlockState) bool { return false }
func InvokeEntityPredicate(gametest.EntityPredicateCallbackId, *world.Entity) bool  { return false }
