#!/usr/bin/env node
/**
 * Zero-token deterministic beat-sheet JSON validator.
 * Expected shape:
 * {
 *   "bpm": 120,
 *   "durationSec": 30,
 *   "events": [{ "timeSec": 0.5, "type": "hit", "durationSec": 0.1 }]
 * }
 * Usage: node validate_beatsheet.mjs path/to/beatsheet.json
 */
import fs from "node:fs";
import path from "node:path";

const fileArg = process.argv[2];
if (!fileArg) {
  console.log("FAIL validate_beatsheet: missing file path argument");
  process.exit(1);
}

const resolved = path.resolve(fileArg);
if (!fs.existsSync(resolved)) {
  console.log(`FAIL validate_beatsheet: file not found (${fileArg})`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(resolved, "utf8"));
} catch (err) {
  console.log(`FAIL validate_beatsheet: invalid JSON (${err.message})`);
  process.exit(1);
}

const issues = [];
if (typeof data.bpm !== "number" || data.bpm <= 0 || data.bpm > 400) {
  issues.push(`invalid bpm: ${data.bpm}`);
}
if (typeof data.durationSec !== "number" || data.durationSec <= 0) {
  issues.push(`invalid durationSec: ${data.durationSec}`);
}
if (!Array.isArray(data.events) || data.events.length === 0) {
  issues.push("events must be a non-empty array");
} else {
  let prev = -1;
  for (let i = 0; i < data.events.length; i++) {
    const ev = data.events[i];
    if (typeof ev?.timeSec !== "number" || ev.timeSec < 0) {
      issues.push(`event[${i}] invalid timeSec: ${ev?.timeSec}`);
      continue;
    }
    if (ev.timeSec < prev) {
      issues.push(`event[${i}] out of order (${ev.timeSec}s < ${prev}s)`);
    }
    if (typeof data.durationSec === "number" && ev.timeSec > data.durationSec) {
      issues.push(`event[${i}] exceeds track duration (${ev.timeSec}s > ${data.durationSec}s)`);
    }
    if (ev.durationSec !== undefined && (typeof ev.durationSec !== "number" || ev.durationSec < 0)) {
      issues.push(`event[${i}] negative/invalid durationSec: ${ev.durationSec}`);
    }
    if (!ev.type || typeof ev.type !== "string") {
      issues.push(`event[${i}] missing type`);
    }
    prev = ev.timeSec;
  }
}

if (issues.length > 0) {
  console.log(`FAIL validate_beatsheet (${fileArg}): ${issues.length} issue(s)`);
  console.log(`Issues: ${issues.slice(0, 8).join("; ")}`);
  console.log("Action: fix timing order, bounds, and event types.");
  process.exit(1);
}

console.log(`PASS validate_beatsheet (${fileArg}): ${data.events.length} events, ${data.bpm} BPM, ${data.durationSec}s.`);
console.log("Checks: monotonic timestamps, non-negative durations, bounded within durationSec.");
console.log("Status: beat-sheet ready for audio/impact sync.");
