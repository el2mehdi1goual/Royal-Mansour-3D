# Tower Realism & Opening Sequence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the procedural 3D tower look like a night photograph and turn the first ~9 s of the homepage into a cinematic crane shot.

**Architecture:** All changes stay in the existing React Three Fiber scene. Pure, testable logic (opening timeline, gating, window variants) lives in small modules with vitest tests; shader work extends three.js materials via `onBeforeCompile` / custom shaders and is verified by screenshots from fixed cameras.

**Tech Stack:** React 18, three 0.170, @react-three/fiber 8, drei 9 (`CameraControls`), postprocessing, vitest 2.

**Spec:** `docs/superpowers/specs/2026-12-03-tower-realism-design.md`

## Global Constraints

- No change to tower geometry/footprint (`TOWER`, `LEVELS`, `towerPolygon`), floor plans, rooms, booking, backend.
- No new asset files; only `public/textures/*` and `public/hdri/*` already present.
- Palette stays purple/lavender dusk + warm gold; hero text must stay at least as legible as today.
- Opening: curtain unchanged 0–2.6 s; camera move 2.6 s → 9.1 s (6.5 s); hero copy appears at ≈ 8 s.
- Opening plays only on first `/` visit per session (`sessionStorage` key `rm-opening-seen`), never on return from `/etage/:n`, never under `prefers-reduced-motion: reduce`.
- Any `pointerdown`, `wheel` or `touchstart` on the canvas cancels the opening immediately (all floors lit, copy shown).
- Performance: in the hero view on this Mac, `PerformanceMonitor` must keep DPR at 1.5.
- Reference photo (scratchpad `reference.png`) overrides: window distribution ≈ 90 % warm amber / ≈ 8 % dim / ≈ 2 % red; no awnings; clean floodlit stone (no grime); no stars.
- Work on branch `tower-realism`; commit after each task.

## Review Focus

