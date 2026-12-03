# v13 — Significant-impact reports, on-demand radio, runtime work reduction

## Incident reporting

A review requires **at least 8 percentage points of actual total vehicle-condition loss in a single direct impact to one vehicle**. Exact, unrounded condition is sampled immediately before and after `damageImpact` in `RaceSim.hit`. An event stores `conditionBefore`, `conditionAfter`, and `damageLoss`; the reporting gate uses the latter. A tiny epsilon only handles floating-point equality at 8. A displayed rounded 8-point loss can therefore correctly remain below the reporting threshold.

Small hits on different cars, or several separate small hits on the same car, are not accumulated. Collision speed, detached parts, and retirement alone no longer trigger a review. Damage, physical debris, tyre effects, the inclusive 30% retirement cutoff, DNF logs and recovery still work. Mechanical attrition or a small final hit that retires a previously damaged car remains visible as DNF without inventing a major incident. Existing grouping window and post-decision cooldown are preserved. Major reports show the largest individual condition loss and retain per-vehicle loss data. Training incidents use the same gate.

## Radio (latest user instruction)

The entire radio panel starts hidden. There are no unsolicited radio popups or spoken announcements. Q requests current position, lap, vehicle condition and tyre life, displaying and reading that answer. Q again, the panel's Q-close button, timeout, focus change, pause or leaving the race closes it and cancels speech. The caption lifetime is 4–10 seconds depending on its length. Voice toggle and global mute still work. Hidden radio performs no telemetry polling. The reusable `RadioLogic` event rules remain available in the source, but the game no longer calls or plays automatic observations/events.

## Optimizations

- Replay tyres are copied directly as nested immutable snapshots instead of JSON serialization. Snapshot field names are shared; history length/10 Hz cadence are unchanged.
- Green-flag simulation skips neutralisation-only position-map allocation and sorting. Yellow/SC/VSC retain their actual-order checks.
- Live debris rendering reads live objects without cloning a second render-only snapshot every frame. Recorded replay frames still own immutable copies.
- Timing-table buttons are created once per race. Changes patch text and move existing rows; handlers remain attached and unchanged values avoid text writes.
- Control-log HTML refreshes only when a log entry changes. Static circuit-map sector coordinates are cached.
- Dry weather skips rain/spray loops and buffer uploads. Rain processes its visible particle count; residual spray drains before going idle.
- Night light candidates are reused and selected every 0.25 seconds or after 20 m movement, preserving the existing light pool. Road material changes and tyre stripe colour updates avoid sub-perceptual repeated work.
- On-demand radio is idle when hidden.

## Measurements

`node tests/benchmark-performance.mjs`, Node CPU checks, one warmup and median of five samples. Baseline: v12 commit `1d92582d6150e20ca7c806453274489e4575aa4f`. Final measurement was run without the regression checks concurrently. No GPU rendering, actual browser DOM, audio playback, or FPS is measured.

| Workload | Before (ms) | After (ms) |
| --- | ---: | ---: |
| 1,000 replay captures, 40 cars | 243.67 | 109.87 |
| 3,000 stationary dry-night weather updates | 195.04 | 0.43 |
| 20,000 green-flag control pre-steps | 53.34 | 0.25 |
| 40-car / 30-second simulation, 1,800 steps | 615.32 | 493.07 |

The standalone simulation sample took about 20% less CPU time; replay captures about 55% less. Dry-weather and green-control microbenchmarks improve chiefly by eliminating work; they do not imply equivalent whole-game speedups. Timing varies by hardware, JIT and load.

## Validation

- New `tests/incident-threshold-performance.mjs`: losses below/exactly/above 8; raw-vs-rounded boundary; separate contacts/car losses; actual minor damage and debris; detached-wing/high-speed/DNF cases; qualifying review; replay snapshot isolation. DOM stubs verify persistent row identity, reordering and click handlers plus Q-only radio visibility/voice, no incident-triggered popup, immediate close, automatic expiry, focus and pause. Geometry checks verify dry particle uploads stop, wet particles restart/drain, and light positions remain finite.
- Existing director UI, radio/audio/handling, driver personality and conditions/controls checks passed with only assertions updated to the requested radio and reporting behavior.
- Full race-control suite passed: 40-car mixed 3-lap run completed in 459.9 simulated seconds with 33 qualifying reviews, 39 finishers and one DNF. Its scripted controller resolves reviews and recovers wrecks. This is a seeded regression scenario, not a promised incident rate.
- JavaScript syntax and whitespace checks passed.
- Browser visual rendering, audible output and actual FPS were not verified; managed browser QA is unavailable. No preview workaround was used.
