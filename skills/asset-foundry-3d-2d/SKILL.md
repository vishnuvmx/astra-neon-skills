---
name: asset-foundry-3d-2d
description: >-
  Use when adding, replacing, exporting (Blender GLB to Godot 4.8+), or auditing
  3D/2D game assets, reading refs/ and docs/DESIGN.md, enforcing placeholder
  hygiene, and checking draw-call, texture, and bundle budgets.
---

# Asset Foundry (3D & 2D + Blender → Godot 4.8+)

Audit assets deterministically first so you do not burn LLM tokens reading raw asset trees.

## Workflow

1. **Read visual anchors**: Inspect `docs/DESIGN.md` and 2–3 target images in `refs/` before generating or editing assets.
2. **Zero-token audit**: Run `audit_assets.mjs` (and `check_bundle_budget.mjs` on exports):
   ```bash
   node scripts/astra/audit_assets.mjs --assets assets --src src
   node scripts/astra/check_bundle_budget.mjs --dir dist --max-mb 15
   ```
3. **Blender → Godot 4.8+ GLB Contract**:
   - Export **GLB** by default (`+Y Up`, Apply Transforms & Modifiers, Principled BSDF → GLTF PBR; never rely on Blender-only shader nodes). Use separate GLTF only when sidecar textures must stay editable.
   - Keep hierarchy clean (single root node, no deep useless empties), export NLA/actions cleanly as clips, and use Godot 4 import suffixes (`-col`, `-colonly`, `-convcol`, `-loop`) for collision/looping shapes.
   - Verify 4 items on first Godot import: **scale**, **materials**, **animation libraries**, and **collision shapes**.
4. **Budget & hitbox guardrails**:
   - Keep draw calls low (atlas UI sprites, `MultiMeshInstance3D` for repeated props, shared materials).
   - Cap single textures (`<= 1024px` hero/env tiles unless justified), zero 404s or dead placeholder paths.
   - Match visual bounds cleanly to existing hitboxes (keep player hurtbox ~15% smaller than visual bounds per `docs/plan.md`).
