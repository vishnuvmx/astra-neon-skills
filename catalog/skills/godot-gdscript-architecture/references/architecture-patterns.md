# GDScript 4.5+ Architecture Patterns

## Typed `Resource` Config (`.tres`)
```gdscript
class_name PlayerTuning
extends Resource

@export var move_speed: float = 8.5
@export var jump_velocity: float = 11.2
@export var coyote_time_sec: float = 0.10
@export var input_buffer_sec: float = 0.12
```

## Signals Up, Calls Down
```gdscript
signal health_changed(current: int, maximum: int)
signal died

@export var max_hp: int = 100
var _hp: int = 0

func _ready() -> void:
    _hp = max_hp
    health_changed.emit(_hp, max_hp)

func apply_damage(amount: int) -> void:
    _hp = maxi(0, _hp - amount)
    health_changed.emit(_hp, max_hp)
    if _hp == 0:
        died.emit()
```

## Safe Deferred Cleanup
```gdscript
func disable_hitbox(area: Area2D) -> void:
    area.set_deferred("monitoring", false)
    area.set_deferred("monitorable", false)
```
