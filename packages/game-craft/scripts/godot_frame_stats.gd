# res://tests/godot_frame_stats.gd
# Zero-token steady-workload frame-time p95 gate for Godot 4.8+.
# Measures wall time directly between process frames (avoiding TIME_PROCESS 1s max).
#
# Usage:
#   godot --headless --fixed-fps 60 --path . --script res://tests/godot_frame_stats.gd -- res://levels/worst.tscn 600 16.67
extends SceneTree

const WARMUP_FRAMES := 60

var _target_frames := 300
var _budget_ms := 16.67
var _warmup := WARMUP_FRAMES
var _last_usec := 0
var _samples_ms: Array[float] = []

func _initialize() -> void:
    var args := OS.get_cmdline_user_args()
    if args.size() < 1:
        printerr("FAIL godot_frame_stats: usage -- <scene_path> [frames=300] [budget_ms=16.67]")
        quit(2)
        return
    var scene_path := args[0]
    if args.size() >= 2:
        _target_frames = maxi(10, args[1].to_int())
    if args.size() >= 3:
        _budget_ms = maxf(0.1, args[2].to_float())

    var packed := load(scene_path) as PackedScene
    if packed == null:
        printerr("FAIL godot_frame_stats: could not load scene ", scene_path)
        quit(2)
        return
    root.add_child(packed.instantiate())
    _last_usec = Time.get_ticks_usec()

func _process(_delta: float) -> bool:
    var now := Time.get_ticks_usec()
    var dt_ms := (now - _last_usec) / 1000.0
    _last_usec = now

    if _warmup > 0:
        _warmup -= 1
        return false

    _samples_ms.append(dt_ms)
    if _samples_ms.size() < _target_frames:
        return false

    _samples_ms.sort()
    var n := _samples_ms.size()
    var p50 := _samples_ms[int(n * 0.50)]
    var p95 := _samples_ms[mini(n - 1, int(n * 0.95))]
    var p99 := _samples_ms[mini(n - 1, int(n * 0.99))]
    var ok := p95 <= _budget_ms
    print(
        "%s godot_frame_stats (n=%d, p50=%.2fms, p95=%.2fms, p99=%.2fms, budget=%.2fms)"
        % ["PASS" if ok else "FAIL", n, p50, p95, p99, _budget_ms]
    )
    quit(0 if ok else 1)
    return true
