# ART BIBLE — Coastal Road Kamote (Davao City)

## Assumptions & Engine Mapping
- **Engine**: Three.js WebGL2 (`HalfFloatType` 4x MSAA render target + custom GLSL3 `AgX` tone-mapping/sharpening post-pass in `site/js/picture.js`), running at 60+ fps (`<14 ms` frame budget).
- **Honest Equivalents**:
  - *Tone Mapping*: Custom `AgX` matrix + film curve in `picture.js` (no Cycles path tracing, no SSR, no Blender `bpy` modifiers).
  - *Shadows*: Single texel-snapped `2048x2048` `PCFShadowMap` directional sun (`light()` in `world.js`), `normalBias = 0.06`.
  - *GI / Sky*: `HemisphereLight` sky/ground fill + analytical Rayleigh/Mie sky dome + `FogExp2` aerial perspective.
  - *PBR Detail*: Procedural world-space noise (`nn`, `seen`) driving `diffuseColor`, `roughness`, and screen-space derivative `bump(normal, hgt)` in `MeshStandardMaterial` so asphalt/concrete/water stay crisp at 1–2 m without texture download.

## 1. Palette (7 Hex Colors & Roles)
| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Dominant Road** | `#1B1D21` | 4-lane asphalt with aggregate grain & tire-wear roughness variation |
| **Coastal Water** | `#0A384C` | Davao Gulf deep water, sun specular & seawall foam |
| **Joggers' Lane (Red Tile)** | `#9B3228` | Red-painted tiled joggers' lane beside coastal bike lane |
| **Bike Lane (Green)** | `#1E6B38` | Dedicated green coastal bicycle lane |
| **Key Sun / Accent** | `#FFD166` | Golden-hour tropical sunlight, HUD, double yellow centerlines |
| **Enforcer / Warning** | `#84CC16` / `#FF5500` | CCTMO high-vis vests & orange traffic cones |
| **Hero / Boss Dark** | `#121316` | PRRD Kawasaki Vulcan / Harley cruiser & black leather jacket |

## 2. Shape Language & Silhouette
- **Hero Rider (Underbone)**: Slim, agile silhouette (Raider R150 / Sniper 155 proportions: `~1.96 m` length, `1.28 m` wheelbase, `0.78 m` seat height) so **Wheelie**, **Superman ("Dapa")**, and **Standing** poses read cleanly from behind.
- **PRRD Boss (Cruiser)**: Wide, low-slung heavy silhouette (`~0.96 m` wide bars, fat tires, twin chrome pipes, V-twin block, round headlight) contrasting sharply with the slim underbone.
- **Bucana Bridge**: Extradosed bridge landmark (`19.5 m` pylons, fan of 10 stay cables, 6-span viaduct) framing the coastal horizon.

## 3. Value Structure
- **Darkest**: Under-chassis shadows, asphalt tire tracks, PRRD leather & cruiser (`0.05–0.12` linear).
- **Midtones**: Concrete seawall/riprap (`0.35–0.46`), red joggers' lane, green bike lane, palm foliage.
- **Brightest**: Sun disc, Davao Gulf specular highlights, white dashed lane markings, headlights/taillights.

## 4. Lighting & Mood Grade
- **Direction**: Low golden-hour tropical sun (`(0.58, 0.34, -0.74)` normalized) casting long diagonal shadows across the asphalt toward the inland side, rim-lighting palms and traffic.
- **Mood Grade**: Warm golden-hour highlights (`#FFD29E`), cool sky fill (`#88BFFF`), natural `AgX` saturation (`1.32` in `picture.js`), no blown-out whites, no crushed black shadows.

## 5. Material Roughness & Specular Rules
- **Asphalt**: `roughness` `0.62–0.88` (smoother in tire tracks, rougher aggregate between lanes).
- **Car / Bike Paint & Helmets**: `MeshPhysicalMaterial` or `MeshStandardMaterial` with `clearcoat: 0.85, clearcoatRoughness: 0.12`, `roughness: 0.25–0.35`.
- **Metal / Chrome (Exhausts, V-Twin, Pylons)**: `metalness: 0.90`, `roughness: 0.18–0.28`.
- **Clothing / Skin / Foliage**: `roughness: 0.78–0.92`, `metalness: 0.0`.
- **Davao Gulf Ocean**: `roughness: 0.14`, `metalness: 0.22`, layered multi-wave normal perturbation + shore foam band.
