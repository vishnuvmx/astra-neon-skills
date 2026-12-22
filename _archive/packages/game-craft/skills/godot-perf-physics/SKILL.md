---
name: godot-perf-physics
description: >-
  Use when profiling or optimizing Godot 4.8+ frame rate, draw calls, pooling,
  pipeline compile hitches, AnimationTree state machines, or Jolt 3D physics
  behavior.
---

# Godot 4.8+ Performance, Animation & Jolt Physics

Measure first (`60 FPS = 16.67ms`, `30 FPS = 33.3ms`, `120 FPS = 8.33ms`; keep 20–30% mobile headroom), fix the single biggest bottleneck, then re-measure.

## Frame-Time & Hitch Workflow

1. **Avoid `Performance.get_monitor(TIME_PROCESS)` per frame**—it reports only the *worst* frame of the last second. Time frames directly with `scripts/astra/godot_frame_stats.gd` (p95 gate).
2. **Release-like profiling**: Compare CPU vs GPU with `--disable-vsync --max-fps 0 --print-fps` and the Visual Profiler on target hardware.
3. **Cut draw calls & GC spikes**:
   - Batch identical meshes with `MultiMeshInstance3D` / `MultiMeshInstance2D` and share materials.
   - Pre-warm object pools (disable process + hide on release; reset velocity, timers, and signals).
   - Eliminate first-use shader/pipeline hitches by pre-warming effects early and watching pipeline compilation monitors (4.4+).
4. **AnimationTree single-owner rule**: When `AnimationTree.active == true`, never call `AnimationPlayer.play()` on the same clips—drive `parameters/playback.travel(&"state")`.

See [godot48-gotchas.md](./references/godot48-gotchas.md) for Jolt 3D physics traps, AnimationTree tips, and Godot 4.8 migration gotchas.
