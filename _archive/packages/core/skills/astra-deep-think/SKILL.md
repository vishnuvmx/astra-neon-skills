---
name: astra-deep-think
description: >-
  Use before writing code on a new feature, vertical slice, or game milestone to
  lock architecture, concrete numeric constants, failure modes, and falsifiable
  pass/fail criteria in docs/plan.md (under 60 lines).
---

# Astra Deep Think (Spec Lock)

Lock architectural decisions **before** writing implementation code to stop Turn-1 foundation mistakes and rewrite spirals.

## Rules

1. **Zero implementation code** in this phase. Only write or update `docs/plan.md` (and `docs/DESIGN.md` if explicitly requested).
2. If anything critical is ambiguous, ask **at most 3 sharp questions** before locking the plan.
3. Anchor every qualitative goal with **concrete numbers** (never "smooth", "clean", "fast", or "fun" alone):
   - Dimensions, lanes, speeds, gravity, fixed timestep (`1/60s`), hitbox scale, coyote time, input buffer, draw-call or bundle budget.
4. Keep `docs/plan.md` **under 60 lines** using [plan-template.md](./references/plan-template.md).

## Required Sections in `docs/plan.md`

- **File map**: exact paths and single responsibility per module.
- **Constants**: numeric gameplay, physics, performance, or API limits.
- **Failure modes**: 3 concrete ways this breaks + the safeguard for each.
- **Milestone 1 criteria**: 4 falsifiable `PASS`/`FAIL` checks (command or visual view).

## Zero-Token Verification

Run after writing `docs/plan.md`:

```bash
node scripts/verify-plan.mjs docs/plan.md
```

(Relative to this skill's directory: `../../scripts/verify-plan.mjs`, or your project copy under `scripts/astra/verify-plan.mjs`.)

Do not start coding until `verify-plan.mjs` prints `PASS` and the user approves any major scope change.
