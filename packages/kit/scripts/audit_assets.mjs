#!/usr/bin/env node
/**
 * Zero-token deterministic asset auditor.
 * Scans assets/ for oversized files and verifies referenced asset paths in src/ exist.
 * Usage: node audit_assets.mjs [--assets assets] [--src src] [--max-file-mb 2] [--max-total-mb 15]
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let assetsDir = "assets";
let srcDir = "src";
let maxFileMb = 2;
let maxTotalMb = 15;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--assets" && args[i + 1]) assetsDir = args[++i];
  else if (args[i] === "--src" && args[i + 1]) srcDir = args[++i];
  else if (args[i] === "--max-file-mb" && args[i + 1]) maxFileMb = Number(args[++i]);
  else if (args[i] === "--max-total-mb" && args[i + 1]) maxTotalMb = Number(args[++i]);
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const resolvedAssets = path.resolve(assetsDir);
const assetFiles = walk(resolvedAssets);
const issues = [];
let totalBytes = 0;
const maxFileBytes = maxFileMb * 1024 * 1024;
const maxTotalBytes = maxTotalMb * 1024 * 1024;

for (const file of assetFiles) {
  const size = fs.statSync(file).size;
  totalBytes += size;
  if (size > maxFileBytes) {
    issues.push(`oversized ${path.relative(process.cwd(), file)} (${(size / 1048576).toFixed(2)}MB > ${maxFileMb}MB)`);
  }
}

if (totalBytes > maxTotalBytes) {
  issues.push(`total assets ${(totalBytes / 1048576).toFixed(2)}MB exceeds ${maxTotalMb}MB`);
}

// Check quoted "assets/..." or "res://assets/..." references inside source files.
const srcFiles = walk(path.resolve(srcDir)).filter((f) =>
  /\.(js|mjs|ts|tsx|jsx|gd|tscn|tres|json|html|css)$/i.test(f)
);
const refRe = /(?:res:\/\/)?((?:assets)\/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+)/g;
const missingRefs = new Set();

for (const sf of srcFiles) {
  const text = fs.readFileSync(sf, "utf8");
  let m;
  while ((m = refRe.exec(text)) !== null) {
    const rel = m[1];
    const abs = path.resolve(process.cwd(), rel);
    if (!fs.existsSync(abs)) {
      missingRefs.add(`${rel} (from ${path.relative(process.cwd(), sf)})`);
    }
  }
}

for (const mr of missingRefs) {
  issues.push(`missing ref ${mr}`);
}

const totalMb = (totalBytes / 1048576).toFixed(2);
if (issues.length > 0) {
  console.log(`FAIL audit_assets: ${issues.length} issue(s) across ${assetFiles.length} file(s) (${totalMb}MB)`);
  console.log(`Issues: ${issues.slice(0, 8).join("; ")}`);
  console.log("Action: fix missing refs or compress/trim oversized assets before visual polish.");
  process.exit(1);
}

console.log(`PASS audit_assets: ${assetFiles.length} asset file(s), ${totalMb}MB / ${maxTotalMb}MB.`);
console.log(`Checked ${srcFiles.length} source file(s): 0 missing asset refs.`);
console.log(`Limits: max_file=${maxFileMb}MB, max_total=${maxTotalMb}MB.`);
