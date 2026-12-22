#!/usr/bin/env python3
"""
Cross-platform Godot 4.5+ headless validation wrapper (stdlib only).
Checks project parse, script loading, and scene instantiation using the
configured godot binary, returning a concise PASS/FAIL/SKIP summary.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser(description="Godot 4.5+ headless parse/soak check")
    parser.add_argument("--godot", default="godot", help="Godot executable name or path")
    parser.add_argument("--project", default=".", help="Path to Godot project root")
    parser.add_argument("--scene", default="", help="Optional scene path (res://...)")
    parser.add_argument("--quit-after", type=int, default=120, help="Frames before exit")
    parser.add_argument("--timeout", type=int, default=90, help="Timeout in seconds")
    parser.add_argument("--allow-missing", action="store_true", help="Exit 0 with SKIP if Godot is absent")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    args = parser.parse_args()

    project_dir = Path(args.project).resolve()
    project_file = project_dir / "project.godot"

    def emit(status: str, code: int, message: str, **extra: object) -> int:
        payload = {"status": status, "message": message, **extra}
        if args.json:
            print(json.dumps(payload, indent=2))
        else:
            print(f"{status} check_godot_headless: {message}")
            if "errors" in extra and extra["errors"]:
                for err in extra["errors"][:8]:  # type: ignore[index]
                    print(f"  {err}")
        return code

    if not project_file.is_file():
        return emit("FAIL", 1, f"project.godot not found in {project_dir}")

    resolved_bin = shutil.which(args.godot) or (str(Path(args.godot)) if Path(args.godot).is_file() else None)
    if not resolved_bin:
        status = "SKIP" if args.allow_missing else "FAIL"
        code = 0 if args.allow_missing else 2
        return emit(
            status,
            code,
            f"godot binary not found ('{args.godot}'). Pass --godot <path> or add Godot to PATH.",
            godot_bin=args.godot,
        )

    cmd = [resolved_bin, "--headless", "--path", str(project_dir), "--quit-after", str(args.quit_after)]
    if args.scene:
        cmd.append(args.scene)

    started = time.time()
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=args.timeout)
    except subprocess.TimeoutExpired:
        return emit("FAIL", 1, f"timed out after {args.timeout}s", timeout=args.timeout)

    elapsed = round(time.time() - started, 2)
    combined = ((proc.stdout or "") + "\n" + (proc.stderr or "")).splitlines()
    err_re = re.compile(r"^(ERROR|SCRIPT ERROR|SHADER ERROR|FATAL|USER ERROR):", re.IGNORECASE)
    warn_re = re.compile(r"^WARNING:", re.IGNORECASE)
    errors = [ln.strip()[:220] for ln in combined if err_re.search(ln.strip())]
    warnings = [ln.strip()[:220] for ln in combined if warn_re.search(ln.strip())]

    if proc.returncode == 0 and not errors:
        return emit(
            "PASS",
            0,
            f"exit 0, 0 errors, {len(warnings)} warning(s) ({elapsed}s)",
            exit_code=0,
            elapsed_sec=elapsed,
            error_count=0,
            warning_count=len(warnings),
            errors=[],
        )

    return emit(
        "FAIL",
        proc.returncode or 1,
        f"exit {proc.returncode}, {len(errors)} error(s), {len(warnings)} warning(s) ({elapsed}s)",
        exit_code=proc.returncode,
        elapsed_sec=elapsed,
        error_count=len(errors),
        warning_count=len(warnings),
        errors=errors,
    )


if __name__ == "__main__":
    sys.exit(main())
