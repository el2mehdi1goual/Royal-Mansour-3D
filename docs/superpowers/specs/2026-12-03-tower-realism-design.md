# Tower realism and the first 30 seconds: design

Date: 2026-12-03 · Scope: `frontend/src/three/exterior/*`, `components/Intro.jsx`, `pages/Explorer.jsx`

## Intent

The homepage opens on the 3D tower, and that first impression is what someone judging the project
remembers. Today the tower reads as "real-time 3D": flat, evenly lit windows, a clean, uniform stone shell,
a flat gradient sky, and a static camera after the curtain opens. The goal is to make the tower look as
close to a real night photograph as real-time rendering allows, and to turn the first 30 seconds
(curtain, reveal, first hover) into a deliberate, cinematic sequence.

## Reference

The user supplied the reference photo (dusk, long exposure, from across the avenue). It overrides
anything below that disagrees with it. What it shows:

- **Facade:** clean, bright cream limestone, floodlit *evenly* top to bottom; **no visible grime**.
  Thin horizontal band at every floor and faint vertical panel joints.
- **Windows:** almost all lit a uniform warm amber (≈ 90 %), a few dim (≈ 8 %), a rare red one (≈ 2 %).
  **No red awnings** (those are daytime); no pink windows.
- **Crown:** three glazed floors in a dark frame, a deep, thin, very wide flat white canopy with a
  **row of downlights along its underside edge**, and a red glow in the rooftop structure.
- **Base:** warm, glowing podium recessed under the tower, palms and a curved low hedge at the corner.
- **Street:** long, continuous **white and red light trails** from car headlights and tail lights on the avenue (long exposure).
- **Sky:** smooth purple → lavender gradient, slightly pinker at the horizon, very faint clouds,
  **no stars**.
- **Neighbours:** white modernist blocks with balconies; they stay as they are (non-goal), but get haze.

## Goals

1. **Windows with depth.** Each window shows a fake room behind the glass that shifts with the camera.
2. **Believable materials.** Clean, evenly floodlit limestone with stone joints, a glass crown that reflects the
   sky, and canopy downlights.
3. **Atmosphere.** The photo's sky (smooth gradient, faint clouds, pink horizon), haze over the city, and
   long-exposure light trails on the avenue.
4. **Cinematic opening.** After the curtain, the camera rises from the entrance along the facade and settles on
   the current framing. Windows light up floor by floor as it climbs.
5. **A finer first interaction.** Floor hover becomes a thin gold band of light instead of a solid gold box.

## Non-goals

- No change to the tower's shape, the floor plans, the room interiors, booking, or the backend.
- No new external assets beyond the textures already in `public/textures` and `public/hdri`.
- The surrounding city gets haze only; its buildings are not remodelled.

## Anti-goals (a failure even if it "works")

- Frame rate visibly dropping on a MacBook (the existing `PerformanceMonitor` must not get stuck at low DPR).
- Hover/click on floors, the floor list, or `/etage/:n` navigation breaking or getting slower to respond.
- The opening blocking the user: any drag, scroll or click must stop the camera move immediately.
- The opening replaying when coming back from a floor view (it would feel like a loading screen).
- The scene becoming darker or the hero text harder to read.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Improve the existing procedural tower: interior-mapping shader, material and atmosphere pass, scripted camera | Stays interactive and in the same code; still recognisably real-time |
| B | Remodel in Blender, import as glTF | Better geometry, but heavy, and every floor/room interaction would need rewiring |
| C | Pre-rendered video for the opening | Most photographic, but not interactive; the switch to live 3D is visible |

The user picked A.

## Design

### 1. Interior-mapped windows (`Tower.jsx`, new `three/exterior/interiorWindow.js`)
- Replace the `emissiveInstanceMaterial` used by the window and loggia glass with a custom
  `ShaderMaterial` (or an `onBeforeCompile` extension) that performs **box interior mapping** in tangent
  space: a virtual room `depth ≈ 3 m` behind each pane with a back wall, side walls, floor and ceiling.
- Per-instance variation from the existing `instanceColor` (kept as the lighting tint) plus a hash of the
  instance id: room wall tone, a ceiling light pool, an optional curtain/sheer covering part of the pane,
  and occasionally a lamp silhouette. Distribution follows the photo: ≈ 90 % warm amber (narrow hue range),
  ≈ 8 % dim, ≈ 2 % red. The red daytime awnings are removed.
