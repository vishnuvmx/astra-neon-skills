#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, "..");
const SKILLS_DIR = path.join(PKG_ROOT, "skills");
const SCRIPTS_DIR = path.join(PKG_ROOT, "scripts");
const HOOKS_DIR = path.join(PKG_ROOT, "hooks");
const TEMPLATES_DIR = path.join(PKG_ROOT, "templates");

const PRESETS = {
  core: {
    description: "Lean non-game workflow (4 core skills + harness + hooks + GEMINI.md)",
    skills: [
      "astra-deep-think",
      "astra-build-loop",
      "astra-codebase-xray",
      "astra-verify-adversarial",
      "astra-persistent-harness",
    ],
    scripts: ["verify-plan.mjs", "verify-loop-gate.mjs"],
    defaultVerify: "",
    createPlanStarter: true,
  },
  godot: {
    description: "Godot 4.8+ AAA vertical-slice kit (14 skills + shader/VFX/frame/Jolt verifiers + hooks)",
    skills: [
      "astra-deep-think",
      "astra-build-loop",
      "astra-codebase-xray",
      "astra-verify-adversarial",
      "astra-persistent-harness",
      "capture-harness-builder",
      "astra-multimodal-qa",
      "asset-foundry-3d-2d",
      "shader-lighting-craft",
      "ui-craft-inspector",
      "audio-sync-synth",
      "godot-camera-rig",
      "godot-perf-physics",
      "godot-aaa-vfx",
    ],
    scripts: [
      "verify-plan.mjs",
      "verify-loop-gate.mjs",
      "audit_assets.mjs",
      "check_bundle_budget.mjs",
      "validate_beatsheet.mjs",
      "godot_strict_run.py",
      "godot_compile_shaders.gd",
      "godot_frame_stats.gd",
    ],
    defaultVerify: "python scripts/astra/godot_strict_run.py --godot godot --project . --quit-after 300",
    createPlanStarter: true,
  },
  web: {
    description: "Three.js / HTML5 game kit (11 skills + Playwright capture & verifiers + hooks)",
    skills: [
      "astra-deep-think",
      "astra-build-loop",
      "astra-codebase-xray",
      "astra-verify-adversarial",
      "astra-persistent-harness",
      "capture-harness-builder",
      "astra-multimodal-qa",
      "asset-foundry-3d-2d",
      "shader-lighting-craft",
      "ui-craft-inspector",
      "audio-sync-synth",
    ],
    scripts: [
      "verify-plan.mjs",
      "verify-loop-gate.mjs",
      "audit_assets.mjs",
      "check_bundle_budget.mjs",
      "validate_beatsheet.mjs",
      "three_capture_template.mjs",
    ],
    defaultVerify: "npm test",
    createPlanStarter: true,
  },
  full: {
    description: "All 14 skills, all scripts, hooks, GEMINI.md, and prompt templates",
    skills: null,
    scripts: null,
    defaultVerify: "",
    createPlanStarter: true,
  },
};

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force" || a === "-f") flags.force = true;
    else if (a === "--global" || a === "-g") flags.global = true;
    else if (a === "--no-hooks") flags.noHooks = true;
    else if (a === "--no-gemini") flags.noGemini = true;
    else if (a === "--no-plan") flags.noPlan = true;
    else if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--preset" && argv[i + 1]) flags.preset = argv[++i];
    else if (a.startsWith("--preset=")) flags.preset = a.slice("--preset=".length);
    else if (a === "--verify" && argv[i + 1]) flags.verify = argv[++i];
    else if (a.startsWith("--verify=")) flags.verify = a.slice("--verify=".length);
    else if (a === "--dir" && argv[i + 1]) flags.dir = argv[++i];
    else if (a.startsWith("--dir=")) flags.dir = a.slice("--dir=".length);
    else positionals.push(a);
  }
  return { positionals, flags };
}

function readFrontmatter(skillMdPath) {
  const text = fs.readFileSync(skillMdPath, "utf8");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { name: "", description: "", bytes: Buffer.byteLength(text, "utf8") };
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
    bytes: Buffer.byteLength(text, "utf8"),
  };
}

function allBundledSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, d.name, "SKILL.md")))
    .map((d) => d.name)
    .sort();
}

function allBundledScripts() {
  if (!fs.existsSync(SCRIPTS_DIR)) return [];
  return fs
    .readdirSync(SCRIPTS_DIR, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .sort();
}

function printHelp() {
  console.log(`astra-kit — reusable @astra-neon/kit starter (MIT + Apache-2.0)

Usage:
  astra-kit presets
  astra-kit list
  astra-kit init [--preset godot|web|core|full] [--verify "<cmd>"] [--dir <workspace>] [--no-hooks] [--no-gemini] [--no-plan] [--force]
  astra-kit update [--preset godot|web|core|full] [--dir <workspace>]
  astra-kit doctor [--dir <workspace>] [--global]

Default preset: godot`);
}

function copyFileSafe(src, dest, force, label) {
  if (fs.existsSync(dest) && !force) {
    console.log(`Skipped ${label} (exists; use --force to overwrite)`);
    return false;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`Wrote ${label}`);
  return true;
}

function installPreset(workspaceRoot, presetName, flags, isUpdate = false) {
  const preset = PRESETS[presetName];
  if (!preset) {
    console.error(`Error: unknown preset "${presetName}". Valid: ${Object.keys(PRESETS).join(", ")}`);
    process.exit(1);
  }

  const skillList = preset.skills || allBundledSkills();
  const scriptList = preset.scripts || allBundledScripts();
  const forceAssets = isUpdate || Boolean(flags.force);

  const agentsDir = path.join(workspaceRoot, ".agents");
  const targetSkillsDir = flags.global
    ? path.join(os.homedir(), ".gemini", "config", "skills")
    : path.join(agentsDir, "skills");
  const targetScriptsDir = path.join(workspaceRoot, "scripts", "astra");

  fs.mkdirSync(targetSkillsDir, { recursive: true });
  for (const id of skillList) {
    const src = path.join(SKILLS_DIR, id);
    const dest = path.join(targetSkillsDir, id);
    if (!fs.existsSync(src)) continue;
    if (fs.existsSync(dest) && !forceAssets) {
      console.log(`Skipped skill ${id} (exists)`);
      continue;
    }
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true });
    console.log(`Installed skill ${id}`);
  }

  fs.mkdirSync(targetScriptsDir, { recursive: true });
  for (const file of scriptList) {
    const src = path.join(SCRIPTS_DIR, file);
    if (!fs.existsSync(src)) continue;
    copyFileSafe(src, path.join(targetScriptsDir, file), forceAssets, `scripts/astra/${file}`);
  }

  if (!flags.noHooks && !flags.global) {
    const hooksOutDir = path.join(agentsDir, "astra-hooks");
    fs.mkdirSync(hooksOutDir, { recursive: true });
    for (const file of ["stop-gate.mjs", "log-trim-pre.mjs", "run-trimmed.mjs", "post-tool-audit.mjs"]) {
      copyFileSafe(path.join(HOOKS_DIR, file), path.join(hooksOutDir, file), forceAssets, `.agents/astra-hooks/${file}`);
    }

    const templateHooks = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, "hooks.json"), "utf8"));
    const hooksJsonPath = path.join(agentsDir, "hooks.json");
    if (fs.existsSync(hooksJsonPath) && !flags.force) {
      const existing = JSON.parse(fs.readFileSync(hooksJsonPath, "utf8"));
      fs.writeFileSync(hooksJsonPath, `${JSON.stringify({ ...existing, ...templateHooks }, null, 2)}\n`, "utf8");
      console.log("Merged .agents/hooks.json");
    } else {
      fs.writeFileSync(hooksJsonPath, `${JSON.stringify(templateHooks, null, 2)}\n`, "utf8");
      console.log("Wrote .agents/hooks.json");
    }

    // Never overwrite user's custom astra-hooks.json during `update`.
    const cfgPath = path.join(agentsDir, "astra-hooks.json");
    if (!fs.existsSync(cfgPath) || (flags.force && !isUpdate)) {
      const cfg = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, "astra-hooks.json"), "utf8"));
      cfg.verifyCommand = flags.verify !== undefined ? flags.verify : preset.defaultVerify;
      fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
      console.log(`Wrote .agents/astra-hooks.json (verifyCommand="${cfg.verifyCommand}")`);
    } else {
      console.log("Kept existing .agents/astra-hooks.json");
    }
  }

  if (!flags.noGemini && !flags.global) {
    copyFileSafe(path.join(TEMPLATES_DIR, "GEMINI.md"), path.join(workspaceRoot, "GEMINI.md"), Boolean(flags.force) && !isUpdate, "GEMINI.md");
  }

  if (preset.createPlanStarter && !flags.noPlan && !flags.global && !isUpdate) {
    const planTemplate = path.join(SKILLS_DIR, "astra-deep-think", "references", "plan-template.md");
    if (fs.existsSync(planTemplate)) {
      copyFileSafe(planTemplate, path.join(workspaceRoot, "docs", "plan.md"), false, "docs/plan.md");
    }
  }

  console.log(`\nDone (${isUpdate ? "update" : "init"}, preset=${presetName}). Run \`astra-kit doctor\` to verify.`);
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0];

  if (!cmd || flags.help || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  if (cmd === "presets") {
    console.log("Available @astra-neon/kit presets:");
    for (const [key, p] of Object.entries(PRESETS)) {
      const count = p.skills ? p.skills.length : allBundledSkills().length;
      console.log(`  - ${key.padEnd(6)} (${count} skills): ${p.description}`);
    }
    return;
  }

  if (cmd === "list") {
    const ids = allBundledSkills();
    let total = 0;
    console.log(`@astra-neon/kit bundled skills (${ids.length}):`);
    for (const id of ids) {
      const meta = readFrontmatter(path.join(SKILLS_DIR, id, "SKILL.md"));
      const tok = Math.ceil((id.length + meta.description.length + 40) / 4);
      total += tok;
      console.log(`  - ${id.padEnd(26)} (~${String(tok).padStart(2)} idx tok) ${meta.description}`);
    }
    console.log(`\nTotal index cost if all installed: ~${total} / 20000 tokens.`);
    return;
  }

  const workspaceRoot = flags.dir ? path.resolve(flags.dir) : process.cwd();
  const presetName = flags.preset || "godot";

  if (cmd === "init") {
    installPreset(workspaceRoot, presetName, flags, false);
    return;
  }

  if (cmd === "update") {
    installPreset(workspaceRoot, presetName, flags, true);
    return;
  }

  if (cmd === "doctor") {
    const targetSkills = flags.global
      ? path.join(os.homedir(), ".gemini", "config", "skills")
      : path.join(workspaceRoot, ".agents", "skills");
    const present = fs.existsSync(targetSkills)
      ? fs
          .readdirSync(targetSkills, { withFileTypes: true })
          .filter((d) => d.isDirectory() && fs.existsSync(path.join(targetSkills, d.name, "SKILL.md")))
          .map((d) => d.name)
      : [];
    let totalTokens = 0;
    for (const id of present) {
      const meta = readFrontmatter(path.join(targetSkills, id, "SKILL.md"));
      totalTokens += Math.ceil((id.length + meta.description.length + 40) / 4);
    }
    const hasHooks = fs.existsSync(path.join(workspaceRoot, ".agents", "hooks.json"));
    const hasCfg = fs.existsSync(path.join(workspaceRoot, ".agents", "astra-hooks.json"));
    const hasNotice = fs.existsSync(path.join(PKG_ROOT, "NOTICE")) && fs.existsSync(path.join(PKG_ROOT, "THIRD_PARTY_LICENSES", "Apache-2.0.txt"));
    console.log(`Workspace: ${workspaceRoot}`);
    console.log(`Skills (${present.length}): ${present.join(", ") || "(none)"}`);
    console.log(`Estimated index tokens: ~${totalTokens} / 20000 (${((totalTokens / 20000) * 100).toFixed(2)}%)`);
    console.log(`Hooks wired: ${hasHooks ? "yes" : "no"} (config: ${hasCfg ? "yes" : "no"})`);
    console.log(`License compliance (MIT + Apache-2.0 NOTICE): ${hasNotice ? "PASS" : "MISSING"}`);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
