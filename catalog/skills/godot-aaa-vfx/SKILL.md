---
name: godot-aaa-vfx
description: "Use when authoring studio-grade 3D/2.5D VFX in Godot 4.5+ (Forward+ / Mobile): 5-beat choreography, distinct 3D silhouettes, depth-softened contact rims, NaN-safe shaders, and bone/audio coupling."
engine: godot
dimension: [3d, 2.5d]
renderers: [forward_plus, mobile]
platforms: any
network: any
tags: [godot, vfx, shaders, particles, 3d]
phase: visual
tier: any
depends_on: [godot-lighting-3d]
conflicts_with: [godot-lighting-compat]
verify_script: scripts/godot_compile_shaders.gd
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ AAA VFX Craft (`Forward+` / `Mobile`)

Build studio-grade real-time VFX: bold readable silhouettes, 5-beat timing, depth-softened contact, zero runtime allocations, and selective HDR glow.

## Six Non-Negotiable Laws

1. **Shape and value before bloom**: every effect must read cleanly with `glow_enabled = false`. Keep bloom selective (`glow_hdr_threshold >= 1.15`, intensity `0.25–0.45`).
2. **5-beat choreography**: sequence *Anticipation* (socket buildup / inward suction) → *Telegraph* (exact hitbox footprint) → *Hold + Impact Climax* (`50–110ms` stillness/dip before 1–3 frame punch + shockwave) → *Sustained Payload* → *Cooling Aftermath* (scorch `Decal`, settling embers/smoke).
3. **Anti-"spinning circle" 3D topology**: distinct abilities require distinct silhouettes (linear rails, 60° cones, orthogonal cages, `RibbonTrailMesh` slashes, spline tendrils, fault-line ruptures)—never recolored spinning toruses.
4. **Depth-softened scene integration**: sample `hint_depth_texture` in transparent spatial shaders to fade hard intersections and paint luminous contact rims where VFX hit floors/walls. On 4.8+ compositor effects after the transparent pass, set `access_resolved_depth = true`.
5. **Zero-alloc, NaN-safe, deterministic**: pre-warm `GPUParticles3D` and pooled VFX scenes at load. Guard fractional powers/normals with `pow(max(0.0001, x), p)` and `normalize(v + vec3(1e-5))` so one `NaN` pixel never blacks out HDR glow.
6. **Character, camera, and audio coupling**: anchor casts to `BoneAttachment3D` sockets, trigger hit-stop/trauma shake (`godot-game-feel`), and sync SFX (`godot-audio-buses`).

See [vfx-patterns.md](references/vfx-patterns.md) for the NaN-safe depth-fade contact-rim `.gdshader`.

## Verification

Compile shaders headless via `godot --headless --path . --script scripts/godot_compile_shaders.gd` and capture an **unpaused motion sequence** (anticipation → impact → aftermath), never a single still frame.
