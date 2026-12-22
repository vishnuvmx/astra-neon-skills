# HUD Audit Checklist

- [ ] <= 3 clusters visible during gameplay
- [ ] All numeric counters use `tabular-nums` (or monospace digits in Godot `Label`)
- [ ] >= `16px` safe margin from viewport edges at `1280x720` and `390x844`
- [ ] Zero overlap between score/objective cluster and pause/restart buttons
- [ ] Legible contrast over both brightest VFX frame and darkest background zone
- [ ] Pause and Game Over overlays show clear primary action + keyboard/touch hint
- [ ] Zero generic unstyled dark-glass + cyan-neon boxes unless `docs/DESIGN.md` specifies them
- [ ] Godot 4.6+: set `pivot_offset_ratio = Vector2(0.5, 0.5)` for centered UI scale pops
- [ ] Godot 4.7+: inside `Container`s, enable `offset_transform_enabled = true` and tween `offset_transform_*` so scale/rotation never snaps back

