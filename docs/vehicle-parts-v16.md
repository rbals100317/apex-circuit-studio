# v16 — individual vehicle assemblies and diagnostics

## Model changes

A shared part catalog now connects physical model groups, localized damage, detached-part state and the diagnostic UI: Formula 36 assemblies; Hypercar and GT3 46 each. All three LOD levels have geometry for every catalog entry. These are stylized game models, not manufacturer CAD or measured mechanical simulations.

- Formula: distinct nose, left/right front flaps, mainplanes, rear flap/endplates, floor edges, sidepods, mirrors and four suspension assemblies. Existing three-point halo remains a protected structural group.
- Closed cars: each sculpted quarter shell is divided into front fender, door and rear fender with returns/wheelhouses and small panel gaps. Separate rear bumper, rear deck/engine cover, roof and glazing. Original continuous silhouette is retained.
- Both: engine block with cylinder-bank covers/fasteners/intake runners, radiator cores and coolant plumbing, gearbox housing/shafts/boots, exhaust manifolds and underfloor edges. Closed cars include a separate roll cage/bulkhead. Covers/doors no longer carry unrelated pieces of the whole side shell.
- Wheels expose separately addressable discs/calipers; brake assemblies are children of the wheel assembly. Rear-wing child parts travel with the parent unless already lost. Parent loss never regenerates a previously detached child.
- Individual paint meshes deform according to their own part damage plus the existing regional crush. Windscreen/rear-window fracture lines appear when that glazing is damaged. Glazing and protective structures are not detached.
- Detached real meshes still drive debris rendering. New fragment categories have sensible collision radii, and real collision events carry the car origin so separated assemblies begin near their own location rather than all at the contact point. One-lap expiry is unchanged.

## Damage and handling

Local impact side/axle drives the new component values. A front-left fender impact does not equally damage the rear/right quarters. New floor/flap loss reduces grip and radiator damage can worsen engine overheating. Existing overall condition weights and the inclusive single-impact 8-percentage-point report gate are unchanged; detailed part percentages are not an average defining overall condition.

Tyres-only service preserves the added body/mechanical damage; full service resets it. The 21-second tyre visit, sub-40-second repair visit, player-only SUPER GRIP and 30% DNF boundary remain.

## Interface

- Compact HUD: modeled part count, damaged/missing counts, two leading faults and an I / 부품 button.
- I opens a left-side diagnostic drawer. It replaces the left standings/condition area while preserving the road center. No automatic crash popup.
- Clickable top-down locations and keyed rows show health, normal/minor/damaged/critical/puncture/missing state, effect and repair method. Group and damage-only filters; highest-severity rows first; empty state.
- Selecting a present assembly gives it a world-space bounding outline on the actual car. Hidden in cockpit to preserve visibility. Missing parts do not get a misleading outline.
- Driver mode can explicitly reserve full pit service without cancelling an existing request. DNF/transit/ongoing work disables the button. Director mode follows the chosen driver; replay uses the currently sampled snapshot, not newer live damage.
- Setup garage adds an actual-model exploded-parts view for all three classes. Exploding a preview does not mutate a live race model.
- DOM rows are created once per car class and updated at 4 Hz or damage/focus changes. Selection bounds update only while the drawer is open. Far LOD omits detailed plumbing and reduces panel tessellation.

## Verification

- New vehicle-parts test: catalog/model identity (36/46/46), every part in three LODs, finite geometry, isolated front-left damage, missing/parent state, real debris geometry, cover removal/internal retention, cockpit transitions, tyres/full repairs and idempotent exploded view.
- New inspector test: stable rows, no repeated allocation/reorder in steady state, diagrams/list selection, filters/empty state, repeated repair reservation, cockpit outline suppression, immutable replay snapshots, class/focus changes, close/dispose and HTML IDs.
- Existing cockpit, tyre/mechanical, incident threshold, pit, SUPER GRIP, radio/audio, driver personality and director-control checks pass. 54 timed pit combinations retain their timing. Forty-car mixed three-lap run finishes in 182.9 simulated seconds with six natural reviews and 40 finishers.
- Geometry budgets (high/mid/far triangles): Formula 75,394 / 15,156 / 11,660; Hypercar 78,998 / 17,530 / 12,894; GT3 86,180 / 24,220 / 19,544. These are geometry counts, not measured FPS.
- Browser/WebGL visual QA is unavailable in this environment. Validation is numerical geometry, simulation and DOM/API tests; no rendered-browser or subjective visual-quality claim.
