# Godot 4.5+ / Jolt Adversarial Checks

- Verify `collision_layer` vs `collision_mask` symmetry (A detects B iff B's layer bit is in A's mask).
- Confirm no `Area.monitoring` or shape mutation happens inside enter/exit callbacks (use `set_deferred()` / `call_deferred()`).
- Confirm `RigidBody` nodes are never moved via `.position` (use impulses, forces, or `_integrate_forces`).
- Confirm `continuous_cd` is enabled on fast projectiles/dashes to stop thin-wall tunneling.
- **Jolt 3D (default 4.6+):** check `face_index` (`-1` unless enabled), lone-body joint slot order, frozen kinematic contacts, and `WorldBoundaryShape3D` `plane.d` sign (flipped in 4.7).
- Confirm `Node3D` hooks use `NOTIFICATION_ENTER_WORLD` / `NOTIFICATION_EXIT_WORLD` on 4.8+ (not removed `_enter_world`/`_exit_world`).
