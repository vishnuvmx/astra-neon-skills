# AGENTS.md — astra-neon-skills

Canonical maintainer rules for **Antigravity** and **OpenAI Codex**.

- **Single source of truth:** Edit skills only in `catalog/skills/`, validators in `scripts/`, and hooks in `hooks/`. Never hand-edit generated mirrors (`packages/kit/skills/`, `packages/kit/scripts/`, `packages/kit/hooks/`, or top-level `skills/`).
- **Sync & verify before finishing:** Run `npm run sync:kit` and `npm test` after every change.
- **Zero leakage:** Keep Godot rules (`engine: godot`) strictly separated from Three.js/web rules (`engine: web`). Never add CSS rules inside Godot skills.
- **License hygiene:** Accept only MIT or Apache-2.0 assets/patterns; keep `NOTICE` and `THIRD_PARTY_LICENSES/` updated.
- **Agent adapters:** Support **Antigravity** (`AGENTS.md`, `GEMINI.md` pointer, `.agents/`) and **Codex** (`AGENTS.md` natively). Do not emit `CLAUDE.md` or `.cursor/rules/`.
