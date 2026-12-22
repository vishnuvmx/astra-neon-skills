#!/usr/bin/env python3
"""
Zero-token strict Godot 4 headless runner.
Fails on non-zero exit code, ERROR:, or SCRIPT ERROR:, and emits a 3-line summary.

Usage:
  python godot_strict_run.py --godot godot --project . --quit-after 300 [--scene res://main.tscn]
"""
import argparse
import re
import subprocess
import sys
import time


def main() -> int:
    parser = argparse.ArgumentParser(description="Strict Godot 4 headless soak runner")
    parser.add_argument("--godot", default="godot", help="Path to Godot binary")
    parser.add_argument("--project", default=".", help="Path to Godot project root")
    parser.add_argument("--scene", default="", help="Optional scene path (res://...)")
    parser.add_argument("--quit-after", type=int, default=300, help="Frames before auto-quit")
    parser.add_argument("--timeout", type=int, default=120, help="Subprocess timeout in seconds")
    args = parser.parse_args()

    cmd = [args.godot, "--headless", "--path", args.project, "--quit-after", str(args.quit_after)]
    if args.scene:
        cmd.append(args.scene)

    started = time.time()
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=args.timeout)
    except FileNotFoundError:
        print(f"FAIL godot_strict_run: binary not found ({args.godot})")
        print("Action: pass --godot <path-to-godot4-executable> or add godot to PATH.")
        return 1
    except subprocess.TimeoutExpired:
        print(f"FAIL godot_strict_run: timed out after {args.timeout}s")
        print("Action: reduce --quit-after or investigate infinite loop / deadlock.")
        return 1

    elapsed = time.time() - started
    output = (proc.stdout or "") + "\n" + (proc.stderr or "")
    lines = [l.strip() for l in output.splitlines() if l.strip()]

    error_re = re.compile(r"^(ERROR|SCRIPT ERROR|FATAL|USER ERROR):", re.IGNORECASE)
    warn_re = re.compile(r"^WARNING:", re.IGNORECASE)
    errors = [l for l in lines if error_re.search(l)]
    warnings = [l for l in lines if warn_re.search(l)]

    if proc.returncode == 0 and not errors:
        print(f"PASS godot_strict_run ({elapsed:.2f}s, exit 0, 0 errors, {len(warnings)} warnings)")
        print(f"Frames: {args.quit_after}, project: {args.project}")
        print(f"Sample tail: {lines[-1][:180] if lines else '(no output)'}")
        return 0

    print(f"FAIL godot_strict_run ({elapsed:.2f}s, exit {proc.returncode}, {len(errors)} errors, {len(warnings)} warnings)")
    for err in errors[:8]:
        print(err[:220])
    if not errors and lines:
        print("\n".join(lines[-5:]))
    return proc.returncode or 1


if __name__ == "__main__":
    sys.exit(main())
