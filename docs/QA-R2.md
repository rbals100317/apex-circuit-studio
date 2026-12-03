# R2 graphics and modelling — 2026-12-03

R2 refines the existing R1 meshes and materials. It is an artistic racing game, not manufacturer CAD or a photogrammetry conversion.

## Changes

- Sixteen closed cars use independently shaped roof crowns, longitudinal taper, compound windshield/rear glass and curved side glass. A/C pillars, mirror pods and flush window surrounds follow those surfaces. Roof winding is explicitly outward.
- Bonnet and rear-deck edges share the exact analytic fender boundary at every LOD. Window beds and door shoulders close unintended seams; bonnet winding is corrected. Recessed lamp shoulders, swept solid wing straps, and car-specific side vents follow the photo review.
- Body flanks now have controlled concavity and different shoulder creases for angular and flowing body designs. Hood and deck stations use the same monotonic interpolation as the fenders, reducing edge mismatch.
- Smoked glazing, a deterministic woven carbon map and dominant-plane UVs replace overly pale glazing and stretched side-panel mapping. Carbon is available without the browser canvas API and survives offline mesh export.
- Twenty cars retain spoke geometry at intermediate and distant LOD. Bonnet catches, panel seams, lens covers and tow detail are part of the detachable assemblies.
- Asphalt uses independent linear height and roughness textures, plus aggregate albedo variation. Roadside grass and rubber marbles use two bounded instanced draw batches. Singapore omits roadside grass; desert uses sparse dry vegetation. Performance uses 2,200 grass clumps / 900 marbles at most (600 grass in desert), compared with 7,000 / 2,600 at higher quality.
- All 20 static previews rebuilt from exported game meshes. The exporter now includes UV coordinates and procedural carbon maps. Static custom-car images still show the default setup.

- Five separately decoded recording families replace the common engine loop, with generic fallback if a new bank fails. Eleven added mono WAVs total about 1.1 MB. Actual R8 backfire transient is shared by all combustion sound profiles with pitch/envelope differences. Source credits and modified-asset checksums are included.
- Simulation-timed exhaust bursts drive sound and two pooled additive flame batches (48 outlets Performance / 96 other modes). Anchors share the physical outlet definitions and follow car/part transforms. EV, reverse, pit service, finished/retired, detached exhaust and far-camera effects are excluded. No flame lights, per-frame geometry or texture allocations.

## Validation

- `npm run check`: all 100 runtime modules, relative imports and HTML assets pass.
- `npm test`: all 10 test files pass, including new roof orientation, glazing, LOD spokes, linear texture color space and instance allocation checks.
- New checks cover 30/60/120 Hz exhaust event timing, pause, retirement, electric exclusion, transformed side outlets, one sound per event, stale-event rejection, PCM format, levels, checksums, decode/fetch counts and fallback. WebAudio is exercised with an API fixture; actual browser listening and GPU flame rendering are not verified in this environment.
- Existing checks: all 20 car geometries distinct and finite; cockpit camera rays; damage/repair normals; custom garage and renderer lifecycle; 40 cars completing two-lap Monza, Singapore and Silverstone CPU simulations.
- High LOD remains below 180,000 triangles for every car; far LOD remains below 22,000. The largest high mesh is about 159,008 triangles. These are geometry budgets, not FPS measurements.
- Earlier browser inspection confirmed R2 lobby module loading and explicit fallback. Final refresh failed with an infrastructure focus-emulation timeout, so the final browser session could not be rechecked. This cloud browser reports `GL_RENDERER = Disabled`, so actual WebGL shaders, driving visuals and frame rate could not be verified. Offline Blender renders verify geometry, not the Three.js lighting pipeline.

Original historical test limitations remain documented in QA-R1.md. No driving-physics or balance changes are included in R2.

## Design reference pages

- McLaren customer racing: https://www.mclaren.com/cars/uk_en/customer-racing
- Ford Mustang GT3: https://www.ford.com/performance/mustang-gt3/
- Audi R8 LMS GT3: https://www.audi.com/en/audi-r8-lms-gt3-2021-14104

References inform the class-specific treatment; no manufacturer model or photograph is redistributed.
