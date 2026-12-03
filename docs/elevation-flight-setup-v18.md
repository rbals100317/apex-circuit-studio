# v18 — elevation, selectable setup, airborne cars

- Three map-derived circuits now have periodic landmark-based elevation curves: Yas ~10.7 m, Monza ~12.8 m, Nordschleife ~300 m (320–620 m). These are reference-informed artistic approximations, not surveyed profiles. `CIRCUITS.md` records sources and limitations. The builder re-normalizes horizontal geometry to preserve the official 3D lap distances within 0.01 m. The editor accepts 0–800 m with an adaptive elevation graph. Exact signatures migrate pristine v17 presets; custom edits remain untouched.
- Pre-race 최고속력 / 다운포스 / 밸런스 applies consistently to all cars in the grid. Speed: +8% cap, −14% grip, lower drag/downforce; downforce: −6% cap, +18% grip, greater drag/downforce; balance unchanged. These are arcade tuning multipliers, not manufacturer specifications. Garage speed labels update, and Q → 7 reports setup and airborne/overturned state without automatic radio popups.
- Vertical tyre normal-force demand uses gravity, speed-squared signed vertical curvature, setup, class and damaged wing state. Negative demand launches the car. Free flight uses momentum, gravity, pitch-sensitive lift, unbounded pitch/roll rotation and angular damping. It does not follow the AI line or grant ground steering authority. Integration substeps at most 1/120 s. Airborne tyres do not accumulate road wear. Solid ground contact uses the shared terrain height function.
- Landing force and body orientation feed the existing damage, detached parts, physical debris, incident threshold and replay system. Upright cars rejoin; inverted cars stop. The player can recover or tow if condition is above the existing terminal threshold; overturned AI retire. ≤30% terminal damage remains immobile. Pit entry rejects airborne/inverted cars. Replay snapshots include flight orientation and use shortest rotation on a grounded transition.
- Balanced/downforce AI and easy/SUPER player steering anticipate sharp crests with braking. Top-speed setup retains crest risk. Direct player steering has no automatic crest braking. This keeps ordinary driving accessible without making flying impossible.
- Terrain outside the course is based on the circuit's lower elevation rather than dropping hundreds of metres to sea level. Existing road, curbs, pit and safety structures already use the track's 3D tangent/height.

## Performance

- Corner look-ahead now reads scalar curvature, eliminating the previous 51 temporary Vector3 objects per call. Crest curvature is precomputed with track samples. 20,000 combined corner/crest queries measured ~70 ms in the local Node process; this is not browser FPS.
- Editor handle distances use cached curve arc lengths rather than scanning every sampled point for each control point. Tests constrain handle error below 0.35 m.
- Surface queries outside the pit bounding box skip all pit segments; the selected pit still resolves normally. This also reduces landscape construction queries.

## Validation and limits

`tests/elevation-flight-setup.mjs` covers serialized lap distances/elevation ranges, seam continuity, editor positions, old-save migration, all-class setup ordering, actual Nordschleife crest lift, retained contact at low speed/high downforce, full rotations, landing damage and debris, 30/60/120Hz consistency, recovery, immutable red-flag pause, replay flight pose, radio setup text and query fast paths.

Existing real-circuit lap/regression tests, 54 pit-duration cases, three-class SUPER player laps, conditions/controls, baseline simulation, race control, driver personality and radio menu tests passed during implementation. Scene geometry, incident threshold, director UI and Q-menu checks also passed. A 40-car mixed-class balanced grid completed one elevated Nordschleife lap in 348.50 simulated seconds with all 40 finishers (damage/mistakes disabled to isolate route completion). The normal 40-car, three-lap race-control test completed in 335.2 simulated seconds with 22 finishers, 18 DNFs and 39 natural reviews.

No browser/WebGL visual inspection, listening test or browser FPS measurement was performed: control-browser is unavailable in the managed Sites environment. Geometry, DOM, physics and WebAudio stubs do not replace live browser QA. Flight is a deliberately dramatic game model, not CFD or rigid-body certification.
