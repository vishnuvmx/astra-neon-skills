---
name: astra-persistent-harness
description: >-
  Use when setting up Antigravity persistent verification loops (/goal + Stop
  hook), noisy-command log trimming (PreToolUse wrapper), retry ceilings, and
  429/quota circuit breakers in .agents/hooks.json.
---

# Astra Persistent Harness

Markdown skills shape *how* you work inside a turn, **not** whether the loop stops. Real Astra-style persistence comes from pairing lean skills with:

1. **Antigravity `/goal`** (built-in stop interception), and/or
2. **`.agents/hooks.json` `Stop` hook** (`stop-gate.mjs`) running a deterministic verifier with circuit breakers.

## Setup

Run in the project root:

```bash
npx @astra-neon/hooks init --verify "npm test"
```

This creates:
- `.agents/hooks.json` (wires `Stop`, `PreToolUse`, and `PostToolUse`)
- `.agents/astra-hooks.json` (tunable thresholds: `verifyCommand`, `maxRetries`, `maxRepeatedFailures`, `logTrim.patterns`)
- `.agents/astra-hooks/*.mjs` (zero-dependency Node hook scripts)

## Guardrails

- **Always set a retry ceiling** (`maxRetries: 12`) and **stall breaker** (`maxRepeatedFailures: 3`).
- **Fail fast on quota/429**: `stop-gate.mjs` exits cleanly with `{"decision":"stop"}` on `429`, quota, rate-limit, `USER_CANCELED`, or `ERROR`.
- **Log trimming mechanics**: Because Antigravity `PostToolUse` does **not** receive command stdout/stderr, noisy-log compression runs via `PreToolUse` `overwrite.CommandLine` -> `run-trimmed.mjs` (full log saved to disk, only errors + last 30 lines returned). See [hooks-contract.md](./references/hooks-contract.md).
- **Disable cleanly**: Set `"enabled": false` in `.agents/astra-hooks.json` (or remove the hook entry) when doing exploratory Q&A.
