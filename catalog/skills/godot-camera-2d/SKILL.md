---
name: godot-camera-2d
description: "Use when building or debugging Godot 4.5+ 2D Camera2D rigs: frame-rate-independent smoothing, drag deadzones, look-ahead, view-rect clamping, physics interpolation jitter, reset_smoothing, and trauma shake hooks."
engine: godot
dimension: [2d]
renderers: any
platforms: any
network: any
tags: [godot, camera, 2d]
phase: level_camera
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: [godot-camera-3d]
verify_script: none
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ Camera2D Rig

Build smooth, jitter-free 2D framing that leads action without ever showing outside the level rect.

## Core Rules

1. **Built-in `Camera2D` first**: enable `position_smoothing_enabled`, `limit_*`, and `drag_*` margins before hand-rolling follow logic. Keep camera off bumpy child hierarchies (`top_level = true` or sibling node).
2. **Frame-rate-independent smoothing**: never write `lerp(a, b, 0.1)`. Use:
   ```gdscript
   var t: float = 1.0 - exp(-follow_rate * dt)  # follow_rate ~ 5.0..12.0
   global_position = global_position.lerp(target_pos, t)
   ```
3. **Zero physics jitter**: set `Camera2D.process_callback = CAMERA2D_PROCESS_PHYSICS` when following a physics body, or enable physics interpolation and follow in `_process()` consistently—never mix both.
4. **Clamp view, not center**: clamp against `[min + half_view, max - half_view]` accounting for `zoom`, centering axes smaller than the viewport.
5. **Respawn / teleport**: call `cam.reset_smoothing()` immediately so the camera never whips across the map.
6. **Additive shake hook**: compute follow first, then add `shake_offset: Vector2` from `godot-game-feel` last.

## Verification

Step follow code headless at `dt = 1/30` and `dt = 1/144` against a constant-speed target and assert comparable lag. Inspect level edges and teleports across target aspect ratios.
