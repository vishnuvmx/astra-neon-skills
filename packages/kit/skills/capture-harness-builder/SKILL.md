---
name: capture-harness-builder
description: >-
  Use when creating or fixing automated headless soak runs, shader compile
  checks, frame-budget checks, and multi-view screenshot harnesses for Godot 4.8+
  or Three.js / web games.
---

# Capture Harness Builder (Godot 4.8+ & Three.js)

Wire up deterministic, zero-token verification before declaring any milestone playable.

## Templates (`scripts/astra/` after `astra-game copy-scripts`)

- **Godot 4.8+ strict soak**: `godot_strict_run.py` — launches `--headless --quit-after N`, fails on exit != 0, `ERROR:`, or `SCRIPT ERROR:`, prints a 3-line `PASS`/`FAIL` summary.
- **Godot 4.8+ shader compile check**: `godot_compile_shaders.gd` — walks all `res://**/*.gdshader` and calls `get_shader_uniform_list()` (because `load()` alone is lazy!) to catch `SHADER ERROR` headless.
- **Godot 4.8+ frame-time p95 gate**: `godot_frame_stats.gd` — ignores 60 warm-up frames, measures wall frame time directly (avoiding `Performance.TIME_PROCESS`'s 1s-max trap), and exits `1` if p95 exceeds the ms budget.
- **Headless PNG capture (no GPU)**: `xvfb-run -a godot --path . --rendering-driver opengl3 --write-movie shots/f.png --quit-after 3 res://main.tscn` (uses Compatibility renderer; confirm Forward+ looks on GPU).
- **Three.js / HTML5**: `three_capture_template.mjs` — Playwright soak + 4-view capture (`gameplay.png`, `overview.png`, `action.png`, `hud-narrow.png` at `390x844`) failing on any console/page error or HTTP `>= 400`.

## Wiring Requirements

1. Expose capture camera hooks only under `?capture=1` or `--capture` (never alter physics constants).
2. Always pair with `astra-verify-adversarial` and `astra-multimodal-qa`.
