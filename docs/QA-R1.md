# R1 validation · 2026-12-03

## Passed

`npm run check`: 95 JavaScript modules pass Node syntax validation; all local module imports and HTML file references resolve. No remote scripts, build-time packages, service keys or CDN runtime dependency are required.

`npm test`: 7 suites passed.

- 20 distinct car models, 16 closed-body shape identities, LOD geometry limits, complete component hierarchy, wheelbase and custom engine configuration.
- New body station interpolation, outward surface normals, loft and aerofoil kernels, finite terrain coordinates, fixed instanced foliage allocation.
- Cockpit ray checks and chase/cockpit/top camera transitions for all car types.
- Damage deformation and repaired normal restoration.
- Post-processing target lifecycle, shadow/reflection quality guards and bounded weather particle pools (CPU API fixtures).
- Custom builds, three local save slots, tyre wear, handling and record bucket separation.
- Full race simulation: Monza, Singapore and Silverstone, 40 cars, two laps, damage and AI mistakes enabled. All 40 completed each run with 0 retirements, 0 impacts, 0 spins and 0 airborne incidents for seed 48121. Additional wet Yas Marina and high-speed Nordschleife tests completed with 8 cars each.

Browser checks: launch lobby loads; car selection updates the existing garage and stored preferences; selecting Spa updates the selected circuit and 7.004 km label; garage opens and closes with all 20 per-car static previews; creating an empty circuit reports 0 points without an exception, and reselecting Spa restores a valid circuit; editor and home navigation work. Graphics-disabled fallback is explicit and does not pretend to render real-time driving.

## Verification limits

The available browser has WebGL disabled (`GL_RENDERER = Disabled`). Actual WebGL shader compilation, rendered gameplay, in-browser frame rate, live wheel motion and visual effects could not be verified there. Do not interpret CPU simulation throughput or the offline renders as a real PC FPS benchmark.

Vehicle static previews are Blender CPU renders of the exact exported game meshes. These validate mesh shape only; Blender's lighting is not identical to the real-time Three.js renderer. The custom-car static fallback shows the default configuration, not live custom paint or tuning.

## Historical tests

The original v46 worktree was checked separately. These three pre-existing tests fail on unmodified v46 as well as the renewal:

- `tests/simulation.mjs`: legacy expectation that all mixed-class AI finish the Alpine example in its original scenario.
- `tests/conditions-controls.mjs`: legacy control/tyre assertion (`0 !== 3`).
- `tests/real-circuits-laps.mjs`: attempts to call the removed manual control mode (`ai.control` is null).

They are retained for historical context. The R1 release command runs the current model, renderer and driving regression suites above. No claim is made that every historical test passes.
