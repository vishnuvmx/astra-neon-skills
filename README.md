# astra-neon-skills (`@vishnuvmx/astra-neon-kit`)

Godot-first (**4.5+ → latest**) AI game-development quality system built for **Google Antigravity** and **OpenAI Codex**.

Combines four pieces so frontier models (like Gemini 4 Neon / Helium) stop guessing and ship tighter, cleaner games with fewer rewrite loops:

1. **Bootstrapping meta-skill (`godot-director`)** — 8-question interactive intake (or `project_intake.json`) that generates `GAME_SPEC.md`, a lean `AGENTS.md` router with protected `AUTO-ROUTER` markers, and mounts only matching, conflict-free skills.
2. **Modular anti-slop skills (`catalog/skills/`)** — 24 scoped skills covering Godot 4.5+→4.8+ engineering, Jolt 3D physics, AgX lighting, Compatibility/GLES3 fallbacks, NaN-safe 5-beat VFX, `Theme`/anchor UI, game feel, audio buses, multiplayer, and a strictly separated `engine: web` track.
3. **Zero-token deterministic validators (`scripts/`)** — stdlib-only Python scripts that verify plans, static GDScript/scene rules, shader compilation, headless Godot runs, p95 frame pacing, and catalog integrity without burning LLM context on raw logs.
4. **Harness lifecycle hooks (`hooks/`)** — Antigravity `Stop` verification gate (with retry, stall, and 429/quota circuit breakers), `PreToolUse` command-output trimmer, and `PostToolUse` failure telemetry.

---

## Quickstart

### Option A: One-Command Preset (`astra-kit`)

Link locally once from this repo (or use `npx @vishnuvmx/astra-neon-kit` once published to npm):

```powershell
cd packages/kit
npm link
```

Then inside any new or existing Godot project:

```powershell
# 3D Forward+ project (mounts 18 compatible skills, rejects 2D/Compat/multiplayer/web)
astra-kit init --preset godot-3d

# 2D Compatibility (Web / Android / Desktop) project
astra-kit init --preset godot-2d

# Three.js / Web project (separate engine: web track)
astra-kit init --preset web

# Verify mounted skills, index token overhead, hooks, and license files
astra-kit doctor
```

### Option B: Custom Intake JSON (`godot-director`)

Use an intake JSON conforming to [`catalog/skills/godot-director/schemas/project_intake.schema.json`](catalog/skills/godot-director/schemas/project_intake.schema.json):

```powershell
astra-kit init --intake project_intake.json --target D:\path\to\my-game --mode copy
```

Use `--dry-run` to preview mounted/rejected skills and `--mode symlink` for live links (requires Developer Mode or admin on Windows).

### Option C: Skills Only (`npx skills`)

If you only want the Markdown skills (no `.agents/hooks.json`, `AGENTS.md`, or `GAME_SPEC.md` scaffolding):

```powershell
# After pushing to GitHub
npx skills add <your-github-username>/astra-neon-skills
npx skills add <your-github-username>/astra-neon-skills --skill godot-aaa-vfx --skill godot-lighting-3d

# Or from a local path
npx skills add d:/astra-neon-skills --list
```

> **Note:** Markdown skills alone cannot enforce a persistent loop. For forced verification on stop, use Option A or B to wire `.agents/hooks.json`.

---

## Enable Real Headless Verification (Antigravity `Stop` Hook)

By default, `stop-gate.mjs` is inert if `godot` is not on your `PATH` or `verifyCommand` is empty. After running `astra-kit init`, point `.agents/astra-hooks.json` at your Godot console executable:

```json
{
  "enabled": true,
  "verifyCommand": "python .agents/skills/godot-visual-qa/scripts/check_godot_headless.py --godot D:/Godot_v4.8-stable_win64.exe/Godot_v4.8-stable_win64_console.exe --project . --quit-after 300",
  "verifyTimeoutSeconds": 90,
  "maxRetries": 12,
  "maxRepeatedFailures": 3,
  "failFastOnQuotaError": true,
  "waitForIdle": true
}
```

Test it once directly in PowerShell to confirm your binary path exits `0` cleanly on a valid project.

---

## How to Build a Game With This Kit (Phase-Gated Workflow)

You don't need to memorize `/skill` names—every mounted skill has a trigger-accurate description so Antigravity loads the right one from natural prompts.

