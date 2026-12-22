---
name: godot-camera-rig
description: >-
  Use when building or fixing Godot 4.8+ cameras: frame-rate-independent
  smoothing, deadzones, look-ahead, SpringArm3D collision push-in, mouse look
  (screen_relative), physics interpolation jitter, and shake offset hooks.
---

# Godot 4.8+ Camera Rig

Build AAA-feeling cameras that stay locked at any FPS, lead motion smoothly, never clip through walls, and cleanly accept trauma shake offsets.

## Core Rules

1. **Use built-in rigs first**: `Camera2D` (`position_smoothing_enabled`, `limit_*`, `drag_*`) or 3D `SpringArm3D` (automatic wall push-in). Keep cameras off the moving player node (`top_level = true` or sibling) so bumps don't fight interpolation.
2. **Frame-rate-independent smoothing**: Never write `lerp(a, b, 0.1)`. Use exponential smoothing:
   ```gdscript
   var t := 1.0 - exp(-rate * dt)  # rate ~ 5.0–12.0
   global_position = global_position.lerp(target_pos, t)
   ```
3. **Physics interpolation jitter fix**: With physics interpolation enabled, follow `target.get_global_transform_interpolated()` in `_process()` (3D), or set `Camera2D.process_callback = CAMERA2D_PROCESS_PHYSICS`. Never mix physics-tick follow with render-tick target motion.
4. **Captured mouse look (4.7+)**: Read `event.screen_relative`, NOT `event.relative` (which scales with window stretch settings and changes sensitivity on resize). Clamp pitch (`deg_to_rad(-80)` to `deg_to_rad(45)` orbit, `±80°` FPS).
5. **Clamp view, not center** (to `[min + half_view, max - half_view]`), and call `reset_smoothing()` on teleport/respawn to prevent slingshots.
6. **Additive shake hook**: Compute follow first, then add `shake_offset` from `audio-sync-synth` last so follow never fights shake.

## Verification

Step the follow logic headless at `dt = 1/30` and `dt = 1/144` against a constant-speed target (lag should match closely); test respawn/teleport and wall corners.
