# LEO Express class 480

**Covers** - the LEO Express class 480 (Stadler FLIRT, five cars, 2012): what it is built on, its parameters, the figures and the photo measurements that matched it, its references and what still differs.
**Code** - `generator/leoExpress480.ts` (`LEO_EXPRESS_480_DESIGN`), registered in `generator/czModern.ts`; `generator/shinkansen.ts` (`middleCarAt`); `generator/strokeFont.ts` (the lower-case `x`); `assets/leo-express-480/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [netherlands-trains.md](netherlands-trains.md) (the NS FLIRT 3), [switzerland-trains.md](switzerland-trains.md) (the SBB FLIRT), [czech-emus.md](czech-emus.md)

## LEO Express 480 (`proc-vehicle-leo-express-480`)

- **Built on** the series kit (shinkansen.ts) with its own cab face (seriesCab.ts), not on the
  shared `flirt()` base (the SBB FLIRT's regional front) nor on the NS FLIRT 3's face: the LEO units
  are the FLIRT's InterCity version with the long-distance crash front (the one the Norwegian Type 74
  carries). The two liveries share one body; the series is built per livery because the end car's
  lettering differs (`leoSeries`).
- **Parameters**: `unit` `endCar` (the motor end car, default), `middleCar` (the second car, with its
  door and pantograph), `train`; `cars` 3 .. 5 (default 4) with `train`; `livery` `gold` (Black and
  gold, 2012, default) and `orange` (Black and orange, the current brand). The middle car without doors
  appears only in the five-car train (`middleCarAt`); a lone middle car is the second car.
- **Figures** (de.wikipedia "Stadler FLIRT", cs.wikipedia "LEO Express", Railway Gazette 2012): five
  five-car units 480 001 - 005, 3 kV DC, 160 km/h, 2,000 kW (the motor bogie under each cab), 237
  seats (6 Premium, 19 Business, 212 Economy), four single-leaf doors a side, the third car without
  doors. No length or weight is published: the model is 107.6 m over the couplers (end cars 24.7 m
  from the coupler to the joint, intermediate cars 19.4 m), measured below; 2.88 m wide (the FLIRT
  160's), 4.02 m over the roof, the Jacobs bogies' wheelbase 2.70 m (marked on the bogie frame);
  weights 52 / 33 t (an estimate, 170 t the unit).
- **The train** (`middleCarAt`, `pantographSlots`): end car, second car (five windows, the door, two
  windows: the door toward the middle car), the middle car (eight windows, no door), the fourth car
  (the second turned end for end), the end car turned. Jacobs bogies under the four joints, the motor
  bogie under each cab 4.12 m behind the tip. Four cars leave out the middle car, three the fourth.
- **Pantographs**: single arms on the second and fourth cars, 2.5 m ahead of each car's rear joint
  (both cars face the same way), the rear one raised: read from two photographs led by opposite ends
  (`photo-480-001-cerhenice1.jpg`: raised at the joint of the third and fourth cars;
  `photo-480-003-...-vyhybna.jpg`: raised just ahead of the fourth car's rear joint).
- **The face**, measured on `photo-480-001-cerhenice3.jpg` (side on, 176 px/m by the 2.70 m
  wheelbase) and `photo-480-001-cerhenice2.jpg` (head on, about 165 px/m at the lamps), checked against
  a close head-on press photograph the user sent (259 px/m over the bumper; a hint, not stored): a
  rounded capsule - the bumper upright, the face raking back ever more steeply over the windscreen into
  the roof, its plan corners widening and deepening upward (0.3 m at the bumper, 0.45 m at the
  windscreen's foot, 0.7 m at its head, 0.95 m under the roof), so the face narrows toward the top.
  The black bumper 0.65 - 1.45 m with the coupler recess and two light grey pads either side of it
  (0.32 x 0.29 m at 1.03 - 1.32 m, 0.9 m from the centre); the white-outlined lamp band 1.62 - 2.07 m,
  2.4 m wide, a lens whose ends taper to points at its top edge, the headlight and a small red lamp in
  each end and "LEO" between them; from 2.06 m up the frame (gold or orange) over the whole face, round
  its corners onto the cab sides and over the cab roof, the windscreen's black surround set into it - a
  trapezoid widening upward (1.24 m wide at 2.18 m, 2.0 m at 3.4 m) whose top carries the destination
  display (3.54 - 3.74 m) and narrows to 1.44 m at 3.8 m; the glass a tall rounded trapezoid 2.22 -
  3.36 m, 1.2 m wide at its foot and 1.82 m at its head; the roof lamp in a small black housing in the
  frame over the display; the plough's front plate under the bumper; mirrors on arms at the windscreen's
  corners. The side photograph's outline over the windscreen is the far corner (the camera stands a
  little ahead), so the centre line was drawn about 0.25 m further forward there.
- **The cab side**: the quarter light behind the frame's pillar (0.25 - 0.77 m behind the tip, its
  front edge raked), the cab side window (1.0 - 1.48 m, 2.02 - 2.98 m), the service hatch with its
  grille (3.09 - 4.16 m, 1.48 - 2.56 m).
- **The layout** (d behind the tip on the end car; the projective fits on `photo-480-001-cerhenice1.jpg`
  and the Ostrava-Svinov photograph, the joints from `photo-480-001-sokolec.jpg`): two Business windows
  4.7 - 6.2 and 6.6 - 8.15 m (sill 1.98 m), the door 9.35 - 10.55 m (1.2 m single leaf, a narrow window),
  four Economy windows 1.85 m wide at a 2.3 m pitch from 11.0 m (1.84 - 2.88 m), the blank wall over the
  Jacobs bogie. Window heads 0.16 m under the white line, as on the photographs.
- **Car lengths**: a projective fit u = (aX + b)/(cX + 1) on the broadside `photo-480-001-sokolec.jpg`
  over the two noses, the four joints, and the end cars' doors and lettering mirrored (rms 3.4 px):
  end car 24.36 m tip to joint, intermediate cars 19.48 / 19.34 m, for a 107 m unit.
- **Liveries**: `gold` - black, the gold frame and cap, the gold sweep with a white line under it rising
  from 0.9 m behind the tip at 1.52 m to the cantrail band at 6.4 m (gold 3.10 - 3.35 m over the white
  line 3.04 - 3.10 m along every car), the doors' gold foot (0.62 - 0.95 m), "LEO" 0.62 m tall with
  "EXPRESS" after it (read from the cab on the left side, toward it on the right), number 480 001-7;
  `orange` - black, the orange frame, cap, plough and doors, "leo" over "express" with the three dots
  and the bar ahead of them, number 480 003-3.
- **Budget**: end car 15,151 triangles (gold) / 13,507 (orange), middle car 6,244; the five-car train
  47,166; distant model about 100 a car, 472 the five-car train (500 at most).

### What still differs

- The car lengths and the pantographs' places are measured, not published; the roof equipment is
  drawn as plain housings from oblique photographs.
- The display's band over the windscreen is painted on the face, not a hood standing out of it; the
  coupler is drawn bare, not in its grey cover; the lamp band's name is "LEO" only.
- The cab door in the cab side and the toilets' frosted windows are not drawn; both sides share one
  layout; the middle car's route map decal (orange livery) is left out.
- The end car's distant model shows the gold band along the car but not the sweep.
- Text: the title goes to `text/verbatim.json` and the two livery titles need their translations (the
  translate-text skill).
