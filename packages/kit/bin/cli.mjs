#!/usr/bin/env node
/**
 * Unified @astra-neon/kit CLI (Node ESM, zero runtime dependencies).
 * Delegates metadata sorting, conflict blocking, and AGENTS.md marker updates
 * directly to the bundled Python sorter (skills/godot-director/scripts/sort_and_mount.py).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");
const SKILLS_DIR = path.join(PKG_ROOT, "skills");
const SCRIPTS_DIR = path.join(PKG_ROOT, "scripts");
const HOOKS_DIR = path.join(PKG_ROOT, "hooks");
const TEMPLATES_DIR = path.join(PKG_ROOT, "templates");
const SORTER_PY = path.join(SKILLS_DIR, "godot-director", "scripts", "sort_and_mount.py");

const PRESET_INTAKES = {
  "godot-3d": {
    project_name: "Godot3DGame",
    engine: "godot",
    godot_version: "4.8",
    dimension: "3d",
    renderer: "forward_plus",
    platforms: ["desktop"],
    network: "solo",
    tier: "production",
  },
  "godot-2d": {
    project_name: "Godot2DGame",
    engine: "godot",
    godot_version: "4.8",
    dimension: "2d",
    renderer: "compatibility",
    platforms: ["desktop", "web", "android"],
    network: "solo",
    tier: "production",
  },
  web: {
    project_name: "WebThreeGame",
    engine: "web",
    dimension: "3d",
    renderer: "forward_plus",
    platforms: ["web", "desktop"],
    network: "solo",
    tier: "production",
  },
};

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") flags.dryRun = true;
    else if (a === "--no-hooks") flags.noHooks = true;
    else if (a === "--force" || a === "-f") flags.force = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--help" || a === "-h") flags.help = true;
    else if (["--intake", "--preset", "--target", "--dir", "--mode", "--verify"].includes(a) && argv[i + 1]) {
      flags[a.slice(2)] = argv[++i];
    } else if (a.includes("=") && a.startsWith("--")) {
      const [k, ...v] = a.slice(2).split("=");
      flags[k] = v.join("=");
    } else {
      positionals.push(a);
    }
  }
  return { positionals, flags };
}

function findPython() {
  for (const bin of ["python", "python3"]) {
    const r = spawnSync(bin, ["--version"], { encoding: "utf8" });
    if (r.status === 0) return bin;
  }
  return null;
}

function printHelp() {
  console.log(`astra-kit v0.2.0 — Godot-first (4.5+) Astra-Neon skill & validator kit

Usage:
  astra-kit init --intake <project_intake.json> [--target <dir>] [--mode copy|symlink] [--no-hooks] [--dry-run] [--json]
  astra-kit init --preset godot-3d|godot-2d|web [--target <dir>] [--mode copy|symlink] [--verify "<cmd>"] [--no-hooks]
  astra-kit list [--json]
  astra-kit validate
  astra-kit doctor [--target <dir>]

Adapters: Antigravity (AGENTS.md, GEMINI.md, .agents/) and Codex (AGENTS.md).`);
}

function wireHooks(targetDir, verifyCmd, force) {
  const agentsDir = path.join(targetDir, ".agents");
  const hooksOut = path.join(agentsDir, "astra-hooks");
  fs.mkdirSync(hooksOut, { recursive: true });
  for (const f of ["stop-gate.mjs", "log-trim-pre.mjs", "run-trimmed.mjs", "post-tool-audit.mjs"]) {
    const src = path.join(HOOKS_DIR, f);
    const dst = path.join(hooksOut, f);
    if (fs.existsSync(src) && (!fs.existsSync(dst) || force)) {
      fs.copyFileSync(src, dst);
    }
  }
  const hooksJsonPath = path.join(agentsDir, "hooks.json");
  const tmplHooks = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, "hooks.json"), "utf8"));
  if (fs.existsSync(hooksJsonPath) && !force) {
    const existing = JSON.parse(fs.readFileSync(hooksJsonPath, "utf8"));
    fs.writeFileSync(hooksJsonPath, `${JSON.stringify({ ...existing, ...tmplHooks }, null, 2)}\n`, "utf8");
  } else {
    fs.writeFileSync(hooksJsonPath, `${JSON.stringify(tmplHooks, null, 2)}\n`, "utf8");
  }
  const cfgPath = path.join(agentsDir, "astra-hooks.json");
  if (!fs.existsSync(cfgPath) || force) {
    const cfg = JSON.parse(fs.readFileSync(path.join(TEMPLATES_DIR, "astra-hooks.json"), "utf8"));
    cfg.verifyCommand = verifyCmd || "";
    fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
  }
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0];
  if (!cmd || flags.help || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  const py = findPython();

  if (cmd === "list") {
    if (!py) {
      console.error("Error: Python 3 is required for catalog validation/listing.");
      process.exit(1);
    }
    const args = [path.join(SCRIPTS_DIR, "validate_skill_catalog.py"), "--catalog", SKILLS_DIR, "--scripts-dir", SCRIPTS_DIR];
    if (flags.json) args.push("--json");
    const r = spawnSync(py, args, { stdio: "inherit" });
    process.exit(r.status ?? 1);
  }

  if (cmd === "validate") {
    if (!py) {
      console.error("Error: Python 3 is required for validate_skill_catalog.py.");
      process.exit(1);
    }
    const r = spawnSync(py, [path.join(SCRIPTS_DIR, "validate_skill_catalog.py"), "--catalog", SKILLS_DIR, "--scripts-dir", SCRIPTS_DIR], { stdio: "inherit" });
    process.exit(r.status ?? 1);
  }

  const targetDir = path.resolve(flags.target || flags.dir || process.cwd());

  if (cmd === "init") {
    if (!py) {
      console.error("Error: Python 3 is required for sort_and_mount.py.");
      process.exit(1);
    }
    let intakePath = flags.intake ? path.resolve(flags.intake) : "";
    let cleanupPath = "";
    let defaultVerify = "";

    if (!intakePath) {
      const presetKey = flags.preset || "godot-3d";
      const preset = PRESET_INTAKES[presetKey];
      if (!preset) {
        console.error(`Error: unknown preset "${presetKey}". Valid: ${Object.keys(PRESET_INTAKES).join(", ")}`);
        process.exit(1);
      }
      cleanupPath = path.join(os.tmpdir(), `astra-intake-${Date.now()}.json`);
      fs.writeFileSync(cleanupPath, JSON.stringify(preset, null, 2), "utf8");
      intakePath = cleanupPath;
      defaultVerify = preset.engine === "godot" ? "python scripts/check_godot_headless.py --godot godot --project ." : "npm test";
    }

    const pyArgs = [
      SORTER_PY,
      "--intake",
      intakePath,
      "--target",
      targetDir,
      "--catalog",
      SKILLS_DIR,
      "--mode",
      flags.mode || "copy",
    ];
    if (flags.dryRun) pyArgs.push("--dry-run");
    if (flags.json) pyArgs.push("--json");

    const r = spawnSync(py, pyArgs, { stdio: "inherit" });
    if (cleanupPath && fs.existsSync(cleanupPath)) fs.unlinkSync(cleanupPath);
    if (r.status !== 0) process.exit(r.status ?? 1);

    if (!flags.dryRun && !flags.noHooks) {
      wireHooks(targetDir, flags.verify !== undefined ? flags.verify : defaultVerify, Boolean(flags.force));
    }
    return;
  }

  if (cmd === "doctor") {
    const manifestPath = path.join(targetDir, ".agents", "skill-manifest.json");
    const hasNotice =
      fs.existsSync(path.join(PKG_ROOT, "NOTICE")) &&
      fs.existsSync(path.join(PKG_ROOT, "THIRD_PARTY_LICENSES", "Apache-2.0.txt")) &&
      fs.existsSync(path.join(PKG_ROOT, "THIRD_PARTY_LICENSES", "MIT-third-party.txt"));
    console.log(`Target: ${targetDir}`);
    if (fs.existsSync(manifestPath)) {
      const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      console.log(`Mounted (${m.mounted_count}): ${m.mounted.join(", ")}`);
      console.log(`Rejected (${m.rejected_count}) | index ~${m.est_index_tokens} / 20000 tok`);
      if (m.warnings?.length) console.log(`Warnings: ${m.warnings.join(" | ")}`);
    } else {
      console.log("Manifest: (missing — run `astra-kit init`)");
    }
    console.log(`Hooks wired: ${fs.existsSync(path.join(targetDir, ".agents", "hooks.json")) ? "yes" : "no"}`);
    console.log(`License compliance (MIT + Apache-2.0): ${hasNotice ? "PASS" : "MISSING"}`);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
