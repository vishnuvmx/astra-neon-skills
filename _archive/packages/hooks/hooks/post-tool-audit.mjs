#!/usr/bin/env node
/**
 * Antigravity PostToolUse telemetry hook for run_command.
 * Note: PostToolUse does NOT receive stdout/stderr in stdin, so this hook
 * never overwrites tool output (always returns {}). It tracks consecutive
 * failures and quota/429 hits in scratch/.astra-telemetry.json.
 */
import fs from "node:fs";
import path from "node:path";

const QUOTA_RE = /\b429\b|quota|rate.?limit|resource.?exhausted|too many requests/i;

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function stateFile(payload) {
  const workspaceRoot = payload?.cwd || payload?.workspacePaths?.[0] || process.cwd();
  const baseDir = payload?.artifactDirectoryPath
    ? path.join(payload.artifactDirectoryPath, "scratch")
    : path.join(workspaceRoot, ".agents", ".astra-state");
  fs.mkdirSync(baseDir, { recursive: true });
  return path.join(baseDir, ".astra-telemetry.json");
}

function main() {
  const payload = readStdinJson();
  if (!payload) {
    process.stdout.write("{}");
    return;
  }

  const file = stateFile(payload);
  let data = {};
  try {
    data = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    data = {};
  }

  const convId = payload.conversationId || "default";
  const entry = data[convId] || { consecutiveFailures: 0, quotaErrors: 0, totalErrors: 0 };

  if (payload.error) {
    entry.consecutiveFailures += 1;
    entry.totalErrors += 1;
    if (QUOTA_RE.test(String(payload.error))) {
      entry.quotaErrors += 1;
    }
    entry.lastError = String(payload.error).slice(0, 200);
    entry.lastCommand = String(payload.toolCall?.args?.CommandLine || "").slice(0, 200);
  } else {
    entry.consecutiveFailures = 0;
  }
  entry.updatedAt = new Date().toISOString();
  data[convId] = entry;

  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Non-fatal.
  }

  // Always return {} so the original command output is never clobbered.
  process.stdout.write("{}");
}

try {
  main();
} catch {
  process.stdout.write("{}");
}
