#!/usr/bin/env python3
"""
Static Godot 4.5+ project auditor (stdlib only; no Godot binary required).
Checks:
  - Untyped GDScript function params or missing return type annotation
  - Physics bodies in .tscn with explicit collision_mask = 0
  - Excessive Autoloads (> max_autoloads) in project.godot
  - Hardcoded absolute UI positions or excessive theme_override_* spam in .tscn
  - Forward+-only Environment features when renderer == compatibility
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

SKIP_DIRS = {".git", ".godot", "node_modules", "_archive", ".agents"}
PHYSICS_BODY_TYPES = {
    "CharacterBody2D", "CharacterBody3D",
    "RigidBody2D", "RigidBody3D",
    "Area2D", "Area3D",
}
UI_CONTROL_TYPES = {
    "Control", "Label", "Button", "TextureButton", "Panel", "PanelContainer",
    "TextureRect", "ProgressBar", "HBoxContainer", "VBoxContainer", "MarginContainer",
}
FORWARD_PLUS_PROPS = (
    "sdfgi_enabled",
    "ssil_enabled",
    "ssr_enabled",
    "ssao_enabled",
    "volumetric_fog_enabled",
)


def detect_renderer(project_dir: Path, override: str) -> str:
    if override:
        return override.lower()
    pfile = project_dir / "project.godot"
    if not pfile.is_file():
        return ""
    text = pfile.read_text(encoding="utf-8", errors="ignore")
    m = re.search(r'(?:rendering/)?renderer/rendering_method(?:\.[a-z]+)?\s*=\s*"([^"]+)"', text)
    if not m:
        return ""
    val = m.group(1).lower()
    if "compatibility" in val or "gles3" in val:
        return "compatibility"
    if "mobile" in val:
        return "mobile"
    if "forward" in val:
        return "forward_plus"
    return val


def audit_project_godot(project_dir: Path, max_autoloads: int) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    pfile = project_dir / "project.godot"
    if not pfile.is_file():
        return findings
    text = pfile.read_text(encoding="utf-8", errors="ignore")
    in_autoload = False
    autoloads: list[str] = []
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("[") and s.endswith("]"):
            in_autoload = s == "[autoload]"
            continue
        if in_autoload and s and not s.startswith(";") and "=" in s:
            autoloads.append(s.split("=", 1)[0].strip())
    if len(autoloads) > max_autoloads:
        findings.append({
            "severity": "warn",
            "rule": "excessive-autoloads",
            "file": "project.godot",
            "line": 1,
            "message": f"{len(autoloads)} autoloads exceed cap {max_autoloads}: {', '.join(autoloads)}",
        })
    return findings


def audit_gd_file(path: Path, rel: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
    func_re = re.compile(r"^\s*(?:static\s+)?func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*(->\s*[A-Za-z0-9_.\[\]]+)?\s*:")
    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if stripped.startswith("#"):
            continue
        m = func_re.match(line)
        if not m:
            continue
        fn_name, params_raw, ret = m.group(1), m.group(2).strip(), m.group(3)
        if not ret:
            findings.append({
                "severity": "error",
                "rule": "untyped-return",
                "file": rel,
                "line": idx,
                "message": f"func '{fn_name}' is missing explicit return type (-> ...)",
            })
        if params_raw:
            for p in params_raw.split(","):
                pt = p.strip()
                if not pt or pt.startswith("#"):
                    continue
                name_part = pt.split("=", 1)[0].strip()
                if ":" not in name_part:
                    findings.append({
                        "severity": "error",
                        "rule": "untyped-param",
                        "file": rel,
                        "line": idx,
                        "message": f"func '{fn_name}' parameter '{name_part}' is missing explicit type",
                    })
    return findings


def audit_scene_or_res(path: Path, rel: str, renderer: str) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
    cur_header = ""
    cur_type = ""
    cur_name = ""
    cur_line = 1
    override_count = 0

    for idx, line in enumerate(lines, start=1):
        s = line.strip()
        if s.startswith("[") and s.endswith("]"):
            cur_header = s
            cur_line = idx
            t_m = re.search(r'type="([^"]+)"', s)
            n_m = re.search(r'name="([^"]+)"', s)
            cur_type = t_m.group(1) if t_m else ""
            cur_name = n_m.group(1) if n_m else cur_header
            continue

        if "theme_override_" in s:
            override_count += 1

        if cur_type in PHYSICS_BODY_TYPES and re.match(r"^collision_mask\s*=\s*0\s*$", s):
            findings.append({
                "severity": "error",
                "rule": "zero-collision-mask",
                "file": rel,
                "line": idx,
                "message": f"{cur_type} '{cur_name}' has collision_mask = 0 (will detect nothing)",
            })

        if cur_type in UI_CONTROL_TYPES and re.match(r"^offset_left\s*=", s):
            # Only flag explicit position = Vector2(...) absolute placement below.
            pass
        if cur_type in UI_CONTROL_TYPES and re.match(r"^position\s*=\s*Vector2\(\s*[1-9]", s):
            findings.append({
                "severity": "warn",
                "rule": "hardcoded-ui-position",
                "file": rel,
                "line": idx,
                "message": f"{cur_type} '{cur_name}' uses hardcoded position (prefer anchors/containers)",
            })

        if renderer == "compatibility":
            for prop in FORWARD_PLUS_PROPS:
                if re.match(rf"^{prop}\s*=\s*true\b", s):
                    findings.append({
                        "severity": "error",
                        "rule": "renderer-incompatible-feature",
                        "file": rel,
                        "line": idx,
                        "message": f"'{prop} = true' is unsupported under Compatibility renderer",
                    })

    if override_count >= 4:
        findings.append({
            "severity": "warn",
            "rule": "excess-theme-overrides",
            "file": rel,
            "line": 1,
            "message": f"{override_count} theme_override_* entries (move shared styles into a Theme .tres)",
        })
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description="Static Godot 4.5+ project auditor")
    parser.add_argument("--project", default=".", help="Godot project root")
    parser.add_argument("--renderer", default="", help="Override renderer (forward_plus|mobile|compatibility)")
    parser.add_argument("--max-autoloads", type=int, default=4, help="Warn above this many autoloads")
    parser.add_argument("--json", action="store_true", help="Emit JSON output")
    args = parser.parse_args()

    project_dir = Path(args.project).resolve()
    if not project_dir.is_dir():
        print(f"FAIL audit_godot_project: directory not found: {project_dir}")
        return 1

    renderer = detect_renderer(project_dir, args.renderer)
    findings: list[dict[str, Any]] = []
    findings.extend(audit_project_godot(project_dir, args.max_autoloads))

    scanned = 0
    for root, dirs, files in project_dir.walk() if hasattr(project_dir, "walk") else []:
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for fname in sorted(files):
            fpath = Path(root) / fname
            rel = str(fpath.relative_to(project_dir)).replace("\\", "/")
            if fpath.suffix == ".gd":
                scanned += 1
                findings.extend(audit_gd_file(fpath, rel))
            elif fpath.suffix in (".tscn", ".tres"):
                scanned += 1
                findings.extend(audit_scene_or_res(fpath, rel, renderer))

    errors = [f for f in findings if f["severity"] == "error"]
    warns = [f for f in findings if f["severity"] == "warn"]
    status = "FAIL" if errors else "PASS"

    if args.json:
        print(json.dumps({
            "status": status,
            "renderer": renderer or "unspecified",
            "files_scanned": scanned,
            "error_count": len(errors),
            "warn_count": len(warns),
            "findings": findings,
        }, indent=2))
    else:
        print(
            f"{status} audit_godot_project (renderer={renderer or 'unspecified'}, "
            f"files={scanned}, errors={len(errors)}, warnings={len(warns)})"
        )
        for f in findings[:15]:
            print(f"  [{f['severity'].upper()}] {f['rule']} {f['file']}:{f['line']} - {f['message']}")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
