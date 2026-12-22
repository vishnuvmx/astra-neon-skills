---
name: godot-lighting-compat
description: "Use for Godot 4.5+ projects using the Compatibility (GLES3 / Web / low-end mobile) renderer: prevents black meshes, forbids unsupported Forward+ effects (SDFGI, SSIL, SSR, SSAO, volumetric fog), and provides stylized/baked lighting."
engine: godot
dimension: any
renderers: [compatibility]
platforms: any
network: any
tags: [godot, lighting, compatibility, gles3, web, mobile]
phase: visual
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: [godot-lighting-3d, godot-aaa-vfx]
verify_script: scripts/godot_compile_shaders.gd
budget: {lines: 130, tokens: 650}
---

# Godot 4.5+ Compatibility Lighting (`gl_compatibility` / Web / Low-End)

Keep visuals sharp, high-contrast, and fast under GLES3 without relying on unsupported Forward+ passes.

## Hard Renderer Bans

- **Never enable or rely on:** `sdfgi_enabled`, `ssil_enabled`, `ssr_enabled`, `ssao_enabled`, `volumetric_fog_enabled`, or `hint_depth_texture` soft-particle tricks unavailable on Compatibility.
- **Explicit ambient required:** Unlike Forward+/Mobile, Compatibility has **no fallback clear-color ambient** when `WorldEnvironment` is missing—scenes render **pure black**. Always include an explicit `Environment` with `AMBIENT_SOURCE_COLOR` or `AMBIENT_SOURCE_SKY` plus a key light (or unshaded stylized materials).

## Recommended Stylized Stack

- **Locked 4–6 color palette** with clear value stepping (darkest backdrop < midground < crisp hero/hazard).
- **Blob contact shadow decals / quads** directly beneath moving entities instead of heavy real-time shadow cascades.
- **Subtle surface grain / noise texture** blended gently over flat albedo fills so meshes never look like sterile plastic primitives.
- **`.gdshader` hygiene**: use `source_color`, `repeat_enable`, keep texture samples minimal, avoid heavy `discard` overdraw on tiled mobile GPUs, and use `highp` for scrolling UV/time math.

## Verification

1. Run `python scripts/audit_godot_project.py --project .` (must pass with **0** Forward+-only flags!).
2. Force-compile shaders headless: `godot --headless --path . --script scripts/godot_compile_shaders.gd`.
3. Inspect captures via `godot-visual-qa`.
