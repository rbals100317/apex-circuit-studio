# R3 cabin refinement

- Removed duplicate tubular roll cages from mechanical LODs, detailed hardware, player cockpit and the AETHER rear hoop. Removed the interior X bars and centre webbing grid. Open-wheel halo/aeroscreen geometry is unchanged.
- Added vehicle-fitted moulded door cards, rounded armrests, floor, centre tunnel and rear bulkhead. AI and reduced LOD cars keep a seat and dashboard silhouette. The legacy `rollcage` damage key is retained as an interior-trim component for compatibility; no tubular frame is placed in it.
- Replaced exterior A-pillar tubes and side-window divider rods with flush surface strips. Added roof lining and slightly stronger smoked glass.
- All 10 release test files passed, including cockpit camera/display ray tests, every model and LOD geometry budget, damage, audio, AI races and explicit frame-removal checks for player/AI reduced detail. Maximum detailed mesh: 157,548 triangles; maximum far mesh: 20,204.
- Same game geometry exported for CPU renders and updated model thumbnails. This verifies geometry and absence of cage bars, not in-browser GPU rendering or frame rate. The prior cloud browser reported disabled WebGL and connection timeouts; no FPS claim is made.

- Fixed the Formula/Indy wing-pylon tips that stopped below the aerofoil, added front-flap mounting tabs and rear-flap hinge brackets, and connected wing feet to the rendered rear body. Custom aero now scales around the wing rather than the car origin.
- Projected open-wheel/AETHER vent slats onto their actual meshes; fitted closed-car fender slats, rear-deck trim and bonnet latches to curved body surfaces. Added mirror feet, roof-mounted antenna bases and folded returns on AETHER side blades.
- Regression rays check both rear-wing contacts at every LOD, surface-fitted vent contacts, and speed/downforce custom wing mounting.
