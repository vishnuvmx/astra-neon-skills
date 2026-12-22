---
name: astra-verify-adversarial
description: >-
  Use after implementing a feature or game milestone to break it deliberately
  with soak runs, state-reset torture tests, and adversarial/dumb-player inputs
  before declaring work done.
---

# Astra Verify Adversarial

Try to break the build before the user does. Treat happy-path checks as insufficient.

## Mandatory Checks

1. **Soak test (zero errors)**:
   - Run the headless game/app loop or test suite across sustained ticks/requests (e.g., 60Hz and 120Hz or repeated batches).
   - Require exit code `0`, zero stderr errors, zero console errors, zero 404s.
2. **State-reset torture test**:
   - Cycle `Start -> Active -> Pause -> Game Over/Error -> Restart` at least **3 times**.
   - Assert score, timers, entities, listeners, velocity, and pooled objects reset identically on every restart (no leaked timers, doubled listeners, or phantom state).
3. **Dumb-player / adversarial input test**:
   - Hold movement/action keys nonstop; mash primary action rapidly; press opposite keys simultaneously (`Left+Right`, `Up+Down`); trigger actions at boundaries (`0`, max, rapid pause/resume).
   - Verify no out-of-bounds tunneling, NaN positions, softlocks, or uncaught exceptions.
4. **High-speed / boundary sweep** (when physics or parsing applies):
   - Test max dash/velocity against thin triggers/colliders; empty/oversized/malformed inputs for parsers/APIs.
5. **Godot 4.8+ / Jolt 3D physics checks** (when applicable):
   - Check `collision_layer` vs `collision_mask` (A detects B iff B's layer is in A's mask); toggle `monitoring` with `set_deferred()` inside enter/exit signals.
   - Verify `continuous_cd` on fast `RigidBody` projectiles/dashes and never move `RigidBody` via `position` (use forces or `_integrate_forces`).
   - Under Jolt: remember `face_index` is `-1` unless enabled, frozen kinematic bodies report no contacts by default, and `WorldBoundaryShape3D` `plane.d` sign flipped in 4.7.

## Output Format

Report a compact table or bullet list:
- Check name -> command/script -> `PASS`/`FAIL` -> exact defect (if any).
Fix every `FAIL` at the root cause (`astra-codebase-xray`) and re-run all checks.
