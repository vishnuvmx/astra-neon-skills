---
name: web-capture-qa
description: "Use ONLY for Three.js / HTML5 browser games (engine: web) to run Playwright console/HTTP soak tests and capture 1280x720 desktop plus 390x844 mobile HUD screenshots."
engine: web
dimension: any
renderers: any
platforms: [web, desktop]
network: any
tags: [web, playwright, capture, qa]
phase: ui
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/three_capture_template.mjs
budget: {lines: 120, tokens: 600}
---

# Web / Three.js Playwright Capture QA (`engine: web`)

Strictly scoped to browser/Three.js projects—never mounted into Godot projects.

## Usage

```bash
node scripts/three_capture_template.mjs --url http://127.0.0.1:4173 --out captures/
```

Requires `playwright` installed in the target web project (`npm i -D playwright`).

## Verification Requirements

- Fails hard on any `console.error`, uncaught `pageerror`, or HTTP status `>= 400`.
- Captures `gameplay.png` (`1280x720`), `hud-narrow.png` (`390x844`), and optional `overview.png` / `action.png` if `?capture=1` exposes `window.__ASTRA_CAPTURE_VIEW`.
- Confirm zero HUD overlap, tabular numerals (`font-variant-numeric: tabular-nums` for CSS HUDs), and readable figure-ground contrast across both viewports.
