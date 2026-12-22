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

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--global" || arg === "-g") flags.global = true;
    else if (arg === "--all") flags.all = true;
    else if (arg === "--force" || arg === "-f") flags.force = true;
    else if (arg === "--help" || arg === "-h") flags.help = true;
    else if (arg === "--dir" && argv[i + 1]) flags.dir = argv[++i];
    else if (arg.startsWith("--dir=")) flags.dir = arg.slice("--dir=".length);
    else positionals.push(arg);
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

function listAvailableSkills() {
  if (!fs.existsSync(SKILLS_DIR)) return [];
  return fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const mdPath = path.join(SKILLS_DIR, d.name, "SKILL.md");
      if (!fs.existsSync(mdPath)) return null;
      const meta = readFrontmatter(mdPath);
      return {
        id: d.name,
        name: meta.name || d.name,
        description: meta.description,
        bytes: meta.bytes,
        estIndexTokens: Math.ceil((d.name.length + meta.description.length + 40) / 4),
        dir: path.join(SKILLS_DIR, d.name),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.id.localeCompare(b.id));
}

function resolveSkillsTarget(flags) {
  if (flags.dir) return path.resolve(flags.dir);
  if (flags.global) return path.join(os.homedir(), ".gemini", "config", "skills");
  return path.join(process.cwd(), ".agents", "skills");
}

function printHelp() {
  console.log(`astra-game — @astra-neon/game-craft installer

Usage:
  astra-game list
  astra-game install <skill...> [--global] [--dir <path>] [--force]
  astra-game install --all [--global] [--dir <path>] [--force]
  astra-game uninstall <skill...> [--global] [--dir <path>]
  astra-game copy-scripts [--dir <path>] [--force]
  astra-game doctor [--global] [--dir <path>]`);
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0];
  if (!cmd || flags.help || cmd === "help") {
    printHelp();
    process.exit(0);
  }

  const available = listAvailableSkills();

  if (cmd === "list") {
    let totalIndex = 0;
    console.log("@astra-neon/game-craft skills:");
    for (const s of available) {
      totalIndex += s.estIndexTokens;
      console.log(`  - ${s.id} (~${s.estIndexTokens} index tokens, ${s.bytes}B SKILL.md)`);
      console.log(`    ${s.description}`);
    }
    console.log(`\nCombined progressive-disclosure index cost: ~${totalIndex} tokens (vs. 20,000 budget).`);
    return;
  }

  if (cmd === "install") {
    const requested = flags.all ? available.map((s) => s.id) : positionals.slice(1);
    if (requested.length === 0) {
      console.error("Error: specify one or more skill names or --all. Run `astra-game list`.");
      process.exit(1);
    }
    const targetRoot = resolveSkillsTarget(flags);
    fs.mkdirSync(targetRoot, { recursive: true });
    for (const id of requested) {
      const skill = available.find((s) => s.id === id);
      if (!skill) {
        console.error(`Error: unknown skill "${id}". Available: ${available.map((s) => s.id).join(", ")}`);
        process.exit(1);
      }
      const dest = path.join(targetRoot, skill.id);
      if (fs.existsSync(dest) && !flags.force) {
        console.error(`Error: ${dest} already exists (use --force to overwrite)`);
        process.exit(1);
      }
      fs.rmSync(dest, { recursive: true, force: true });
      fs.cpSync(skill.dir, dest, { recursive: true });
      console.log(`Installed ${skill.id} -> ${dest}`);
    }
    return;
  }

  if (cmd === "uninstall") {
    const targetRoot = resolveSkillsTarget(flags);
    for (const id of positionals.slice(1)) {
      const dest = path.join(targetRoot, id);
      if (fs.existsSync(dest)) {
        fs.rmSync(dest, { recursive: true, force: true });
        console.log(`Removed ${id} from ${targetRoot}`);
      } else {
        console.log(`Skipped ${id} (not installed)`);
      }
    }
    return;
  }

  if (cmd === "copy-scripts") {
    const targetRoot = flags.dir ? path.resolve(flags.dir) : path.join(process.cwd(), "scripts", "astra");
    fs.mkdirSync(targetRoot, { recursive: true });
    const files = fs
      .readdirSync(SCRIPTS_DIR, { withFileTypes: true })
      .filter((d) => d.isFile())
      .map((d) => d.name);
    for (const file of files) {
      const dest = path.join(targetRoot, file);
      if (fs.existsSync(dest) && !flags.force) {
        console.log(`Skipped ${dest} (exists; use --force to overwrite)`);
        continue;
      }
      fs.copyFileSync(path.join(SCRIPTS_DIR, file), dest);
      console.log(`Copied ${file} -> ${dest}`);
    }
    return;
  }

  if (cmd === "doctor") {
    const targetRoot = resolveSkillsTarget(flags);
    const present = fs.existsSync(targetRoot)
      ? fs
          .readdirSync(targetRoot, { withFileTypes: true })
          .filter((d) => d.isDirectory() && fs.existsSync(path.join(targetRoot, d.name, "SKILL.md")))
          .map((d) => d.name)
      : [];
    let totalTokens = 0;
    for (const id of present) {
      const meta = readFrontmatter(path.join(targetRoot, id, "SKILL.md"));
      totalTokens += Math.ceil((id.length + meta.description.length + 40) / 4);
    }
    console.log(`Target: ${targetRoot}`);
    console.log(`Installed skills (${present.length}): ${present.join(", ") || "(none)"}`);
    console.log(`Estimated index tokens: ~${totalTokens} / 20000 (${((totalTokens / 20000) * 100).toFixed(1)}%)`);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

main();
