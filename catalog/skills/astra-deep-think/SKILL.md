---
name: astra-deep-think
description: "Use before writing code on a new feature or milestone to lock architecture, numeric constants, failure modes, and 4 falsifiable pass/fail criteria in docs/plan.md (under 60 lines), anchored to GAME_SPEC.md."
engine: universal
dimension: any
renderers: any
platforms: any
network: any
tags: [workflow, spec, planning, phase-gate]
phase: spec
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/verify-plan.mjs
budget: {lines: 140, tokens: 700}
---

# Astra Deep Think (Spec Lock)

Lock architecture and numeric invariants **before** writing code to prevent Turn-1 foundation mistakes and rewrite spirals.

## Rules

1. **Zero implementation code** in this phase. Only read `GAME_SPEC.md` and write/update `docs/plan.md`.
2. Ask **at most 3 sharp questions** if any invariant or contract is ambiguous.
3. Anchor every qualitative goal with **numbers** (never "smooth", "clean", "fast", or "fun" alone):
   - Unit scale, speeds, gravity, fixed physics tick (`1/60s`), hitbox scale, coyote time, input buffer, draw-call/bundle caps.
4. Keep `docs/plan.md` **under 60 lines** using [plan-template.md](references/plan-template.md).

## Required Sections in `docs/plan.md`

- **File map**: exact paths and single responsibility per module.
- **Constants**: numeric gameplay, physics, camera, UI, or budget limits.
- **Failure modes**: 3 concrete failure modes + safeguard for each.
- **Milestone pass/fail criteria**: 4 falsifiable `PASS`/`FAIL` checks (command or capture).

## Verification

```bash
node scripts/verify-plan.mjs docs/plan.md
```

Do not begin coding until `verify-plan.mjs` prints `PASS` (or the user approves a scope change).
