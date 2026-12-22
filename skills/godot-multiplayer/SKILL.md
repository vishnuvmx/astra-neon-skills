---
name: godot-multiplayer
description: "Use when building online multiplayer in Godot 4.5+: server-authoritative ENet/WebSocket peers, MultiplayerSpawner, MultiplayerSynchronizer, validated RPCs, disconnect handling, and multi-peer headless checks."
engine: godot
dimension: any
renderers: any
platforms: any
network: online
tags: [godot, multiplayer, networking, rpc, authority]
phase: greybox
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: none
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ Online Multiplayer

Server-authoritative by default. Never trust client damage, hit claims, position teleports, or inventory mutations.

## Core Architecture

1. **Authority boundary**: peer `1` (dedicated server or host) owns simulation truth, spawning (`MultiplayerSpawner`), damage, timers, and score. Clients send **input intents** via RPC (`@rpc("any_peer", "unreliable_ordered")` for movement input, `"reliable"` for discrete actions) and validate `multiplayer.get_remote_sender_id()`.
2. **Replication**: use `MultiplayerSynchronizer` with explicit minimal `SceneReplicationConfig` properties (quantized/low-rate for cosmetic state; never broadcast entire node trees every tick).
3. **Lifecycle & disconnect hygiene**: handle `peer_connected`, `peer_disconnected`, and `server_disconnected` cleanly; despawn orphaned avatars and reset lobby state identically on reconnect.
4. **Input & packet budgets**: send inputs at fixed tick (`20–60 Hz` depending on genre), clamp input vectors server-side, rate-limit discrete action RPCs.
5. **Transport choice**: `ENetMultiplayerPeer` for desktop/mobile UDP; `WebSocketMultiplayerPeer` when `web` is in `platforms`.

## Anti-Patterns (Banned)

- Marking client-to-server action RPCs without sender validation.
- Reading physics/hitboxes on clients as authoritative truth.
- Hardcoding `127.0.0.1` or bypassing peer-ID ownership checks.

## Verification

Launch 1 headless server + 2 headless client instances (or loopback peers) for a short soak test; verify spawn sync, disconnect cleanup, and rejection of spoofed out-of-range RPC inputs with zero `ERROR:` / `SCRIPT ERROR:`.
