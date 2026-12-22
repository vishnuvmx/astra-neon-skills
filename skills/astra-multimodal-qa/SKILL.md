---
name: astra-multimodal-qa
description: >-
  Use after capturing game or UI screenshots to inspect gameplay framing,
  45-degree overview, mid-action VFX, desktop plus 390x844 HUD layouts, and
  score against the 10-category AAA visual scorecard before claiming completion.
---

# Astra Multimodal QA

Inspect actual rendered frames—never assume visuals pass because the build succeeded.

**Core art-direction law:** Glow does not make primitives look AAA. Build authored forms first, then materials, then lighting, then effects—in that order.

## Required Capture Set

1. **Gameplay camera**: hero silhouette clarity, lane/obstacle readability, grounded contact shadows.
2. **45-deg elevated overview**: clipping, floating props, seam gaps, out-of-bounds geometry, blind spots.
3. **Mid-action VFX / motion**: anticipation, impact contact, and aftermath (stills alone cannot prove animation or VFX timing).
4. **HUD (`1280x720` + `390x844`)**: safe margins, zero overlap, tabular numerals, contrast against bright & dark frames.

## Scoring & Pass Procedure

1. Open every captured image and score against the 10-category rubric in [qa-rubric.md](./references/qa-rubric.md).
2. **Thresholds**:
   - **Premium**: every category `>= 2`, average `>= 2.3`, renderer diagnostics reported.
   - **Showcase**: no category `< 2`, at least 6 at `3`, average `>= 2.7`, before/after perf evidence.
3. Check for **automatic failures** (primitive hero + glow, generic stat-card HUD, fog/bloom hiding missing geometry, UI overlapping play path, missing active-play proof).
4. Fix every blocker/major defect **without altering physics constants**, then re-capture and re-score the affected views.
