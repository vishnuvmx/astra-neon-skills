# astra-neon-skills

Modular, low-token **Google Antigravity** skills, zero-token verification scripts, and a real **persistent `hooks.json` harness**, packaged as three independent, zero-dependency npm packages.

## Why Modular Packages + Hooks?

1. **Markdown alone does not loop.** A `SKILL.md` or `loop.md` shapes behavior inside a turn, but only the harness (`/goal` or a `Stop` hook in `.agents/hooks.json`) prevents early stopping.
2. **Progressive disclosure budget.** Antigravity injects every installed skill's `name`, `path`, and `description` into a shared **20,000-token customization budget** (separate from the 20,000-token rules budget). Keeping skills small and split across three packages keeps index overhead tiny.
3. **Zero-token deterministic offloading.** Bundled `.mjs` and `.py` scripts verify plans, asset refs, bundle budgets, beat-sheets, and Godot headless runs for zero LLM tokens, printing compact `PASS`/`FAIL` summaries.
4. **Honest log trimming.** Antigravity's `PostToolUse` hook does **not** receive command stdout/stderr in `stdin` (setting `overwriteResult` replaces the whole output). Log trimming here uses `PreToolUse` `overwrite.CommandLine` -> `run-trimmed.mjs` (Base64-safe for Windows PowerShell 5.1 & POSIX `sh`), while `PostToolUse` strictly tracks failure/quota telemetry without clobbering output.

## Packages

| Package | Bin | Contents |
|---|---|---|
| [`@astra-neon/kit`](./packages/kit) | `astra-kit` | **Single reusable all-in-one package** with presets (`godot`, `web`, `core`, `full`) — bundles skills, scripts, hooks, `GEMINI.md`, and `docs/plan.md` starter |
| [`@astra-neon/core`](./packages/core) | `astra-core` | `astra-deep-think`, `astra-build-loop`, `astra-codebase-xray`, `astra-verify-adversarial`, `verify-plan.mjs`, `verify-loop-gate.mjs`, lean `rules/AGENTS.md` |
| [`@astra-neon/hooks`](./packages/hooks) | `astra-hooks` | `stop-gate.mjs` (`Stop` hook + retry/stall/429 circuit breakers), `log-trim-pre.mjs` + `run-trimmed.mjs` (`PreToolUse` trimmer), `post-tool-audit.mjs` (`PostToolUse` telemetry), `astra-persistent-harness` |
| [`@astra-neon/game-craft`](./packages/game-craft) | `astra-game` | 9 skills (`capture-harness-builder`, `astra-multimodal-qa`, `asset-foundry-3d-2d`, `shader-lighting-craft`, `ui-craft-inspector`, `audio-sync-synth`, `godot-camera-rig`, `godot-perf-physics`, `godot-aaa-vfx`) + 7 zero-token verifiers |

Keep `@astra-neon/kit` synced after editing any sub-package: `npm run sync:kit`.

## Licensing (MIT + Apache-2.0 Only)

- First-party code and skills: **MIT License** ([`LICENSE`](./LICENSE))
- Adapted Godot 4.8+, shader, camera, game-feel, and performance patterns: **Apache License, Version 2.0** from `awesome-gamedev-agent-skills` ([`NOTICE`](./NOTICE), [`THIRD_PARTY_LICENSES/Apache-2.0.txt`](./THIRD_PARTY_LICENSES/Apache-2.0.txt))
- Runtime npm dependencies: **None** (Node.js built-ins only)

Each package also includes a valid Antigravity `plugin.json` manifest, so it can be distributed either via **npm** or as an **Antigravity plugin**.

## Templates

- [`templates/GEMINI.md`](./templates/GEMINI.md) — Lean output rule, effort calibration (Neon vs. Hydrogen/Helium/Orchestrator), lazy MCP guidance, and the 2-strike reset rule.
- [`templates/prompts/4-prompt-game-pipeline.md`](./templates/prompts/4-prompt-game-pipeline.md) — Ready-to-paste 4-stage game workflow (Spec Lock -> Graybox + `/goal` -> Fresh-Thread Visuals/HUD -> X-Ray Debug).

## Install via `npx skills` (Open Agent Skills CLI)

All 14 skills are also mirrored as self-contained skill folders in [`skills/`](./skills) (with their companion `scripts/`, `references/`, and `assets/`), so once pushed to GitHub anyone can install them directly via [`npx skills`](https://skills.sh):

```bash
# Install interactively from GitHub
npx skills add <your-github-user>/astra-neon-skills

# Or install specific skills directly
npx skills add <your-github-user>/astra-neon-skills --skill godot-aaa-vfx --skill shader-lighting-craft

# Or test locally right now
npx skills add d:/astra-neon-skills --list
```

For full project scaffolding (presets + `.agents/hooks.json` + `GEMINI.md` + `docs/plan.md`), use `@astra-neon/kit` (`astra-kit init --preset godot`).

## Local Verification

```bash
npm test       # runs unit tests, hook contract tests, script tests, and skill budget check
npm run budget # prints exact progressive-disclosure token footprint across all 11 skills
npm run pack:dry
```

## Publishing to npm

All three packages use the `@astra-neon` scope with `"publishConfig": { "access": "public" }` and zero runtime dependencies.

1. Log in to npm: `npm login`
2. If you do not own the `@astra-neon` org on npm, rename `"name": "@astra-neon/<pkg>"` in each `packages/*/package.json` to your own scope (e.g. `"@<your-username>/astra-<pkg>"`).
3. Bump versions if needed and verify tarballs:
   ```bash
   npm test
   npm run pack:dry
   ```
4. Publish each package (or all workspaces):
   ```bash
   npm publish --workspace=@astra-neon/core --access public
   npm publish --workspace=@astra-neon/hooks --access public
   npm publish --workspace=@astra-neon/game-craft --access public
   ```

## License

MIT
