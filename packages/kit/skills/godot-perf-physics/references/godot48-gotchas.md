# Godot 4.8+ & Jolt Physics Gotchas

## Jolt Physics 3D (Default Since Godot 4.6)
- `face_index` in `intersect_ray()` / `RayCast3D` is `-1` unless `physics/jolt_physics_3d/queries/enable_ray_cast_face_index=true`.
- Lone-body joints treat that body as `node_b` with `node_a` as world (opposite of GodotPhysics3D).
- Frozen kinematic `RigidBody3D` reports no contacts with static/kinematic bodies unless `generate_all_kinematic_contacts` is enabled.
- `WorldBoundaryShape3D` `plane.d` sign flipped in 4.7 to match Godot's convention, and Jolt caps plane size (`world_boundary_shape_size`).
- Shape `margin` shrinks under Jolt (`collision_margin_fraction`) rather than padding.
- `Area3D` fires `body_entered` for `SoftBody3D`—filter via layers/masks.

## General Godot 4.8+ Notes
- `Node3D` no longer calls `_enter_world` / `_exit_world` → handle `NOTIFICATION_ENTER_WORLD` / `NOTIFICATION_EXIT_WORLD` in `_notification()`.
- `AnimationNodeBlendSpace2D.triangles` was removed in 4.8.
- New 4.8 projects enable `rendering/lights_and_shadows/multi_bounce_occlusion/enabled` (changes Forward+ SSAO / AO appearance vs older upgrades).
- `AreaLight3D` and `Tween.tween_await()` landed in 4.7+.
- Never toggle `Area.monitoring` or mutate collision shapes inside physics callbacks → use `set_deferred()` / `call_deferred()`.
- `RigidBody` `body_entered` never fires unless `contact_monitor = true` and `max_contacts_reported > 0`.
