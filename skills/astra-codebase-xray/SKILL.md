---
name: astra-codebase-xray
description: "Use when a bug survives a first fix attempt, causes whack-a-mole regressions, or behaves unexpectedly across files. Freezes edits, traces root cause (file:line), and requires a regression test."
engine: universal
dimension: any
renderers: any
platforms: any
network: any
tags: [workflow, debugging, root-cause]
phase: any
tier: any
depends_on: []
conflicts_with: []
verify_script: none
budget: {lines: 120, tokens: 600}
---

# Astra Codebase X-Ray

Stop blind patching. Diagnose the confirmed root cause before touching source files.

## Procedure

1. **Freeze edits**: Do not modify source files during diagnosis.
2. **Collect evidence**: Exact symptom, error/stderr lines, stack trace, frame/capture state.
3. **Trace producer → consumer**: Follow execution across files from input/trigger to the state producer to the failing consumer (units, coordinate spaces, physics tick order, deferred calls, async races, stale references).
4. **Report confirmed root cause**:
   - Exact `file:line` where state diverges from expectation.
   - Why the previous fix missed it (or introduced a regression).
   - Minimal root-cause fix + deterministic regression test.
5. **Apply & verify**: Ask user confirmation only if changing `GAME_SPEC.md` or `docs/plan.md` contracts; otherwise apply the minimal fix and re-run both the regression test and original repro command.

## Anti-Patterns (Banned)

- Adding speculative `try`/null guards or magic offsets to hide symptoms.
- Editing unrelated files in the same patch.
- Attempting a 3rd patch in a poisoned thread instead of applying the two-strike reset rule.
