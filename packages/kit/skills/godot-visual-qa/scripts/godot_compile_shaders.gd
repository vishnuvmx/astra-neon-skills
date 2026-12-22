# res://tests/godot_compile_shaders.gd
# Zero-token headless compile check for every .gdshader file in a Godot 4.8+ project.
# Usage:
#   godot --headless --path . --script res://tests/godot_compile_shaders.gd
extends SceneTree

func _initialize() -> void:
    var paths := _find("res://", "gdshader")
    for p in paths:
        print("compiling ", p)
        var shader := load(p) as Shader
        if shader == null:
            printerr("SHADER ERROR: failed to load ", p)
            quit(1)
            return
        # Force GPU-object compilation; load() alone is lazy.
        shader.get_shader_uniform_list()
    print("Compiled %d shader(s)" % paths.size())
    quit(0)

func _find(dir: String, ext: String) -> PackedStringArray:
    var found := PackedStringArray()
    for file in DirAccess.get_files_at(dir):
        if file.get_extension() == ext:
            found.append(dir.path_join(file))
    for sub in DirAccess.get_directories_at(dir):
        if not sub.begins_with("."):
            found.append_array(_find(dir.path_join(sub), ext))
    return found
