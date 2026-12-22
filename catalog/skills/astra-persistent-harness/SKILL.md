---
name: astra-persistent-harness
description: "Use when wiring Antigravity persistent verification loops (/goal + hooks.json Stop gate), PreToolUse command-output trimming, retry/429 circuit breakers, and Codex/Antigravity harness adapters."
engine: universal
dimension: any
renderers: any
platforms: any
network: any
tags: [workflow, hooks, harness, loop]
phase: any
tier: any
depends_on: []
conflicts_with: []
verify_script: none
budget: {lines: 150, tokens: 750}
---

# Astra Persistent Harness

Markdown skills shape *how* you work inside a turn; they **cannot** force continuation when a model decides to stop early. True persistence requires harness enforcement:

- **Antigravity:** `/goal` + `.agents/hooks.json` (`Stop` hook `scripts/stop-gate.mjs`).
- **Codex:** Reads `AGENTS.md` natively; run the exact verify command from `AGENTS.md` explicitly (no Antigravity `hooks.json` required).

## Honest Wiring Status

- `stop-gate.mjs` **is inert** unless `.agents/astra-hooks.json` has `"enabled": true` **and** a non-empty `"verifyCommand"`.
- Antigravity `PostToolUse` does **not** receive stdout/stderr in `stdin` (and setting `overwriteResult` replaces the entire tool result). Log trimming therefore uses `PreToolUse` `overwrite.CommandLine` → `scripts/run-trimmed.mjs`, while `scripts/post-tool-audit.mjs` records failure/429 telemetry only (`{}`).
- Copy `assets/hooks.json` and `assets/astra-hooks.json` into `.agents/` (and scripts into `.agents/astra-hooks/`), or run `astra-kit init`.

## Mandatory Safety Guardrails

- Always keep a retry ceiling (`maxRetries: 12`) and identical-failure stall breaker (`maxRepeatedFailures: 3`).
- Fail fast (`{"decision":"stop"}`) on `429`/quota errors, `USER_CANCELED`, `ERROR`, or any `terminationReason !== "NO_TOOL_CALL"`.

See [hooks-contract.md](references/hooks-contract.md) for the exact protojson I/O contract.
