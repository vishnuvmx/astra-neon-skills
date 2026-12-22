# astra-neon-skills (`@astra-neon/kit`)

Godot-first (4.5+ → latest) AI game-development quality system with a bootstrapping intake meta-skill (`godot-director`), metadata-driven skill sorting & conflict blocking, anti-slop craft invariants, deterministic black-box validators, and Antigravity/Codex adapters.

## Quickstart (Install → Run Director → Verify)

```bash
# 1. Link locally (or use `npx @astra-neon/kit` once published)
cd packages/kit && npm link

# 2. Bootstrap a Godot 4.5+ project from an intake JSON (or run godot-director interactively)
astra-kit init --intake project_intake.json --target /path/to/my-game --mode copy

# 3. Verify project deterministically
python scripts/audit_godot_project.py --project /path/to/my-game
python scripts/check_godot_headless.py --godot godot --project /path/to/my-game
```

## Architecture

- `catalog/skills/` — **Single source of truth** (24 skills: universal workflow, `godot-director`, Godot 4.5+ craft, and separate `engine: web` track).
- `scripts/` — Zero-dep Python validators (`validate_skill_catalog.py`, `audit_godot_project.py`, `check_godot_headless.py`, `trim_tool_output.py`), `sync-kit.mjs`, and `test-all.mjs`.
- `hooks/` — Antigravity `hooks.json` templates (`Stop` gate + `PreToolUse` command trimmer + `PostToolUse` telemetry-only). Codex reads `AGENTS.md` natively.
- `packages/kit/` — Generated single publishable npm package (`@astra-neon/kit`, zero runtime deps).
- `skills/` — Generated mirror for `npx skills add <owner>/<repo>`.
- `_archive/` — Archived pre-director multi-package layout (`MIGRATION_NOTES.md`).

## Extend & Maintain

```bash
npm run sync:kit    # propagates catalog/skills/, scripts/, hooks/ -> packages/kit/ & skills/
npm run validate    # runs validate_skill_catalog.py across catalog/skills/
npm test            # full test suite + Scenarios A/B/C + fixture audits
npm run pack:dry    # checks publishable tarball contents for @astra-neon/kit
```

## License

First-party work: **MIT** ([LICENSE](LICENSE)). Third-party adaptations (**Apache-2.0** & **MIT** only): [NOTICE](NOTICE) and [THIRD_PARTY_LICENSES/](THIRD_PARTY_LICENSES/).
