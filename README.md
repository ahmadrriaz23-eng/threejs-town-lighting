# Three.js Town Lighting

A blue-hour hill town in Three.js — **720 procedural houses, a stone tower,
cobble streets, sea and layered ridges** — built raw from code with
**zero downloaded assets**. Every texture is drawn on a `<canvas>` at runtime.

![Town at blue hour](assets/town-still-v2.png)

## What it proves

Geometry is cheap; **lighting is the look**. The same boxes read flat at noon
and cinematic at blue hour because of:

- Blue/orange complementary contrast (deep blue sky vs warm emissive windows)
- Fog matched to the sky mid-tone for depth layers
- Bloom with a high threshold, so only windows and lamps glow
- ACES tone mapping so emissive windows roll off instead of clipping to white
- Procedural canvas textures with matching bump maps, so walls/roofs are not flat colour

Copy the rig below into your own scene — that is the point of this repo.

## Quick start

No build step needed. Serve the folder and open it:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Three.js 0.187 loads from CDN via import map.

With Vite:

```bash
npm install
npm run dev
```

Optional headless still render (1080×1920 PNG to `out/`):

```bash
npm install
npm run render
```

## Lighting rig (blue hour) — copy these values

| Element | Setting | Why |
|---|---|---|
| Sky | Shader gradient sphere: deep blue top → purple mid → narrow orange horizon band | Blue/orange complementary contrast |
| HemisphereLight | sky `0x8d9fe0`, ground `0x453228`, 1.05 | Blue ambient bounce, warm ground bounce — never flat grey ambient |
| DirectionalLight (sunset key) | `0xff8a4a`, 1.45, low angle, castShadow, 2048 map | Warm rim on roofs, long shadows |
| DirectionalLight (moon fill) | `0x8fb0ff`, 0.55, high opposite side, no shadow | Cool fill so shadow side reads blue, not black |
| AmbientLight | `0x33406e`, 0.5 | Lift blacks toward blue |
| PointLight (practical) | `0xffb45e`, offset from subject | Local warm pool. Keep it OFF the surface or it hotspots |
| Emissive windows | `0xffb84e` / `0xffd98a`, intensity 1.5–2.6, ~74% lit, 5 warmth levels, some dark + curtains | The hero effect |
| Fog | `FogExp2 0x35406e`, density 0.0040 | Depth layers; distant town fades blue. Match fog colour to sky mid-tone |
| Tone mapping | ACESFilmic, exposure 1.05 | Film rolloff, stops emissive clipping |
| Bloom | UnrealBloomPass strength 0.38, radius 0.65, threshold 0.88 | Glow only on windows/lamps. High threshold is the key |
| Shadows | PCFSoft, bias -0.0006, plus fake AO disc under every house | Grounding without an SSAO pass |

Rules learned by iterating:

1. A PointLight sitting on the tower shaft = blown hotspot. Offset it toward camera.
2. Bloom strength > 0.5 washes the whole town. 0.38 + threshold 0.88 = windows only.
3. The horizon orange band must be **narrow**, or the sky turns pastel pink.
4. Fog colour must equal the sky mid colour, or distant ridges silhouette as flat wedges.
   Ridge silhouettes use `fog: false` with explicit aerial-perspective colours
   (palest far → darkest near) — fog on them merges them into one band.

## Procedural textures (canvas, no downloads)

All textures are drawn on `<canvas>` at runtime: `CanvasTexture`,
`RepeatWrapping`, sRGB for colour maps, `NoColorSpace` for bump maps, anisotropy 4.

| Texture | Recipe | Material settings |
|---|---|---|
| Roof tiles | 8×8 rounded-rect tiles, per-tile hue jitter, dark shadow line under each row, light streak on left edge | map + bumpMap (same layout, greyscale), roughness 0.85 |
| Plaster walls | Base colour + 2600 noise specks + soft stain ellipses (alpha ≤ 0.045 — stronger reads as spots) | roughness 0.92, light bump, 7 shared base tints |
| Stone blocks | Offset brick rows, per-block value jitter, speckle | map repeat 3×5 + bumpMap, roughness 0.95 |
| Cobble streets | Ribbon geometry draped on the hill height function; houses are rejected near streets so roads stay clear | Slight emissive lift or cobble reads black at blue hour |
| Ground | Dark blue-green base + noise + pale patches | roughness 1 |
| Clouds / mist / smoke | Radial-gradient blobs on transparent canvas, sprite planes | `depthWrite: false`; mist opacity 0.05–0.13 (higher reads as white smoke columns) |

General rules:

- Every colour map gets a matching greyscale bump map drawn with the same layout.
- Roughness 0.85–1.0 for matte town materials; metalness only on finial/sea.
- Per-instance colour jitter (tile/block/window) kills the CG-flat look cheaply.
- Share materials/geometries across instances (720 houses, a handful of materials).
- Seeded RNG, so every render is reproducible.

## Scene contents

- 720 houses: box + prism gable roof, 5 roof tints, chimneys (62%), dormers (34%),
  shutters, balconies with railings/awnings, flower boxes, fake AO grounding discs
- Tower: tapered stone cylinder, balcony ring + railing, cornice, buttresses,
  conical slate roof, spiral lit windows, flag
- Winding main street + ring streets + diagonal alley, lamps along the main street
- Sea with glint strips, 3 layered ridge silhouettes, mist, chimney smoke, distant birds
- Foreground houses cropping the frame corners; camera 42° FOV, tower upper-third

![Contact sheet](assets/town-contact.jpg)

## Rendering video / Colab note

A still renders fine anywhere. For frame sequences at 1080×1920, a CPU-only
machine with software WebGL (SwiftShader/llvmpipe) is slow — seconds per frame.
Use a real GPU: locally, or a Colab T4 runtime with headless Chrome using ANGLE
EGL flags. Verify the WebGL renderer string does **not** say SwiftShader/llvmpipe
before trusting render times.

## Honest gaps

- Ridge silhouettes are smooth/pale vs textured hills; the sea is a dark band
  with glints, not a reflective surface.
- Streets read as cobble paths but lack curbs/steps/walls along edges.
- Roof texture flattens at distance (bump only, no normal map).
- No true SSAO — contact darkening between adjacent walls is missing;
  fake AO is per-house only.
- Balcony/awning detail only reads on near houses; mid-town is roof-dominated.

## License

MIT — see [LICENSE](LICENSE). Use the rig, textures and scene in your own videos/projects.
