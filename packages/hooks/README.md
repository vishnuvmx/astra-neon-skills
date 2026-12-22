# @astra-neon/hooks

Real harness-level persistence and noisy-log compression for Google Antigravity (`hooks.json`).

## Why This Package Exists

A Markdown `SKILL.md` or `loop.md` alone cannot force an agent to keep going if it decides to stop early. True persistent loops require the harness (`Stop` hook or `/goal`) to intercept normal completion (`NO_TOOL_CALL`), run a deterministic verifier, and return `{"decision":"continue","reason":"..."}` until checks pass or a circuit breaker trips.

## What Gets Wired

| Hook | Script | Role |
|---|---|---|
| `Stop` | `hooks/stop-gate.mjs` | Runs `verifyCommand` on `NO_TOOL_CALL`; enforces `maxRetries`, repeated-failure stall detection, and 429/quota fail-fast. |
| `PreToolUse` (`run_command`) | `hooks/log-trim-pre.mjs` + `hooks/run-trimmed.mjs` | Rewrites noisy build/test/Godot commands (Base64-safe for PowerShell 5.1 & POSIX `sh`) so full logs go to disk and only error lines + final N lines hit the context window. |
| `PostToolUse` (`run_command`) | `hooks/post-tool-audit.mjs` | Tracks consecutive failures and quota/429 hits in `scratch/.astra-telemetry.json` without clobbering tool output (`{}`). |

> **Schema note:** Antigravity's `PostToolUse` payload does **not** contain the command's original stdout/stderr, and setting `overwriteResult` replaces the entire tool result. That is why log trimming is implemented via `PreToolUse` `overwrite.CommandLine` -> `run-trimmed.mjs`.

## Quick Start

```bash
npx @astra-neon/hooks init --verify "npm test"
npx @astra-neon/hooks install-skill
npx @astra-neon/hooks status
npx @astra-neon/hooks disable   # quick off-switch
```

Plugin mode: the root `hooks.json` inside this package ships with `"enabled": false` by default so loading it globally as a plugin never hijacks unrelated workspaces until configured via `.agents/astra-hooks.json`.
