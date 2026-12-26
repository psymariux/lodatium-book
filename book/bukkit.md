---
icon: right-left
description: "What you know from Bukkit, Spigot and Paper, and what it is called here."
---

# Coming from Bukkit, Spigot or Paper

{% hint style="info" %}
Bukkit, Spigot and Paper `.jar` files do not load on Lodatium. You rewrite plugins against the Lodatium WIT contract, in Rust, Python, JavaScript, Go, Lua, C or C++, using familiar event and API names.
{% endhint %}

## Concepts

| Bukkit or Paper | Lodatium |
| :-- | :-- |
| `JavaPlugin` | The exports of your component. In Rust, the `Plugin` trait. |
| `onEnable()` | `on-load` |
| `onDisable()` | `on-unload` |
| `plugin.yml` | `get-metadata` |
| `depend:` | `dependencies` |
| `@EventHandler`, `registerEvents` | `context.register-event` |
| `EventPriority` | `event-priority`. Same order: `lowest` first, `highest` last. |
| `EventPriority.MONITOR` | A non-blocking handler. It runs after the blocking ones and cannot change the event. |
| `ignoreCancelled = true` | Check the `cancelled` field yourself. |
| `event.setCancelled(true)` | Get the event, set `cancelled`, call the setter. |
| `CommandExecutor` and `plugin.yml` commands | `context.register-command` with a command tree |
| `TabCompleter` | `suggest-with-handler-id` |
| `plugin.yml` permissions | `context.register-permission` |
| `BukkitRunnable`, `runTaskLater`, `runTaskTimer` | `scheduler.schedule-delayed-task`, `schedule-repeating-task` |
| `runTaskAsynchronously` | No separate call. Callbacks are async and may wait. |
| `getServer()` | The `server` resource |
| Adventure `Component`, `ChatColor` | `text-component` |
| `getDataFolder()` | `context.get-data-folder`, plus an `fs` sandbox permission |
| `config.yml`, `getConfig()` | No helper. Read your own file in the data folder. |
| `getLogger()` | `logging.log` |
| `PersistentDataContainer` | `set-custom-data`, `get-custom-data` |
| `ItemMeta` | Methods on `item-stack` |
| `Bukkit.createInventory` | `gui` |
| `Bukkit.addRecipe` | `recipe-manager` |
| `BossBar`, `Scoreboard` | `boss-bar`, `scoreboard` |
| Plugin messaging between plugins, services | `ipc.send-ipc-message` |
| NMS, ProtocolLib | `packet-received` and `packet-sent` events, `java-player.send-packet` |
| `ChunkGenerator` | `world.set-chunk-generator` and `handle-generate-phase` |

Differences to keep in mind:

- A Wasm plugin runs in a sandbox. Files and network need permissions.
- An event is a copy. Change it, then write it back.
- You hold handles. Some calls take a handle away from you.
- Event fields and what can be cancelled may differ from Bukkit. Check the [event reference](reference/events/README.md).

## Event names

| Lodatium | Bukkit, Spigot or Paper |
| :-- | :-- |
| `player-join` | `PlayerJoinEvent` |
| `player-leave` | `PlayerQuitEvent` |
| `player-login` | `PlayerLoginEvent` |
| `async-player-pre-login` | `AsyncPlayerPreLoginEvent` |
| `player-chat` | `AsyncChatEvent` (Paper) |
| `async-player-chat` | `AsyncPlayerChatEvent` |
| `player-command-preprocess` | `PlayerCommandPreprocessEvent` |
| `player-command-send` | `PlayerCommandSendEvent` |
| `player-move` | `PlayerMoveEvent` |
| `player-teleport` | `PlayerTeleportEvent` |
| `player-changed-world` | `PlayerChangedWorldEvent` |
| `player-respawn` | `PlayerRespawnEvent` |
| `player-death` | `PlayerDeathEvent` |
| `player-kick` | `PlayerKickEvent` |
| `player-interact` | `PlayerInteractEvent` |
| `player-interact-entity` | `PlayerInteractEntityEvent` |
| `player-drop-item` | `PlayerDropItemEvent` |
| `player-item-consume` | `PlayerItemConsumeEvent` |
| `player-item-held` | `PlayerItemHeldEvent` |
| `player-swap-hands` | `PlayerSwapHandItemsEvent` |
| `player-gamemode-change` | `PlayerGameModeChangeEvent` |
| `player-toggle-sneak` | `PlayerToggleSneakEvent` |
| `player-toggle-sprint` | `PlayerToggleSprintEvent` |
| `player-toggle-flight` | `PlayerToggleFlightEvent` |
| `player-bucket-empty` | `PlayerBucketEmptyEvent` |
| `player-bucket-fill` | `PlayerBucketFillEvent` |
| `player-fish` | `PlayerFishEvent` |
| `player-advancement-done` | `PlayerAdvancementDoneEvent` |
| `block-break` | `BlockBreakEvent` |
| `block-place` | `BlockPlaceEvent` |
| `block-burn` | `BlockBurnEvent` |
| `block-ignite` | `BlockIgniteEvent` |
| `block-explode` | `BlockExplodeEvent` |
| `block-physics` | `BlockPhysicsEvent` |
| `block-redstone` | `BlockRedstoneEvent` |
| `block-grow` | `BlockGrowEvent` |
| `block-from-to` | `BlockFromToEvent` |
| `sign-change` | `SignChangeEvent` |
| `entity-damage` | `EntityDamageEvent` |
| `entity-damage-by-entity` | `EntityDamageByEntityEvent` |
| `entity-death` | `EntityDeathEvent` |
| `entity-spawn` | `EntitySpawnEvent` |
| `creature-spawn` | `CreatureSpawnEvent` |
| `entity-explode` | `EntityExplodeEvent` |
| `entity-target` | `EntityTargetEvent` |
| `entity-pickup-item` | `EntityPickupItemEvent` |
| `projectile-hit` | `ProjectileHitEvent` |
| `food-level-change` | `FoodLevelChangeEvent` |
| `inventory-click` | `InventoryClickEvent` |
| `inventory-open` | `InventoryOpenEvent` |
| `inventory-close` | `InventoryCloseEvent` |
| `inventory-drag` | `InventoryDragEvent` |
| `craft-item` | `CraftItemEvent` |
| `furnace-smelt` | `FurnaceSmeltEvent` |
| `server-command` | `ServerCommandEvent` |
| `server-list-ping` | `ServerListPingEvent` |
| `chunk-load` | `ChunkLoadEvent` |
| `chunk-unload` | `ChunkUnloadEvent` |
| `world-load` | `WorldLoadEvent` |
| `weather-change` | `WeatherChangeEvent` |

Some events have two forms, such as `player-change-world` and `player-changed-world`. The reference shows the fields of each.

## Paper events also included

In addition to Bukkit and Spigot events, Lodatium defines Paper-style hooks including `player-jump`, `player-armor-change`, `pre-player-attack-entity`, `player-attempt-pickup-item`, `player-pickup-experience`, `player-post-respawn`, `player-stop-using-item`, `unknown-command`, `world-game-rule-change`, `world-difficulty-change`, `world-border-bounds-change`, `beacon-activated`, `entity-add-to-world`, and `entity-move`.

{% content-ref url="reference/events/README.md" %}
[reference/events/README.md](reference/events/README.md)
{% endcontent-ref %}

{% content-ref url="reference/api/README.md" %}
[reference/api/README.md](reference/api/README.md)
{% endcontent-ref %}