1. User clicks a floor in the floor list *during* the opening → opening cancels and the floor view flies normally (Task 4 test: `cancel during flight leaves allLit`; manual check in Task 6).
2. User navigates `/` → `/etage/12` → back to `/` → opening must not replay (Task 1 test `shouldPlayOpening` with `seen=true`).
3. Direct load of `/etage/12` → no opening, floor windows fully lit (Task 1 test: `path !== '/'`).
4. Tab hidden/backgrounded mid-opening (rAF paused) → on return, timeline must not jump into a broken state; `t` clamps to the end (Task 1 test `openingPose(t>end)` equals final view).
5. Narrow/portrait viewport → final pose must be the same narrow-adjusted framing the Rig already computes (Task 4 uses Rig's existing `k`/fov logic for the end pose).

---

### Task 1: Opening timeline module (pure logic)

**Files:**
- Create: `frontend/src/three/exterior/opening.js`
- Test: `frontend/src/three/exterior/opening.test.js`

**Interfaces:**
- Produces:
  - `OPENING = { start: 2.6, duration: 6.5, copyAt: 8.0 }`
  - `shouldPlayOpening({ path: string, seen: boolean, reducedMotion: boolean }) => boolean`
  - `easeInOutCubic(x: number) => number`
  - `openingProgress(t: number) => number` — 0 before `start`, 1 after `start+duration`, eased in between.
  - `openingPose(p: number, start: {pos:number[3],target:number[3]}, end: same) => {pos, target}` — interpolates; position follows a crane path (y rises faster than z pulls back: use `ease(p)` for z/x and `sqrt(ease(p))`-shaped curve for y so the camera climbs early).
  - `levelLit(levelIndex: number, levelCount: number, p: number) => number` — 0..1; level i lights when `p` passes `i/levelCount - 0.08` (lead ahead of camera), ramping over 0.06.

- [ ] **Step 1: Write failing tests** in `opening.test.js`:
  - `shouldPlayOpening({path:'/',seen:false,reducedMotion:false})` → `true`; `seen:true` → `false`; `reducedMotion:true` → `false`; `path:'/etage/12'` → `false`.
  - `openingProgress(0) === 0`, `openingProgress(2.6) === 0`, `openingProgress(9.1) === 1`, `openingProgress(60) === 1`, and strictly increasing at 4, 6, 8.
  - `openingPose(0, S, E)` deep-equals `S`; `openingPose(1, S, E)` deep-equals `E` (toBeCloseTo per component).
  - At `p=0.3`, pose y fraction `(y-S.y)/(E.y-S.y)` is greater than z fraction → climbs early.
  - `levelLit(0,24,0.05) > 0`, `levelLit(23,24,0.5) === 0`, `levelLit(i,24,1) === 1` for all i, and non-decreasing in p.
- [ ] **Step 2: Run** `cd frontend && npx vitest run src/three/exterior/opening.test.js` → FAIL (module not found).
- [ ] **Step 3: Implement** `opening.js` with the signatures above.
- [ ] **Step 4: Run** same command → PASS; `npm test` → all pass.
- [ ] **Step 5: Commit** `feat(tower): opening sequence timeline`.

### Task 2: Interior-mapped windows

**Files:**
- Create: `frontend/src/three/exterior/interiorWindow.js`
- Test: `frontend/src/three/exterior/interiorWindow.test.js`
- Modify: `frontend/src/three/exterior/Tower.jsx` (`windowColor`, `StoneLevel` glassMat)

**Interfaces:**
- Produces:
  - `windowVariant(r: () => number) => { kind: 'off'|'red'|'warm', tint: THREE.Color, curtain: number /*0..1 coverage*/, lamp: boolean }` — replaces `windowColor`; same RNG consumption order is not required.
  - `createInteriorWindowMaterial() => THREE.MeshStandardMaterial` with `material.userData.uniforms.uLit` (`{ value: 1 }`). Per-instance data: `instanceColor` = tint (black for off); curtain coverage and lamp flag passed via an `InstancedBufferAttribute` named `aRoom` (vec2: `curtain`, `lamp`), set by the caller.
- [ ] **Step 1: Failing test** — over 5000 draws from `rng(42)` (import from `../pbr`): off share within 0.06–0.10, red within 0.01–0.03, warm ≥ 0.87; `curtain` always in [0,1]; off windows have `tint.r+g+b === 0`.
- [ ] **Step 2: Run** `npx vitest run src/three/exterior/interiorWindow.test.js` → FAIL.
- [ ] **Step 3: Implement** `windowVariant`; implement `createInteriorWindowMaterial` via `onBeforeCompile`: in the vertex shader pass tangent-space view direction and plane UV; in the fragment shader ray-march a unit box (depth 3 m relative to pane width 1.4 m) — standard "interior mapping" (intersect ray with back/side/floor/ceiling planes, shade by face: ceiling brightest with a radial light pool, back wall mid, floor darkest), multiply by `vColor * uLit`, overlay curtain as a soft vertical band covering `curtain` fraction of the pane from both sides, add a small bright blob for `lamp`. The interior colour goes into `totalEmissiveRadiance`; base is `MeshStandardMaterial({ color: '#05070a', metalness: 0.0, roughness: 0.05, envMapIntensity: 1.4 })` so the standard env specular supplies the Fresnel reflection at grazing angles.
- [ ] **Step 4: Wire into `Tower.jsx`:** `StoneLevel` uses `createInteriorWindowMaterial()` for both `glassRef` and `logGlassRef`; fill `aRoom` attribute in the existing `useLayoutEffect`; expose the material via a `litRef` prop callback `onMaterials(level.n, [mat1, mat2])` for Task 4. Delete `windowColor` and the red `awnings` instanced mesh.
- [ ] **Step 5: Verify** — `npx vitest run` passes; screenshot `http://localhost:5173/?cam=40,25,40,8,20,-14` (facade close-up) before/after into the scratchpad; windows show visible room depth that shifts between two camera positions; no console errors.
- [ ] **Step 6: Commit** `feat(tower): interior-mapped windows`.

### Task 3: Stone weathering, uplight, crown glass, atmosphere

**Files:**
- Create: `frontend/src/three/exterior/stoneMaterial.js`
- Modify: `frontend/src/three/exterior/Tower.jsx` (`StoneLevel` wall material, `GlassLevel` glass), `frontend/src/three/exterior/ExteriorScene.jsx` (`SkyDome`, fog)

**Interfaces:**
- Produces: `patchStone(material: THREE.MeshStandardMaterial, { towerHeight: number }) => material` — adds world-position varying; fragment: even floodlight emissive `#fff1dc × 0.22` over the whole height plus `+0.06` warmth below 8 m; vertical panel joints every 1.4 m along the wall (darken 6 %, 3 cm wide, anti-aliased with `fwidth`); per-level tone ±2 % from `floor(y/levelH)` hash. No grime.
- [ ] **Step 1: Stone** — use `patchStone` on the `StoneLevel` wall material (memoised once per level, `customProgramCacheKey` set so all levels share one program).
- [ ] **Step 2: Crown** — `GlassLevel` glass → `meshPhysicalMaterial` (`transmission` off, `metalness 0.2`, `roughness 0.03`, `envMapIntensity 2`, `opacity 0.5`); ceiling glow ×1.25. `Crown`: instanced emissive discs (r 0.12, colour `Color(3, 2.4, 1.6)`, `toneMapped={false}`) every 2.2 m along `offsetPolygon(roofPoly, -0.6)` at `top + 0.23`, facing down.
- [ ] **Step 2b: Light trails** — `City.jsx` `Traffic`: scale each instance to length 34 m (`_o.scale.set(0.12, 0.08, 34)`), use a custom `ShaderMaterial` (or `onBeforeCompile`) fading brightness along local z from 1 at the head to 0 at the tail; keep white/red per carriageway; `PER` 26 → 14 so streaks don't merge into a solid line.
- [ ] **Step 3: Sky** — extend `SkyDome` fragment shader: pinker horizon band (`#d9a7c9` at `h<0.06`), very faint low-contrast cloud wisps (fbm, amplitude ≤ 0.06, `h` in 0.05–0.3). No stars.
- [ ] **Step 4: Haze** — replace `<fog>` with a `FogExp2`-like height fog via `THREE.ShaderChunk.fog_fragment` override scoped to this scene (restore on unmount): density × `exp(-max(worldY,0)/40)`. Keep colour `#8a76ad`.
- [ ] **Step 5: Verify** — hero screenshot at `/` (wait for opening to finish or use `?cam=` with VIEWS.photo values) vs. the baseline `home.png`; side-by-side with `reference.png`: facade bright cream and even, joints visible up close, sky smooth with faint wisps, trails read as long streaks, streets recede, tower top still readable; text legibility unchanged; DPR stays 1.5 (log `PerformanceMonitor` onDecline in dev console — must not fire within 20 s).
- [ ] **Step 6: Commit** `feat(tower): weathered stone, crown glass, dusk atmosphere`.

### Task 4: Opening camera + floor-by-floor lighting

**Files:**
- Modify: `frontend/src/three/exterior/ExteriorScene.jsx` (`Rig`, new `OpeningDirector`), `frontend/src/pages/Explorer.jsx` (hero copy delay, pass `opening` state), `frontend/src/three/exterior/Tower.jsx` (collect materials)

**Interfaces:**
- Consumes: Task 1 (`OPENING`, `shouldPlayOpening`, `openingProgress`, `openingPose`, `levelLit`); Task 2 (`onMaterials(n, mats)`, `userData.uniforms.uLit`).
- Produces: `ExteriorScene` prop `onOpeningDone: () => void`; `Explorer` state `openingDone: boolean`.
- [ ] **Step 1: Gate** — in `Explorer`, compute once on mount: `play = shouldPlayOpening({ path: location.pathname, seen: sessionStorage.getItem('rm-opening-seen') === '1', reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches })`; set the key immediately when `play` is true. Pass `opening={play}` to `ExteriorScene`; hero copy renders when `!play || openingDone`.
- [ ] **Step 2: Director** — `OpeningDirector` inside the Canvas: uses `useFrame` with its own clock (`performance.now()` since page load via `performance.timeOrigin`-relative time), computes `p = openingProgress(t)`, calls `controls.setLookAt(...pose, false)` each frame, sets each level's `uLit = levelLit(i, 24, p)`; start pose = `[P.x+4, 3, P.z+30]` looking at `[P.x, 40, P.z]`; end pose = the Rig's computed photo pose (including narrow `k`). When `p===1` → set all `uLit=1`, call `onOpeningDone`, stop.
- [ ] **Step 3: Cancel** — `pointerdown`/`wheel`/`touchstart` on `gl.domElement` (passive) → set all `uLit=1`, call `onOpeningDone`, stop driving the camera (leave it where it is). The Rig must not override the camera on first mount while the opening runs (skip its initial `setLookAt` when `opening` is true; subsequent `selected` changes behave as today).
- [ ] **Step 4: Verify** — frame strip: Playwright screenshots of `/` at t = 1,2,…,10 s in a fresh context → camera starts low at entrance after curtain, climbs, windows light bottom→top ahead of camera, ends on today's framing, copy appears ≈8 s. Second load in the same context → no opening. `/etage/12` direct → no opening, lit. Click floor 12 in the list at t=5 s → floor view flies, all lit. Emulate `reducedMotion: 'reduce'` → no opening. `npm test` passes.
- [ ] **Step 5: Commit** `feat(home): cinematic opening crane shot`.

### Task 5: Hover band highlight

**Files:**
- Modify: `frontend/src/three/exterior/Tower.jsx` (`Highlight`)

- [ ] **Step 1: Implement** — replace the extruded translucent box with: (a) a thin band `wallGeometry(offsetPolygon(POLY, 0.12), y, y + 0.18, 3)` with `meshBasicMaterial` colour `Color(3, 2.2, 1.0)` `toneMapped={false}` (bloom picks it up), and (b) a faint halo `wallGeometry(offsetPolygon(POLY, 0.5), y, y + h, 3)` with additive gold at opacity 0.12. Fade both in over 150 ms with `useFrame` lerp on opacity. Public floors: band `Color(1.2, 1.3, 1.6)`, halo opacity 0.06.
- [ ] **Step 2: Verify** — hover floor 12 and floor 3 via Playwright (`page.hover` over the floor-list button) and screenshot: thin glowing band + soft halo, no solid box; click still opens `/etage/12`.
- [ ] **Step 3: Commit** `feat(tower): light-band floor hover`.

### Task 6: Final verification

- [ ] **Step 1:** `npm test` → all pass; `npm run build` → succeeds.
- [ ] **Step 2:** Re-run the Review Focus checks 1–5 in Playwright; capture before/after hero, facade close-up, opening strip into the scratchpad and show them to the user.
- [ ] **Step 3:** Confirm `/etage/12`, `/chambre/1205`, `/reservation` render as before (screenshots match the baselines aside from the exterior scene improvements).
