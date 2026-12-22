---
name: godot-camera-3d
description: "Use when building or debugging Godot 4.5+ 3D/2.5D Camera3D rigs: SpringArm3D collision push-in, screen_relative mouse look, pitch clamping, physics interpolation jitter, and additive trauma shake offsets."
engine: godot
dimension: [3d, 2.5d]
renderers: any
platforms: any
network: any
tags: [godot, camera, 3d]
phase: level_camera
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: [godot-camera-2d]
verify_script: none
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ Camera3D Rig

Keep 3D framing smooth, wall-safe, and stretch-independent at any refresh rate.

## Core Rules

1. **Separate yaw/pitch pivot from collision**: yaw/pitch a rig pivot, attach `SpringArm3D` (dedicated `camera_occluder` mask, probe radius slightly larger than camera near-plane half-size), and keep `Camera3D` as its child. Only one `Camera3D` per viewport has `current = true`.
2. **Stretch-safe mouse look**: read `event.screen_relative` (4.7+; fall back safely if supporting 4.5 without stretch scaling) instead of `event.relative` so sensitivity stays constant across window resizes. Clamp pitch (`-80°` to `+45°` orbit; `±80°` FPS).
3. **Frame-rate-independent smoothing**: use `1.0 - exp(-rate * dt)` (never constant `lerp(..., 0.1)`). Keep the camera rig on its own branch (`top_level = true`) so player bumps don't fight smoothing.
4. **Interpolation jitter fix**: with physics interpolation enabled, follow `target.get_global_transform_interpolated()` in `_process()`.
5. **Additive shake hook**: write trauma shake (`godot-game-feel`) into `Camera3D.h_offset`/`v_offset` or a dedicated child pivot—never into the follow target.

## Verification

Test orbiting against wall corners (zero wall clip), resizing window (constant mouse sensitivity), and stepping follow smoothing at `30 Hz` vs `144 Hz`.
