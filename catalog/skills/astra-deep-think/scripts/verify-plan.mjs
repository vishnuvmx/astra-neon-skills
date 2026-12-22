#!/usr/bin/env node
/**
 * Zero-token deterministic validator for docs/plan.md.
 * Usage: node verify-plan.mjs [path/to/plan.md] [--max-lines 60]
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let planPath = "docs/plan.md";
let maxLines = 60;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--max-lines" && args[i + 1]) {
    maxLines = Number(args[++i]);
  } else if (!args[i].startsWith("--")) {
    planPath = args[i];
  }
}

const resolved = path.resolve(planPath);
if (!fs.existsSync(resolved)) {
  console.log(`FAIL verify-plan: missing file ${planPath}`);
  console.log("Action: create docs/plan.md with file map, constants, failure modes, and 4 pass/fail criteria.");
  process.exit(1);
}

const raw = fs.readFileSync(resolved, "utf8");
const lines = raw.split(/\r?\n/);
const issues = [];

if (lines.length > maxLines) {
  issues.push(`line count ${lines.length} exceeds cap ${maxLines}`);
}

const checks = [
  { label: "file map section", re: /^##\s+.*file\s*map/im },
  { label: "constants section", re: /^##\s+.*(constant|physics|number|budget)/im },
  { label: "failure modes section", re: /^##\s+.*failure\s*mode/im },
  { label: "pass/fail criteria section", re: /^##\s+.*(criteria|pass\/fail|milestone)/im },
];

for (const c of checks) {
  if (!c.re.test(raw)) issues.push(`missing ${c.label}`);
}

const numberMatches = raw.match(/\b\d+(?:\.\d+)?\s*(?:ms|s|Hz|m\/s|m|px|%|fps|MB|KB|lines|calls)?\b/g) || [];
if (numberMatches.length < 4) {
  issues.push(`only ${numberMatches.length} numeric anchor(s) found (need >= 4)`);
}

const vagueWords = raw.match(/\b(smoothly|looks cool|high quality|awesome|nice ui|fast enough)\b/gi) || [];
if (vagueWords.length > 0) {
  issues.push(`unanchored vague phrasing: ${[...new Set(vagueWords.map((w) => w.toLowerCase()))].join(", ")}`);
}

if (issues.length > 0) {
  console.log(`FAIL verify-plan (${planPath}, ${lines.length} lines): ${issues.length} issue(s)`);
  console.log(`Issues: ${issues.join("; ")}`);
  console.log("Action: tighten docs/plan.md to satisfy all sections and numeric anchors.");
  process.exit(1);
}

console.log(`PASS verify-plan (${planPath}): ${lines.length}/${maxLines} lines, ${numberMatches.length} numeric anchors.`);
console.log("Checks: file map, constants, failure modes, and pass/fail criteria present.");
console.log("Ready: proceed to Milestone 1 graybox implementation.");
