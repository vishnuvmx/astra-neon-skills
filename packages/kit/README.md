# @astra-neon/kit

**One reusable, zero-dependency package** you can drop into any project with a single command.

Bundles the skills, zero-token verification scripts, persistent `hooks.json` harness, and lean `GEMINI.md` rules from `@astra-neon/core`, `@astra-neon/hooks`, and `@astra-neon/game-craft`.

## Quick Start (Any Project)

```bash
# Godot 4.8+ project (skills + shaders/perf/camera/Jolt verifiers + hooks + GEMINI.md + docs/plan.md)
npx @astra-neon/kit init --preset godot

# Three.js / Web game project
npx @astra-neon/kit init --preset web --verify "npm test"

# General software repo (ultra-lean: core skills + hooks + GEMINI.md only)
npx @astra-neon/kit init --preset core --verify "npm test"

# Everything
npx @astra-neon/kit init --preset full
```

## Local Use Before Publishing to npm

From `packages/kit`:

```bash
npm link
```

Then run `astra-kit init --preset godot` inside **any** project folder on your machine!

## Commands

- `astra-kit presets` — List available presets and skill counts
- `astra-kit list` — List all bundled skills and index token estimates
- `astra-kit init --preset <godot|web|core|full> [--verify "<cmd>"] [--no-hooks] [--no-gemini] [--force]`
- `astra-kit update --preset <godot|web|core|full>` — Refresh skills/scripts/hooks without overwriting your `docs/plan.md` or custom `.agents/astra-hooks.json`
- `astra-kit doctor` — Audit installed skills, token overhead vs. 20,000 budget, hooks status, and `NOTICE`/license presence

## Licensing (MIT + Apache-2.0 Only)

- First-party code and skills: **MIT License** ([LICENSE](./LICENSE))
- Adapted Godot 4.8+, shader, camera, game-feel, and performance patterns: **Apache License 2.0** from `awesome-gamedev-agent-skills` ([NOTICE](./NOTICE), [THIRD_PARTY_LICENSES/Apache-2.0.txt](./THIRD_PARTY_LICENSES/Apache-2.0.txt))
- Runtime npm dependencies: **None**
