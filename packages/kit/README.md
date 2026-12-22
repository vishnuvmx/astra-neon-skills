# @vishnuvmx/astra-neon-kit

Godot-first (4.5+ → latest) AI game-dev quality kit: `godot-director` intake meta-skill, metadata-driven skill sorting & conflict blocking, anti-slop craft skills, zero-dep Python/Node validators, and Antigravity/Codex adapters.

## Quickstart

```bash
# 1. Bootstrap a project from intake JSON (or --preset godot-3d | godot-2d | web)
npx @vishnuvmx/astra-neon-kit init --intake project_intake.json --target . --mode copy

# 2. Validate catalog & project statically
npx @vishnuvmx/astra-neon-kit validate
python .agents/skills/godot-gdscript-architecture/scripts/audit_godot_project.py --project .

# 3. Inspect mounted skills, token cost, and license notices
npx @vishnuvmx/astra-neon-kit doctor
```

## Adapters

- **Antigravity:** `AGENTS.md`, thin `GEMINI.md` pointer, `.agents/skills/`, optional `.agents/hooks.json`.
- **OpenAI Codex:** reads `AGENTS.md` natively.

## Licensing

First-party: **MIT** ([LICENSE](LICENSE)). Third-party (**Apache-2.0** & **MIT** only): [NOTICE](NOTICE), [THIRD_PARTY_LICENSES/](THIRD_PARTY_LICENSES/). Zero runtime npm or PyPI dependencies.
