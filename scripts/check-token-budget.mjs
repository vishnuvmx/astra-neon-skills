#!/usr/bin/env node
/**
 * Audits every SKILL.md across all workspace packages against Antigravity's
 * 20,000-token customization budget and enforces lean progressive disclosure.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PACKAGES_DIR = path.join(ROOT, "packages");
const MAX_SKILL_BODY_BYTES = 3500;
const MAX_DESCRIPTION_CHARS = 320;
const BUDGET_TOKENS = 20000;

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const fm = match[1];
  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  let description = "";
  const descBlock = fm.match(/^description:\s*>-?\r?\n((?:[ \t]+.+\r?\n?)+)/m);
  if (descBlock) {
    description = descBlock[1].replace(/^[ \t]+/gm, "").replace(/\r?\n/g, " ").trim();
  } else {
    const descLine = fm.match(/^description:\s*(.+)$/m);
    if (descLine) description = descLine[1].replace(/^["']|["']$/g, "").trim();
  }
  return {
    name: nameMatch ? nameMatch[1].trim() : "",
    description,
  };
}

let errors = [];
let rows = [];
let totalIndexTokens = 0;

for (const pkg of fs.readdirSync(PACKAGES_DIR).sort()) {
  if (pkg === "kit") continue; // kit mirrors core, hooks, and game-craft
  const skillsRoot = path.join(PACKAGES_DIR, pkg, "skills");
  if (!fs.existsSync(skillsRoot)) continue;
  for (const dir of fs.readdirSync(skillsRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!dir.isDirectory()) continue;
    const mdPath = path.join(skillsRoot, dir.name, "SKILL.md");
    if (!fs.existsSync(mdPath)) {
      errors.push(`${pkg}/skills/${dir.name}: missing SKILL.md`);
      continue;
    }
    const text = fs.readFileSync(mdPath, "utf8");
    const bytes = Buffer.byteLength(text, "utf8");
    const fm = parseFrontmatter(text);
    if (!fm) {
      errors.push(`${pkg}/${dir.name}: missing YAML frontmatter`);
      continue;
    }
    if (fm.name !== dir.name) {
      errors.push(`${pkg}/${dir.name}: frontmatter name "${fm.name}" does not match directory "${dir.name}"`);
    }
    if (!/^[a-z0-9-]+$/.test(fm.name)) {
      errors.push(`${pkg}/${dir.name}: invalid skill name "${fm.name}" (use lowercase kebab-case)`);
    }
    if (!fm.description) {
      errors.push(`${pkg}/${dir.name}: empty description`);
    }
    if (fm.description.length > MAX_DESCRIPTION_CHARS) {
      errors.push(`${pkg}/${dir.name}: description length ${fm.description.length} > ${MAX_DESCRIPTION_CHARS}`);
    }
    if (bytes > MAX_SKILL_BODY_BYTES) {
      errors.push(`${pkg}/${dir.name}: SKILL.md ${bytes}B exceeds lean cap ${MAX_SKILL_BODY_BYTES}B`);
    }
    const idxTokens = Math.ceil((fm.name.length + fm.description.length + 40) / 4);
    const bodyTokens = Math.ceil(bytes / 4);
    totalIndexTokens += idxTokens;
    rows.push({ pkg, id: dir.name, idxTokens, bodyTokens, bytes });
  }
}

console.log(`Skill Progressive-Disclosure Audit (${rows.length} skills):`);
for (const r of rows) {
  console.log(
    `  ${r.pkg.padEnd(11)} ${r.id.padEnd(26)} idx~${String(r.idxTokens).padStart(3)} tok | body~${String(r.bodyTokens).padStart(3)} tok (${r.bytes}B)`
  );
}
console.log(
  `Total always-on index overhead: ~${totalIndexTokens} / ${BUDGET_TOKENS} tokens (${((totalIndexTokens / BUDGET_TOKENS) * 100).toFixed(2)}%).`
);

if (totalIndexTokens > 2000) {
  errors.push(`combined index tokens ~${totalIndexTokens} exceed strict target 2000`);
}

if (errors.length > 0) {
  console.error(`FAIL check-token-budget: ${errors.length} issue(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("PASS check-token-budget.");
