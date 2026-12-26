use lodatium_plugin_api::{
    Context, EventPriority, Plugin, PluginMetadata, Result, Server, TextComponent,
    command::{Command, CommandError, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    events::{EventHandler, EventRef, PlayerJoinEvent},
    permission::{Permission, PermissionDefault},
    register_plugin,
};

struct Join;

impl EventHandler<PlayerJoinEvent> for Join {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let Ok(join) = event.get() else { return };
        join.player
            .send_system_message(TextComponent::text("Hello from Rust!"), false);
    }
}

struct Hello;

impl CommandHandler for Hello {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        sender.send_message(TextComponent::text("Hello from Rust!"));
        Ok(1)
    }
}

struct HelloPlugin;

impl Plugin for HelloPlugin {
    fn new() -> Self {
        Self
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "hello-rust".into(),
            version: "0.1.0".into(),
            authors: vec!["Lodatium".into()],
            description: "Rust example".into(),
            dependencies: Vec::new(),
            permissions: Vec::new(),
        }
    }

    async fn on_load(&self, context: Context) -> Result<()> {
        context.register_event_handler::<PlayerJoinEvent, _>(Join, EventPriority::Normal, true);

        context.register_permission(&Permission {
            node: "hello-rust:command.hello".into(),
            description: "Use /hello".into(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;
        let command =
            Command::new(&["hello".to_string()], "Says hello from Rust").execute(Hello);
        context
            .register_command(command, "hello-rust:command.hello".to_string())
            .await;

        tracing::info!("hello-rust loaded");
        Ok(())
    }
}

register_plugin!(HelloPlugin);
