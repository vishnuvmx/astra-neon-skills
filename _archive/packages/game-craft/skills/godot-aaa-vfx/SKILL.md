---
name: godot-aaa-vfx
description: >-
  Use when authoring studio-grade real-time VFX in Godot 4.8+ (combat abilities,
  melee slashes, explosions, shields, portals, trails, impact frames) with
  5-beat timing, depth-softened contact rims, NaN-safe shaders, and distinct 3D
  silhouettes.
---

# Godot 4.8+ AAA VFX Craft

Build real-time VFX with studio craft: bold readable shapes, disciplined 5-beat choreography, depth-softened scene contact, zero-allocation updates, and selective HDR glow.

## Six Non-Negotiable Laws

1. **Shape and value before bloom**: Every effect must read as a crisp dark-to-bright silhouette with `glow_enabled = false`. Keep `Environment` glow selective (`glow_hdr_threshold >= 1.15`, restrained intensity `0.25–0.45`).
2. **5-beat choreography**: Never ship flat loops or instant pop-ins. Sequence: *Anticipation* (socket buildup / inward suction) → *Telegraph* (readable lane/threat shape) → *Hold + Impact Climax* (`50–110ms` stillness/dip before a 1–3 frame visual punch + shockwave) → *Sustained Payload* → *Cooling Aftermath* (scorch `Decal`, embers, settling smoke).
3. **Anti-"spinning circle" 3D topology diversity**: Distinct abilities/weapons require distinct silhouettes (linear rails, 60° cones, orthogonal cages, `RibbonTrailMesh` slashes, spline tendrils, fault-line ruptures)—never recolored spinning toruses.
4. **Depth-softened scene integration**: Sample `hint_depth_texture` in transparent spatial shaders to fade hard intersections and paint luminous contact rims where shields, smoke, or beams meet floors and walls. (For 4.8 compositor effects after the transparent pass, set `access_resolved_depth = true`.)
5. **Zero-alloc, NaN-safe, deterministic**: Pre-warm `GPUParticles3D` and pooled VFX scenes at load. Guard fractional GLSL powers and normals with `pow(max(0.0001, x), p)` and `normalize(v + vec3(1e-5))`—a single `NaN` pixel can black out an HDR bloom buffer.
6. **Character, camera, and audio coupling**: Anchor casts/muzzles to `BoneAttachment3D` sockets, pulse character Fresnel rim, trigger hit-stop/trauma shake (`audio-sync-synth`), and align phase-specific SFX.

See [vfx-patterns.md](./references/vfx-patterns.md) for a NaN-safe Godot 4.8+ depth-fade contact-rim `.gdshader` and motion-capture verification rules.
