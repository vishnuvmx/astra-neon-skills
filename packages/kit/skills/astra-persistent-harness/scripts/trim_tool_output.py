#!/usr/bin/env python3
"""
Compact tool-output log trimmer (stdlib only).
Strips ANSI codes, saves full output to --log-file if provided, and emits only
matched error/warning lines plus the last N lines. Works via stdin pipe OR --cmd.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
ERR_RE = re.compile(
    r"\b(ERROR|SCRIPT ERROR|SHADER ERROR|FATAL|FAIL|FAILED|AssertionError|TypeError|SyntaxError|Exception|WARNING|WARN)\b",
    re.IGNORECASE,
)


def trim_text(raw: str, tail_lines: int, max_errors: int) -> tuple[list[str], list[str], int]:
    clean = ANSI_RE.sub("", raw)
    non_empty = [ln for ln in clean.splitlines() if ln.strip()]
    errors: list[str] = []
    seen: set[str] = set()
    for ln in non_empty:
        if ERR_RE.search(ln) and ln not in seen:
            seen.add(ln)
            errors.append(ln[:260])
            if len(errors) >= max_errors:
                break
    tail = [ln[:260] for ln in non_empty[-tail_lines:]]
    return errors, tail, len(non_empty)


def main() -> int:
    parser = argparse.ArgumentParser(description="Trim verbose command output for agent context")
    parser.add_argument("--cmd", default="", help="Optional command to execute and trim")
    parser.add_argument("--tail", type=int, default=25, help="Trailing lines to keep")
    parser.add_argument("--max-errors", type=int, default=20, help="Max error/warning lines to keep")
    parser.add_argument("--log-file", default="", help="Optional path to save full raw output")
    parser.add_argument("--json", action="store_true", help="Emit JSON summary")
    args = parser.parse_args()

    exit_code = 0
    if args.cmd:
        proc = subprocess.run(args.cmd, shell=True, capture_output=True, text=True)
        raw = (proc.stdout or "") + ("\n" + proc.stderr if proc.stderr else "")
        exit_code = proc.returncode
    else:
        raw = sys.stdin.read()

    if args.log_file:
        lp = Path(args.log_file)
        lp.parent.mkdir(parents=True, exist_ok=True)
        lp.write_text(ANSI_RE.sub("", raw), encoding="utf-8")

    errors, tail, total = trim_text(raw, args.tail, args.max_errors)

    if args.json:
        print(json.dumps({
            "exit_code": exit_code,
            "total_lines": total,
            "error_lines": errors,
            "tail_lines": tail,
            "log_file": args.log_file or None,
        }, indent=2))
    else:
        print(f"[trim_tool_output] exit={exit_code} total_lines={total} errors={len(errors)} tail={len(tail)}")
        if errors:
            print("--- matched errors/warnings ---")
            for e in errors:
                print(e)
        if tail:
            print(f"--- last {len(tail)} lines ---")
            for t in tail:
                print(t)
    return exit_code


if __name__ == "__main__":
    sys.exit(main())
