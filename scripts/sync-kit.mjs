#!/usr/bin/env node
/**
 * Syncs assets from @astra-neon/core, @astra-neon/hooks, @astra-neon/game-craft,
 * root templates/, LICENSE, NOTICE, and THIRD_PARTY_LICENSES/ into:
 *   1. packages/kit/  (single reusable npm CLI package: @astra-neon/kit)
 *   2. skills/        (top-level Agent Skills layout for `npx skills add <owner>/<repo>`)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const KIT = path.join(ROOT, "packages", "kit");
const ROOT_SKILLS = path.join(ROOT, "skills");

// Maps each self-contained top-level skill to its companion zero-token scripts/assets
// so `npx skills add <owner>/<repo> --skill <name>` delivers everything that skill needs.
const SKILL_BUNDLES = {
  "astra-deep-think": { scripts: ["packages/core/scripts/verify-plan.mjs"] },
  "astra-build-loop": { scripts: ["packages/core/scripts/verify-loop-gate.mjs"] },
  "astra-persistent-harness": {
    scripts: [
      "packages/hooks/hooks/stop-gate.mjs",
      "packages/hooks/hooks/log-trim-pre.mjs",
      "packages/hooks/hooks/run-trimmed.mjs",
      "packages/hooks/hooks/post-tool-audit.mjs",
    ],
    assets: ["packages/hooks/templates/hooks.json", "packages/hooks/templates/astra-hooks.json"],
  },
  "capture-harness-builder": {
    scripts: [
      "packages/game-craft/scripts/godot_strict_run.py",
      "packages/game-craft/scripts/godot_compile_shaders.gd",
      "packages/game-craft/scripts/godot_frame_stats.gd",
      "packages/game-craft/scripts/three_capture_template.mjs",
    ],
  },
  "asset-foundry-3d-2d": {
    scripts: [
      "packages/game-craft/scripts/audit_assets.mjs",
      "packages/game-craft/scripts/check_bundle_budget.mjs",
    ],
  },
  "audio-sync-synth": {
    scripts: ["packages/game-craft/scripts/validate_beatsheet.mjs"],
  },
  "shader-lighting-craft": {
    scripts: ["packages/game-craft/scripts/godot_compile_shaders.gd"],
  },
  "godot-aaa-vfx": {
    scripts: ["packages/game-craft/scripts/godot_compile_shaders.gd"],
  },
  "godot-perf-physics": {
    scripts: ["packages/game-craft/scripts/godot_frame_stats.gd"],
  },
};

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copySkillsFrom(pkgName, destBase) {
  const srcRoot = path.join(ROOT, "packages", pkgName, "skills");
  if (!fs.existsSync(srcRoot)) return;
  for (const entry of fs.readdirSync(srcRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    fs.cpSync(path.join(srcRoot, entry.name), path.join(destBase, entry.name), { recursive: true });
  }
}

function copyFilesFrom(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    fs.copyFileSync(path.join(srcDir, entry.name), path.join(destDir, entry.name));
  }
}

// 1. Sync packages/kit/
resetDir(path.join(KIT, "skills"));
resetDir(path.join(KIT, "scripts"));
resetDir(path.join(KIT, "hooks"));
resetDir(path.join(KIT, "templates"));
resetDir(path.join(KIT, "THIRD_PARTY_LICENSES"));

for (const pkg of ["core", "hooks", "game-craft"]) {
  copySkillsFrom(pkg, path.join(KIT, "skills"));
}

copyFilesFrom(path.join(ROOT, "packages", "core", "scripts"), path.join(KIT, "scripts"));
copyFilesFrom(path.join(ROOT, "packages", "game-craft", "scripts"), path.join(KIT, "scripts"));
copyFilesFrom(path.join(ROOT, "packages", "hooks", "hooks"), path.join(KIT, "hooks"));
copyFilesFrom(path.join(ROOT, "packages", "hooks", "templates"), path.join(KIT, "templates"));
fs.copyFileSync(path.join(ROOT, "templates", "GEMINI.md"), path.join(KIT, "templates", "GEMINI.md"));

fs.copyFileSync(path.join(ROOT, "LICENSE"), path.join(KIT, "LICENSE"));
fs.copyFileSync(path.join(ROOT, "NOTICE"), path.join(KIT, "NOTICE"));
copyFilesFrom(path.join(ROOT, "THIRD_PARTY_LICENSES"), path.join(KIT, "THIRD_PARTY_LICENSES"));

// Keep core & game-craft NOTICE + THIRD_PARTY_LICENSES in sync as well
for (const pkg of ["core", "game-craft"]) {
  fs.copyFileSync(path.join(ROOT, "NOTICE"), path.join(ROOT, "packages", pkg, "NOTICE"));
  copyFilesFrom(path.join(ROOT, "THIRD_PARTY_LICENSES"), path.join(ROOT, "packages", pkg, "THIRD_PARTY_LICENSES"));
}

// 2. Sync top-level skills/ for `npx skills add <owner>/<repo>`
resetDir(ROOT_SKILLS);
for (const pkg of ["core", "hooks", "game-craft"]) {
  copySkillsFrom(pkg, ROOT_SKILLS);
}
for (const [skillId, bundle] of Object.entries(SKILL_BUNDLES)) {
  const skillDir = path.join(ROOT_SKILLS, skillId);
  if (!fs.existsSync(skillDir)) continue;
  for (const rel of bundle.scripts || []) {
    const dest = path.join(skillDir, "scripts", path.basename(rel));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dest);
  }
  for (const rel of bundle.assets || []) {
    const dest = path.join(skillDir, "assets", path.basename(rel));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dest);
  }
}

const skillCount = fs.readdirSync(path.join(KIT, "skills")).length;
const rootSkillCount = fs.readdirSync(ROOT_SKILLS).length;
const scriptCount = fs.readdirSync(path.join(KIT, "scripts")).length;
const hookCount = fs.readdirSync(path.join(KIT, "hooks")).length;
console.log(
  `Synced @astra-neon/kit (${skillCount} skills, ${scriptCount} scripts, ${hookCount} hooks) + top-level skills/ (${rootSkillCount} self-contained skills for npx skills).`
);
