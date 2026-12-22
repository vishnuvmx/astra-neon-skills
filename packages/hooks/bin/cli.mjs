#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force" || a === "-f") flags.force = true;
    else if (a === "--global" || a === "-g") flags.global = true;
    else if (a === "--no-trim") flags.noTrim = true;
    else if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--verify" && argv[i + 1]) flags.verify = argv[++i];
    else if (a.startsWith("--verify=")) flags.verify = a.slice("--verify=".length);
    else if (a === "--max-retries" && argv[i + 1]) flags.maxRetries = Number(argv[++i]);
    else if (a === "--dir" && argv[i + 1]) flags.dir = argv[++i];
    else if (a.startsWith("--dir=")) flags.dir = a.slice("--dir=".length);
    else positionals.push(a);
  }
  return { positionals, flags };
}

function printHelp() {
  console.log(`astra-hooks — @astra-neon/hooks Antigravity persistent harness

Usage:
  astra-hooks init [--verify "<cmd>"] [--max-retries 12] [--no-trim] [--dir <workspace>] [--force]
  astra-hooks install-skill [--global] [--dir <skillsDir>] [--force]
  astra-hooks status [--dir <workspace>]
  astra-hooks disable [--dir <workspace>]
  astra-hooks enable [--dir <workspace>]

Notes:
  - Copies self-contained hook scripts into <workspace>/.agents/astra-hooks/
  - Writes <workspace>/.agents/hooks.json and <workspace>/.agents/astra-hooks.json
  - Log trimming uses PreToolUse overwrite.CommandLine -> run-trimmed.mjs because
    Antigravity PostToolUse does not include command stdout/stderr in stdin.`);
}

function copyFile(src, dest, force) {
  if (fs.existsSync(dest) && !force) {
    console.log(`Skipped ${dest} (exists; use --force to overwrite)`);
    return false;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`Wrote ${dest}`);
  return true;
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0];

  if (!cmd || flags.help || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  const workspaceRoot = flags.dir ? path.resolve(flags.dir) : process.cwd();
  const agentsDir = path.join(workspaceRoot, ".agents");
  const hooksOutDir = path.join(agentsDir, "astra-hooks");
  const hooksJsonPath = path.join(agentsDir, "hooks.json");
  const cfgPath = path.join(agentsDir, "astra-hooks.json");

  if (cmd === "init") {
    fs.mkdirSync(hooksOutDir, { recursive: true });
    const hookFiles = ["stop-gate.mjs", "log-trim-pre.mjs", "run-trimmed.mjs", "post-tool-audit.mjs"];
    for (const file of hookFiles) {
      copyFile(path.join(PKG_ROOT, "hooks", file), path.join(hooksOutDir, file), Boolean(flags.force));
    }

    const templateHooks = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, "templates", "hooks.json"), "utf8"));
    if (flags.noTrim) {
      templateHooks["astra-log-trim"].enabled = false;
    }

    if (fs.existsSync(hooksJsonPath) && !flags.force) {
      const existing = JSON.parse(fs.readFileSync(hooksJsonPath, "utf8"));
      const merged = { ...existing, ...templateHooks };
      fs.writeFileSync(hooksJsonPath, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
      console.log(`Merged Astra hooks into ${hooksJsonPath}`);
    } else {
      fs.writeFileSync(hooksJsonPath, `${JSON.stringify(templateHooks, null, 2)}\n`, "utf8");
      console.log(`Wrote ${hooksJsonPath}`);
    }

    const templateCfg = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, "templates", "astra-hooks.json"), "utf8"));
    if (flags.verify) templateCfg.verifyCommand = flags.verify;
    if (Number.isFinite(flags.maxRetries)) templateCfg.maxRetries = flags.maxRetries;
    if (flags.noTrim) templateCfg.logTrim.enabled = false;

    if (fs.existsSync(cfgPath) && !flags.force) {
      console.log(`Skipped ${cfgPath} (exists; use --force to overwrite)`);
    } else {
      fs.writeFileSync(cfgPath, `${JSON.stringify(templateCfg, null, 2)}\n`, "utf8");
      console.log(`Wrote ${cfgPath}`);
    }

    if (!templateCfg.verifyCommand) {
      console.log('Note: set "verifyCommand" in .agents/astra-hooks.json to activate the Stop gate.');
    }
    return;
  }

  if (cmd === "install-skill") {
    const targetRoot = flags.dir
      ? path.resolve(flags.dir)
      : flags.global
        ? path.join(os.homedir(), ".gemini", "config", "skills")
        : path.join(process.cwd(), ".agents", "skills");
    const dest = path.join(targetRoot, "astra-persistent-harness");
    if (fs.existsSync(dest) && !flags.force) {
      console.error(`Error: ${dest} already exists (use --force to overwrite)`);
      process.exit(1);
    }
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(path.join(PKG_ROOT, "skills", "astra-persistent-harness"), dest, { recursive: true });
    console.log(`Installed astra-persistent-harness -> ${dest}`);
    return;
  }

  if (cmd === "enable" || cmd === "disable") {
    if (!fs.existsSync(cfgPath)) {
      console.error(`Error: missing ${cfgPath}. Run \`astra-hooks init\` first.`);
      process.exit(1);
    }
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    cfg.enabled = cmd === "enable";
    fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
    console.log(`Set enabled=${cfg.enabled} in ${cfgPath}`);
    return;
  }

  if (cmd === "status") {
    if (!fs.existsSync(cfgPath)) {
      console.log(`Not initialized in ${workspaceRoot} (missing .agents/astra-hooks.json).`);
      return;
    }
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    console.log(`Workspace: ${workspaceRoot}`);
    console.log(`enabled: ${cfg.enabled}`);
    console.log(`verifyCommand: ${cfg.verifyCommand || "(not set — Stop gate inert)"}`);
    console.log(`maxRetries: ${cfg.maxRetries}, maxRepeatedFailures: ${cfg.maxRepeatedFailures}`);
    console.log(`logTrim.enabled: ${Boolean(cfg.logTrim?.enabled)}`);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
