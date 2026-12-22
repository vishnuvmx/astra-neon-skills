---
name: godot-export-perf
description: "Use when profiling Godot 4.5+ frame pacing (p95 gate), batching draw calls, pre-warming pipelines, configuring AnimationTree, or preparing desktop/Android/Web export_presets.cfg and renderer budgets."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, performance, export, profiling, animation]
phase: export_perf
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: scripts/godot_frame_stats.gd
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ Export, Budgets & Performance

Measure first (`60 FPS = 16.67ms`, `30 FPS = 33.3ms`, `120 FPS = 8.33ms`; keep `20–30%` mobile headroom), fix the single largest bottleneck, then re-measure.

## Profiling & Performance Rules

1. **Never poll `Performance.get_monitor(TIME_PROCESS)` per frame**—it reports only the worst frame of the last second. Measure wall time directly via `scripts/godot_frame_stats.gd` (p95 gate).
2. **Batching & pooling**:
   - Batch identical props with `MultiMeshInstance3D` / `MultiMeshInstance2D` and shared materials.
   - Pre-warm pools for projectiles, impacts, and enemies (disable processing, collision & visibility on release).
   - Pre-warm shaders/effects early to avoid first-use pipeline compile hitches (watch Godot 4.4+ pipeline monitors).
3. **`AnimationTree` single-owner rule**: when `AnimationTree.active == true`, drive states via `parameters/playback.travel(&"state")`—never call `AnimationPlayer.play()` on owned clips. (On 4.8+, `AnimationNodeBlendSpace2D.triangles` was removed.)

## Export Preset Hygiene (`export_presets.cfg`)

- Match `rendering/renderer/rendering_method` to target platforms (`compatibility` for Web/low-end Android, `mobile` or `forward_plus` for desktop/modern mobile).
- Exclude `tests/`, `docs/`, `refs/`, `.agents/`, and raw `.blend`/source files from export filters.
- Enable VRAM texture compression matching target platform (`ASTC`/`ETC2` mobile, `S3TC`/`BPTC` desktop).
- Verify exported release build starts cleanly with zero missing resources before shipping.

## Verification

```bash
godot --headless --fixed-fps 60 --path . --script scripts/godot_frame_stats.gd -- res://main.tscn 300 16.67
python scripts/audit_godot_project.py --project .
```
