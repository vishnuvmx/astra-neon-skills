---
name: web-threejs-lighting
description: "Use ONLY for Three.js / WebGL browser games (engine: web) to configure HemisphereLight + DirectionalLight, blob contact shadows, FogExp2, ACES tone mapping, and selective HDR bloom."
engine: web
dimension: [3d, 2.5d]
renderers: any
platforms: [web, desktop]
network: any
tags: [web, threejs, lighting, bloom]
phase: visual
tier: any
depends_on: []
conflicts_with: []
verify_script: none
budget: {lines: 120, tokens: 600}
---

# Three.js Web Lighting & Selective Bloom (`engine: web`)

Kept strictly separate from Godot skills so browser-only rules never leak into Godot projects.

## Starting Anchors (Integrated-GPU Friendly)

- `HemisphereLight(skyColor, groundColor, 0.55–0.85)` + `DirectionalLight(keyColor, 1.8–2.6)`
- Soft blob contact shadow decal directly beneath moving entities
- `THREE.FogExp2` or linear `Fog` starting beyond active reaction zone (`near >= 25m`, `far <= 95m`)
- ACES filmic tone mapping + selective bloom (`luminanceThreshold >= 1.15`, `intensity: 0.25–0.45`)

## Anti-Slop Rules

- Never rely on bloom or fog to hide primitive placeholder geometry.
- Keep `WebGLRenderer` active for raw GLSL `ShaderMaterial` (`WebGPURenderer` requires TSL node materials).

## Verification

Capture desktop + mobile via `web-capture-qa` (`scripts/three_capture_template.mjs`) and confirm zero console errors and clear hero silhouette separation.
