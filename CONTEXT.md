# Universe Explorer — Project Context

An interactive 3D motion-graphics app that explains and explores the universe, rendered live in the browser. Three.js + Vite, JavaScript only, front-end only.

## How to run

```bash
cd universe-explorer
npm install
npm run dev        # dev server at http://localhost:5173
npm run build      # production build to dist/
npm run preview    # serve the production build
```

## Tech stack

- **Three.js `0.170.0`** (pinned exact) — 3D rendering via `three/addons/*` (EffectComposer, RenderPass, UnrealBloomPass, OutputPass)
- **Vite `^5`** — dev server / bundler
- Plain ES modules + vanilla DOM (no framework)

## Files

| File | Purpose |
|------|---------|
| `index.html` | All overlay markup: panel, info card, tour overlay, intro screen, title/hint. Canvas `<canvas id="app">` |
| `src/style.css` | Dark glassy theme; accent `#7ce7ff`, gold `#ffc76e`; switch toggles, sliders, cards |
| `src/main.js` | Entry: renderer + bloom composer, build scene, controls, wiring, resize, `animate()` loop |
| `src/data.js` | All factual/visual body data: `BODY_DATA`, `PLANET_ORDER`, belt/galaxy constants, `SPECIAL_FOCUS` |
| `src/scene.js` | `buildUniverse(scene)` — builds everything, exposes groups + per-frame `update(dt, speed)` |
| `src/controls.js` | `UniverseControls` — spherical camera: scroll zoom, drag look w/ inertia, pinch, flyTo, follow |
| `src/interaction.js` | Raycast hover (highlight + cursor) and tap-to-focus |
| `src/labels.js` | HTML div labels projected from 3D positions each frame, with distance ranges |
| `src/ui.js` | Config panel wiring, `settings` object, info/tour/intro overlay helpers |
| `src/tour.js` | `Tour` — 11-stop guided journey with flyTo + narration + auto-advance |

## Architecture & how it fits together

- `main.js` creates the renderer/composer, then `buildUniverse(scene)` fills the scene and returns refs:
  - `interactive` (raycastable meshes), `planets` (Map key → `{pivot, mesh, data, angle, moonPivot}`), `anchors` (kuiper/oort/galaxy/cosmic `Object3D` targets), `orbitLines`, and toggleable groups `starfield / galaxyGroup / nebulaGroup / beltGroup / kuiperGroup / oortGroup / cosmicGroup`.
- A `refs` Map in `main.js` maps body/anchor keys → `Object3D`, shared by labels, tour, and focus logic. Planets move inside rotating pivots, so **always use `getWorldPosition()` for any target/tracking** — never `.position` on planet meshes.
- **Controls model**: camera position = `target + spherical(radius, phi, theta)`. Wheel → `targetRadius` (smoothed), drag → phi/theta velocity (decayed). `flyTo()` animates target+radius+angles with ease-in-out; `flyToMesh()` adds follow so the camera tracks a moving body. Any user drag cancels flight/follow.
- **Settings** (`src/ui.js`) is a plain mutable object read every frame in the loop (visibility, bloom strength, star opacity). The panel wires directly into it.
- Bloom: `UnrealBloomPass` (strength from slider, threshold 0.35). Tone mapping `ACESFilmic`. Camera far plane 6000 (starfield shell at 2600, cosmic web at 1300).

## Interactivity (as specced)

- **Scroll wheel** → zoom in/out (clamped 1.5 – 2350)
- **Hold + drag** → look around (inertia), pinch → zoom on touch
- **Click a world** → camera flies there and follows it as it orbits
- **Hover** → body glows + info card (name, type, description, facts)
- Labels are shown/hidden by camera-distance ranges per body

## Key gotchas / decisions

- All distances are compressed; real scale is noted in descriptions. Keep this in mind when editing `data.js`.
- Pinned `three@0.170.0` exact — some later 0.x releases may break addon imports; update deliberately.
- `texture: { bands: [...] }` in data generates horizontal-band textures for gas giants; `{ earth: true }` generates a stylized earth. `makeRing()` overrides RingGeometry UVs so a radial band texture maps correctly (saturn).
- Particles: additive blending, `depthWrite: false`, `sizeAttenuation: false` for the distant starfield (constant pixel size), `true` for belts/galaxy/cosmic.
- Hover highlight bumps `material.emissiveIntensity` (planets) or scales the sun; base intensity stored in `userData.baseEmissiveIntensity`.
- Headless Chrome smoke test command (dev server must be running on 5173):
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=9000 --dump-dom http://localhost:5173/`

## Known limitations / natural next steps

- No keyboard controls (could add arrow keys / WASD pan, space to pause, `F` to follow).
- No audio (subtle ambient/space soundscape is an easy add).
- No comet / shooting stars / supernova events — small scripted "events" would add drama.
- Mobile pinch works but there's no UI hint for it; hint text only mentions scroll/drag.
- Per-body focus distances are auto-derived (`radius*7+2`); may want per-body tuned values.
- The Oort cloud and cosmic web are large point shells — could add fade-in/out with camera distance for polish.
- No unit tests; logic is in `controls.js`/`tour.js` if you want to add some.
- `npm audit` reports 2 vulnerabilities in the pinned Vite 5 tree; upgrading Vite to ^6/^7 is a low-risk chore.
