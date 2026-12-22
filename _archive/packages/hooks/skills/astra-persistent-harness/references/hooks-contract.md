# Antigravity Hooks Contract Notes

Quick reference verified against Antigravity's `hooks.json` protojson contract:

| Event | Stdin Highlights | Stdout Contract | Used By |
|---|---|---|---|
| `Stop` | `executionNum`, `terminationReason`, `error`, `fullyIdle`, `continuationActive` | `{"decision":"continue","reason":"..."}` or `{"decision":"stop"}` (strict camelCase protojson) | `stop-gate.mjs` |
| `PreToolUse` | `toolCall.{id,name,args}`, `stepIdx` | `{"decision":"allow","overwrite":{"CommandLine":"..."}}` | `log-trim-pre.mjs` |
| `PostToolUse` | `toolCall`, `stepIdx`, `error` (no original stdout/stderr) | `{}` (setting `overwriteResult` **replaces** the entire result) | `post-tool-audit.mjs` |

## Important Edge Cases

- `hooks.json` commands run synchronously with working directory set to the folder containing `hooks.json` (`.agents/`).
- On Windows, `hooks.json` executes via `cmd /c`, while `run_command` executes in PowerShell 5.1. `log-trim-pre.mjs` encodes the original command in Base64 when invoking `run-trimmed.mjs` to avoid PowerShell/POSIX quoting bugs.
- Return `{"decision":"stop"}` on `terminationReason !== "NO_TOOL_CALL"` (`USER_CANCELED`, `ERROR`, `MAX_INVOCATIONS`, `MAX_FORCED_INVOCATIONS`, `MAX_TOKEN_BUDGET_EXCEEDED`).
- User/workspace hook failures fail open so a broken script never locks tool execution.
- Native plugins must place `hooks.json` directly at the plugin root.
