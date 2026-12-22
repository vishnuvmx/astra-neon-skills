#!/usr/bin/env python3
"""
Validates every skill in catalog/skills/ (stdlib only):
  - YAML frontmatter schema & allowed enum values
  - name == directory name, kebab-case, description <= 300 chars
  - depends_on existence + zero dependency cycles
  - conflicts_with symmetry
  - Relative markdown link integrity
  - Per-skill line/token budgets + total index token estimate
  - Script syntax (.py ast.parse, .mjs/.js node --check, .sh bash -n if available)
"""
from __future__ import annotations

import argparse
import ast
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

REQUIRED_KEYS = {
    "name", "description", "engine", "dimension", "renderers",
    "platforms", "network", "tags", "phase", "tier",
    "depends_on", "conflicts_with", "verify_script", "budget",
}
ALLOWED_ENGINES = {"godot", "web", "universal"}
ALLOWED_DIMS = {"2d", "2.5d", "3d", "any"}
ALLOWED_RENDERERS = {"forward_plus", "mobile", "compatibility", "any"}
ALLOWED_PLATFORMS = {"desktop", "android", "web", "any"}
ALLOWED_NETWORKS = {"solo", "coop_local", "online", "any"}
ALLOWED_PHASES = {"spec", "greybox", "level_camera", "visual", "ui", "juice_audio", "export_perf", "any"}
ALLOWED_TIERS = {"jam", "production", "any"}


def _parse_scalar(val: str) -> Any:
    s = val.strip()
    if s in ("", "null", "~"):
        return None
    if s.lower() == "true":
        return True
    if s.lower() == "false":
        return False
    if (s.startswith('"') and s.endswith('"')) or (s.startswith("'") and s.endswith("'")):
        return s[1:-1]
    if re.fullmatch(r"-?\d+", s):
        return int(s)
    if re.fullmatch(r"-?\d+\.\d+", s):
        return float(s)
    if s.startswith("[") and s.endswith("]"):
        inner = s[1:-1].strip()
        return [] if not inner else [_parse_scalar(p) for p in inner.split(",")]
    if s.startswith("{") and s.endswith("}"):
        inner = s[1:-1].strip()
        out: dict[str, Any] = {}
        if inner:
            for pair in inner.split(","):
                if ":" in pair:
                    k, v = pair.split(":", 1)
                    out[k.strip()] = _parse_scalar(v)
        return out
    return s


def parse_frontmatter(text: str) -> dict[str, Any] | None:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", text, flags=re.DOTALL)
    if not m:
        return None
    data: dict[str, Any] = {}
    lines = m.group(1).splitlines()
    i = 0
    while i < len(lines):
        raw = lines[i]
        if not raw.strip() or raw.strip().startswith("#"):
            i += 1
            continue
        if ":" not in raw:
            i += 1
            continue
        key, rest = raw.split(":", 1)
        key = key.strip()
        rest_s = rest.strip()
        if rest_s in (">", ">-", "|", "|-"):
            buf: list[str] = []
            i += 1
            while i < len(lines) and (lines[i].startswith(" ") or lines[i].startswith("\t") or not lines[i].strip()):
                if lines[i].strip():
                    buf.append(lines[i].strip())
                i += 1
            data[key] = " ".join(buf)
            continue
        data[key] = _parse_scalar(rest_s)
        i += 1
    return data


def _check_enum(val: Any, allowed: set[str], field: str, skill: str, errors: list[str]) -> None:
    items = val if isinstance(val, list) else [val]
    if not items:
        errors.append(f"{skill}: empty '{field}'")
        return
    for it in items:
        if str(it) not in allowed:
            errors.append(f"{skill}: invalid {field} value '{it}' (allowed: {sorted(allowed)})")


