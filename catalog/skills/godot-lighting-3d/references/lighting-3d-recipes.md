# Godot 4.5+ 3D Lighting & `.gdshader` Recipes (`Forward+` / `Mobile`)

## AgX `WorldEnvironment` + Selective Glow
```gdscript
var sun := DirectionalLight3D.new()
sun.rotation_degrees = Vector3(-50, -30, 0)
sun.shadow_enabled = true
add_child(sun)

var env := Environment.new()
env.background_mode = Environment.BG_SKY
env.sky = Sky.new()
env.sky.sky_material = ProceduralSkyMaterial.new()
env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
env.tonemap_mode = Environment.TONE_MAPPER_AGX
env.glow_enabled = true
env.glow_hdr_threshold = 1.15
env.glow_intensity = 0.35
var world_env := WorldEnvironment.new()
world_env.environment = env
add_child(world_env)
```

## Opaque Spatial Fresnel Rim (`.gdshader`)
```glsl
shader_type spatial;
uniform vec4 base_color : source_color = vec4(0.18, 0.22, 0.30, 1.0);
uniform vec3 rim_color : source_color = vec3(0.55, 0.85, 1.0);
uniform float rim_power : hint_range(0.5, 8.0) = 3.0;
uniform float rim_strength : hint_range(0.0, 2.0) = 0.4;

void fragment() {
    ALBEDO = base_color.rgb;
    float rim = pow(max(0.0001, 1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0)), rim_power);
    EMISSION = rim_color * rim * rim_strength; // opaque pass preserved
}
```

## Dissolve with Glowing Edge (No Specks at `amount = 0.0`)
```glsl
shader_type spatial;
uniform sampler2D albedo_tex : source_color;
uniform sampler2D noise_tex;
uniform float amount : hint_range(0.0, 1.0) = 0.0;
uniform float edge : hint_range(0.001, 0.2) = 0.05;
uniform vec3 edge_color : source_color = vec3(1.0, 0.45, 0.1);

void fragment() {
    vec4 c = texture(albedo_tex, UV);
    float n = texture(noise_tex, UV).r;
    float cut = amount * (1.0 + edge) - edge;
    if (n <= cut) discard;
    float e = smoothstep(cut, cut + edge, n);
    ALBEDO = mix(edge_color, c.rgb, e);
    EMISSION = edge_color * (1.0 - e) * 2.5;
}
```