| Phase | What Happens | Checkpoint |
|---|---|---|
| **1. Spec Lock** | Put your idea in `docs/requirements.md` and ask for `GAME_SPEC.md` + `<60`-line `docs/plan.md` (no code yet). Verify with `verify-plan.mjs`. | Review numbers & scope |
| **2. Greybox Core Loop** | Run `/goal` to implement **only** movement, physics, Jolt layers/masks, state resets, and adversarial soak tests. Zero art/shaders. | Playtest 60s → `git commit -m "milestone-greybox"` |
| **3. Level & Camera** | Block out locked unit scale (`1 unit = 1m` or `1m = 64px`), sightlines, and frame-rate-independent camera rig. | `git commit -m "milestone-level-camera"` |
| **4. Visual / Art Pass** *(fresh thread)* | Add 2–3 images to `refs/`. Follow **authored forms → PBR/stylized materials → lighting → 5-beat VFX**. Compile all `.gdshader` files headless. | Real GPU glance → `git commit -m "milestone-visual"` |
| **5. UI / HUD Pass** *(fresh thread)* | Build reusable Godot `Theme` `.tres`, responsive anchors, max 3 HUD clusters, multi-aspect captures (`16:9`, `16:10`, `4:3`, `9:16`). | `git commit -m "milestone-ui"` |
| **6. Juice & Audio** | Add real-time single-owner hit-stop, decaying trauma shake, visual-child squash/stretch, routed `Master`/`SFX`/`BGM`/`UI` buses. | `git commit -m "milestone-juice-audio"` |
| **7. Export / Perf Audit** | Run `godot_frame_stats.gd` (p95 gate), `audit_godot_project.py`, and release export check. | `git commit -m "milestone-export-perf"` |

**Two-Strike Reset Rule:** If a bug survives 2 fix attempts or regresses physics in a long thread, revert messy edits (`git checkout -- .`), open a **fresh thread**, and ask the agent to trace the confirmed root cause (`file:line`) via `astra-codebase-xray` before editing again.

**Cross-Session Continuity:** Track intent, locked decisions, completed gates, open defects, and next action in `artifacts/game-progress.md` so fresh sessions resume with zero context poisoning.

---

## Updating an Existing Project

To upgrade an existing project initialized with an older version (e.g., v0.1.0 → v0.2.0):

```powershell
# Clear old skill folders so replaced skills do not double-load in context
Remove-Item .agents\skills -Recurse -Force -ErrorAction SilentlyContinue

# Re-init (safe: preserves GAME_SPEC.md, docs/plan.md, GEMINI.md, .agents/astra-hooks.json,
# and any human-written lines in AGENTS.md outside the AUTO-ROUTER markers)
astra-kit init --preset godot-3d

# Confirm mounted count, token budget, and hooks
astra-kit doctor
```

---

## Skill Catalog (24 Skills, Single Source of Truth: `catalog/skills/`)

### Universal Workflow (`engine: universal`)
| Skill | Phase | Role |
|---|---|---|
| `astra-deep-think` | `spec` | Locks `docs/plan.md` (<60 lines) with numeric constants, failure modes, and 4 pass/fail checks |
| `astra-build-loop` | `any` | 7-phase build-verify-inspect-fix loop, git checkpoints, `game-progress.md`, 2-strike reset |
| `astra-codebase-xray` | `any` | Freezes edits, traces producer → consumer (`file:line`), minimal root-cause fix + regression test |
| `astra-verify-adversarial` | `any` | Soak runs, 3× state-reset torture tests, dumb-player exploit sweeps, Godot/Jolt checks |
| `astra-persistent-harness` | `any` | Antigravity `/goal` + `hooks.json` (`Stop` gate, `PreToolUse` trimmer) and Codex notes |

### Godot Director (`engine: godot`)
| Skill | Phase | Role |
|---|---|---|
| `godot-director` | `spec` | 8-question interactive intake / `project_intake.json` → `GAME_SPEC.md` + `AGENTS.md` + sorted `.agents/skills/` |

### Godot 4.5+ Engineering & Craft (`engine: godot`)
| Skill | Scope | Role |
|---|---|---|
| `godot-gdscript-architecture` | `any` | Explicit static typing, signals-up/calls-down, `.tres` `Resource`s, minimal Autoloads |
| `godot-physics-input` | `any` | `_physics_process`, layer/mask table, coyote time, input buffer, decoupled hitboxes, Jolt 3D |
| `godot-level-greybox` | `any` | Locked unit scale, `CSG`/`GridMap`/`TileMapLayer` blockouts, sightlines, reach envelopes |
| `godot-camera-2d` | `2d` | `Camera2D` exponential smoothing, deadzones, view-rect clamping, `reset_smoothing()` |
| `godot-camera-3d` | `3d`, `2.5d` | `SpringArm3D`, stretch-safe `screen_relative` mouse look (4.7+), pitch clamp, interpolation |
| `godot-lighting-3d` | `3d`/`2.5d`, `forward_plus`/`mobile` | `TONE_MAPPER_AGX`, 3-layer lighting, `source_color`, `ALPHA_SCISSOR_THRESHOLD`, anti-slop bans |
| `godot-lighting-compat` | `compatibility` | GLES3/Web-safe lighting, explicit ambient (no black meshes), bans unsupported Forward+ passes |
| `godot-lighting-2d` | `2d` | Locked 4–6 color palette, `CanvasModulate` + 2D lights, grain textures, `canvas_item` shaders |
| `godot-aaa-vfx` | `3d`/`2.5d`, `forward_plus`/`mobile` | 5-beat choreography, distinct 3D silhouettes, NaN-safe depth-fade contact rims, bone/audio sync |
| `godot-ui-theme` | `any` | Shared Godot `Theme` `.tres`, responsive anchors/containers, max 3 HUD clusters, anti-slop bans |
| `godot-game-feel` | `any` | Real-time single-owner hit-stop, decaying trauma shake, visual-child squash/stretch, WCAG flash cap |
| `godot-audio-buses` | `any` | `Master`/`SFX`/`BGM`/`UI` buses, limiter, pitch variance, cooldowns, pooled voices, beat-sheet check |
| `godot-asset-pipeline` | `any` | `refs/` check, Blender → Godot GLB export contract (`-col`, `-loop`), draw-call/texture budgets |
| `godot-multiplayer` | `online` | Server-authoritative peers, `MultiplayerSpawner`/`Synchronizer`, validated RPCs, disconnect cleanup |
| `godot-export-perf` | `any` | p95 frame-budget gate (`godot_frame_stats.gd`), `MultiMesh`, pooling, `export_presets.cfg` hygiene |
| `godot-visual-qa` | `any` | Multi-aspect captures, motion sequence checks, 10-category AAA scorecard (Premium `>= 2.3`) |

