#!/usr/bin/env python3
"""
Deterministic skill sorter & mounter for Astra-Neon Godot Director (stdlib only).
Reads YAML frontmatter from every skill in catalog/skills/, filters by intake
config, resolves depends_on, blocks symmetric conflicts_with, mounts only
matching skills into <target>/.agents/skills/, and updates AGENTS.md inside
protected <!-- AUTO-ROUTER:START --> / <!-- AUTO-ROUTER:END --> markers.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROUTER_START = "<!-- AUTO-ROUTER:START -->"
ROUTER_END = "<!-- AUTO-ROUTER:END -->"

DEFAULT_BAN_LIST = [
    "Crude blocky primitives standing in for hero/world silhouettes",
    "Muddy ambient lighting or flat plastic PBR materials",
    "Bloom/fog masking missing authored geometry or figure-ground separation",
    "Default heavy drop shadows or excessive bevel-and-emboss on HUD elements",
    "Unanchored absolute-pixel Control layouts that break across aspect ratios",
]


def _parse_scalar(val: str) -> Any:
    s = val.strip()
    if s == "" or s.lower() == "null" or s == "~":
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
        if not inner:
            return []
        return [_parse_scalar(p) for p in inner.split(",")]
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


def parse_frontmatter(md_text: str) -> dict[str, Any]:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", md_text, flags=re.DOTALL)
    if not m:
        return {}
    lines = m.group(1).splitlines()
    data: dict[str, Any] = {}
    i = 0
    while i < len(lines):
        raw = lines[i]
        stripped = raw.strip()
        if not stripped or stripped.startswith("#"):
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


def _matches_field(field_val: Any, intake_val: Any) -> bool:
    if field_val is None or field_val == "any":
        return True
    if isinstance(field_val, str):
        field_list = [field_val]
    elif isinstance(field_val, list):
        field_list = field_val
    else:
        return False
    if "any" in field_list:
        return True
    if isinstance(intake_val, list):
        return any(item in field_list for item in intake_val)
    return intake_val in field_list


def _specificity(meta: dict[str, Any]) -> int:
    score = 0
    if meta.get("engine") not in (None, "any", "universal"):
        score += 2
    for field in ("dimension", "renderers", "platforms", "network", "tier"):
        v = meta.get(field)
        if isinstance(v, list) and "any" not in v:
            score += max(1, 4 - len(v))
    return score


def discover_catalog(catalog_dir: Path) -> dict[str, dict[str, Any]]:
    skills: dict[str, dict[str, Any]] = {}
    if not catalog_dir.is_dir():
        raise FileNotFoundError(f"Catalog directory not found: {catalog_dir}")
    for entry in sorted(catalog_dir.iterdir()):
        if not entry.is_dir():
            continue
        md = entry / "SKILL.md"
        if not md.is_file():
            continue
        text = md.read_text(encoding="utf-8")
        meta = parse_frontmatter(text)
        name = meta.get("name") or entry.name
        skills[name] = {
            "name": name,
            "path": entry,
            "meta": meta,
            "bytes": len(text.encode("utf-8")),
            "est_index_tokens": (len(name) + len(str(meta.get("description", ""))) + 40 + 3) // 4,
            "est_body_tokens": (len(text.encode("utf-8")) + 3) // 4,
        }
    return skills


def sort_skills(catalog: dict[str, dict[str, Any]], intake: dict[str, Any]) -> tuple[list[str], dict[str, str], list[str]]:
    engine = intake["engine"]
    dimension = intake["dimension"]
    renderer = intake["renderer"]
    platforms = intake.get("platforms", ["desktop"])
    network = intake.get("network", "solo")
    tier = intake.get("tier", "production")

    matched: list[str] = []
    rejected: dict[str, str] = {}
    warnings: list[str] = []

    for name, info in sorted(catalog.items()):
        m = info["meta"]
        s_engine = m.get("engine", "universal")
        if s_engine != "universal" and s_engine != engine:
            rejected[name] = f"engine mismatch (skill='{s_engine}', project='{engine}')"
            continue
        if not _matches_field(m.get("dimension", "any"), dimension):
            rejected[name] = f"dimension mismatch (skill={m.get('dimension')}, project='{dimension}')"
            continue
        if not _matches_field(m.get("renderers", "any"), renderer):
            rejected[name] = f"renderer mismatch (skill={m.get('renderers')}, project='{renderer}')"
            continue
        if not _matches_field(m.get("platforms", "any"), platforms):
            rejected[name] = f"platform mismatch (skill={m.get('platforms')}, project={platforms})"
            continue
        if not _matches_field(m.get("network", "any"), network):
            rejected[name] = f"network mismatch (skill={m.get('network')}, project='{network}')"
            continue
        if not _matches_field(m.get("tier", "any"), tier):
            rejected[name] = f"tier mismatch (skill={m.get('tier')}, project='{tier}')"
            continue
        matched.append(name)

    # Resolve conflicts deterministically: higher specificity wins, then alphabetical.
    matched_set = set(matched)
    ordered = sorted(matched, key=lambda n: (-_specificity(catalog[n]["meta"]), n))
    kept: list[str] = []
    for name in ordered:
        if name not in matched_set:
            continue
        conflicts = catalog[name]["meta"].get("conflicts_with") or []
        kept.append(name)
        for other in conflicts:
            if other in matched_set and other not in kept:
                matched_set.discard(other)
                rejected[other] = f"conflicts with higher-specificity mounted skill '{name}'"

    # Verify depends_on closure; drop skills with unmet dependencies.
    changed = True
    while changed:
        changed = False
        for name in list(kept):
            deps = catalog[name]["meta"].get("depends_on") or []
            for dep in deps:
                if dep not in kept:
                    kept.remove(name)
                    reason = rejected.get(dep, "missing from catalog")
                    rejected[name] = f"unmet dependency '{dep}' ({reason})"
                    changed = True
                    break

    kept.sort()

    # Check tool availability warnings (never block mounting).
    tools = intake.get("tools") or {}
    if engine == "godot":
        godot_bin = tools.get("godot_bin", "godot")
        if not shutil.which(godot_bin) and not Path(godot_bin).is_file():
            warnings.append(f"godot CLI not found ('{godot_bin}'): headless engine checks will skip until installed/configured.")
        if not tools.get("godot_mcp", False):
            warnings.append("godot_mcp not enabled: using local Python/GDScript scripts for verification fallback.")
        if dimension in ("3d", "2.5d") and not tools.get("blockbench_mcp", False):
            warnings.append("blockbench_mcp not enabled: use Blender GLB export contract or procedural Godot meshes.")

    return kept, rejected, warnings


def build_router_block(catalog: dict[str, dict[str, Any]], mounted: list[str], intake: dict[str, Any]) -> str:
    tools = intake.get("tools") or {}
    verify_cmd = (
        f"python scripts/check_godot_headless.py --godot {tools.get('godot_bin', 'godot')} --project ."
        if intake["engine"] == "godot"
        else "npm test"
    )
    lines = [
        "### Locked Project Context",
        f"| Field | Value |",
        f"|---|---|",
        f"| Engine | `{intake['engine']}` ({intake.get('godot_version', '4.8') if intake['engine'] == 'godot' else 'web'}) |",
        f"| Dimension / Renderer | `{intake['dimension']}` / `{intake['renderer']}` |",
        f"| Platforms / Network | `{', '.join(intake.get('platforms', []))}` / `{intake['network']}` |",
        f"| Unit Scale / Tick | `{intake.get('unit_scale', '1 unit = 1m')}` / `{intake.get('physics_hz', 60)} Hz` |",
        f"| Scope Tier | `{intake['tier']}` |",
        f"| Verify Command | `{verify_cmd}` |",
        "",
        "### Skill Routing Table (Read BEFORE Editing Domain Files)",
        "| Phase | Skill | Verify |",
        "|---|---|---|",
    ]
    phase_order = {"spec": 0, "greybox": 1, "level_camera": 2, "visual": 3, "ui": 4, "juice_audio": 5, "export_perf": 6, "any": 7}
    for name in sorted(mounted, key=lambda n: (phase_order.get(str(catalog[n]["meta"].get("phase", "any")), 9), n)):
        m = catalog[name]["meta"]
        lines.append(f"| `{m.get('phase', 'any')}` | `.agents/skills/{name}/SKILL.md` | `{m.get('verify_script', 'none')}` |")
    return "\n".join(lines)


def update_agents_md(target: Path, router_block: str, template_path: Path, intake: dict[str, Any]) -> str:
    agents_path = target / "AGENTS.md"
    if agents_path.is_file():
        existing = agents_path.read_text(encoding="utf-8")
        if ROUTER_START in existing and ROUTER_END in existing:
            pattern = re.compile(re.escape(ROUTER_START) + r".*?" + re.escape(ROUTER_END), re.DOTALL)
            updated = pattern.sub(f"{ROUTER_START}\n{router_block}\n{ROUTER_END}", existing, count=1)
            agents_path.write_text(updated, encoding="utf-8")
            return "updated-markers"
        appended = f"{existing.rstrip()}\n\n{ROUTER_START}\n{router_block}\n{ROUTER_END}\n"
        agents_path.write_text(appended, encoding="utf-8")
        return "appended-markers"

    tmpl = template_path.read_text(encoding="utf-8")
    rendered = tmpl.replace("{{PROJECT_NAME}}", intake["project_name"]).replace("{{AUTO_ROUTER_BLOCK}}", router_block)
    agents_path.write_text(rendered, encoding="utf-8")
    return "created"


def write_game_spec(target: Path, template_path: Path, intake: dict[str, Any], force: bool) -> str:
    spec_path = target / "GAME_SPEC.md"
    if spec_path.is_file() and not force:
        return "kept-existing"
    palette = ", ".join(intake.get("palette_hex") or ["#1E2430", "#3D4C63", "#E8B968", "#F4F1EA", "#D1495B"])
    bans = intake.get("ban_list") or DEFAULT_BAN_LIST
    non_goals = intake.get("non_goals") or ["Online matchmaking/analytics (unless explicitly scoped)", "Final voice acting"]
    tmpl = template_path.read_text(encoding="utf-8")
    repls = {
        "{{PROJECT_NAME}}": intake["project_name"],
        "{{ENGINE}}": intake["engine"],
        "{{GODOT_VERSION}}": str(intake.get("godot_version", "4.8")),
        "{{RENDERER}}": intake["renderer"],
        "{{DIMENSION}}": intake["dimension"],
        "{{PLATFORMS}}": ", ".join(intake.get("platforms", ["desktop"])),
        "{{NETWORK}}": intake["network"],
        "{{TIER}}": intake["tier"],
        "{{UNIT_SCALE}}": intake.get("unit_scale", "1 unit = 1m"),
        "{{PHYSICS_HZ}}": str(intake.get("physics_hz", 60)),
        "{{GENRE_LOOP}}": intake.get("genre_loop") or "TODO: define 30-second verb -> feedback -> goal loop.",
        "{{CONTROLS_SUMMARY}}": intake.get("controls_summary") or "TODO: define input actions in project.godot Input Map.",
        "{{ART_DIRECTION}}": intake.get("art_direction") or "stylized crisp silhouettes",
        "{{PALETTE_HEX}}": palette,
        "{{BAN_LIST}}": "\n".join(f"- {b}" for b in bans),
        "{{NON_GOALS}}": "\n".join(f"- {n}" for n in non_goals),
    }
    for k, v in repls.items():
        tmpl = tmpl.replace(k, v)
    spec_path.write_text(tmpl, encoding="utf-8")
    return "created" if not force else "overwritten"


def mount_skills(catalog: dict[str, dict[str, Any]], mounted: list[str], target_skills_dir: Path, mode: str) -> None:
    target_skills_dir.mkdir(parents=True, exist_ok=True)
    # Remove stale previously-managed skills no longer selected.
    for existing in list(target_skills_dir.iterdir()):
        if existing.name in catalog and existing.name not in mounted:
            if existing.is_symlink() or existing.is_file():
                existing.unlink()
            elif existing.is_dir():
                shutil.rmtree(existing)

    for name in mounted:
        src = catalog[name]["path"]
        dest = target_skills_dir / name
        if dest.is_symlink() or dest.is_file():
            dest.unlink()
        elif dest.is_dir():
            shutil.rmtree(dest)
        if mode == "symlink":
            try:
                os.symlink(src.resolve(), dest, target_is_directory=True)
            except OSError as exc:
                raise RuntimeError(
                    f"Symlink failed for '{name}' ({exc}). On Windows, enable Developer Mode or use --mode copy."
                ) from exc
        else:
            shutil.copytree(src, dest)


def default_catalog_dir() -> Path:
    here = Path(__file__).resolve().parent
    # Layout 1: catalog/skills/godot-director/scripts/sort_and_mount.py
    cand1 = here.parent.parent
    if (cand1 / "godot-director").is_dir() and len(list(cand1.glob("*/SKILL.md"))) > 1:
        return cand1
    # Layout 2: repo root scripts/
    cand2 = here.parent / "catalog" / "skills"
    if cand2.is_dir():
        return cand2
    return cand1


def main() -> int:
    parser = argparse.ArgumentParser(description="Sort and mount Astra-Neon skills from project_intake.json")
    parser.add_argument("--intake", required=True, help="Path to project_intake.json")
    parser.add_argument("--target", default=".", help="Target project directory")
    parser.add_argument("--catalog", default="", help="Path to catalog/skills directory")
    parser.add_argument("--mode", choices=["copy", "symlink"], default="copy", help="Mount mode")
    parser.add_argument("--dry-run", action="store_true", help="Plan only; do not write files")
    parser.add_argument("--force-spec", action="store_true", help="Overwrite existing GAME_SPEC.md")
    parser.add_argument("--json", action="store_true", help="Emit JSON summary")
    args = parser.parse_args()

    intake_path = Path(args.intake).resolve()
    if not intake_path.is_file():
        print(f"FAIL sort_and_mount: intake file not found: {intake_path}")
        return 1
    intake = json.loads(intake_path.read_text(encoding="utf-8"))
    for req in ("project_name", "engine", "dimension", "renderer", "network", "tier"):
        if req not in intake:
            print(f"FAIL sort_and_mount: missing required intake field '{req}'")
            return 1

    catalog_dir = Path(args.catalog).resolve() if args.catalog else default_catalog_dir()
    catalog = discover_catalog(catalog_dir)
    mounted, rejected, warnings = sort_skills(catalog, intake)

    total_idx_tokens = sum(catalog[n]["est_index_tokens"] for n in mounted)
    total_body_tokens = sum(catalog[n]["est_body_tokens"] for n in mounted)
    target = Path(args.target).resolve()

    summary: dict[str, Any] = {
        "status": "PASS",
        "project": intake["project_name"],
        "engine": intake["engine"],
        "dimension": intake["dimension"],
        "renderer": intake["renderer"],
        "network": intake["network"],
        "mode": args.mode,
        "dry_run": args.dry_run,
        "mounted_count": len(mounted),
        "rejected_count": len(rejected),
        "est_index_tokens": total_idx_tokens,
        "est_body_tokens": total_body_tokens,
        "mounted": mounted,
        "rejected": rejected,
        "warnings": warnings,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }

    if not args.dry_run:
        target.mkdir(parents=True, exist_ok=True)
        mount_skills(catalog, mounted, target / ".agents" / "skills", args.mode)

        tmpl_dir = Path(__file__).resolve().parent.parent / "templates"
        router_block = build_router_block(catalog, mounted, intake)
        summary["agents_md"] = update_agents_md(target, router_block, tmpl_dir / "AGENTS.md", intake)
        summary["game_spec"] = write_game_spec(target, tmpl_dir / "GAME_SPEC.md", intake, args.force_spec)

        gemini_path = target / "GEMINI.md"
        if not gemini_path.exists():
            shutil.copyfile(tmpl_dir / "GEMINI.md", gemini_path)
            summary["gemini_md"] = "created"
        else:
            summary["gemini_md"] = "kept-existing"

        manifest_path = target / ".agents" / "skill-manifest.json"
        manifest_path.parent.mkdir(parents=True, exist_ok=True)
        manifest_path.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    if args.json:
        print(json.dumps(summary, indent=2))
    else:
        print(
            f"PASS sort_and_mount ({intake['project_name']}): mounted {len(mounted)}, "
            f"rejected {len(rejected)}, index ~{total_idx_tokens} tok, mode={args.mode}{' [dry-run]' if args.dry_run else ''}"
        )
        print(f"Mounted: {', '.join(mounted)}")
        if warnings:
            print(f"Warnings ({len(warnings)}): {warnings[0]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
