#!/usr/bin/env node
/**
 * Phase 3 end-to-end verification suite:
 *   1. Legal & manifest hygiene (MIT + Apache-2.0, zero runtime deps, valid plugin.json)
 *   2. validate_skill_catalog.py (schema, cycles, symmetry, broken links, budgets, syntax)
 *   3. sort_and_mount.py Scenarios A (2D Compat solo), B (3D Forward+ online), C (AGENTS.md idempotency)
 *   4. audit_godot_project.py defective fixture (catches all bugs) & clean fixture (0 false positives)
 *   5. check_godot_headless.py --allow-missing graceful SKIP & trim_tool_output.py
 *   6. Antigravity hook contracts (stop-gate, log-trim-pre, run-trimmed, post-tool-audit)
 *   7. @astra-neon/kit CLI smoke (init, doctor, validate)
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function run(bin, args = [], opts = {}) {
  return spawnSync(bin, args, {
    cwd: opts.cwd || ROOT,
    encoding: "utf8",
    input: opts.input,
    timeout: 30000,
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

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "astra-director-test-"));

try {
  // 1. Manifest & license hygiene
  test("kit manifest, plugin.json, and MIT/Apache-2.0 license files", () => {
    const kitDir = path.join(ROOT, "packages/kit");
    const pkg = JSON.parse(fs.readFileSync(path.join(kitDir, "package.json"), "utf8"));
    assert.equal(pkg.name, "@vishnuvmx/astra-neon-kit");
    assert.equal(pkg.dependencies, undefined);
    assert.ok(["MIT", "Apache-2.0"].includes(pkg.license));
    for (const req of ["LICENSE", "NOTICE", "THIRD_PARTY_LICENSES/Apache-2.0.txt", "THIRD_PARTY_LICENSES/MIT-third-party.txt"]) {
      assert.ok(fs.existsSync(path.join(kitDir, req)), `missing ${req}`);
    }
    const plugin = JSON.parse(fs.readFileSync(path.join(kitDir, "plugin.json"), "utf8"));
    assert.ok(Array.isArray(plugin.suggestedPrompts) && plugin.suggestedPrompts.length <= 3);
    assert.ok(fs.existsSync(path.join(ROOT, "_archive/MIGRATION_NOTES.md")));
  });

  // 2. Full catalog validation (schema, cycles, symmetry, links, budgets, syntax)
  test("validate_skill_catalog.py passes with 0 errors", () => {
    const res = run("python", ["scripts/validate_skill_catalog.py", "--json"]);
    assert.equal(res.status, 0, res.stdout + res.stderr);
    const data = JSON.parse(res.stdout);
    assert.equal(data.status, "PASS");
    assert.equal(data.error_count, 0);
    console.log(`  INFO catalog: ${data.skill_count} skills, ~${data.total_index_tokens} / 20000 index tokens`);
  });

  // 3. Scenarios A, B, and C for sort_and_mount.py
  const sorter = path.join(ROOT, "catalog/skills/godot-director/scripts/sort_and_mount.py");
  const scenADir = path.join(tmpRoot, "scenario-a");
  const scenBDir = path.join(tmpRoot, "scenario-b");

  test("Scenario A: 2D Compatibility solo runner rejects 3D, Forward+, multiplayer, and web", () => {
    const res = run("python", [
      sorter,
      "--intake",
      path.join(ROOT, "tests/fixtures/intake_scenario_a_2d_compat.json"),
      "--target",
      scenADir,
      "--json",
    ]);
    assert.equal(res.status, 0, res.stdout + res.stderr);
    const m = JSON.parse(res.stdout);
    for (const mustMount of ["godot-director", "godot-camera-2d", "godot-lighting-2d", "godot-lighting-compat", "godot-ui-theme"]) {
      assert.ok(m.mounted.includes(mustMount), `Scenario A missing ${mustMount}`);
    }
    for (const mustReject of ["godot-camera-3d", "godot-lighting-3d", "godot-aaa-vfx", "godot-multiplayer", "web-threejs-lighting", "web-capture-qa"]) {
      assert.ok(!m.mounted.includes(mustReject), `Scenario A should reject ${mustReject}`);
      assert.ok(m.rejected[mustReject], `Scenario A missing rejection reason for ${mustReject}`);
    }
    assert.ok(fs.existsSync(path.join(scenADir, "GAME_SPEC.md")));
    assert.ok(fs.existsSync(path.join(scenADir, "AGENTS.md")));
    assert.ok(fs.existsSync(path.join(scenADir, "GEMINI.md")));
    assert.ok(!fs.existsSync(path.join(scenADir, "CLAUDE.md")), "must NOT emit CLAUDE.md");
    assert.ok(!fs.existsSync(path.join(scenADir, ".cursor")), "must NOT emit .cursor/");
    console.log(`  INFO Scenario A: mounted ${m.mounted_count}, rejected ${m.rejected_count}, index ~${m.est_index_tokens} tok, body ~${m.est_body_tokens} tok`);
  });

  test("Scenario B: 3D Forward+ online brawler mounts 3D, lighting, VFX, and multiplayer", () => {
    const res = run("python", [
      sorter,
      "--intake",
      path.join(ROOT, "tests/fixtures/intake_scenario_b_3d_multi.json"),
      "--target",
      scenBDir,
      "--json",
    ]);
    assert.equal(res.status, 0, res.stdout + res.stderr);
    const m = JSON.parse(res.stdout);
    for (const mustMount of ["godot-camera-3d", "godot-lighting-3d", "godot-aaa-vfx", "godot-multiplayer", "godot-physics-input"]) {
      assert.ok(m.mounted.includes(mustMount), `Scenario B missing ${mustMount}`);
    }
    for (const mustReject of ["godot-camera-2d", "godot-lighting-2d", "godot-lighting-compat", "web-threejs-lighting", "web-capture-qa"]) {
      assert.ok(!m.mounted.includes(mustReject), `Scenario B should reject ${mustReject}`);
    }
    console.log(`  INFO Scenario B: mounted ${m.mounted_count}, rejected ${m.rejected_count}, index ~${m.est_index_tokens} tok, body ~${m.est_body_tokens} tok`);
  });

  test("Scenario C: idempotent AGENTS.md preserves custom rule outside AUTO-ROUTER markers", () => {
    const agentsPath = path.join(scenADir, "AGENTS.md");
    const customRule = "- CUSTOM_INVARIANT: keep player jump arc deterministic across retries.";
    fs.appendFileSync(agentsPath, `\n${customRule}\n`, "utf8");
    const res = run("python", [
      sorter,
      "--intake",
      path.join(ROOT, "tests/fixtures/intake_scenario_a_2d_compat.json"),
      "--target",
      scenADir,
      "--json",
    ]);
    assert.equal(res.status, 0, res.stdout + res.stderr);
    const after = fs.readFileSync(agentsPath, "utf8");
    assert.ok(after.includes(customRule), "custom rule outside AUTO-ROUTER markers was lost!");
    assert.equal((after.match(/<!-- AUTO-ROUTER:START -->/g) || []).length, 1);
  });

  // 4. audit_godot_project.py defective vs clean fixture
  test("audit_godot_project.py catches intentional defects and passes clean fixture", () => {
    const badDir = path.join(tmpRoot, "godot-bad");
    fs.mkdirSync(badDir, { recursive: true });
    fs.writeFileSync(
      path.join(badDir, "project.godot"),
      '[rendering]\nrenderer/rendering_method="gl_compatibility"\n[autoload]\nA="*a.gd"\nB="*b.gd"\nC="*c.gd"\nD="*d.gd"\nE="*e.gd"\n'
    );
    fs.writeFileSync(path.join(badDir, "player.gd"), "extends Node\nfunc take_damage(amount):\n\tpass\n");
    fs.writeFileSync(
      path.join(badDir, "main.tscn"),
      '[node name="Player" type="CharacterBody3D"]\ncollision_mask = 0\n[node name="Env" type="Environment"]\nsdfgi_enabled = true\n[node name="HudLabel" type="Label"]\nposition = Vector2(120, 48)\n'
    );
    const badRes = run("python", ["scripts/audit_godot_project.py", "--project", badDir, "--json"]);
    assert.equal(badRes.status, 1, "expected defective fixture to fail");
    const badData = JSON.parse(badRes.stdout);
    const rules = new Set(badData.findings.map((f) => f.rule));
    for (const r of ["untyped-return", "untyped-param", "zero-collision-mask", "renderer-incompatible-feature", "hardcoded-ui-position", "excessive-autoloads"]) {
      assert.ok(rules.has(r), `expected rule '${r}' in findings, got: ${[...rules].join(", ")}`);
    }
    console.log(`  INFO defective fixture caught rules: ${[...rules].sort().join(", ")}`);

    const goodDir = path.join(tmpRoot, "godot-clean");
    fs.mkdirSync(goodDir, { recursive: true });
    fs.writeFileSync(path.join(goodDir, "project.godot"), '[rendering]\nrenderer/rendering_method="gl_compatibility"\n[autoload]\nAudio="*audio.gd"\n');
    fs.writeFileSync(path.join(goodDir, "player.gd"), "extends Node\nfunc take_damage(amount: int) -> void:\n\tpass\n");
    fs.writeFileSync(
      path.join(goodDir, "main.tscn"),
      '[node name="Player" type="CharacterBody2D"]\ncollision_layer = 2\ncollision_mask = 1\n[node name="Env" type="Environment"]\nsdfgi_enabled = false\n'
    );
    const goodRes = run("python", ["scripts/audit_godot_project.py", "--project", goodDir, "--json"]);
    assert.equal(goodRes.status, 0, goodRes.stdout + goodRes.stderr);
    const goodData = JSON.parse(goodRes.stdout);
    assert.equal(goodData.error_count, 0);
    assert.equal(goodData.warn_count, 0);
  });

  // 5. check_godot_headless.py graceful skip & trim_tool_output.py
  test("check_godot_headless.py graceful skip & trim_tool_output.py", () => {
    const fakeProj = path.join(tmpRoot, "fake-godot");
    fs.mkdirSync(fakeProj, { recursive: true });
    fs.writeFileSync(path.join(fakeProj, "project.godot"), "[application]\n");
    const skipRes = run("python", [
      "scripts/check_godot_headless.py",
      "--godot",
      "godot-nonexistent-xyz",
      "--project",
      fakeProj,
      "--allow-missing",
      "--json",
    ]);
    assert.equal(skipRes.status, 0);
    assert.equal(JSON.parse(skipRes.stdout).status, "SKIP");

    const noisy = Array.from({ length: 60 }, (_, i) => `info line ${i}`).concat(["ERROR: bad shader"]).join("\n");
    const trimRes = run("python", ["scripts/trim_tool_output.py", "--tail", "5", "--json"], { input: noisy });
    assert.equal(trimRes.status, 0);
    const t = JSON.parse(trimRes.stdout);
    assert.equal(t.total_lines, 61);
    assert.deepEqual(t.error_lines, ["ERROR: bad shader"]);
    assert.equal(t.tail_lines.length, 5);
  });

  // 6. Antigravity hook contracts
  test("hooks (stop-gate, log-trim-pre, run-trimmed, post-tool-audit)", () => {
    const ws = path.join(tmpRoot, "hook-ws");
    const art = path.join(tmpRoot, "hook-art");
    fs.mkdirSync(path.join(ws, ".agents"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, ".agents/astra-hooks.json"),
      JSON.stringify({
        enabled: true,
        verifyCommand: "node -e \"console.error('ERROR: fail'); process.exit(1)\"",
        maxRetries: 5,
        maxRepeatedFailures: 2,
        failFastOnQuotaError: true,
        logTrim: { enabled: true, tailLines: 5, maxErrorLines: 5, patterns: ["\\bnpm\\s+test\\b"] },
      })
    );
    const stopGate = path.join(ROOT, "hooks/stop-gate.mjs");
    const base = { conversationId: "c1", cwd: ws, artifactDirectoryPath: art, terminationReason: "NO_TOOL_CALL", fullyIdle: true, executionNum: 0, continuationActive: false };
    assert.equal(JSON.parse(run(process.execPath, [stopGate], { input: JSON.stringify(base) }).stdout).decision, "continue");
    assert.equal(JSON.parse(run(process.execPath, [stopGate], { input: JSON.stringify({ ...base, executionNum: 1, continuationActive: true }) }).stdout).decision, "stop");
    assert.equal(JSON.parse(run(process.execPath, [stopGate], { input: JSON.stringify({ ...base, error: "HTTP 429 quota" }) }).stdout).decision, "stop");
    assert.equal(JSON.parse(run(process.execPath, [stopGate], { input: JSON.stringify({ ...base, terminationReason: "USER_CANCELED" }) }).stdout).decision, "stop");

    const pre = path.join(ROOT, "hooks/log-trim-pre.mjs");
    const preOut = JSON.parse(run(process.execPath, [pre], { input: JSON.stringify({ cwd: ws, artifactDirectoryPath: art, toolCall: { name: "run_command", args: { CommandLine: "npm test" } } }) }).stdout);
    assert.match(preOut.overwrite.CommandLine, /run-trimmed\.mjs/);

    const post = path.join(ROOT, "hooks/post-tool-audit.mjs");
    assert.equal(run(process.execPath, [post], { input: JSON.stringify({ conversationId: "c1", cwd: ws, artifactDirectoryPath: art, error: "429 limit", toolCall: { name: "run_command", args: { CommandLine: "npm test" } } }) }).stdout, "{}");
  });

  // 7. @astra-neon/kit CLI smoke
  test("astra-kit CLI init, validate, and doctor", () => {
    const cliWs = path.join(tmpRoot, "kit-cli-ws");
    const cli = path.join(ROOT, "packages/kit/bin/cli.mjs");
    assert.equal(run(process.execPath, [cli, "validate"]).status, 0);
    assert.equal(run(process.execPath, [cli, "init", "--preset", "godot-3d", "--target", cliWs]).status, 0);
    assert.ok(fs.existsSync(path.join(cliWs, ".agents/skills/godot-director/SKILL.md")));
    assert.ok(fs.existsSync(path.join(cliWs, ".agents/hooks.json")));
    const doc = run(process.execPath, [cli, "doctor", "--target", cliWs]);
    assert.equal(doc.status, 0);
    assert.match(doc.stdout, /License compliance \(MIT \+ Apache-2\.0\): PASS/);
  });
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
