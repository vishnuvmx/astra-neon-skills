---
name: godot-lighting-2d
description: "Use when lighting or styling Godot 4.5+ 2D games: locked 4-6 color palette, figure-ground contrast, CanvasModulate, PointLight2D/DirectionalLight2D, subtle texture grain, and canvas_item .gdshader effects."
engine: godot
dimension: [2d]
renderers: any
platforms: any
network: any
tags: [godot, lighting, shaders, 2d]
phase: visual
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: [godot-lighting-3d]
verify_script: scripts/godot_compile_shaders.gd
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ 2D Lighting, Palette & Shaders

Deliver crisp, readable 2D art direction with strong silhouette separation—zero muddy wash, zero flat programmer-art fills.

## Mandatory Visual Rules

1. **Locked 4–6 color palette** (from `GAME_SPEC.md`): separate background (low contrast / desaturated), midground, and interactive foreground (highest value/saturation contrast).
2. **Silhouette & layering**: give hero and hazards clean silhouettes, subtle contact/drop shadow ellipse grounded under feet, and parallax depth cues.
3. **2D lighting discipline**: use `CanvasModulate` + restrained `PointLight2D` / `DirectionalLight2D` (or emissive accents on key pickups/hazards). Keep ambient light bright enough that unlit platforms never turn muddy black.
4. **Surface grain & texture**: add subtle noise/grain or hand-authored trim over large flat rects so backgrounds feel crafted rather than sterile solid polygons.
5. **`canvas_item` `.gdshader` hygiene**:
   - Declare `source_color` on color uniforms; `repeat_enable` on scrolling samplers; `hint_screen_texture` for screen effects (never 3.x `SCREEN_TEXTURE`).
   - Keep transparent quad padding `>=` outline pixel width so outlines never clip at sprite edges.

## Anti-Slop Ban List

- **Banned:** raw untextured rectangles/circles standing in for hero/hazards past greybox.
- **Banned:** muddy dark ambient hiding platform edges.
- **Banned:** rainbow bloom/glow masking weak silhouettes.

## Verification

Force-compile `.gdshader` files headless with `godot --headless --path . --script scripts/godot_compile_shaders.gd` and inspect wide + portrait/secondary aspect shots with `godot-visual-qa`.
