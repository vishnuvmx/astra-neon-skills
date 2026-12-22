# @astra-neon/core

Lean Antigravity workflow skills and zero-token verification scripts inspired by Astra-style engineering loops.

## Included Skills

| Skill | Purpose |
|---|---|
| `astra-deep-think` | Spec-lock before coding (`docs/plan.md` < 60 lines, numeric anchors, failure modes, 4 pass/fail criteria) |
| `astra-build-loop` | Build -> verify -> inspect -> fix discipline with milestone commits and the 2-strike reset rule |
| `astra-codebase-xray` | Root-cause tracing (`file:line`) and minimal regression test before editing |
| `astra-verify-adversarial` | Soak runs, 3x state-reset torture tests, and dumb-player/boundary exploit checks |

## Included Scripts (Zero Runtime Deps)

- `scripts/verify-plan.mjs` — Validates `docs/plan.md` line cap, required sections, numeric anchors, and vague wording.
- `scripts/verify-loop-gate.mjs` — Runs any verification command and outputs a compact 3-line `PASS`/`FAIL` summary.

## Install

```bash
# List skills and estimated progressive-disclosure token cost
npx @astra-neon/core list

# Install only the skills you need into ./.agents/skills/
npx @astra-neon/core install astra-deep-think astra-codebase-xray

# Or install all core skills globally (~/.gemini/config/skills/)
npx @astra-neon/core install --all --global

# Copy deterministic scripts into ./scripts/astra/
npx @astra-neon/core copy-scripts

# Audit installed skill token overhead vs Antigravity's 20K budget
npx @astra-neon/core doctor
```

> Pair `astra-build-loop` with Antigravity `/goal` or `@astra-neon/hooks` (`Stop` hook) when you need harness-enforced persistence. Markdown instructions alone cannot stop an agent from finishing early.
