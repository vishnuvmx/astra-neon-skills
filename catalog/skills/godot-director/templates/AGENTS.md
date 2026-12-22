# AGENTS.md — {{PROJECT_NAME}}

Thin canonical rulebook read by both **Antigravity** and **OpenAI Codex**. Keep human-written project rules **outside** the `AUTO-ROUTER` markers so re-running `godot-director` never clobbers them.

## Core Operating Rules
- **Output diet:** Report only files changed, verification proof (`PASS`/`FAIL` + command), and bugs fixed. No narration.
- **Model effort:** Reserve high/`xhigh` reasoning for architecture, shaders, 3D math, and stubborn bugs; run scoped edits and tests on fast executor models.
- **Phase gates:** `Spec Lock -> Greybox Core Loop -> Level & Camera -> Visual/Art (fresh session) -> UI/HUD (fresh session) -> Juice & Audio -> Export/Perf`.
- **Milestone commits:** Commit every verified milestone before layering visuals or polish.
- **Two-strike reset:** If a bug survives 2 fix attempts or regresses physics, revert to the last clean commit, open a fresh session, and run `astra-codebase-xray` before editing again.
- **Anti-slop invariants:** Respect `GAME_SPEC.md` locked palette, unit scale, and ban-list. No crude blocky primitives, muddy ambient lighting, flat plastic materials, heavy default drop shadows, excessive bevel-and-emboss, or unanchored pixel UI.

<!-- AUTO-ROUTER:START -->
{{AUTO_ROUTER_BLOCK}}
<!-- AUTO-ROUTER:END -->

## Project-Specific Rules (Safe to Edit)
- Add custom invariants, folder ownership, or release notes here.
