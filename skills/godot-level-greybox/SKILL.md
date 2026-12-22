---
name: godot-level-greybox
description: "Use when blocking out Godot 4.5+ levels, arenas, or tracks during the Greybox / Level & Camera phase: locked unit scale, CSG/GridMap/TileMapLayer geometry, sightlines, landmarking, and reachability envelopes."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, level-design, greybox, sightlines, layout]
phase: level_camera
tier: any
depends_on: [godot-gdscript-architecture, godot-physics-input]
conflicts_with: []
verify_script: none
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ Level Greybox & Sightlines

Validate spatial flow, readability, and jump/combat metrics **before** spending a single token on final art or shaders.

## Hard Invariants

1. **Lock unit scale first**: follow `GAME_SPEC.md` (`1 unit = 1m` in 3D, or `1m = 64px` / locked tile size in 2D). Never mix arbitrary scales across chunks.
2. **Use fast blockout primitives** (with clear contrasting neutral tones, **zero** final materials yet):
   - 3D: `GridMap` + `MeshLibrary` (dedicated editor in 4.7+) or `CSGBox3D` with `use_collision = true` (bake/replace CSG before production perf pass!).
   - 2D: `TileMapLayer` (never deprecated `TileMap` node).
3. **Metric-derived spacing**: every gap, ledge height, corridor width, and lane offset must derive from player constants in `docs/plan.md` (e.g., max jump reach × `0.75` safe margin, corridor `>= 2.5×` player width).
4. **Sightlines & landmarks**:
   - Spawn frame must reveal the immediate objective or first hazard without camera rotation.
   - Place one unmistakable silhouette landmark per major beat/zone to anchor player orientation.
5. **Sealed geometry**: snap chunk seams to grid increments; test corners and walls at max dash/speed for tunneling or getting wedged.

## Verification

Capture the spawn frame **plus** an elevated 45° overview (3D) or zoomed-out room shot (2D). Confirm zero gaps, zero hovering blockouts, and readable spawn-to-goal sightlines before committing `milestone-level-camera`.
