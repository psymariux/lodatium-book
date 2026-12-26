from lodatium_base import Plugin
from wit import guest
from wit.exports.lodatium.plugin_v0_2 import Metadata as MetadataExports
from wit.exports.lodatium.plugin_v0_2.metadata import PluginMetadata, guest as metadata
from wit.imports.lodatium.plugin_v0_2 import logging
from wit.imports.lodatium.plugin_v0_2.command import Command
from wit.imports.lodatium.plugin_v0_2.event import EventPriority, EventType
from wit.imports.lodatium.plugin_v0_2.logging import Level
from wit.imports.lodatium.plugin_v0_2.permission import Permission, PermissionDefault_Allow
from wit.imports.lodatium.plugin_v0_2.text import TextComponent

JOIN, BROADCAST = 1, 2
HELLO = 1
PERMISSION = "hello-python:command.hello"


@metadata
class Metadata(MetadataExports):
    def get_metadata(self):
        return PluginMetadata("hello-python", "0.1.0", ["Lodatium"], "Python example", [], [])


@guest
class Hello(Plugin):
    async def on_load(self, context):
        context.register_event(JOIN, EventType.PLAYER_JOIN, EventPriority.NORMAL, True)
        context.register_event(BROADCAST, EventType.SERVER_BROADCAST, EventPriority.NORMAL, True)
        context.register_permission(Permission(PERMISSION, "Use /hello", PermissionDefault_Allow(), []))
        command = Command(["hello"], "Says hello from Python")
        command.execute_with_handler_id(HELLO)
        await context.register_command(command, PERMISSION)
        logging.log(Level.INFO, "hello-python loaded")

    async def handle_event(self, event_id, server, event):
        if event_id == JOIN:
            data = event.get_player_join()
            data.player.send_system_message(TextComponent.text("Hello from Python!"), False)
            event.set_player_join(data)
        elif event_id == BROADCAST:
            logging.log(Level.INFO, "hello-python saw a broadcast")

    async def handle_command(self, command_id, sender, server, args):
        sender.send_message(TextComponent.text("Hello from Python!"))
        return 1
