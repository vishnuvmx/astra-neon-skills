---
name: godot-physics-input
description: "Use when implementing Godot 4.5+ physics, collision layers/masks, CharacterBody movement, coyote time, input buffering, decoupled hitboxes/hurtboxes, RayCast queries, or Jolt 3D troubleshooting."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, physics, input, collision, jolt]
phase: greybox
tier: any
depends_on: [godot-gdscript-architecture]
conflicts_with: []
verify_script: scripts/audit_godot_project.py
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ Physics, Collision & Input

Build crisp, deterministic physics with zero tunneling, zero layer accidents, and forgiving game-feel input windows.

## Mandatory Rules

1. **Fixed `_physics_process(delta)` discipline**: run all movement, rays, `direct_space_state` queries, and state transitions inside `_physics_process` at the locked tick from `GAME_SPEC.md` (default `60 Hz`).
2. **Named collision layers & masks**: name every active physics bit in `project.godot` (`[layer_names]`), never leave physics bodies at `collision_mask = 0` unintentionally, and document your project layer table using [layer-mask-table.md](references/layer-mask-table.md).
3. **Forgiving platformer/action input**:
   - **Coyote time**: `80–120ms` grace window after leaving floor.
   - **Input buffer**: `100–140ms` pre-landing action queue.
   - **Decoupled hitbox/hurtbox**: keep player hurtbox `~15%` smaller than visual silhouette (`Area` with dedicated layers, never raw body overlap).
4. **Deferred physics mutations**: never toggle `monitoring`, `disabled`, or add/remove collision shapes inside enter/exit callbacks → use `set_deferred()` / `call_deferred()`.
5. **`RigidBody` safety**: move via forces, impulses, or `_integrate_forces`, never `.position`. Enable `continuous_cd` on fast projectiles/dashes.
6. **Jolt 3D (default 4.6+)**: verify `3d/physics_engine="Jolt Physics"` in `project.godot`. Watch `face_index == -1`, lone-body joint slot order, frozen kinematic contacts, and `WorldBoundaryShape3D` `plane.d` sign flip (4.7+).

## Verification

- Static check: `python scripts/audit_godot_project.py --project .` (flags zero/missing masks and unsafe callbacks).
- Runtime check: run `astra-verify-adversarial` (high-speed sweep, opposite keys, rapid pause/resume).
