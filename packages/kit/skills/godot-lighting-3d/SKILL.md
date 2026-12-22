---
name: godot-lighting-3d
description: "Use when tuning Godot 4.5+ 3D/2.5D lighting, WorldEnvironment (AgX), Fresnel rim, fog, contact shadows, and .gdshader effects under Forward+ or Mobile renderers."
engine: godot
dimension: [3d, 2.5d]
renderers: [forward_plus, mobile]
platforms: any
network: any
tags: [godot, lighting, shaders, 3d, forward_plus, mobile]
phase: visual
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: [godot-lighting-2d, godot-lighting-compat]
verify_script: scripts/godot_compile_shaders.gd
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ 3D Lighting & Shaders (`Forward+` / `Mobile`)

Build crisp figure-ground contrast with deliberate layers—**authored forms → PBR materials → lighting → selective glow**.

## Mandatory Rules

1. **Tonemapper first**: set `Environment.TONE_MAPPER_AGX` before tuning light energy or glow (`glow_hdr_threshold >= 1.15`, `glow_intensity: 0.25–0.45`). Only one `WorldEnvironment` applies per world.
2. **3-layer separation**: directional key light (grounded shadows) + sky/fill ambient (preserving shadow form) + subtle Fresnel rim (`pow(1.0 - max(dot(N, V), 0.0), 3.0)`) + horizon depth fog.
3. **Renderer discipline**: `mobile` has **no** SDFGI, SSIL, SSR, SSAO, or volumetric fog—verify feature availability against `GAME_SPEC.md`. New Godot 4.8+ projects enable `multi_bounce_occlusion/enabled` by default.
4. **`.gdshader` hygiene**:
   - Always use `source_color` on color uniforms (else treated as raw linear / washed out).
   - Use `ALPHA_SCISSOR_THRESHOLD` for hard cutouts (never write `ALPHA` on opaque meshes or shadows & SSAO drop!).
   - Use `hint_screen_texture` (not 3.x `SCREEN_TEXTURE`), `repeat_enable` on scrolling samplers, normalize interpolated normals in `fragment()`, guard `TIME` rollover (`3600s`).

## Explicit Anti-Slop Ban List

- **Banned:** crude blocky primitives relying on emissive glow to look "stylized".
- **Banned:** muddy grey/brown ambient washing out figure-ground contrast.
- **Banned:** flat plastic materials (uniform default roughness/albedo with zero surface grain or normal/roughness breakup).

## Verification

Force-compile every `.gdshader` headless (since `load()` is lazy):
```bash
godot --headless --path . --script scripts/godot_compile_shaders.gd
```
Then see [lighting-3d-recipes.md](references/lighting-3d-recipes.md) for AgX, rim, and dissolve recipes and inspect frames via `godot-visual-qa`.