def _check_syntax(path: Path, skill: str, errors: list[str]) -> None:
    if path.suffix == ".py":
        try:
            ast.parse(path.read_text(encoding="utf-8"))
        except SyntaxError as exc:
            errors.append(f"{skill}: Python syntax error in {path.name}: {exc}")
    elif path.suffix in (".mjs", ".js"):
        res = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"{skill}: JS syntax error in {path.name}: {res.stderr.strip()}")
    elif path.suffix == ".sh" and shutil.which("bash"):
        res = subprocess.run(["bash", "-n", str(path)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"{skill}: shell syntax error in {path.name}: {res.stderr.strip()}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate Astra-Neon skill catalog")
    parser.add_argument("--catalog", default="catalog/skills", help="Path to catalog/skills")
    parser.add_argument("--scripts-dir", default="scripts", help="Also syntax-check top-level scripts/")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    args = parser.parse_args()

    catalog_dir = Path(args.catalog).resolve()
    if not catalog_dir.is_dir():
        print(f"FAIL validate_skill_catalog: missing {catalog_dir}")
        return 1

    errors: list[str] = []
    meta_map: dict[str, dict[str, Any]] = {}
    rows: list[dict[str, Any]] = []
    total_index_tokens = 0
    link_re = re.compile(r"\[[^\]]+\]\(([^)]+)\)")

    for entry in sorted(catalog_dir.iterdir()):
        if not entry.is_dir():
            continue
        md = entry / "SKILL.md"
        if not md.is_file():
            errors.append(f"{entry.name}: missing SKILL.md")
            continue
        text = md.read_text(encoding="utf-8")
        lines = text.splitlines()
        bytes_len = len(text.encode("utf-8"))
        fm = parse_frontmatter(text)
        if fm is None:
            errors.append(f"{entry.name}: missing YAML frontmatter")
            continue

        missing = sorted(REQUIRED_KEYS - set(fm.keys()))
        if missing:
            errors.append(f"{entry.name}: missing frontmatter key(s): {', '.join(missing)}")
            continue

        name = str(fm["name"])
        if name != entry.name:
            errors.append(f"{entry.name}: name '{name}' != directory name '{entry.name}'")
        if not re.fullmatch(r"[a-z0-9-]+", name):
            errors.append(f"{name}: invalid name (must be lowercase kebab-case)")

        desc = str(fm["description"])
        if not desc or len(desc) > 300:
            errors.append(f"{name}: description length {len(desc)} outside 1..300 chars")

        _check_enum(fm["engine"], ALLOWED_ENGINES, "engine", name, errors)
        _check_enum(fm["dimension"], ALLOWED_DIMS, "dimension", name, errors)
        _check_enum(fm["renderers"], ALLOWED_RENDERERS, "renderers", name, errors)
        _check_enum(fm["platforms"], ALLOWED_PLATFORMS, "platforms", name, errors)
        _check_enum(fm["network"], ALLOWED_NETWORKS, "network", name, errors)
        _check_enum(fm["phase"], ALLOWED_PHASES, "phase", name, errors)
        _check_enum(fm["tier"], ALLOWED_TIERS, "tier", name, errors)

        budget = fm.get("budget") if isinstance(fm.get("budget"), dict) else {}
        max_lines = int(budget.get("lines", 180))
        max_tokens = int(budget.get("tokens", 1000))
        body_tokens = (bytes_len + 3) // 4
        idx_tokens = (len(name) + len(desc) + 40 + 3) // 4
        total_index_tokens += idx_tokens

        if len(lines) > max_lines:
            errors.append(f"{name}: {len(lines)} lines exceeds budget {max_lines}")
        if body_tokens > max_tokens:
            errors.append(f"{name}: ~{body_tokens} body tokens exceeds budget {max_tokens}")

        # Verify verify_script exists when declared as scripts/...
        vs = str(fm.get("verify_script") or "none")
        if vs.startswith("scripts/") and not (entry / vs).is_file():
            errors.append(f"{name}: declared verify_script '{vs}' missing inside skill directory")

        # Verify relative markdown links in SKILL.md and references/*.md
        md_files = [md] + (sorted((entry / "references").glob("*.md")) if (entry / "references").is_dir() else [])
        for mdf in md_files:
            mt = mdf.read_text(encoding="utf-8")
            for target in link_re.findall(mt):
                t = target.strip().split("#", 1)[0]
                if not t or t.startswith(("http://", "https://", "mailto:", "file://")):
                    continue
                if not (mdf.parent / t).exists():
                    errors.append(f"{name}: broken relative link '{target}' in {mdf.name}")

        # Syntax check bundled scripts
        if (entry / "scripts").is_dir():
            for sp in sorted((entry / "scripts").iterdir()):
                if sp.is_file():
                    _check_syntax(sp, name, errors)

        meta_map[name] = fm
        rows.append({
            "name": name,
            "engine": fm["engine"],
            "phase": fm["phase"],
            "lines": len(lines),
            "idx_tokens": idx_tokens,
            "body_tokens": body_tokens,
        })

    # Check depends_on existence, cycles, and conflicts_with symmetry
    for name, fm in meta_map.items():
        for dep in fm.get("depends_on") or []:
            if dep not in meta_map:
                errors.append(f"{name}: depends_on unknown skill '{dep}'")
        for conf in fm.get("conflicts_with") or []:
            if conf not in meta_map:
                errors.append(f"{name}: conflicts_with unknown skill '{conf}'")
            elif name not in (meta_map[conf].get("conflicts_with") or []):
                errors.append(f"{name}: asymmetric conflicts_with '{conf}' (missing reverse edge)")

    state: dict[str, int] = {}

    def dfs(node: str, stack: list[str]) -> None:
        state[node] = 1
        for dep in meta_map[node].get("depends_on") or []:
            if dep not in meta_map:
                continue
            if state.get(dep) == 1:
                errors.append(f"dependency cycle detected: {' -> '.join(stack + [dep])}")
            elif state.get(dep, 0) == 0:
                dfs(dep, stack + [dep])
        state[node] = 2

    for n in sorted(meta_map.keys()):
        if state.get(n, 0) == 0:
            dfs(n, [n])

    # Syntax-check top-level scripts/
    sdir = Path(args.scripts_dir).resolve()
    if sdir.is_dir():
        for sp in sorted(sdir.iterdir()):
            if sp.is_file() and sp.suffix in (".py", ".mjs", ".js", ".sh"):
                _check_syntax(sp, "root/scripts", errors)

    status = "FAIL" if errors else "PASS"
    if args.json:
        print(json.dumps({
            "status": status,
            "skill_count": len(rows),
            "total_index_tokens": total_index_tokens,
            "error_count": len(errors),
            "errors": errors,
            "skills": rows,
        }, indent=2))
    else:
        print(
            f"{status} validate_skill_catalog: {len(rows)} skills, "
            f"total index ~{total_index_tokens} / 20000 tok ({total_index_tokens / 200:.2f}%), "
            f"{len(errors)} error(s)"
        )
        for e in errors:
            print(f"  - {e}")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