- A Fresnel-weighted reflection of the dusk environment on top, so panes seen at a grazing angle turn
  reflective as on a real facade.
- A `uLit` uniform (0..1 per level, see §4) multiplies the interior light so floors can switch on.

### 2. Stone, floodlight and crown (`Tower.jsx`)
- Extend the stone `meshStandardMaterial` via `onBeforeCompile`:
  - an **even warm-white floodlight wash** over the whole shaft (emissive lift), so the facade reads bright
    cream against the purple sky as in the photo, with only a slight extra warmth at the podium;
  - faint **vertical panel joints** (every ≈ 1.4 m) and a crisp floor band, from a procedural line pattern;
  - very slight per-level tone variation (±2 %); **no grime**.
- Crown glass (`GlassLevel`): switch to `meshPhysicalMaterial` with real reflection of the dusk HDRI and a
  subtle interior visible through it; raise the ceiling glow slightly so the crown reads as the "lantern"
  of the building.
- Canopy (`Crown`): a row of small bright downlights along the underside edge (instanced emissive discs,
  picked up by bloom), plus the red rooftop glow kept.

### 2b. Light trails (`City.jsx` `Traffic`)
- Turn the short dashes into long-exposure streaks: each car becomes a long thin ribbon (≈ 30–40 m) with
  a brightness gradient along its length, white on one carriageway and red on the other, as in the photo.

### 3. Atmosphere (`ExteriorScene.jsx`)
- `SkyDome` shader: keep the purple → lavender gradient, add a pinker horizon band and very faint, soft
  cloud wisps (low-contrast fbm). No stars.
- **Haze over the city:** fog that is thicker near the ground and thins with height (a shader chunk on
  the fog), so streets and low buildings recede while the tower stands out. The palette stays the same
  purple/lavender dusk.

### 4. Opening sequence (`ExteriorScene.jsx` `Rig`, `Explorer.jsx`, `Intro.jsx`)
- Only on the first visit to `/` in a session (`sessionStorage` flag), never on return from `/etage/:n`, and
  skipped entirely under `prefers-reduced-motion`.
- Timeline (t = 0 at page load):
  - 0–2.6 s: existing curtain and RM logo, unchanged.
  - 2.6 s: the camera starts low at the entrance (just in front of the reflecting pool), looking up the facade.
  - 2.6–9 s: a single eased crane move: rise and pull back to `VIEWS.photo`. As the camera climbs, the
    per-level `uLit` ramps from dark to lit, floor by floor, slightly ahead of the camera.
  - About 8 s: the hero copy fades in (delayed until the move ends instead of at t = 0).
- Any pointer down, wheel or touch on the canvas cancels the move: the camera stays where it is, all floors
  switch to fully lit, and the hero copy shows immediately.

### 5. Hover highlight (`Tower.jsx` `Highlight`)
- Replace the solid translucent gold box with a thin emissive gold band at the floor slab line plus a soft
  outward glow, and a gentle fade-in (about 150 ms). Public floors keep a cooler, dimmer variant.

## Verification

- Side-by-side of the hero frame (`VIEWS.photo`, the photo's framing) with the reference photo: facade
  brightness, window colour and share lit, crown, light trails and sky must visibly match.

- Before/after screenshots from the same camera (`?cam=` debug parameter already exists) for the hero
  frame and a close-up of the facade.
- Record the opening sequence (a frame strip at 1 s intervals) to check timing and the floor-by-floor lighting.
- Check that hover, click, the floor list and `/etage/12` still work, and that `npm test` passes.
- Watch `PerformanceMonitor`: DPR must stay at 1.5 on this Mac in the hero view.

## Calls I made (correct any)

- Opening length ≈ 6.5 s of camera movement after the curtain, for about 9 s total before the page is calm.
- The windows-lighting-up effect is tied to the camera rise rather than being a separate step.
- No sound.
- The city only gets haze, not remodelling, to keep the work and performance risk bounded.

## Left to the builder

Shader details (noise functions, exact colours, interior depth), easing curve, exact camera start
position, and how per-level `uLit` is passed (uniform per `StoneLevel` material vs. a shared array).
