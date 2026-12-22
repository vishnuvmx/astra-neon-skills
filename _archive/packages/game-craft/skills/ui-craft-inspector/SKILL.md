---
name: ui-craft-inspector
description: >-
  Use when designing, polishing, or auditing game HUDs and overlays to enforce
  a 3-cluster ceiling, tabular numerals, 16px safe margins, responsive desktop
  and 390x844 layouts, and cohesive non-generic visual styling.
---

# UI Craft Inspector

Replace vague "clean UI" goals with falsifiable layout and readability rules.

## Hard Rules

- **Max 3 HUD clusters** during active gameplay (e.g., top-left score/streak, top-right pause/audio, bottom-center minimal charge/ability meter).
- **Tabular numerals** (`font-variant-numeric: tabular-nums`) on all rapidly updating scores, timers, and speeds so layout never jitters.
- **Safe margins**: minimum `16px` from all viewport edges (plus safe-area inset support on mobile).
- **No generic neon-on-black defaults**: derive palette, typography, and border radii from `docs/DESIGN.md` and `refs/`.
- **Responsive check**: verify both `1280x720` (desktop) and `390x844` (narrow mobile) with zero overlapping controls or clipped text.

See [hud-checklist.md](./references/hud-checklist.md) for the exact defect audit table. Re-capture both viewports via `capture-harness-builder` and inspect with `astra-multimodal-qa` after every fix.
