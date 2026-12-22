---
name: godot-game-feel
description: "Use when adding game feel/juice in Godot 4.5+: tiered feedback bundles, real-time single-owner hit-stop, decaying trauma camera shake, eased Tween squash-and-stretch, knockback, and accessibility toggles."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, game-feel, juice, hitstop, shake, tween]
phase: juice_audio
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: none
budget: {lines: 140, tokens: 700}
---

# Godot 4.5+ Game Feel & Juice

Make working mechanics punchy and unmistakable while keeping direct input responsive and collision bodies untouched.

## Tiered Feedback Bundle

| Tier | Trauma | Hit-stop | Particles | Example Events |
|---|---|---|---|---|
| small | `0.10–0.20` | none | `0–4` | footstep, coin, UI hover |
| medium | `0.30–0.50` | `40–60ms` | `6–12` | normal hit, landing, pickup |
| large | `0.70–1.00` | `100–150ms` | `20–40` | crit, boss hit, death, explosion |

## Non-Negotiable Rules

1. **Single-owner hit-stop in real time** (`Time.get_ticks_usec()`): keep the slowest speed until the max deadline; restore pre-hit `Engine.time_scale` on finish and `_exit_tree()`. Never wait on scaled `Timer` during a freeze.
2. **Real-time decaying trauma shake**: `trauma * trauma * strength` with summed sines/noise applied to the **camera offset**—never random static per frame and never move the collision body.
3. **Eased `Tween` squash & stretch on visual child only**: kill prior tweens and restore rest scale on `_exit_tree()`. UI/menu tweens call `set_ignore_time_scale(true)`.
4. **Safety & accessibility**: expose shake strength (`0–100%`) and reduce-flashing toggles; keep bright full-screen flashes `<= 3/s` (WCAG 2.3.1).

See [game-feel-recipes.md](references/game-feel-recipes.md) for copy-paste hit-stop, trauma shake, and squash/stretch GDScript.

## Verification

Fire two hit-stops `30ms` apart and assert `Engine.time_scale` returns to pre-hit value after the longer freeze, trauma decays to `0` at `time_scale = 0`, and scene changes mid-effect leave scale/offset at rest.
