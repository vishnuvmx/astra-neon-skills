---
name: godot-visual-qa
description: "Use when capturing and inspecting Godot 4.5+ multi-aspect screenshots, unpaused VFX motion frames, and scoring against the 10-category anti-slop visual scorecard before marking visual/UI passes complete."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, qa, screenshots, visual, scorecard]
phase: ui
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/godot_strict_run.py
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ Visual & Headless QA

Inspect real rendered frames across target aspect ratios—never claim visual quality from a clean parse alone.

**Core ordering law:** authored forms → materials → lighting → VFX/post → HUD polish.

## Required Capture Set (Aspect-Ratio Driven)

1. **Gameplay camera (`16:9` desktop, plus `9:16` portrait if mobile is targeted):** hero silhouette separation, next 2–3 hazards readable, grounded contact shadows.
2. **Overview (`45°` elevated for 3D; zoomed-out room for 2D):** sealed seams, zero floating/clipping meshes, clear spawn-to-goal sightlines.
3. **Mid-action motion sequence:** anticipation, impact contact, aftermath (stills alone never prove animation/VFX timing).
4. **Secondary aspect HUD check (`16:10` and `4:3`, plus `9:16` if targeted):** `>= 16px` safe margin, zero control overlap, zero clipped text.

## Verification & Scoring

1. Headless soak & parse gate:
   ```bash
   python scripts/godot_strict_run.py --godot godot --project . --quit-after 300
   ```
2. Software-render PNG fallback (Compatibility renderer only; label Forward+ visual checks that need GPU):
   ```bash
   xvfb-run -a godot --path . --rendering-driver opengl3 --write-movie shots/f.png --quit-after 3 res://main.tscn
   ```
3. Score every capture against [qa-rubric.md](references/qa-rubric.md): **Premium** requires every category `>= 2` and average `>= 2.3` with zero automatic failures.
