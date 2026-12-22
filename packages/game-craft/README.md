# @astra-neon/game-craft

Modular Antigravity game-development skills (**Godot 4.8+** and Three.js) and zero-token verification scripts for AAA-grade lighting, shaders, camera rigs, game feel, HUD, and performance.

## Included Skills (9)

| Skill | Purpose |
|---|---|
| `capture-harness-builder` | Wires strict headless soak, shader compile checks, p95 frame-budget gates, and multi-view screenshots |
| `astra-multimodal-qa` | 4-view visual inspection + 10-category AAA visual scorecard (Premium >= 2.3 / Showcase >= 2.7) |
| `asset-foundry-3d-2d` | `refs/` + `docs/DESIGN.md`, Blender → Godot 4.8+ GLB export contract, draw-call/texture budgets |
| `shader-lighting-craft` | 3-layer separation, Godot 4.8+ AgX tonemapping, renderer feature matrix, `.gdshader` effects (rim, dissolve, screen post) |
| `ui-craft-inspector` | Max 3 HUD clusters, tabular numerals, `16px` safe margin, Godot 4.7+ `offset_transform_*` & `pivot_offset_ratio` |
| `audio-sync-synth` | Tiered feedback bundles, real-time single-owner hit-stop, trauma shake, squash/stretch, procedural SFX & beat-sheet checks |
| `godot-camera-rig` | Frame-rate-independent smoothing, deadzones, look-ahead, `SpringArm3D`, `screen_relative` mouse look, interpolation jitter fixes |
| `godot-perf-physics` | Godot 4.8+ p95 frame budgets, `MultiMesh` batching, pooling, pipeline warmup, `AnimationTree` & Jolt 3D physics gotchas |
| `godot-aaa-vfx` | 5-beat VFX choreography, anti-circle 3D topologies, NaN-safe depth-softened contact rims, and bone/audio coupling |

## Zero-Token Deterministic Scripts

- `scripts/audit_assets.mjs` — Checks `assets/` file budgets, missing/broken paths in code references, and oversized textures/models.
- `scripts/check_bundle_budget.mjs` — Verifies `dist/` / HTML5 export size budgets with a 3-line `PASS`/`FAIL` summary.
- `scripts/validate_beatsheet.mjs` — Validates JSON beat-sheet timing monotonicity, durations, and BPM/bar bounds.
- `scripts/godot_strict_run.py` — Runs Godot 4.8+ headless and enforces exit `0` with zero `ERROR:` / `SCRIPT ERROR:`.
- `scripts/godot_compile_shaders.gd` — Forces headless compilation of all `res://**/*.gdshader` files (calls `get_shader_uniform_list()`).
- `scripts/godot_frame_stats.gd` — Steady-workload p95 frame-time gate for Godot 4.8+ (avoids `TIME_PROCESS` 1s-max trap).
- `scripts/three_capture_template.mjs` — Playwright 4-view capture & console-error soak template for Three.js / web games.

## Install

```bash
npx @astra-neon/game-craft list
npx @astra-neon/game-craft install shader-lighting-craft godot-camera-rig godot-perf-physics
npx @astra-neon/game-craft copy-scripts --dir ./scripts/astra
npx @astra-neon/game-craft doctor
```
