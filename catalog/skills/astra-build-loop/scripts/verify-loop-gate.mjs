#!/usr/bin/env node
/**
 * Zero-token deterministic command verifier returning a compact 3-line summary.
 * Usage: node verify-loop-gate.mjs --cmd "<command>" [--tail 20] [--timeout 120]
 */
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
let cmd = "";
let tailLines = 20;
let timeoutSec = 120;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--cmd" && args[i + 1]) cmd = args[++i];
  else if (args[i] === "--tail" && args[i + 1]) tailLines = Number(args[++i]);
  else if (args[i] === "--timeout" && args[i + 1]) timeoutSec = Number(args[++i]);
}

if (!cmd) {
  console.log("FAIL verify-loop-gate: missing --cmd argument");
  process.exit(1);
}

const started = Date.now();
const isWin = process.platform === "win32";
const winWrapped = `$global:LASTEXITCODE = 0; ${cmd}; if ($null -ne $global:LASTEXITCODE -and $global:LASTEXITCODE -ne 0) { exit $global:LASTEXITCODE } elseif (-not $?) { exit 1 } else { exit 0 }`;
const result = spawnSync(
  isWin ? "powershell.exe" : "sh",
  isWin ? ["-NoProfile", "-NonInteractive", "-Command", winWrapped] : ["-c", cmd],
  {
    encoding: "utf8",
    timeout: timeoutSec * 1000,
    maxBuffer: 20 * 1024 * 1024,
  }
);

const elapsed = ((Date.now() - started) / 1000).toFixed(2);
const combined = `${result.stdout || ""}\n${result.stderr || ""}`
  .replace(/\x1B\[[0-9;]*[A-Za-z]/g, "")
  .split(/\r?\n/)
  .filter((l) => l.trim().length > 0);

const errorRe = /\b(ERROR|SCRIPT ERROR|AssertionError|TypeError|ReferenceError|SyntaxError|FAIL|FAILED|FATAL|Exception|404)\b/;
const errorLines = combined.filter((l) => errorRe.test(l));
const exitCode = result.status ?? (result.error ? 1 : 0);

if (exitCode === 0 && !result.error && errorLines.length === 0) {
  console.log(`PASS verify-loop-gate (${elapsed}s, exit 0, ${combined.length} output lines, 0 error lines)`);
  const lastLine = combined[combined.length - 1] || "(no output)";
  console.log(`Tail: ${lastLine.slice(0, 200)}`);
  console.log(`Cmd: ${cmd}`);
  process.exit(0);
}

console.log(`FAIL verify-loop-gate (${elapsed}s, exit ${exitCode}, ${errorLines.length} error line(s))`);
if (result.error) {
  console.log(`SpawnError: ${result.error.message}`);
}
const snippet = errorLines.length > 0 ? errorLines.slice(0, 10) : combined.slice(-tailLines);
console.log(snippet.join("\n"));
process.exit(exitCode || 1);
