#!/usr/bin/env node
/**
 * Antigravity Stop lifecycle hook (protojson-strict).
 * Runs the workspace's configured deterministic verifyCommand when the agent
 * attempts to stop normally (NO_TOOL_CALL), returning {"decision":"continue","reason":"..."}
 * if verification fails — guarded by maxRetries, repeated-failure stall detection,
 * and 429/quota fail-fast circuit breakers.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

const QUOTA_RE = /\b429\b|quota|rate.?limit|resource.?exhausted|too many requests|overloaded/i;
const ERROR_LINE_RE = /\b(ERROR|SCRIPT ERROR|AssertionError|TypeError|ReferenceError|SyntaxError|FAIL|FAILED|FATAL|Exception|404)\b/;

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function emit(obj) {
  process.stdout.write(JSON.stringify(obj));
}

function resolveWorkspaceRoot(payload) {
  if (payload?.cwd && fs.existsSync(payload.cwd)) return payload.cwd;
  if (Array.isArray(payload?.workspacePaths) && payload.workspacePaths[0]) {
    return payload.workspacePaths[0];
  }
  return process.cwd();
}

function loadConfig(workspaceRoot) {
  const cfgPath = path.join(workspaceRoot, ".agents", "astra-hooks.json");
  if (!fs.existsSync(cfgPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  } catch {
    return null;
  }
}

function stateFilePath(payload, workspaceRoot) {
  const baseDir = payload?.artifactDirectoryPath
    ? path.join(payload.artifactDirectoryPath, "scratch")
    : path.join(workspaceRoot, ".agents", ".astra-state");
  fs.mkdirSync(baseDir, { recursive: true });
  return path.join(baseDir, ".astra-stop-state.json");
}

function loadState(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return {};
  }
}

function saveState(filePath, state) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Non-fatal; fail open cleanly.
  }
}

function main() {
  const payload = readStdinJson();
  if (!payload) return emit({ decision: "stop" });

  // Only enforce continuation on a normal model stop.
  if (payload.terminationReason && payload.terminationReason !== "NO_TOOL_CALL") {
    return emit({ decision: "stop" });
  }

  const workspaceRoot = resolveWorkspaceRoot(payload);
  const cfg = loadConfig(workspaceRoot);
  if (!cfg || cfg.enabled === false) {
    return emit({ decision: "stop" });
  }

  const failFastQuota = cfg.failFastOnQuotaError !== false;
  if (failFastQuota && payload.error && QUOTA_RE.test(String(payload.error))) {
    return emit({ decision: "stop" });
  }

  if (cfg.waitForIdle !== false && payload.fullyIdle === false) {
    return emit({ decision: "stop" });
  }

  if (cfg.requirePlanFile === true && !fs.existsSync(path.join(workspaceRoot, "docs", "plan.md"))) {
    return emit({ decision: "stop" });
  }

  const verifyCommand = String(cfg.verifyCommand || "").trim();
  if (!verifyCommand) {
    return emit({ decision: "stop" });
  }

  const maxRetries = Number.isFinite(cfg.maxRetries) ? cfg.maxRetries : 12;
  const maxRepeated = Number.isFinite(cfg.maxRepeatedFailures) ? cfg.maxRepeatedFailures : 3;
  const timeoutSec = Number.isFinite(cfg.verifyTimeoutSeconds) ? cfg.verifyTimeoutSeconds : 90;

  const sFile = stateFilePath(payload, workspaceRoot);
  const allState = loadState(sFile);
  const convId = payload.conversationId || "default";
  let entry = allState[convId] || { attempts: 0, lastSig: "", repeatCount: 0 };

  if (!payload.continuationActive && (payload.executionNum || 0) === 0) {
    entry = { attempts: 0, lastSig: "", repeatCount: 0 };
  }

  if (entry.attempts >= maxRetries) {
    delete allState[convId];
    saveState(sFile, allState);
    return emit({ decision: "stop" });
  }

  const isWin = process.platform === "win32";
  const winWrapped = `$global:LASTEXITCODE = 0; ${verifyCommand}; if ($null -ne $global:LASTEXITCODE -and $global:LASTEXITCODE -ne 0) { exit $global:LASTEXITCODE } elseif (-not $?) { exit 1 } else { exit 0 }`;
  const result = spawnSync(
    isWin ? "powershell.exe" : "sh",
    isWin ? ["-NoProfile", "-NonInteractive", "-Command", winWrapped] : ["-c", verifyCommand],
    {
      cwd: workspaceRoot,
      encoding: "utf8",
      timeout: timeoutSec * 1000,
      maxBuffer: 10 * 1024 * 1024,
    }
  );

  const combined = `${result.stdout || ""}\n${result.stderr || ""}`
    .replace(/\x1B\[[0-9;]*[A-Za-z]/g, "")
    .trim();
  const exitCode = result.status ?? (result.error ? 1 : 0);

  if (exitCode === 0 && !result.error) {
    delete allState[convId];
    saveState(sFile, allState);
    return emit({ decision: "stop" });
  }

  if (failFastQuota && QUOTA_RE.test(combined)) {
    delete allState[convId];
    saveState(sFile, allState);
    return emit({ decision: "stop" });
  }

  const lines = combined.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errLines = lines.filter((l) => ERROR_LINE_RE.test(l)).slice(0, 15);
  const snippet = (errLines.length > 0 ? errLines : lines.slice(-20)).join("\n").slice(0, 1800);

  const sig = crypto
    .createHash("sha256")
    .update(`${exitCode}\n${snippet.replace(/\d{2}:\d{2}:\d{2}/g, "HH:MM:SS")}`)
    .digest("hex")
    .slice(0, 12);

  entry.attempts += 1;
  if (entry.lastSig === sig) {
    entry.repeatCount += 1;
  } else {
    entry.lastSig = sig;
    entry.repeatCount = 1;
  }
  entry.updatedAt = new Date().toISOString();
  allState[convId] = entry;
  saveState(sFile, allState);

  if (entry.attempts >= maxRetries || entry.repeatCount >= maxRepeated) {
    // Circuit breaker tripped (retry ceiling or identical stall). Let the user step in.
    delete allState[convId];
    saveState(sFile, allState);
    return emit({ decision: "stop" });
  }

  const reason = [
    `Stop gate FAILED (${entry.attempts}/${maxRetries}, repeat ${entry.repeatCount}/${maxRepeated}).`,
    `Command: ${verifyCommand} (exit ${exitCode})`,
    snippet || "(no output)",
    "Fix the root cause (use astra-codebase-xray if this repeats) and re-run verification before finishing.",
  ].join("\n");

  return emit({ decision: "continue", reason });
}

try {
  main();
} catch {
  emit({ decision: "stop" });
}
