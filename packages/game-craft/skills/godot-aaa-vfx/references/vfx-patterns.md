# Godot 4.8+ AAA VFX Patterns

## 1. NaN-Safe Depth-Softened Shield / Energy Rim (`.gdshader`)
```glsl
shader_type spatial;
render_mode blend_add, depth_draw_never, cull_disabled, unshaded;

uniform sampler2D depth_tex : hint_depth_texture, filter_linear_mipmap;
uniform vec3 core_color : source_color = vec3(0.25, 0.75, 1.0);
uniform vec3 rim_color : source_color = vec3(0.85, 0.96, 1.0);
uniform float fresnel_power : hint_range(0.5, 8.0) = 3.0;
uniform float contact_distance : hint_range(0.05, 3.0) = 0.6;
uniform float emission_boost : hint_range(0.5, 4.0) = 1.6;

void fragment() {
    float raw_depth = texture(depth_tex, SCREEN_UV).r;
    vec4 upos = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, raw_depth, 1.0);
    float scene_z = -(upos.z / max(abs(upos.w), 0.0001));
    float frag_z = -VERTEX.z;
    float diff = max(0.0, scene_z - frag_z);

    float contact = 1.0 - smoothstep(0.0, contact_distance, diff);
    vec3 n = normalize(NORMAL + vec3(1e-5));
    vec3 v = normalize(VIEW + vec3(1e-5));
    float fresnel = pow(max(0.0001, 1.0 - clamp(dot(n, v), 0.0, 1.0)), fresnel_power);

    float mask = clamp(fresnel * 0.75 + contact * 1.15, 0.0, 1.0);
    ALBEDO = mix(core_color, rim_color, contact) * emission_boost;
    ALPHA = mask;
}
```
Note: `hint_depth_texture` requires Forward+ or Mobile (check renderer fallback for Compatibility).

## 2. 5-Beat Choreography Checklist (`AnimationPlayer` / Timeline)
- **Beat 1 (Anticipation, 80–220ms):** `BoneAttachment3D` socket charge + inward particle suction + rising audio cue.
- **Beat 2 (Telegraph):** Clear ground/lane indicator showing exact hitbox footprint before damage activates.
- **Beat 3 (Hold + Impact Climax):** Brief `50–110ms` implosion dip → 1–3 frame bright punch + hit-stop (`audio-sync-synth`) + shockwave ring/distortion.
- **Beat 4 (Payload):** Active `RibbonTrailMesh` / beam / burst with non-circular 3D silhouette.
- **Beat 5 (Aftermath):** Persistent scorch `Decal` fading out + embers/smoke settling to zero.

## 3. Verification Rule
- Compile all `.gdshader` files headless with `scripts/astra/godot_compile_shaders.gd`.
- A single still frame cannot prove VFX timing: capture a short unpaused motion sequence covering anticipation, impact contact, and aftermath.
