---
name: godot-asset-pipeline
description: "Use when importing, auditing, or exporting 3D/2D assets (including Blender GLB to Godot 4.5+), reading refs/ and GAME_SPEC.md, enforcing silhouette/texture budgets, and checking for missing asset paths."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, assets, blender, glb, budget]
phase: visual
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: scripts/audit_assets.mjs
budget: {lines: 140, tokens: 700}
---

# Godot 4.5+ Asset Pipeline (3D / 2D + Blender → GLB)

Audit assets deterministically before polish so zero context tokens are burned reading raw asset folders.

## Mandatory Rules

1. **Anchor against `GAME_SPEC.md` & `refs/`**: inspect locked palette hexes and 2–3 reference images before authoring/importing assets.
2. **Blender → Godot GLB Contract**:
   - Export **GLB** by default (`+Y Up`, Apply Transforms & Modifiers, Principled BSDF → GLTF PBR; never rely on Blender-only shader nodes).
   - Keep hierarchy flat (single root node, no deep empties), export actions/NLA clips cleanly, and apply Godot import suffixes (`-col`, `-colonly`, `-convcol`, `-loop`).
   - Verify 4 items on first import: **scale**, **materials**, **animation libraries**, **collision shapes**.
3. **Draw-call & texture budgets**:
   - Use `MultiMeshInstance3D` / atlas shared 2D UI sprites; share materials aggressively.
   - Cap single textures (`<= 1024px` hero/env tiles unless justified in `GAME_SPEC.md`); compress for target platform.
   - Match visual bounds cleanly to existing hitboxes (`~15%` smaller player hurtbox).
4. **Zero broken paths**: zero 404s or leftover placeholder paths in `.tscn`/`.gd`.

## Verification

```bash
node scripts/audit_assets.mjs --assets assets --src .
node scripts/check_bundle_budget.mjs --dir export --max-mb 50
```
