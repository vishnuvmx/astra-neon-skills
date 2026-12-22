#!/usr/bin/env node
/**
 * Zero-token deterministic bundle / export size budget check.
 * Usage: node check_bundle_budget.mjs [--dir dist] [--max-mb 15] [--max-js-mb 3]
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let targetDir = "dist";
let maxMb = 15;
let maxJsMb = 3;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--dir" && args[i + 1]) targetDir = args[++i];
  else if (args[i] === "--max-mb" && args[i + 1]) maxMb = Number(args[++i]);
  else if (args[i] === "--max-js-mb" && args[i + 1]) maxJsMb = Number(args[++i]);
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const resolved = path.resolve(targetDir);
if (!fs.existsSync(resolved)) {
  console.log(`FAIL check_bundle_budget: directory not found (${targetDir})`);
  console.log("Action: run your build/export step first or pass --dir <path>.");
  process.exit(1);
}

const files = walk(resolved);
let totalBytes = 0;
let jsBytes = 0;
let largest = { file: "", size: 0 };

for (const f of files) {
  const size = fs.statSync(f).size;
  totalBytes += size;
  if (/\.(js|mjs)$/i.test(f)) jsBytes += size;
  if (size > largest.size) largest = { file: path.relative(resolved, f), size };
}

const totalMb = totalBytes / 1048576;
const jsMb = jsBytes / 1048576;
const issues = [];
if (totalMb > maxMb) issues.push(`total ${totalMb.toFixed(2)}MB > ${maxMb}MB`);
if (jsMb > maxJsMb) issues.push(`js ${jsMb.toFixed(2)}MB > ${maxJsMb}MB`);

if (issues.length > 0) {
  console.log(`FAIL check_bundle_budget (${targetDir}): ${issues.join("; ")}`);
  console.log(`Largest file: ${largest.file} (${(largest.size / 1048576).toFixed(2)}MB) across ${files.length} files.`);
  console.log("Action: split bundles, compress textures/audio, or raise explicit budget in docs/plan.md.");
  process.exit(1);
}

console.log(`PASS check_bundle_budget (${targetDir}): total ${totalMb.toFixed(2)}/${maxMb}MB, js ${jsMb.toFixed(2)}/${maxJsMb}MB.`);
console.log(`Files: ${files.length}, largest: ${largest.file || "(none)"} (${(largest.size / 1048576).toFixed(2)}MB).`);
console.log("Status: within target export budget.");
