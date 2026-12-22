#!/usr/bin/env node
/**
 * Comprehensive verification suite for all three @astra-neon packages:
 * 1. Manifest/plugin.json validity (strict allowed top-level fields)
 * 2. Skill frontmatter & 20K token-budget audit
 * 3. Deterministic scripts (verify-plan, verify-loop-gate, audit_assets, check_bundle_budget, validate_beatsheet, godot_strict_run.py syntax)
 * 4. Hooks contract tests (stop-gate, log-trim-pre, run-trimmed, post-tool-audit)
 * 5. CLI tests (list, install, doctor, init, enable/disable) inside temp dirs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ALLOWED_PLUGIN_KEYS = new Set([
  "name",
  "description",
  "logo",
  "suggestedPrompts",
  "displayName",
  "version",
  "author",
  "homepage",
  "repository",
  "disabled",
]);

function runNode(scriptPath, args = [], opts = {}) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    encoding: "utf8",
    cwd: opts.cwd || ROOT,
    input: opts.input,
    timeout: 20000,
  });
}

function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (err) {
    console.error(`FAIL ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "astra-neon-test-"));

try {
  // 1. Validate plugin.json + package.json for all packages
  test("manifests, plugin.json allowed keys, and MIT/Apache-2.0 license files", () => {
    for (const pkg of ["core", "hooks", "game-craft", "kit"]) {
      const pDir = path.join(ROOT, "packages", pkg);
      const pkgJson = JSON.parse(fs.readFileSync(path.join(pDir, "package.json"), "utf8"));
      assert.ok(pkgJson.name && pkgJson.version && pkgJson.bin, `${pkg} package.json incomplete`);
      assert.ok(["MIT", "Apache-2.0"].includes(pkgJson.license), `${pkg} license must be MIT or Apache-2.0`);
      assert.equal(pkgJson.dependencies, undefined, `${pkg} must stay zero-dependency`);
      assert.ok(fs.existsSync(path.join(pDir, "LICENSE")), `${pkg} missing LICENSE`);
      if (pkg !== "hooks") {
        assert.ok(fs.existsSync(path.join(pDir, "NOTICE")), `${pkg} missing NOTICE`);
        assert.ok(
          fs.existsSync(path.join(pDir, "THIRD_PARTY_LICENSES", "Apache-2.0.txt")),
          `${pkg} missing Apache-2.0.txt`
        );
        assert.ok(
          fs.existsSync(path.join(pDir, "THIRD_PARTY_LICENSES", "MIT-third-party.txt")),
          `${pkg} missing MIT-third-party.txt`
        );
      }

      const pluginJson = JSON.parse(fs.readFileSync(path.join(pDir, "plugin.json"), "utf8"));
      for (const k of Object.keys(pluginJson)) {
        assert.ok(ALLOWED_PLUGIN_KEYS.has(k), `${pkg}/plugin.json has disallowed key: ${k}`);
      }
      assert.ok(Array.isArray(pluginJson.suggestedPrompts) && pluginJson.suggestedPrompts.length <= 3);
    }
    const rootHooks = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/hooks/hooks.json"), "utf8"));
    for (const v of Object.values(rootHooks)) {
      assert.equal(v.enabled, false, "plugin-root hooks.json must default disabled");
    }
  });

  // 2. Token budget & SKILL.md lint
  test("skill frontmatter and token budget audit", () => {
    const res = runNode(path.join(ROOT, "scripts/check-token-budget.mjs"));
    assert.equal(res.status, 0, res.stderr + res.stdout);
  });

  // 3. Python syntax check on godot_strict_run.py (without writing __pycache__)
  test("godot_strict_run.py syntax & missing-binary handling", () => {
    const script = path.join(ROOT, "packages/game-craft/scripts/godot_strict_run.py");
    const compileRes = spawnSync(
      "python",
      ["-c", "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read())", script],
      { encoding: "utf8" }
    );
    assert.equal(compileRes.status, 0, compileRes.stderr);
    const runRes = spawnSync("python", [script, "--godot", "nonexistent-godot-xyz-999"], { encoding: "utf8" });
    assert.equal(runRes.status, 1);
    assert.match(runRes.stdout, /FAIL godot_strict_run/);
  });

  // 4. verify-plan.mjs pass and fail
  test("verify-plan.mjs validates good and bad plans", () => {
    const script = path.join(ROOT, "packages/core/scripts/verify-plan.mjs");
    const goodPath = path.join(tmpRoot, "good-plan.md");
    fs.writeFileSync(
      goodPath,
      [
        "# Plan: Runner",
        "## File Map",
        "- src/player.ts: movement",
        "## Constants",
        "- Timestep: 1/60s, speed: 18 m/s, coyote: 100ms, buffer: 120ms",
        "## Failure Modes",
        "1. Tunneling -> swept check",
        "## Milestone 1 Pass/Fail Criteria",
        "1. [ ] 0 errors",
      ].join("\n")
    );
    assert.equal(runNode(script, [goodPath]).status, 0);

    const badPath = path.join(tmpRoot, "bad-plan.md");
    fs.writeFileSync(badPath, "# Plan\nMake it look awesome and smoothly playable.\n");
    const badRes = runNode(script, [badPath]);
    assert.equal(badRes.status, 1);
    assert.match(badRes.stdout, /FAIL verify-plan/);
  });

  // 5. verify-loop-gate.mjs
  test("verify-loop-gate.mjs summarizes pass and fail", () => {
    const script = path.join(ROOT, "packages/core/scripts/verify-loop-gate.mjs");
    const ok = runNode(script, ["--cmd", "node -e \"console.log('all good')\""]);
    assert.equal(ok.status, 0);
    assert.match(ok.stdout, /PASS verify-loop-gate/);

    const fail = runNode(script, ["--cmd", "node -e \"console.error('ERROR: boom'); process.exit(2)\""]);
    assert.equal(fail.status, 2);
    assert.match(fail.stdout, /FAIL verify-loop-gate/);
    assert.match(fail.stdout, /ERROR: boom/);
  });

  // 6. audit_assets.mjs, check_bundle_budget.mjs, validate_beatsheet.mjs
  test("game-craft zero-token verifiers", () => {
    const projDir = path.join(tmpRoot, "game-proj");
    fs.mkdirSync(path.join(projDir, "assets"), { recursive: true });
    fs.mkdirSync(path.join(projDir, "src"), { recursive: true });
    fs.mkdirSync(path.join(projDir, "dist"), { recursive: true });
    fs.writeFileSync(path.join(projDir, "assets", "hero.png"), "pngdata");
    fs.writeFileSync(path.join(projDir, "src", "main.js"), 'const p = "assets/hero.png";');
    fs.writeFileSync(path.join(projDir, "dist", "app.js"), "console.log(1);");

    const auditScript = path.join(ROOT, "packages/game-craft/scripts/audit_assets.mjs");
    assert.equal(runNode(auditScript, [], { cwd: projDir }).status, 0);

    // Add missing ref -> expect FAIL
    fs.writeFileSync(path.join(projDir, "src", "bad.js"), 'const p = "assets/missing.png";');
    const badAudit = runNode(auditScript, [], { cwd: projDir });
    assert.equal(badAudit.status, 1);
    assert.match(badAudit.stdout, /missing\.png/);

    // Bundle budget
    const bundleScript = path.join(ROOT, "packages/game-craft/scripts/check_bundle_budget.mjs");
    assert.equal(runNode(bundleScript, ["--dir", "dist", "--max-mb", "1"], { cwd: projDir }).status, 0);
    assert.equal(runNode(bundleScript, ["--dir", "dist", "--max-mb", "0.000001"], { cwd: projDir }).status, 1);

    // Beatsheet
    const beatScript = path.join(ROOT, "packages/game-craft/scripts/validate_beatsheet.mjs");
    const goodBeat = path.join(projDir, "good-beat.json");
    fs.writeFileSync(
      goodBeat,
      JSON.stringify({ bpm: 120, durationSec: 10, events: [{ timeSec: 0.5, type: "hit" }, { timeSec: 1.0, type: "chime" }] })
    );
    assert.equal(runNode(beatScript, [goodBeat]).status, 0);

    const badBeat = path.join(projDir, "bad-beat.json");
    fs.writeFileSync(
      badBeat,
      JSON.stringify({ bpm: 120, durationSec: 2, events: [{ timeSec: 1.5, type: "a" }, { timeSec: 0.5, type: "b" }] })
    );
    assert.equal(runNode(beatScript, [badBeat]).status, 1);
  });

  // 7. Stop hook contract + circuit breakers
  test("stop-gate.mjs enforces continue, retry cap, stall cap, 429, and USER_CANCELED", () => {
    const ws = path.join(tmpRoot, "hook-ws");
    const art = path.join(tmpRoot, "hook-art");
    fs.mkdirSync(path.join(ws, ".agents"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, ".agents", "astra-hooks.json"),
      JSON.stringify({
        enabled: true,
        verifyCommand: "node -e \"console.error('ERROR: test failed'); process.exit(1)\"",
        maxRetries: 5,
        maxRepeatedFailures: 2,
        failFastOnQuotaError: true,
      })
    );
    const stopGate = path.join(ROOT, "packages/hooks/hooks/stop-gate.mjs");
    const base = {
      conversationId: "conv-1",
      cwd: ws,
      artifactDirectoryPath: art,
      terminationReason: "NO_TOOL_CALL",
      fullyIdle: true,
      executionNum: 0,
      continuationActive: false,
    };

    // First fail -> continue
    const r1 = JSON.parse(runNode(stopGate, [], { input: JSON.stringify(base) }).stdout);
    assert.equal(r1.decision, "continue");
    assert.match(r1.reason, /1\/5/);
    assert.deepEqual(Object.keys(r1).sort(), ["decision", "reason"]);

    // Second identical fail -> stall breaker stops cleanly
    const r2 = JSON.parse(
      runNode(stopGate, [], { input: JSON.stringify({ ...base, executionNum: 1, continuationActive: true }) }).stdout
    );
    assert.equal(r2.decision, "stop");

    // 429 error -> immediate stop
    const r429 = JSON.parse(
      runNode(stopGate, [], { input: JSON.stringify({ ...base, error: "HTTP 429 Resource Exhausted" }) }).stdout
    );
    assert.equal(r429.decision, "stop");

    // USER_CANCELED -> immediate stop
    const rCancel = JSON.parse(
      runNode(stopGate, [], { input: JSON.stringify({ ...base, terminationReason: "USER_CANCELED" }) }).stdout
    );
    assert.equal(rCancel.decision, "stop");

    // Passing verify -> stop
    fs.writeFileSync(
      path.join(ws, ".agents", "astra-hooks.json"),
      JSON.stringify({ enabled: true, verifyCommand: "node -e \"process.exit(0)\"" })
    );
    const rPass = JSON.parse(runNode(stopGate, [], { input: JSON.stringify(base) }).stdout);
    assert.equal(rPass.decision, "stop");
  });

  // 8. PreToolUse log trimmer + run-trimmed.mjs + PostToolUse telemetry
  test("log-trim-pre.mjs, run-trimmed.mjs, and post-tool-audit.mjs", () => {
    const ws = path.join(tmpRoot, "trim-ws");
    const art = path.join(tmpRoot, "trim-art");
    fs.mkdirSync(path.join(ws, ".agents"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, ".agents", "astra-hooks.json"),
      JSON.stringify({
        enabled: true,
        logTrim: { enabled: true, tailLines: 5, maxErrorLines: 5, patterns: ["\\bnpm\\s+test\\b"] },
      })
    );
    const pre = path.join(ROOT, "packages/hooks/hooks/log-trim-pre.mjs");
    const preRes = JSON.parse(
      runNode(pre, [], {
        input: JSON.stringify({
          cwd: ws,
          artifactDirectoryPath: art,
          toolCall: { name: "run_command", args: { CommandLine: "npm test" } },
        }),
      }).stdout
    );
    assert.equal(preRes.decision, "allow");
    assert.match(preRes.overwrite.CommandLine, /run-trimmed\.mjs/);

    // Non-matching command stays untouched
    const skipRes = JSON.parse(
      runNode(pre, [], {
        input: JSON.stringify({
          cwd: ws,
          artifactDirectoryPath: art,
          toolCall: { name: "run_command", args: { CommandLine: "git status" } },
        }),
      }).stdout
    );
    assert.equal(skipRes.overwrite, undefined);

    // run-trimmed compresses noisy output and keeps exit code
    const runTrim = path.join(ROOT, "packages/hooks/hooks/run-trimmed.mjs");
    const noisy = "for (let i=0;i<80;i++) console.log('line ' + i); console.error('ERROR: sentinel-fail'); process.exit(3);";
    const b64 = Buffer.from(`node -e "${noisy}"`, "utf8").toString("base64");
    const trimRes = runNode(runTrim, ["--b64", b64, "--lines", "5", "--err-lines", "5", "--logdir", path.join(art, "logs")]);
    assert.equal(trimRes.status, 3);
    assert.match(trimRes.stdout, /\[astra-log-trim\] exit=3/);
    assert.match(trimRes.stdout, /sentinel-fail/);

    // PostToolUse never overwrites output and records failure telemetry
    const post = path.join(ROOT, "packages/hooks/hooks/post-tool-audit.mjs");
    const postRes = runNode(post, [], {
      input: JSON.stringify({
        conversationId: "c-tele",
        cwd: ws,
        artifactDirectoryPath: art,
        error: "HTTP 429 quota exceeded",
        toolCall: { name: "run_command", args: { CommandLine: "npm test" } },
      }),
    });
    assert.equal(postRes.stdout, "{}");
    const tele = JSON.parse(fs.readFileSync(path.join(art, "scratch", ".astra-telemetry.json"), "utf8"));
    assert.equal(tele["c-tele"].quotaErrors, 1);
    assert.equal(tele["c-tele"].consecutiveFailures, 1);
  });

  // 9. CLI smoke tests (core, hooks, game-craft)
  test("CLIs list, install, init, doctor, disable/enable", () => {
    const cliWs = path.join(tmpRoot, "cli-ws");
    fs.mkdirSync(cliWs, { recursive: true });

    const coreCli = path.join(ROOT, "packages/core/bin/cli.mjs");
    assert.equal(runNode(coreCli, ["list"], { cwd: cliWs }).status, 0);
    assert.equal(runNode(coreCli, ["install", "astra-deep-think"], { cwd: cliWs }).status, 0);
    assert.ok(fs.existsSync(path.join(cliWs, ".agents/skills/astra-deep-think/SKILL.md")));
    assert.equal(runNode(coreCli, ["doctor"], { cwd: cliWs }).status, 0);

    const hooksCli = path.join(ROOT, "packages/hooks/bin/cli.mjs");
    assert.equal(runNode(hooksCli, ["init", "--verify", "npm test"], { cwd: cliWs }).status, 0);
    assert.ok(fs.existsSync(path.join(cliWs, ".agents/hooks.json")));
    assert.ok(fs.existsSync(path.join(cliWs, ".agents/astra-hooks/stop-gate.mjs")));
    assert.equal(runNode(hooksCli, ["disable"], { cwd: cliWs }).status, 0);
    assert.match(runNode(hooksCli, ["status"], { cwd: cliWs }).stdout, /enabled: false/);

    const gameCli = path.join(ROOT, "packages/game-craft/bin/cli.mjs");
    assert.equal(runNode(gameCli, ["list"], { cwd: cliWs }).status, 0);
    assert.equal(runNode(gameCli, ["install", "shader-lighting-craft"], { cwd: cliWs }).status, 0);
    assert.equal(runNode(gameCli, ["copy-scripts"], { cwd: cliWs }).status, 0);
    assert.ok(fs.existsSync(path.join(cliWs, "scripts/astra/godot_strict_run.py")));

    // Unified @astra-neon/kit CLI preset tests
    const kitWs = path.join(tmpRoot, "kit-ws");
    fs.mkdirSync(kitWs, { recursive: true });
    const kitCli = path.join(ROOT, "packages/kit/bin/cli.mjs");
    assert.equal(runNode(kitCli, ["presets"], { cwd: kitWs }).status, 0);
    assert.equal(runNode(kitCli, ["init", "--preset", "godot"], { cwd: kitWs }).status, 0);
    assert.ok(fs.existsSync(path.join(kitWs, ".agents/skills/godot-camera-rig/SKILL.md")));
    assert.ok(fs.existsSync(path.join(kitWs, ".agents/skills/godot-perf-physics/SKILL.md")));
    assert.ok(fs.existsSync(path.join(kitWs, "scripts/astra/godot_compile_shaders.gd")));
    assert.ok(fs.existsSync(path.join(kitWs, "scripts/astra/godot_frame_stats.gd")));
    assert.ok(fs.existsSync(path.join(kitWs, "GEMINI.md")));
    assert.ok(fs.existsSync(path.join(kitWs, "docs/plan.md")));
    assert.ok(fs.existsSync(path.join(kitWs, ".agents/hooks.json")));
    const doc = runNode(kitCli, ["doctor"], { cwd: kitWs });
    assert.equal(doc.status, 0);
    assert.match(doc.stdout, /License compliance \(MIT \+ Apache-2\.0 NOTICE\): PASS/);

    // Top-level skills/ layout for `npx skills add`
    const topSkillsDir = path.join(ROOT, "skills");
    const topSkills = fs.readdirSync(topSkillsDir).filter((d) => fs.existsSync(path.join(topSkillsDir, d, "SKILL.md")));
    assert.equal(topSkills.length, 14, `expected 14 top-level skills, got ${topSkills.length}`);
    assert.ok(fs.existsSync(path.join(topSkillsDir, "godot-aaa-vfx", "scripts", "godot_compile_shaders.gd")));
    assert.ok(fs.existsSync(path.join(topSkillsDir, "astra-persistent-harness", "assets", "hooks.json")));
  });
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
