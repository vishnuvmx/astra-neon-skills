#!/usr/bin/env node
/**
 * Antigravity PreToolUse hook for run_command.
 * Rewrites matching noisy build/test/engine commands to run through
 * run-trimmed.mjs using Base64 encoding so quoting works identically on
 * Windows PowerShell 5.1 and POSIX sh.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RUN_TRIMMED = path.join(__dirname, "run-trimmed.mjs").replace(/\\/g, "/");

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

function main() {
  const payload = readStdinJson();
  if (!payload || payload.toolCall?.name !== "run_command") {
    return emit({ decision: "allow" });
  }

  const args = payload.toolCall.args || {};
  const cmd = args.CommandLine;
  if (typeof cmd !== "string" || !cmd.trim()) {
    return emit({ decision: "allow" });
  }

  // Never wrap daemons, already-wrapped commands, or explicit opt-outs.
  if (
    args.IsDaemon === true ||
    /run-trimmed\.mjs|--no-trim|\bStart-Process\b|\bnohup\b/i.test(cmd)
  ) {
    return emit({ decision: "allow" });
  }

  const workspaceRoot = resolveWorkspaceRoot(payload);
  const cfg = loadConfig(workspaceRoot);
  if (!cfg || cfg.enabled === false || !cfg.logTrim || cfg.logTrim.enabled === false) {
    return emit({ decision: "allow" });
  }

  const patterns = Array.isArray(cfg.logTrim.patterns) ? cfg.logTrim.patterns : [];
  let matched = false;
  for (const p of patterns) {
    try {
      if (new RegExp(p, "i").test(cmd)) {
        matched = true;
        break;
      }
    } catch {
      // Ignore invalid regex entries cleanly.
    }
  }
  if (!matched) {
    return emit({ decision: "allow" });
  }

  const tailLines = Number.isFinite(cfg.logTrim.tailLines) ? cfg.logTrim.tailLines : 30;
  const maxErrorLines = Number.isFinite(cfg.logTrim.maxErrorLines) ? cfg.logTrim.maxErrorLines : 25;
  const logDir = (
    payload.artifactDirectoryPath
      ? path.join(payload.artifactDirectoryPath, "scratch", "astra-logs")
      : path.join(os.tmpdir(), "astra-logs")
  ).replace(/\\/g, "/");

  const b64 = Buffer.from(cmd, "utf8").toString("base64");
  const wrapped = `node "${RUN_TRIMMED}" --b64 "${b64}" --lines ${tailLines} --err-lines ${maxErrorLines} --logdir "${logDir}"`;

  return emit({
    decision: "allow",
    overwrite: { CommandLine: wrapped },
  });
}

try {
  main();
} catch {
  emit({ decision: "allow" });
}
