---
name: astra-codebase-xray
description: >-
  Use when a bug survives a first fix attempt, behaves unexpectedly across
  modules, or triggers whack-a-mole regressions. Forces root-cause tracing
  (file:line) and a minimal regression test before editing code.
---

# Astra Codebase X-Ray

Stop blind patching. Diagnose the exact root cause before changing a single line.

## Procedure

1. **Freeze edits**: Do not modify source files yet.
2. **Reproduce & capture evidence**: Collect the exact symptom, stderr/console lines, stack trace, or screenshot state.
3. **Trace producer → consumer**:
   - Follow the execution path across files from input/trigger to the state producer to the failing consumer.
   - Check coordinate systems, units, timestep order, lifecycle resets, async races, and stale references.
4. **Report confirmed root cause**:
   - Exact `file:line` where state diverges from expectation.
   - Why the previous fix missed it (or introduced a side effect).
   - Smallest root-cause fix + a deterministic regression check.
5. **Gate & apply**:
   - Wait for user confirmation **only** if the fix changes `docs/plan.md` contracts or public APIs.
   - Otherwise apply the minimal fix and run the regression check + original repro command.

## Anti-Patterns

- Adding try/catch, null guards, or magic offsets to hide symptoms without finding the producer.
- Editing unrelated files in the same patch.
- Repeating a third attempt in a poisoned thread instead of resetting to the last clean commit.
