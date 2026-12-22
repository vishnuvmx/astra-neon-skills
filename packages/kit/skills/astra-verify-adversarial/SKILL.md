---
name: astra-verify-adversarial
description: "Use after implementing a feature or milestone to stress-test with headless soak runs, 3x state-reset torture tests, dumb-player input exploits, and boundary sweeps before claiming completion."
engine: universal
dimension: any
renderers: any
platforms: any
network: any
tags: [workflow, testing, qa, adversarial]
phase: any
tier: any
depends_on: []
conflicts_with: []
verify_script: none
budget: {lines: 140, tokens: 700}
---

# Astra Verify Adversarial

Try to break the build before the user does. Happy-path checks are never enough.

## Mandatory Checks

1. **Soak run (zero errors)**: Sustained headless loop/test run with exit `0`, zero stderr errors, zero missing resource/404 errors.
2. **State-reset torture test**: Cycle `Start -> Active -> Pause -> Game Over -> Restart` at least **3×**. Assert score, timers, entities, velocity, signals, and pools reset identically every run (zero leaked timers or doubled listeners).
3. **Dumb-player exploit sweep**: Hold movement nonstop, mash primary action, press opposite keys (`Left+Right`, `Up+Down`), trigger rapid pause/resume at edges. Confirm zero tunneling, NaN values, softlocks, or uncaught exceptions.
4. **Boundary / high-speed sweep**: Max velocity/dash vs thin triggers/walls; empty, huge, or malformed inputs.
5. **Godot-specific checks**: When working in Godot, run every item in [godot-physics-checks.md](references/godot-physics-checks.md).

## Verification Output

Report a compact table: `check | command | PASS/FAIL | defect`. Fix every `FAIL` at the root cause (`astra-codebase-xray`) and re-run.
