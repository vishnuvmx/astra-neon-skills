# Hooks Templates & Honest Wiring Guide

This directory contains Antigravity lifecycle hook scripts and templates (`hooks.json.template`, `astra-hooks.json.template`).

## What Is Enforced vs. Manual

| Hook | Script | Enforces? | Notes |
|---|---|---|---|
| `Stop` | `stop-gate.mjs` | **Yes, once configured** | Runs `verifyCommand` on `NO_TOOL_CALL`, returns `{"decision":"continue","reason":"..."}` on failure. **Inert by default** if `verifyCommand` is empty or `enabled: false`. Includes `maxRetries`, `maxRepeatedFailures`, and 429/quota circuit breakers. |
| `PreToolUse` | `log-trim-pre.mjs` + `run-trimmed.mjs` | **Yes, for matching commands** | Rewrites noisy commands (`godot`, `npm test`, etc.) via Base64-safe `overwrite.CommandLine` to save full logs on disk and emit only errors + tail lines. |
| `PostToolUse` | `post-tool-audit.mjs` | Telemetry only (`{}`) | Antigravity's `PostToolUse` payload does **not** include stdout/stderr; setting `overwriteResult` replaces the whole output, so this hook logs failures/429s cleanly without clobbering output. |

## Manual Wiring (Antigravity)

1. Run `astra-kit init --preset godot` (copies scripts into `.agents/astra-hooks/` and writes `.agents/hooks.json` + `.agents/astra-hooks.json`), **or** copy these files manually.
2. Edit `.agents/astra-hooks.json` to set your real `godot` binary path in `verifyCommand` (e.g., `python scripts/check_godot_headless.py --godot "C:/Godot/godot.exe" --project .`).

## OpenAI Codex Note

Codex does not use Antigravity's `.agents/hooks.json`. It reads `AGENTS.md` natively and runs the verify command listed there directly.
