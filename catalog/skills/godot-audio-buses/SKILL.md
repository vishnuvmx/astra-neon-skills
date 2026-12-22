---
name: godot-audio-buses
description: "Use when wiring Godot 4.5+ audio buses (Master/SFX/BGM/UI), pooled AudioStreamPlayer voices, pitch variance, trigger cooldowns, mute/volume controls, hit-stop audio notes, and beat-sheet validation."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, audio, sfx, buses, music]
phase: juice_audio
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: scripts/validate_beatsheet.mjs
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ Audio Buses & SFX Hygiene

Deliver clean, punchy, clipping-free audio routed through proper buses with zero runaway voice spawning.

## Mandatory Rules

1. **Bus layout (`default_bus_layout.tres`)**: route everything cleanly through `Master` ← `BGM`, `SFX`, `UI` (add gentle limiter on `Master` so stacked hits never clip). Never leave SFX dumping straight onto `Master` without a controllable sub-bus.
2. **Pitch variance & anti-spam cooldown**:
   - Vary repeated hits/footsteps via `AudioStreamRandomizer` or small pitch shift (`0.94–1.06`).
   - Enforce per-sound trigger cooldown (`>= 45ms`) so simultaneous collisions never stack into harsh distortion.
3. **Pooled voice cap**: pre-allocate a small `AudioStreamPlayer` / `AudioStreamPlayer3D` pool per category instead of spawning/freeing players in hot loops.
4. **Hit-stop note**: `Engine.time_scale` does **not** slow audio in Godot—keep freezes short (`<= 150ms`) or deliberately scale `AudioServer.playback_speed_scale`.
5. **User volume & mute toggles**: expose `BGM` / `SFX` / `Master` sliders converting linear `[0..1]` via `linear_to_db()` and mute cleanly via `AudioServer.set_bus_mute()`.

## Verification

- Validate any JSON beat-sheet/timeline: `node scripts/validate_beatsheet.mjs path/to/beatsheet.json`.
- Confirm mute toggle silences all buses and rapid simultaneous triggers stay clipped-free under `Master` limiter.
