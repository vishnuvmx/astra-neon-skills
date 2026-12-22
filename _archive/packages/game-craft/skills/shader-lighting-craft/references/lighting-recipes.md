# Lighting, Tonemapping & `.gdshader` Recipes (Godot 4.8+ & Three.js)

## Godot 4.8 `WorldEnvironment` (AgX + Selective Glow)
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
Only one `WorldEnvironment` applies per world (a second is silently ignored at runtime).

## Godot 4.8 Renderer Feature Matrix
| Feature | Forward+ | Mobile | Compatibility |
|---|---|---|---|
| SDFGI / SSIL / SSR / Vol. Fog | Yes | No | No |
| SSAO | Yes | No | No |
| Fallback ambient (no Env) | Clear color | Clear color | None (black!) |

## Godot 4.8 Spatial Fresnel Rim (Opaque)
```glsl
shader_type spatial;
uniform vec4 base_color : source_color = vec4(0.18, 0.22, 0.30, 1.0);
uniform vec3 rim_color : source_color = vec3(0.55, 0.85, 1.0);
uniform float rim_power : hint_range(0.5, 8.0) = 3.0;
uniform float rim_strength : hint_range(0.0, 2.0) = 0.4;

void fragment() {
    ALBEDO = base_color.rgb;
    float rim = pow(1.0 - clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0), rim_power);
    EMISSION = rim_color * rim * rim_strength; // no ALPHA write: stays opaque + casts shadows
}
```

## Godot 4.8 Dissolve with Glowing Edge (No Specks at `amount = 0.0`)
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
Note: `discard` breaks early-Z on tiled mobile GPUs; prefer `ALPHA_SCISSOR_THRESHOLD` where possible.

## Godot 4.8 Screen-Reading Post Effect
```glsl
shader_type canvas_item;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform float blur : hint_range(0.0, 4.0) = 1.0;

void fragment() {
    vec2 px = SCREEN_PIXEL_SIZE * blur;
    vec4 c = texture(screen_tex, SCREEN_UV);
    c += texture(screen_tex, SCREEN_UV + vec2(px.x, 0.0));
    c += texture(screen_tex, SCREEN_UV - vec2(px.x, 0.0));
    COLOR = c / 3.0;
}
```

## Three.js (Integrated-GPU Friendly)
- `HemisphereLight(skyColor, groundColor, 0.55–0.85)` + `DirectionalLight(keyColor, 1.8–2.6)`
- Soft blob contact shadow decal under moving entities
- `FogExp2` or linear `Fog` starting past active reaction zone (`near >= 25m`, `far <= 95m`)
- Selective bloom: `luminanceThreshold >= 1.15`, `intensity: 0.25–0.45`, ACES filmic tone mapping
