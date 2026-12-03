# v14 — Player-only SUPER GRIP and driving-view optimization

## Handling

The setup UI now defaults to `SUPER GRIP`. Legacy easy/direct choices remain available. The boost is applied only inside `RaceSim.movePlayer`, never to shared `cars` specifications or `moveAI`; vehicle 0 in race-control mode is an AI and receives no boost.

On the main road the player gets 3.5 times effective lateral grip, with a minimum of 1.65 times the class's base grip when weather, wear or damage would otherwise make steering weak. Grass still has a reduced grip allowance. Input is progressive but fast, with a sustained countersteer response across the neutral crossing, faster centering and 70/s velocity alignment. Damage-induced steering loss is strongly limited, pull/instability are reduced, and the visible/dynamic mild rear-slip target is scaled to 35%. The corner-speed assist uses the player's increased grip instead of braking for the old AI-level grip limit. This is deliberately arcade assistance and does not auto-follow the racing line.

Pit driving uses the existing precision/easy steering and 60 km/h limit. Acceleration, nominal top speed, collision damage, 8-point incident gate, tyre service and inclusive 30% DNF cutoff remain intact. HUD identifies SUPER GRIP as player-only.

## Optimization

- Track proximity uses an exact balanced spatial index of the original 1,200 samples instead of a full scan per query. The original nearest-segment interpolation is unchanged. Equal-distance ties keep the lowest original sample index.
- Player minimap static road/pit strokes are drawn to a small reusable canvas once per track/size; only live car markers redraw each update.
- Player ranking rows are created once, updated in place, and reordered by identity. Ranking refresh is capped at 5 Hz, while speed/timing instruments retain their existing cadence.
- Detailed tyres/damage/condition UI refreshes at 4 Hz, with immediate refresh on damage revision, pit state/request and compound changes.
- Shadow-camera projection recalculates only when its coverage range changes.
- Cockpit hands continue animating in external views, but hidden cockpit display textures are not redrawn. Visible displays skip unchanged values and now use the same gear/RPM state as the engine audio/HUD.

## Validation and measurements

- `tests/player-super-steering.mjs`: steady 216 km/h yaw capacity is 3.5 times legacy easy steering for all classes. Countersteer crosses fully within 100 ms; release centers within 200 ms. Added checks cover degraded grip, grass, AI parity and DNF preservation.
- Scripted SUPER GRIP laps on Alpine: Formula 41.85 s / 339 km/h peak; Hypercar 47.12 s / 304 km/h; GT3 54.43 s / 262 km/h. All complete at 100% condition with zero offroad frames. These are test-controller runs, not recorded human lap times.
- Independently compared all 40 AI vehicle states after 30 simulated seconds to an exact saved v13 baseline (seed 7391): identical, including when the new option is selected. Additional wet mixed-AI parity checks pass.
- Exact v13 `nearest` outputs match for 4,000 broad sample positions. Brute-force checks pass another 4,800 positions across all presets/reversed layout plus tie handling.
- `tests/benchmark-player-lookup.mjs`: 20,000 road-adjacent nearest-sample queries, one warmup and median of five samples: linear 58.03 ms, indexed 10.79 ms, identical checksums (~81% less time for this specific operation). Broad far-off-road queries measured 11.70 vs 10.82 ms. No whole-frame/FPS improvement is inferred from these CPU microbenchmarks.
- `tests/player-hud-performance.mjs`: 120 direct HUD calls produce 10 ranking calculations and 8 detailed refreshes; damage/pit changes refresh immediately. Persistent row identity, hidden rows and one-time map background rendering verified with DOM/canvas stubs.
- Existing director UI, cockpit geometry/camera, pit/repair/HUD, legacy steering/rails, weather/controls, radio/audio and incident-threshold/performance regression checks pass.
- Q-only radio and the 8-percentage-point incident threshold are preserved.

Managed browser QA is unavailable. Visual layout, real device driving feel, audio playback and actual FPS have not been verified. No browser/preview workaround was used.
