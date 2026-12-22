# 4-Prompt Game Pipeline

## 1. Lock the Spec & Numbers (Zero Code)

```markdown
Use astra-deep-think. Do NOT write game code yet.

I want to build a vertical slice of [brief 2-sentence game pitch] in [Godot 4 / Three.js].
Core 30-second loop: [e.g., sprint -> dodge hazards -> chain near-misses -> finish track].
Target hardware: integrated GPU / HTML5 / Android (keep draw calls low).

Before creating docs/plan.md, ask me at most 3 sharp questions if anything critical is ambiguous.
Then write docs/plan.md (under 60 lines) locking:
- Exact file map and module responsibilities
- Concrete physics numbers (speed, gravity, coyote time, hitbox scale, 1/60s fixed timestep)
- 3 anticipated failure modes and safeguards
- 4 falsifiable pass/fail criteria for Milestone 1 (Graybox)
Verify it with verify-plan.mjs.
```

## 2. Build Only the Graybox + Automated Proof (Orchestrator + `/goal`)

```markdown
/goal
Use astra-build-loop, astra-verify-adversarial, and capture-harness-builder.

Implement ONLY Milestone 1 (Playable Graybox) from docs/plan.md.
Rules:
- Fixed timestep (1/60s), zero placeholder asset 404s, clean state reset on restart.
- Keep player hurtbox 15% smaller than visual bounds; add 100ms coyote time and 120ms input buffer.
- Wire up the strict capture harness (godot_strict_run.py or three_capture_template.mjs).

Do NOT stop until:
1. Headless/Playwright soak test passes with 0 console/stderr errors.
2. State-reset torture test passes (Play -> Pause -> Game Over -> Restart 3x).
3. Dumb-player exploit test passes (holding keys nonstop, mashing jump, opposite keys).
4. Gameplay + elevated overview screenshots prove zero clipping or gaps.
```

Play for 60 seconds, tune physics numbers if needed, then `git commit -m "milestone-1-graybox"`.

## 3. Fresh Thread for Visuals, Shaders & UI

Open a **fresh thread**, drop 2–3 screenshots into `refs/`, write a 15-line `docs/DESIGN.md`, then run:

```markdown
/goal
Use asset-foundry-3d-2d, shader-lighting-craft, ui-craft-inspector, audio-sync-synth, and astra-multimodal-qa.

Upgrade Milestone 1 to our visual target without altering core physics constants.
- Inspect docs/DESIGN.md and refs/ (and run audit_assets.mjs if assets/ has files).
- Lighting & depth: key + fill + subtle Fresnel rim + horizon depth fog + grounded contact shadows (bloom threshold >= 1.15).
- Game feel: 40ms hit-stop, subtle camera kick, pooled impact particles, procedural SFX.
- HUD: max 3 clean clusters, tabular numerals, 16px safe margins, zero generic neon-on-black defaults.

Capture and inspect gameplay, 45-deg overview, mid-action VFX, and desktop + 390x844 HUD. Fix every blocker/major defect and re-capture proof.
```

## 4. Debug With X-Ray (Never Blindly Patch)

```markdown
STOP editing code. Use astra-codebase-xray.

Observed bug: [exact symptom + error/screenshot].
1. Trace the execution path and state producer across files.
2. Report the confirmed root cause (file:line) and why the last fix missed it.
3. Propose the smallest root-cause fix + a regression test.
Wait for my OK only if it requires changing docs/plan.md; otherwise apply the fix and verify via capture-harness-builder.
```
