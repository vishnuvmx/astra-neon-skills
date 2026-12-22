---
name: audio-sync-synth
description: >-
  Use when adding procedural SFX, hit-stop, trauma-based camera shake,
  squash-and-stretch game feel, pooled impact effects, or beat-sheet timings
  (validated via validate_beatsheet.mjs).
---

# Audio Sync, Juice & Game Feel

Pair crisp procedural audio with real-time, single-owner impact timing—never block input or let overlapping hit-stops stick `Engine.time_scale`.

## Tiered Feedback Bundle

| Tier | Trauma | Hit-stop | Particles | Example Events |
|---|---|---|---|---|
| small | `0.10–0.20` | none | `0–4` | footstep, coin, UI hover |
| medium | `0.30–0.50` | `40–60ms` | `6–12` | normal hit, landing, pickup |
| large | `0.70–1.00` | `100–150ms` | `20–40` | crit, boss hit, death, explosion |

## Core Rules

- **Single-owner hit-stop in real time** (`Time.get_ticks_usec()` in Godot): keep the slowest speed until the max deadline and restore the pre-hit speed on `_exit_tree()`. Note `Engine.time_scale` does **not** slow audio—keep freezes short (`<= 150ms`) or scale `AudioServer.playback_speed_scale`.
- **Trauma shake decays in real time** (`trauma * trauma * strength`), summed sines/noise on the camera offset—never random jitter every frame and never shake the physics body.
- **Squash/stretch on a visual child only**, killing previous tweens and snapping back to rest scale on `_exit_tree()`.
- **UI/menu tweens ignore freeze**: `Tween.set_ignore_time_scale(true)`.
- **Accessibility & safety**: expose shake strength (`0–100%`) and reduce-flashing toggle; keep large bright flashes `<= 3/s` (WCAG 2.3.1).
- **Procedural SFX**: pitch-shift combo chimes by small semitones, cooldown duplicate impacts (`>= 45ms`), clamp master gain, and validate JSON beat-sheets with `node scripts/astra/validate_beatsheet.mjs path/to/beatsheet.json`.

See [game-feel-recipes.md](./references/game-feel-recipes.md) for Godot 4.8+ copy-paste hit-stop, trauma shake, and squash/stretch code.
