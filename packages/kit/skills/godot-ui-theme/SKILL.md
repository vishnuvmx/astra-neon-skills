---
name: godot-ui-theme
description: "Use when building or auditing Godot 4.5+ UI/HUD with reusable Theme resources (.tres), responsive Control anchors/containers across aspect ratios, crisp typography, and strict anti-slop ban-lists."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, ui, hud, theme, controls]
phase: ui
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: scripts/audit_godot_project.py
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ UI & Theme Craft

Build crisp, scalable Godot `Control` interfaces powered by a shared `Theme` resource—zero web CSS leakage, zero unanchored pixel guesses.

## Mandatory Rules

1. **Single reusable `Theme` (`.tres`)**: wire project-wide fonts, sizes, button states (`normal`/`hover`/`pressed`/`focus`), `StyleBoxFlat` borders/radii, and locked `GAME_SPEC.md` palette colors in one `Theme` resource. Never spam per-node `theme_override_*` hacks across dozens of controls.
2. **Responsive `Control` anchors & containers**: build HUDs with `CanvasLayer` + `MarginContainer` (`>= 16px` margin) + `HBoxContainer`/`VBoxContainer` + anchor presets. Test across `16:9`, `16:10`, `4:3`, and portrait (`9:16` if mobile/web is targeted).
3. **Max 3 HUD clusters** during active gameplay (e.g., top-left score/vital, top-right pause/audio, bottom-center ability/objective).
4. **Stable numeric counters in Godot**: use a font with tabular figures or a clean monospace font on score/timer `Label`s so digits never jitter horizontally as values tick.
5. **Version-gated UI motion**:
   - Godot 4.6+: set `pivot_offset_ratio = Vector2(0.5, 0.5)` for centered scale pops.
   - Godot 4.7+: inside `Container`s, enable `offset_transform_enabled = true` and tween `offset_transform_*` so transforms never snap back.

## Explicit Anti-Slop Ban List

- **Banned:** default heavy black drop shadows (`shadow_size > 2` / dark muddy outlines).
- **Banned:** excessive bevel-and-emboss or glossy 2000s button gradients.
- **Banned:** unanchored hardcoded `position = Vector2(...)` pixel layouts.
- **Banned:** generic rectangular cyan-neon-on-black stat-card boxes unless `GAME_SPEC.md` explicitly mandates them.

## Verification

Run `python scripts/audit_godot_project.py --project .` (flags hardcoded UI positions and excess style overrides), then inspect multi-aspect captures with `godot-visual-qa`.
