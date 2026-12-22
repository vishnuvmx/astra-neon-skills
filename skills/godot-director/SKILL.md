---
name: godot-director
description: "Bootstrapping intake meta-skill for new or existing Godot 4.5+ projects. Asks up to 8 decision-driving questions (or reads project_intake.json), generates GAME_SPEC.md and a lean AGENTS.md router, and mounts only conflict-free matching skills into .agents/skills/."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [director, intake, bootstrap, router, spec]
phase: spec
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/sort_and_mount.py
budget: {lines: 180, tokens: 950}
---

# Godot Director (Intake & Router)

Single entry-point meta-skill for bootstrapping any fresh or existing Godot 4.5+ project without bloating prompt context or mixing incompatible skills.

## Mode 1: Interactive Intake (Max 8 Sharp Questions)

Ask **only** unanswered questions (never exceed 8 total), then write `project_intake.json`:

1. **Dimension & core loop:** `2d`, `2.5d`, or `3d` + 1-sentence 30-second loop.
2. **Renderer & platforms:** `forward_plus`, `mobile`, or `compatibility` + targets (`desktop`, `android`, `web`).
3. **Art direction & palette:** mood/style + 4–6 hex anchors (or "propose 5-hex palette").
4. **Explicit ban-list:** visual/UI defaults to forbid (e.g., neon-on-black slop, heavy drop shadows, raw primitives).
5. **World scale & physics tick:** `1 unit = 1m` (3D) or `1m = 64px` (2D), fixed tick (default `60` Hz).
6. **Networking & scope tier:** `solo`, `coop_local`, or `online`; tier `jam` or `production`.
7. **Target Godot version:** `4.5`, `4.6`, `4.7`, `4.8`, or `latest`.
8. **Available tooling:** `godot` CLI path (`"godot"` or absolute path), optional Godot MCP / Blockbench MCP availability.

## Mode 2: Deterministic Setup (`project_intake.json`)

Validate against [project_intake.schema.json](schemas/project_intake.schema.json) and run:

```bash
python scripts/sort_and_mount.py --intake project_intake.json --target . --mode copy
```

Use `--dry-run` to preview mounted/rejected skills, `--mode symlink` for live links (requires Developer Mode/admin on Windows), and `--json` for machine output.

## Outputs Written

- `GAME_SPEC.md` (created if absent; `--force-spec` to overwrite): locked palette, unit scale, core loop, non-goals, controls, invariants.
- `AGENTS.md`: lean router (~80–130 lines) updated **only** inside `<!-- AUTO-ROUTER:START -->` / `<!-- AUTO-ROUTER:END -->` so human rules outside survive re-runs.
- `GEMINI.md`: thin pointer stub to `AGENTS.md` (Codex reads `AGENTS.md` natively; no `CLAUDE.md` or `.cursor/rules/` emitted).
- `.agents/skills/<name>/`: only matching, conflict-free skills.
- `.agents/skill-manifest.json`: mounted skills, rejected skills with reasons, and missing-tool warnings.

## Fallback When Tooling Is Missing

- If `godot` CLI is absent, still mount skills and generate docs; record warning in `.agents/skill-manifest.json` and pause headless checks until the user sets `tools.godot_bin`.
- If MCP servers are unavailable, route verification through the local Python/GDScript scripts (`scripts/`).

## Verification

Confirm `.agents/skill-manifest.json` has zero unexpected conflicts, `AGENTS.md` contains valid `AUTO-ROUTER` markers, and re-running `sort_and_mount.py` preserves custom text outside those markers.
