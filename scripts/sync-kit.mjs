#!/usr/bin/env node
/**
 * Single-source-of-truth sync script:
 *   catalog/skills/ + scripts/ + hooks/ + legal notices
 *     -> packages/kit/  (publishable @astra-neon/kit npm package)
 *     -> skills/        (top-level mirror for `npx skills add <owner>/<repo>`)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CATALOG_SKILLS = path.join(ROOT, "catalog", "skills");
const ROOT_SCRIPTS = path.join(ROOT, "scripts");
const ROOT_HOOKS = path.join(ROOT, "hooks");
const KIT = path.join(ROOT, "packages", "kit");
const MIRROR_SKILLS = path.join(ROOT, "skills");

// Keep self-contained copies of shared Python validators inside declaring skills
// so every skill works identically whether mounted by sort_and_mount.py or `npx skills`.
const SHARED_VALIDATOR_TARGETS = {
  "audit_godot_project.py": [
    "godot-gdscript-architecture",
    "godot-physics-input",
    "godot-ui-theme",
    "godot-lighting-compat",
    "godot-export-perf",
  ],
  "check_godot_headless.py": ["godot-director", "godot-visual-qa"],
  "trim_tool_output.py": ["astra-persistent-harness"],
};

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyFilesOnly(srcDir, destDir, skipNames = new Set()) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile() || skipNames.has(entry.name)) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(destDir, entry.name));
  }
}

// 1. Propagate shared Python validators into declaring catalog skills.
for (const [scriptName, skillIds] of Object.entries(SHARED_VALIDATOR_TARGETS)) {
  const src = path.join(ROOT_SCRIPTS, scriptName);
  if (!fs.existsSync(src)) continue;
  for (const sid of skillIds) {
    const destDir = path.join(CATALOG_SKILLS, sid, "scripts");
    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(src, path.join(destDir, scriptName));
  }
}

// 2. Sync packages/kit/ (GENERATED — do not hand-edit inside packages/kit/skills|scripts|hooks)
resetDir(path.join(KIT, "skills"));
resetDir(path.join(KIT, "scripts"));
resetDir(path.join(KIT, "hooks"));
resetDir(path.join(KIT, "templates"));
resetDir(path.join(KIT, "THIRD_PARTY_LICENSES"));

for (const entry of fs.readdirSync(CATALOG_SKILLS, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  fs.cpSync(path.join(CATALOG_SKILLS, entry.name), path.join(KIT, "skills", entry.name), { recursive: true });
}

copyFilesOnly(
  ROOT_SCRIPTS,
  path.join(KIT, "scripts"),
  new Set(["sync-kit.mjs", "test-all.mjs"])
);
copyFilesOnly(ROOT_HOOKS, path.join(KIT, "hooks"), new Set(["hooks.json.template", "astra-hooks.json.template", "README.md"]));

fs.copyFileSync(path.join(ROOT_HOOKS, "hooks.json.template"), path.join(KIT, "templates", "hooks.json"));
fs.copyFileSync(path.join(ROOT_HOOKS, "astra-hooks.json.template"), path.join(KIT, "templates", "astra-hooks.json"));
fs.copyFileSync(path.join(CATALOG_SKILLS, "godot-director", "templates", "GEMINI.md"), path.join(KIT, "templates", "GEMINI.md"));

fs.copyFileSync(path.join(ROOT, "LICENSE"), path.join(KIT, "LICENSE"));
fs.copyFileSync(path.join(ROOT, "NOTICE"), path.join(KIT, "NOTICE"));
copyFilesOnly(path.join(ROOT, "THIRD_PARTY_LICENSES"), path.join(KIT, "THIRD_PARTY_LICENSES"));

// 3. Sync top-level skills/ mirror for `npx skills add <owner>/<repo>` (GENERATED)
resetDir(MIRROR_SKILLS);
for (const entry of fs.readdirSync(CATALOG_SKILLS, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  fs.cpSync(path.join(CATALOG_SKILLS, entry.name), path.join(MIRROR_SKILLS, entry.name), { recursive: true });
}

const count = fs.readdirSync(CATALOG_SKILLS, { withFileTypes: true }).filter((d) => d.isDirectory()).length;
console.log(`Synced ${count} skills from catalog/skills/ -> packages/kit/ and skills/ (MIT + Apache-2.0 notices preserved).`);
