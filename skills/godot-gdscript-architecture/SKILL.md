---
name: godot-gdscript-architecture
description: "Use when writing or refactoring GDScript (.gd) and scene (.tscn) architecture in Godot 4.5+: static typing, signals-up/calls-down, Resource (.tres) data design, minimal Autoloads, and clean scene composition."
engine: godot
dimension: any
renderers: any
platforms: any
network: any
tags: [godot, gdscript, architecture, resources, typing]
phase: greybox
tier: any
depends_on: []
conflicts_with: []
verify_script: scripts/audit_godot_project.py
budget: {lines: 150, tokens: 750}
---

# Godot 4.5+ GDScript & Scene Architecture

Write strictly typed, composable GDScript that catches bugs at parse time instead of deep in playtests.

## Mandatory Engineering Rules

1. **Explicit static typing everywhere**: type variables (`var speed: float = 12.0`), exported vars (`@export var max_hp: int = 100`), typed arrays (`Array[Enemy]`), function params, and return types (`-> void`). Avoid untyped `Variant` unless crossing dynamic JSON boundaries.
2. **Signals up, calls down**: parents call child methods directly; children **never** reach up via `get_parent().get_parent()`—emit typed signals upward instead.
3. **`.tres` `Resource` over sprawling Autoloads**: store stats, wave tables, palettes, weapon/item defs, and tuning constants in custom `class_name` `Resource` files. Reserve Autoloads for true global singletons (AudioBus manager, SceneRouter, HitStop owner—target `<= 4` Autoloads).
4. **Scene composition & ownership**: keep each `.tscn` focused on one responsibility; resolve child refs with `@onready` or `%UniqueName` (not brittle deep node paths).
5. **Version gates (4.5+ → 4.8+)**:
   - Guard headless scene loads & `await` cancellation when nodes leave the tree (`is_inside_tree()`).
   - On 4.8+: use `NOTIFICATION_ENTER_WORLD` / `NOTIFICATION_EXIT_WORLD` in `_notification()` (removed `_enter_world` / `_exit_world`).

## Verification

Run the static scanner (no Godot binary required) and fix every `ERROR`:

```bash
python scripts/audit_godot_project.py --project .
```

See [architecture-patterns.md](references/architecture-patterns.md) for typed `Resource`, signals-up/calls-down, and safe state-machine examples.
