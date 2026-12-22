# Godot 4.8+ Game-Feel Recipes

## 1. Single-Owner Overlapping Hit-Stop (Real-Time Safe)
```gdscript
# Attach once (e.g., autoload), never to every actor.
extends Node
var _until := 0
var _previous := 1.0

func hit_stop(duration := 0.06, slow := 0.05) -> void:
    if duration <= 0.0 or not is_inside_tree():
        return
    if _until == 0:
        _previous = Engine.time_scale
    _until = maxi(_until, Time.get_ticks_usec() + ceili(duration * 1_000_000))
    Engine.time_scale = minf(Engine.time_scale, maxf(slow, 0.0))

func _process(_delta: float) -> void:
    if _until > 0 and Time.get_ticks_usec() >= _until:
        _restore()

func _restore() -> void:
    if _until > 0:
        Engine.time_scale = _previous
        _until = 0

func _exit_tree() -> void:
    _restore()
```

## 2. Real-Time Trauma Shake (Summed Sines, Rest-Safe)
```gdscript
# Write to camera offset/rotation only — never move the collision body.
var trauma := 0.0
@export var decay := 1.2
@export var max_offset := Vector2(12, 8)
@export_range(0.0, 1.0) var strength := 0.7
var _t := 0.0
var _last := 0

func add_trauma(amount: float) -> void:
    if trauma <= 0.0:
        _last = Time.get_ticks_usec()
    trauma = minf(trauma + maxf(0.0, amount), 1.0)

func sample_shake_offset() -> Vector2:
    if trauma <= 0.0:
        return Vector2.ZERO
    var now := Time.get_ticks_usec()
    var dt := (now - _last) / 1_000_000.0
    _last = now
    trauma = maxf(trauma - decay * dt, 0.0)
    var shake := trauma * trauma * strength
    _t += dt * 30.0
    return max_offset * Vector2(sin(_t * 1.7), sin(_t * 2.3)) * shake
```

## 3. Squash & Stretch on Visual Child Only
```gdscript
var _pop: Tween
var _base: Vector3

func pop() -> void:
    if _pop and _pop.is_valid():
        _pop.kill()
    else:
        _base = scale
    scale = _base * Vector3(1.22, 0.78, 1.22)
    _pop = create_tween()
    _pop.tween_property(self, "scale", _base, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
```

## Verification Checks
- Fire two hit-stops 30ms apart -> confirm `Engine.time_scale` returns to pre-hit value after the *longer* stop.
- Verify trauma decays to `0` even when `Engine.time_scale == 0`.
- Change scenes mid-effect -> confirm time scale, offset, and scale reset cleanly.
