# Standard Godot Layer/Mask Convention

Copy into `project.godot` `[layer_names]` and adapt per project:

| Bit | Name | Example `collision_layer` | Scans (`collision_mask`) |
|---|---|---|---|
| 1 | `world` | Static/terrain geometry | — |
| 2 | `player_body` | Player `CharacterBody` | `world` (1), `hazards_solid` (5) |
| 3 | `enemy_body` | Enemy `CharacterBody` | `world` (1), `player_body` (2) |
| 4 | `player_hurtbox` | Player `Area` (15% smaller) | `enemy_hitbox` (6), `pickups` (7) |
| 5 | `hazards_solid` | Moving doors/crushers | `player_body` (2) |
| 6 | `enemy_hitbox` | Attacks/projectiles | `player_hurtbox` (4) |
| 7 | `pickups` | Coins/keys/triggers | `player_hurtbox` (4) |
| 8 | `camera_occluder` | Wall blockers for `SpringArm3D` | — |

Rule: **A detects B iff B's layer bit is in A's mask.** Detection can be one-directional.
