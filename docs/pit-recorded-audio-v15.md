# v15 — bounded pit visits and recorded engine textures

Continues v14 player-only SUPER GRIP + lookup/HUD optimization. AI steering, the 8-point single-impact incident threshold, Q-only radio, 30% terminal DNF and one-lap debris remain in effect.

## Pit behavior

- Select auto / tyres / repair in the tyre panel, select compound, request P and drive into the blue branch. Automatic control takes over inside the entrance and returns at the exit. Arrow-look and camera switching still work.
- Counts complete accepted entry → braking → stationary work → acceleration → exit, not just stationary service. Uses simulation time; pause, red and incident decisions freeze that clock.
- Tyres: 21.0 seconds. Repair: 27–37 seconds according to damage/detached parts, capped at 37.5. Tow is a separate existing operation, not a normal pit visit.
- Shorter naturally connected branch, bounded to 245 m, cruise 55.8 km/h with smooth acceleration/deceleration and a 60 km/h ceiling. No time compression, teleport to exit or hidden race-clock discount.
- Dedicated player bay plus several reservable AI bays. AI checks its assigned bay before entering; if occupied it stays on the racing circuit for another lap. Cars already accepted do not queue behind a shared global repair timer. Bays and markings are rendered at their physical service positions; stopped cars pull to the garage side of the lane.
- A very small custom pit with room for only the player's bay cannot accept AI service. Regular presets provide multiple bays. The number of bays is bounded by physical spacing; no overlapping invented 40-car service box.
- Tyres-only keeps body/engine/suspension damage; mounted wheels/tyres are renewed. Full repair restores components and detached bodywork. Accepted work/compound cannot change mid-visit. DNF cars cannot be repaired/recovered.
- Phase boundaries consume leftover frame time. The HUD shows elapsed/total during the visit and actual total afterwards.

## Sound

Two downloaded recordings, their license/source credits and checksums are bundled in dist/audio. No runtime third-party host dependency. Source author descriptions explicitly state actual car recordings; these are not manufacturer/model-specific racing captures.

- Recording-derived idle and load loops crossfade with RPM and throttle; smooth pitch follows the same powertrain RPM used by the HUD.
- Different Formula / Hypercar / GT3 pitch/EQ/harmonics, reduced synthetic-only engine layers once samples load, shift cuts/impulses, lift-off exhaust transients, turbo pressure release, road/wetness/tyre layers and cockpit filtering.
- Four persistent vehicle voices maximum, shared decoded buffers, eight persistent sample sources, one fetch/decode per asset/context. Existing distance, stereo panning and Doppler remain.
- Four pneumatic-tool bursts during service; stopped engines silent. Global mute/pause/review/red/retirement and radio ducking preserved. Fetch/decode failure falls back to the existing synth without blocking the game.
- Audio preparation script: PCM conversion/mono, high-pass, loop overlap, normalized levels. Peaks below 0.66 FS, RMS about 0.23. No clipping in the shipped PCM samples.

## Verification

- 54 full pit runs: 3 presets × both directions × 30/60/120 Hz × 3 work modes. Zero-speed and moving entry, elapsed bounds, tyre-only damage preservation, repairs, selected compound, locks, reservations, handback position/progress.
- Maximum observed motion in these runs: about 15.8 m/s, below 60 km/h. Tested additional custom width/scale cases.
- Parallel accepted AI bay visits each complete in 21 seconds; red freezes transit; terminal damage frees bay and remains DNF.
- Real asset WAV format/content/checksums checked. WebAudio API stubs verify async sample loading, shared bounded sources, RPM/load response, cockpit low-pass, pit tools, mute, retirement and failure fallback.
- Existing pit, tyre/mechanical, radio, 8-point incident, player SUPER GRIP, HUD, racing/control checks pass. Forty-car mixed 3-lap control simulation completed (195.5 simulated seconds, five natural reviews, 40 finishers).
- Not browser/WebGL or listening QA. No measured browser FPS or subjective audio fidelity claim.
