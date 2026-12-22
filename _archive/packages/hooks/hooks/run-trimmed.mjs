#!/usr/bin/env node
/**
 * Runs a command, saves the complete stdout+stderr log to disk, and prints
 * either the original output (when already short) or only error lines plus
 * the final N lines, preserving the exact exit code.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";

const ERROR_RE = /\b(ERROR|SCRIPT ERROR|ERR!|AssertionError|TypeError|ReferenceError|SyntaxError|FAIL|FAILED|FATAL|Exception|WARNING|WARN)\b/i;

function parseArgs(argv) {
  const opts = { cmd: "", lines: 30, errLines: 25, logDir: path.join(os.tmpdir(), "astra-logs") };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--b64" && argv[i + 1]) opts.cmd = Buffer.from(argv[++i], "base64").toString("utf8");
    else if (a === "--cmd" && argv[i + 1]) opts.cmd = argv[++i];
    else if (a === "--lines" && argv[i + 1]) opts.lines = Math.max(5, Number(argv[++i]));
    else if (a === "--err-lines" && argv[i + 1]) opts.errLines = Math.max(5, Number(argv[++i]));
    else if (a === "--logdir" && argv[i + 1]) opts.logDir = argv[++i];
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.cmd) {
    console.error("run-trimmed: missing --b64 or --cmd");
    process.exit(1);
  }

  const isWin = process.platform === "win32";
  const winWrapped = `$global:LASTEXITCODE = 0; ${opts.cmd}; if ($null -ne $global:LASTEXITCODE -and $global:LASTEXITCODE -ne 0) { exit $global:LASTEXITCODE } elseif (-not $?) { exit 1 } else { exit 0 }`;
  const result = spawnSync(
    isWin ? "powershell.exe" : "sh",
    isWin ? ["-NoProfile", "-NonInteractive", "-Command", winWrapped] : ["-c", opts.cmd],
    {
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
    }
  );

  const raw = `${result.stdout || ""}${result.stderr ? `\n${result.stderr}` : ""}`;
  const clean = raw.replace(/\x1B\[[0-9;]*[A-Za-z]/g, "");
  const allLines = clean.split(/\r?\n/);
  const nonEmpty = allLines.filter((l) => l.trim().length > 0);
  const exitCode = result.status ?? (result.error ? 1 : 0);

  if (result.error) {
    console.error(`run-trimmed spawn error: ${result.error.message}`);
    process.exit(1);
  }

  // Leave short output untouched so zero context is wasted on headers.
  if (nonEmpty.length <= opts.lines + 5 && clean.length <= 4000) {
    if (clean.trim().length > 0) process.stdout.write(clean.endsWith("\n") ? clean : `${clean}\n`);
    process.exit(exitCode);
  }

  let logPath = "";
  try {
    fs.mkdirSync(opts.logDir, { recursive: true });
    logPath = path.join(opts.logDir, `cmd-${Date.now()}-${process.pid}.log`);
    fs.writeFileSync(logPath, clean, "utf8");
  } catch {
    logPath = "(log write failed)";
  }

  const errorLines = [];
  const seen = new Set();
  for (const line of nonEmpty) {
    if (ERROR_RE.test(line) && !seen.has(line)) {
      seen.add(line);
      errorLines.push(line.slice(0, 300));
      if (errorLines.length >= opts.errLines) break;
    }
  }

  const tail = nonEmpty.slice(-opts.lines).map((l) => l.slice(0, 300));
  const out = [
    `[astra-log-trim] exit=${exitCode} total_lines=${nonEmpty.length} shown_errors=${errorLines.length} tail=${tail.length} full_log=${logPath}`,
  ];
  if (errorLines.length > 0) {
    out.push("--- matched error/warn lines ---", ...errorLines);
  }
  out.push(`--- last ${tail.length} lines ---`, ...tail);
  process.stdout.write(`${out.join("\n")}\n`);
  process.exit(exitCode);
}

main();
