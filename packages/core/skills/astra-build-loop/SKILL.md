---
name: astra-build-loop
description: >-
  Use during milestone implementation to enforce a build-verify-inspect-fix
  loop with milestone commits and a 2-strike reset rule. Pair with /goal or a
  Stop hook when true autonomous loop enforcement is required.
---

# Astra Build Loop

Enforce inside-turn discipline. Note that Markdown alone **cannot** prevent an agent from stopping early—pair this skill with Antigravity `/goal` or `@astra-neon/hooks` (`Stop` hook) for harness-enforced persistence.

## Workflow

1. **Check the contract**: Read `docs/plan.md`. Implement **only** the active milestone (e.g., Graybox before shaders/UI).
2. **Build small, verify deterministically**:
   - After each vertical change, run the project's black-box verifier (test suite, strict headless runner, or capture script) via `node scripts/astra/verify-loop-gate.mjs --cmd "<cmd>"` to get a compact `PASS`/`FAIL` summary without flooding context.
3. **Inspect real output**:
   - Never claim a UI, game, or script works without reading real command output, exit codes, and screenshots (when visual).
4. **Fix defects and re-verify**:
   - Loop until every Milestone criterion in `docs/plan.md` passes with real proof.
5. **Commit clean checkpoints & log continuity**:
   - Once verified, commit the working milestone (`git commit -m "milestone-1-graybox"`) before starting visuals/polish in a **fresh thread**.
   - For multi-session projects, maintain a compact `artifacts/game-progress.md` (current intent, locked decisions, completed milestones, open defects, next action) so fresh threads resume cleanly with zero context poisoning.

## Hard Guardrails

- **2-Strike Reset Rule**: If the same bug survives 2 fix attempts in a long thread, **stop patching**. Revert messy edits, open a clean thread, and invoke `astra-codebase-xray` on the committed code.
- **No mixing passes**: Do not tune core physics/logic, custom shaders, and HUD polish in the same pass.
- **Output diet**: Report only files changed, verification proof (`PASS`/`FAIL`), and bugs fixed.
