# Migration Notes (`feat/godot-director`)

Legacy multi-package layout archived safely during the upgrade to a single-source-of-truth `catalog/skills/` + `@astra-neon/kit` architecture.

| Archived Path | New Canonical Path | Reason |
|---|---|---|
| `_archive/packages/core/` | `catalog/skills/astra-*` + `packages/kit/` | Collapsed into single `@astra-neon/kit` npm package |
| `_archive/packages/hooks/` | `hooks/` + `catalog/skills/astra-persistent-harness/` | Single source of truth for hook scripts & templates |
| `_archive/packages/game-craft/skills/shader-lighting-craft` | `catalog/skills/godot-lighting-3d`, `godot-lighting-compat`, `godot-lighting-2d`, `web-threejs-lighting` | Split 3D / Compatibility / 2D / Web cleanly (zero bleeding) |
| `_archive/packages/game-craft/skills/godot-camera-rig` | `catalog/skills/godot-camera-2d`, `godot-camera-3d` | Clean 2D vs 3D camera separation |
| `_archive/packages/game-craft/skills/audio-sync-synth` | `catalog/skills/godot-audio-buses`, `godot-game-feel` | Split audio routing/buses from hit-stop/trauma/tween juice |
| `_archive/packages/game-craft/skills/ui-craft-inspector` | `catalog/skills/godot-ui-theme` | Removed web CSS (`tabular-nums`); added Godot `Theme` + anchors |
| `_archive/packages/game-craft/skills/asset-foundry-3d-2d` | `catalog/skills/godot-asset-pipeline` | Locked palette/budgets + Blender→Godot GLB contract |
| `_archive/packages/game-craft/skills/capture-harness-builder` | `catalog/skills/godot-visual-qa`, `web-capture-qa`, `scripts/check_godot_headless.py` | Split Godot vs Web capture harnesses |
| `_archive/packages/game-craft/skills/godot-perf-physics` | `catalog/skills/godot-export-perf`, `godot-physics-input` | Separated physics/input rules from export/perf profiling |
| `_archive/packages/game-craft/skills/astra-multimodal-qa` | `catalog/skills/godot-visual-qa` | Multi-aspect Godot captures + numeric anti-slop scorecard |
| `_archive/templates/` | `catalog/skills/godot-director/templates/` | Generated dynamically from intake with `AUTO-ROUTER` markers |
| `_archive/scripts/check-token-budget.mjs` | `scripts/validate_skill_catalog.py` | Replaced with full frontmatter/graph/link/budget validator |
