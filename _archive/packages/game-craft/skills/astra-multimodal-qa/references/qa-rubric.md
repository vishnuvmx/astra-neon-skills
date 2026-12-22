# Multimodal QA & 10-Category AAA Visual Scorecard

Score each category `0–3` (adapt names to genre equivalents; do not invent unrelated props):

| Category | 1 (Prototype) | 2 (Premium Bar) | 3 (Showcase) |
|---|---|---|---|
| **Hero** | Primitive + glow | Authored silhouette & clear material roles | Memorable layered form + expressive motion |
| **Obstacles / Enemies** | Hard to distinguish roles | Role-specific forms, telegraphs, material cues | Expressive geometry with clear anticipation |
| **Rewards / Interactables** | Generic or absent feedback | Authored forms, clear states & UI cues | Instant value/purpose clarity in motion |
| **World / Environment** | Sparse repeated blocks | Layered prop kit (FG/MG/BG) + scale cues | Dense authored world aiding readability |
| **Materials / Textures** | Flat color / raw roughness | Shared material kit, decals, trim, wear | Cohesive PBR language within budget |
| **Lighting / Render** | Fog & bloom used as style | AgX/ACES tonemap, key/fill/rim, grounded contact | Cinematic yet readable, disciplined post |
| **VFX / Motion** | Generic blobs / spinning rings | Event-driven silhouettes synced to gameplay | 5-beat timing, distinct 3D topologies, depth-softened contact |
| **UI / HUD** | Generic stat-card boxes | Max 3 clusters, `16px+` margins, tabular digits, desktop + `390x844` | Cohesive hierarchy & polished transitions |
| **Composition / Framing** | Cluttered or empty | Clear sightlines to next 2–3 hazards; zero seam/clipping defects | Strong figure-ground separation at cruise speed |
| **Performance Evidence** | "Seems fine" | Headless soak, shader compile, draw-call/budget notes | Before/after p95 ms metrics & documented tradeoffs |

## Thresholds & Automatic Failures
- **Premium:** every category `>= 2`, average `>= 2.3`. **Showcase:** none `< 2`, `>= 6` at `3`, average `>= 2.7`.
- **Automatic fail (never claim premium):** primitive hero + glow; generic rectangular stat-card HUD; fog/bloom substituting for geometry; UI overlapping play path or clipping at `390x844`; no active-play capture; no unpaused motion evidence for animated/VFX work.
