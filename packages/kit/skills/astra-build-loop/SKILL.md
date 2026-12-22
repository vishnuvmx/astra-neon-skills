---
name: astra-build-loop
description: "Use during milestone implementation to enforce phase-gated build-verify-inspect-fix discipline, git checkpoints, artifacts/game-progress.md continuity, and the two-strike reset rule."
engine: universal
dimension: any
renderers: any
platforms: any
network: any
tags: [workflow, loop, checkpoints, phase-gate]
phase: any
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/verify-loop-gate.mjs
budget: {lines: 150, tokens: 750}
---

# Astra Build Loop (Phase-Gated)

Enforce strict inside-turn discipline. Markdown alone **cannot** stop an agent from exiting early—pair with Antigravity `/goal` or the `Stop` hook in `astra-persistent-harness` when autonomous enforcement is needed.

## Phase Gates (Commit After Each Passing Gate)

1. **Spec Lock** → `GAME_SPEC.md` + verified `docs/plan.md`
2. **Greybox Core Loop** → movement, physics, state resets, zero art/shaders (`git commit -m "milestone-greybox"`)
3. **Level & Camera** → locked unit scale, sightlines, camera framing (`git commit -m "milestone-level-camera"`)
4. **Visual / Art Pass (fresh session)** → palette, lighting, PBR/stylized forms, shaders (`git commit -m "milestone-visual"`)
5. **UI / HUD Pass (fresh session)** → `Theme`, anchors, multi-aspect captures (`git commit -m "milestone-ui"`)
6. **Juice & Audio** → hit-stop, trauma shake, tweens, audio buses (`git commit -m "milestone-juice-audio"`)
7. **Export / Perf Audit** → p95 frame time, bundle/export checks, release build smoke (`git commit -m "milestone-export-perf"`)

## Loop Inside Any Gate

1. Read `AGENTS.md`, `GAME_SPEC.md`, and `docs/plan.md`. Implement **only** the active gate.
2. Run the gate verifier through the compact wrapper:
   ```bash
   node scripts/verify-loop-gate.mjs --cmd "<verify-cmd>"
   ```
3. Inspect real output / captures; fix root causes; re-verify.
4. Update `artifacts/game-progress.md` (intent, locked decisions, completed gates, open defects, next action) and commit cleanly before starting the next session.

## Two-Strike Reset Rule

If the same bug survives **2 fix attempts** or regresses physics/core invariants: **stop patching**, revert messy edits (`git checkout -- .`), open a **fresh session**, and invoke `astra-codebase-xray`.
