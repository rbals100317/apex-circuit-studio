# v12 — Team radio, powertrain audio and mild oversteer

## Player-facing changes

- Q / the radio's status button requests position, lap, vehicle condition and tyre life. P remains the real pit request; radio acknowledges that request and tyre selection.
- Automatic messages: pit lane/service/exit, lap/final lap, wet/dry changes, worn tyres/punctures, contact/debris ahead, retirement, flags, incident review, warnings/time penalties/DSQ.
- Director mode monitors the selected driver's live channel. Replay poses do not generate historical radio messages. Switching drivers clears the old voice/queue.
- Korean captions, Korean browser voice when present; English speech fallback when only an English voice exists; captions remain functional with no speech support. No microphone or external AI service is used.
- Voice toggle is separate from the existing global sound toggle. Speech ducks engine audio. Pause, exit, finish and global mute cancel speech. Messages have priority, duplicate cooldowns, four-entry queues, and expiry.
- The compact radio lives low in the center, leaving the top incident controls unchanged. Existing driving/camera keys are preserved.

## Sound

The former pair of generic saw/triangle tones has been replaced by original procedural WebAudio synthesis: class-specific periodic exhaust harmonics, crank-order tone, intake noise, transmission whine, turbo spool/lift release for Formula/Hypercar, tyre scrub and speed/wetness-dependent road noise. Three game sound profiles: Formula 8 gears, Hypercar 7 gears, GT3 6 gears. RPM, clutch launch, shift interruption and downshift recovery are stateful, with shift hysteresis. HUD instruments use the same RPM/gear state as sound. This sound model does not claim to reproduce a particular measured car or alter the existing acceleration specification.

Four persistent engine voices maximum: selected car and up to three nearest active cars. Neighbor distance, stereo direction and bounded Doppler change with relative movement. Enclosed cockpit views filter exterior high frequencies. A dynamics compressor bounds output. Retired, cleared, finished, serviced and towed vehicles have no engine voice. Engine audio is muted during pause, countdown, results, incident review and red flag.

## Research and limits

Official reference pages located/read on 2026-10-19 UTC:

- F1 Qatar 2024 Verstappen pole onboard: https://www.formula1.com/en/video/onboard-max-verstappens-2024-pirelli-pole-position-award-lap-at-the-qatar-grand-prix.1817184945655619769
- FIA WEC Spa 2026 Ferrari 499P onboard listing: https://www.youtube.com/watch?v=Y5llUL_TgxA
- Porsche GT3 R technical page (naturally aspirated six-cylinder boxer, six-speed sequential transmission): https://racing.porsche.com/en-US/cars/911-gt3-r-992
- Ferrari 499P technical/history pages: https://www.ferrari.com/en-US/magazine/articles/ferrari-499p-the-comeback and https://www.ferrari.com/en-UG/history/garage/2022/499p
- Honda 2024 RBPTH002 official machine listing: https://honda.racing/f1/machines/honda-rbpth-002

The video listings and technical descriptions were accessible, but the video/audio streams could not be played or listened to in this environment (YouTube open failed; F1 retrieval exposed only page text). No soundtrack was copied or analyzed. Consequently the audio is a class-inspired synthesis, not a claimed auditory match to those videos. Profile RPM ranges, harmonics, mix levels and slip parameters are authored game tuning, not manufacturer measurements.

## Handling

All three classes have a small, signed rear-slip target based on lateral load, throttle/lift, brake load, rear tyre wear and wetness. GT3 has the greatest base slip, Formula the least. Easy mode bounds added rear slip to 0.075 radians and recovers rapidly on release/countersteer; low-speed/pit/offroad/airborne cases suppress the new player slip term. The player's velocity heading follows the body heading minus rear slip, so this changes the trajectory as well as appearance. AI retains its lane-following controller and corrects through small body slip/countersteer; its path planner remains simplified. Neutralised/bypass AI suppresses additional slip. Recovery clears residual slip.

## Verification

Passed:

- `tests/radio-audio-handling.mjs`: all profile RPM/gear transitions and no hunting; retirement RPM decay; small symmetric 60/120 Hz slip and recovery; radio lifecycle/events/cooldowns/expiry/focus; WebAudio finite automation, bounded voices, ducking and mute; radio DOM/speech lifecycle and World integration using API stubs.
- `tests/simulation.mjs`: six mixed AI finish; keyboard player completes Alpine in 59.783 seconds, 32 gates, zero offroad frames.
- `tests/steering-rails.mjs`: steering/countersteer/frame-rate behavior and circuit barriers/pit openings.
- `tests/driver-personality.mjs`: distinct AI profiles, reactions/brake points/throttle delay, 30% terminal cutoff, immutable wrecks, recovery rules.
- `tests/conditions-controls.mjs`: input/camera separation, weather/tyres/pits/mechanical damage and scene features.
- `tests/pit-hud-crash.mjs`: all four circuit orientations, player pit service, crash response, split/RPM/radar bindings.
- `tests/director-ui.mjs`: camera/focus, flags, replay seek/decision/pause and results using DOM/Three stubs.
- `tests/race-control.mjs`: 40 mixed AI, 3 laps, 337.6 simulated seconds, 33 actual incident reviews, 40 finishers for its seeded scenario; debris lifetime/collisions, SC/VSC/yellow, penalties and restart behavior.
- JavaScript syntax and `git diff --check`.

No browser rendering, real device playback, installed speech voice availability, auditory fidelity or FPS was verified. Managed Site browser QA was unavailable; no preview workaround was used. Existing 20/30-lap choices were preserved, but those full distances were not rerun for this bounded update.