### Separate Web Track (`engine: web`, never mounted into Godot projects)
| Skill | Scope | Role |
|---|---|---|
| `web-threejs-lighting` | `3d`/`2.5d` | Three.js `HemisphereLight` + `DirectionalLight`, blob shadows, fog, ACES, selective bloom |
| `web-capture-qa` | `any` | Playwright console/HTTP soak + `1280x720` and `390x844` captures (`three_capture_template.mjs`) |

---

## Validators & Hooks (Honest Contract)

| Component | Path | Behavior |
|---|---|---|
| Catalog validator | `scripts/validate_skill_catalog.py` | Checks YAML schema, enums, `depends_on` cycles, `conflicts_with` symmetry, broken relative links, line/token budgets, and `.py`/`.mjs`/`.sh` syntax |
| Static Godot auditor | `scripts/audit_godot_project.py` | Flags untyped GDScript params/returns, `collision_mask = 0`, excessive Autoloads, hardcoded UI `position`, excess `theme_override_*`, and Forward+-only flags on `compatibility` |
| Headless Godot runner | `scripts/check_godot_headless.py` | Runs Godot headless and reports `PASS`/`FAIL`/`SKIP` (`--allow-missing` skips gracefully if binary absent) |
| Standalone log trimmer | `scripts/trim_tool_output.py` | Strips ANSI, keeps error/warning lines + final N lines (stdin pipe or `--cmd`) |
| `Stop` hook | `hooks/stop-gate.mjs` | **Enforces loop** once `verifyCommand` is set and `enabled: true`. Stops cleanly on `429`/quota, `USER_CANCELED`, `ERROR`, retry cap (`12`), and identical-failure stall (`3`) |
| `PreToolUse` hook | `hooks/log-trim-pre.mjs` + `run-trimmed.mjs` | Wraps noisy commands (`godot`, `npm test`, etc.) using Base64-safe `overwrite.CommandLine` (PowerShell 5.1 & POSIX `sh`) |
| `PostToolUse` hook | `hooks/post-tool-audit.mjs` | **Telemetry only (`{}`).** Antigravity's `PostToolUse` payload has no stdout/stderr; setting `overwriteResult` would wipe the output |

**Agent Adapters:** **Antigravity** (`AGENTS.md`, thin `GEMINI.md` pointer, `.agents/`) and **OpenAI Codex** (`AGENTS.md` natively). No `CLAUDE.md` or `.cursor/rules/` files are emitted.

---

## Maintain & Publish

```powershell
# Propagate catalog/skills/, scripts/, hooks/, and legal notices -> packages/kit/ & skills/
npm run sync:kit

# Validate catalog schema, dependency graph, conflict symmetry, links, and budgets
npm run validate

# Run full test suite (Scenarios A/B/C, defective/clean Godot fixtures, hooks, CLI)
npm test

# Inspect exact @astra-neon/kit tarball contents
npm run pack:dry
```

### Repository Structure
- `catalog/skills/` — Single source of truth (edit skills here)
- `scripts/` — Canonical Python validators, `sync-kit.mjs`, and `test-all.mjs`
- `hooks/` — Canonical Antigravity hook scripts and templates
- `packages/kit/` — Generated publishable npm package (`@astra-neon/kit`, zero runtime deps)
- `skills/` — Generated mirror for `npx skills add`
- `tests/fixtures/` — Scenario A/B intake JSON fixtures
- `_archive/` — Pre-director multi-package layout (`MIGRATION_NOTES.md`)

### Publishing to npmjs
1. Log in: `npm login`
2. Confirm you own the `@astra-neon` org on npmjs (or rename `"name"` in `packages/kit/package.json` to `@<your-username>/godot-agent-kit`).
3. Commit your branch, run `npm run sync:kit`, `npm test`, and `npm run pack:dry`, then publish:
   ```powershell
   npm publish --workspace=packages/kit --access public
   ```

---

## License

- First-party code & skills: **MIT License** ([`LICENSE`](LICENSE)).
- Third-party adaptations (**MIT** & **Apache-2.0** only): [`NOTICE`](NOTICE) and [`THIRD_PARTY_LICENSES/`](THIRD_PARTY_LICENSES/).
- Zero runtime npm or PyPI dependencies.
