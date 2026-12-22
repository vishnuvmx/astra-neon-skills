---
name: shader-lighting-craft
description: >-
  Use when tuning game lighting, stylized shaders, fog, contact shadows, bloom,
  or Godot 4.8+ .gdshader effects (dissolve, rim, screen distortion) without
  altering core physics constants or blowing out frame budgets.
---

# Shader & Lighting Craft (Godot 4.8+ & Three.js)

Build clear figure-ground separation with cheap, deliberate layers—never hide flat lighting behind heavy bloom.

## Mandatory 3-Layer Stack

1. **Key + fill contrast**: One directional key light casting grounded contact shadows plus cool/soft fill/sky ambient so shadowed faces retain form.
2. **Subtle Fresnel rim**: Edge-highlight hero and interactive hazards in view/world space so silhouettes pop against busy backgrounds.
3. **Horizon depth fog**: Smooth atmospheric cue separating foreground hazards from background skybox/scenery.

## Godot 4.8+ Rendering & `.gdshader` Rules

- **Check renderer first** (`rendering/renderer/rendering_method`): `mobile` and `gl_compatibility` lack SDFGI, SSIL, SSR, and volumetric fog (and `mobile` lacks SSAO). Never build core look on unavailable passes.
- **Tonemapper before glow**: Pick `Environment.TONE_MAPPER_AGX` (or ACES/Filmic) before tuning light energy or glow (`threshold >= 1.15`, low intensity). Note Godot 4.8 enables `multi_bounce_occlusion/enabled` by default on new projects.
- **Never write `ALPHA` for opaque/cutout meshes** (it forces the transparent pass, losing shadows & SSAO); use `ALPHA_SCISSOR_THRESHOLD`.
- **Use `source_color`** on color uniforms (else treated as raw linear and washed out), `hint_screen_texture` (not 3.x `SCREEN_TEXTURE`), `repeat_enable` for scrolling UVs, and `access_resolved_depth` for 4.8 compositor effects after the transparent pass.
- **Effect math hygiene**: Normalize interpolated normals in `fragment()`, never reverse `smoothstep` edges (`1.0 - smoothstep(0.5, 1.0, d)`), start dissolve cutoff at `amount * (1.0 + edge) - edge` (no specks at `0.0`), and guard `TIME` rollover (`3600s`).
- **Force headless shader compile**: `load()` alone is lazy—run `scripts/astra/godot_compile_shaders.gd` (calls `get_shader_uniform_list()`) and grep for `SHADER ERROR`.

See [lighting-recipes.md](./references/lighting-recipes.md) for Godot 4.8 `.gdshader` and `WorldEnvironment` recipes. Verify visually with `astra-multimodal-qa`.
