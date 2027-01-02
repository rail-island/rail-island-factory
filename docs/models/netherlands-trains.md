# The Netherlands' trains

**Covers** - the twenty Dutch designs of the eight-country plan: the Mat '46 and Mat '54 "Hondekop", the Plan V, the DE-I "Blauwe Engel", the ICM "Koploper", the VIRM and DDZ, the SGM, SLT, SNG and ICNG, NS's FLIRT and the Fyra V250; the 1600 / 1700, 1100, 1300, 1200 and 2200 locomotives; the 3700 steam engine; the ICR coach. Their modules, figures, the detail pass that matched each to its photographs, deviations and tests.
**Code** - `generator/nlUnits.ts` (`NL_UNITS`, `nsLivery`, the units' registry), `generator/nlLocos.ts` (`NL_LOCOS`, the locomotives' registry), one module per vehicle: `generator/nlMat46.ts`, `nlMat54.ts` (`nlMat54Face.ts`, `nlMat54Car.ts`), `nlPlanV.ts` (`nlPlanVFace.ts`, `nlPlanVCar.ts`), `nlDe1.ts`, `nlIcm.ts`, `nlVirm.ts` (`nlVirmNose.ts`, `nlVirmCar.ts`), `nlDdz.ts` (`nlDdzFace.ts`, `nlDdzCar.ts`), `nlSgm.ts`, `nlSlt.ts`, `nlSng.ts`, `nlSngFace.ts`, `nlSngCar.ts`, `nlIcng.ts`, `nlIcngFace.ts`, `nlIcngCar.ts`, `nlFlirt.ts` (`nlFlirtNose.ts`, `nlFlirtCar.ts`), `nlV250.ts` (`nlV250Nose.ts`, `nlV250Car.ts`), `nl1700.ts`, `ns1700Front.ts`, `ns1700Body.ts`, `ns1700Under.ts`, `ns1700Roof.ts`, `nl1100.ts`, `ns1100Body.ts`, `ns1100Under.ts`, `nl1300.ts`, `ns1300Body.ts`, `ns1300Gear.ts`, `nl1200.ts`, `nl1200Nose.ts`, `nl1200Under.ts`, `nl2200.ts`, `ns2200Body.ts`, `ns2200Under.ts`, `nl3700.ts` (`nl3700Engine.ts`, `nl3700Tender.ts`, `nl3700Kit.ts`), `nlIcrCoach.ts`, `nlIcrCoachBody.ts`; `generator/worldSteamLocos.ts`, `generator/worldCoaches.ts`, `test/worldTrains.test.ts`, `test/loneJacobsCars.test.ts`, `test/seriesCabFace.test.ts`, `test/face-ns-slt.test.ts`, `test/face-ns-sng.test.ts`, `test/face-ns-icng.test.ts`, `test/face-ns-virm.test.ts`, `test/face-ns-1200.test.ts`, `test/face-ns-1300.test.ts`, `test/face-ns-1700.test.ts`, `test/face-ns-plan-v.test.ts`, `test/face-ns-mat46.test.ts`, `test/face-ns-mat54.test.ts`, `test/face-ns-de1.test.ts`, `test/face-ns-ddz.test.ts`, `test/face-ns-3700.test.ts`, `test/face-ns-icr-coach.test.ts`, `assets/ns-*/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [germany-trains.md](germany-trains.md) (the same pass for Germany), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [world-coaches.md](world-coaches.md)

Every design is filed under the Netherlands (`generator/factTable.ts`).

## The designs

| id | title | built on | parameters (default first) | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-ns-mat46` | NS Mat '46 | series, cab face, Jacobs (`nlMat46.ts`) | `unit`, `livery` (`green`, `yellowGrey`) | Bo'2'Bo', two cars, 44.7 m; 89 t, 796 kW, 140 km/h |
| `proc-vehicle-ns-mat54` | NS Mat '54 Hondekop | series, cab face (`nlMat54.ts`) | `unit`, `cars` 2 - 4, `livery` (`green`, `yellowGrey`) | 25.56 / 24.07 m (51.12 / 99.26 m); 140 km/h |
| `proc-vehicle-ns-plan-v` | NS Plan V | series, cab face, centre coupler (`nlPlanV.ts`) | `unit`, `livery` (`yellowGrey`, `yellowBlue`) | two cars of 26.05 m; 140 km/h |
| `proc-vehicle-ns-de1` | NS DE-I Blauwe Engel | series, diesel, single, the same cab face at both ends (`nlDe1.ts`) | - | 27.05 m; 57 t, 120 km/h |
| `proc-vehicle-ns-icm` | NS ICM Koploper | series, own head and sides (`nlIcm.ts`, `nlIcmFace.ts`, `nlIcmCar.ts`) | `unit`, `cars` 2 - 4, `livery` (`yellowBlue`, `yellowGrey`) | 27.05 / 26.5 m (80.6 / 107.1 m); 160 km/h |
| `proc-vehicle-ns-virm` | NS VIRM | series, own front, sides, doors and bogies, roof wells (`nlVirm.ts`) | `unit`, `cars` 2 - 6, `livery` (`yellowBlue`, `yellowGrey`) | 27.28 / 27.0 m, 4.67 m high; 1,608 / 2,412 kW, 160 km/h |
| `proc-vehicle-ns-ddz` | NS DDZ | series, double-deck well, cab face, own lead car (`nlDdz.ts`, `nlDdzFace.ts`, `nlDdzCar.ts`) | `unit`, `cars` 3 - 6, `livery` (`yellowBlue`, `yellowGrey`) | mBk 21.39 m Bo'Bo'Bo', coaches 26.4 m, ABvk 26.9 m; 140 km/h |
| `proc-vehicle-ns-sgm` | NS SGM Sprinter | series, cab face (`nlSgm.ts`, `nlSgmFace.ts`, `nlSgmCar.ts`) | `unit`, `cars` 2 - 3, `livery` (`yellowGrey`, `sprinter`) | 26.1 / 26.5 m cars; 1,280 kW a unit; 125 km/h |
| `proc-vehicle-ns-slt` | NS SLT | series, cab face, Jacobs (`nlSlt.ts`) | `unit`, `cars` 2 - 6 | end car 19.09 m, intermediate 15.59 m (69.36 / 100.54 m); 160 km/h |
| `proc-vehicle-ns-sng` | NS SNG | series, cab face, Jacobs (`nlSng.ts`) | `unit`, `cars` 2 - 4 | end 21.68 m, middle 16.2 m (59.56 / 75.76 m); 160 km/h |
| `proc-vehicle-ns-icng` | NS ICNG | series, cab face, Jacobs (`nlIcng.ts`) | `unit`, `cars` 2 - 8 | end 24.45 m, intermediate 19.85 m, 4.05 m high; 200 km/h |
| `proc-vehicle-ns-flirt` | NS Flirt | series, own cab and cars, Jacobs (`nlFlirt.ts`) | `unit`, `cars` 2 - 4, `livery` (`sprinter`) | Bo'(2)'(2)'Bo', end 22.85 m, middle 17.5 m (63.2 / 80.7 m); 160 km/h |
| `proc-vehicle-ns-v250` | Fyra V250 | series, own nose and cars (`nlV250.ts`) | `unit`, `cars` 2 - 8 | 26.95 / 24.5 m (200.9 m for eight); 250 km/h |
| `proc-vehicle-ns-1700` | NS 1600 / 1700 | own skin, nez casse (`nl1700.ts`) | `livery` (`yellowGrey`, `railion`) | B'B', 17.64 m, bogies 9.694 m apart, 4,540 kW, 160 km/h |
| `proc-vehicle-ns-1100` | NS 1100 | own body and running gear (`nl1100.ts`) | `livery` (`blue`, `yellowGrey`) | B-B, 12.98 m (14.18 m with the nose), 2,030 kW, 135 km/h |
| `proc-vehicle-ns-1300` | NS 1300 | own body (`nl1300.ts`), the CC 7100's bogies | `livery` (`blue`, `yellowGrey`) | Co-Co, 18.95 m, 3,159 kW, 130 km/h |
| `proc-vehicle-ns-1200` | NS 1200 | box locomotive, bulldog noses (`nl1200.ts`) | `livery` (`blue`, `yellowGrey`) | Co'Co', 18.086 m, 2,360 kW, 150 km/h |
| `proc-vehicle-ns-2200` | NS 2200 | own cab, hood and running gear (`nl2200.ts`), diesel | `livery` (`brown`, `yellowGrey`) | Bo-Bo, 14.01 m, 662 kW, 100 km/h |
| `proc-vehicle-ns-3700` | NS 3700 | steam, own spec (`nl3700.ts`) | `unit` | 2'C, 1.85 m drivers, three-axle tender, 18.48 m; 990 kW, 110 km/h |
| `proc-vehicle-ns-icr-coach` | NS ICR coach | coach, own drawing (`nlIcrCoach.ts`) | `unit` (`a`, `b`), `livery` (`yellowGrey`, `yellowBlue`) | 26.4 m; 160 km/h |

`nsLivery` holds NS's generic schemes; since the detail pass every design states its own
paint in its module.

## The detail pass (2026-11)

Every design was reshaped from photographs with the detailed-vehicle skill
(`.agents/skills/detailed-vehicle/`), one agent per vehicle, each reviewed against the
photographs before it was merged: at least three photographs of the class and livery
(stored in `assets/ns-*/` with their `SOURCES.md`), measured in px/m with projective fits
along the side, published figures overriding photo estimates, and a render-and-compare
loop. Each vehicle moved to its own module; the registries only list them. Published
figures that contradicted the draft were corrected in `game` (and the OpenTTD capacities
where noted). The kits were only extended with optional fields whose defaults keep every
other design byte-identical (hash-checked): the series kit's `windowCornerR`,
`rearEnd.rearPantographD`, `leadEnd`, `endMiddleBogies`, `lowWell`, the livery's
`lodSides` and `sideFields`, `lodEndPatches`, `roofWells` and `cabFaceFrontOnly`
([shinkansen.md](shinkansen.md)).

### Units

- **Mat '46** (`nlMat46.ts`, face `nlMat46Face.ts`, cars `nlMat46Car.ts`). Measured with cameras solved together
  for five photographs of museum unit 273; the yellow 279 from an NS archive side view. Two cars of 22.35 m on
  Bo'2'Bo', the Jacobs bogie under the joint. The nose is one round sweep in plan to the cab door with seven slanted
  panes, a dome still rising to 3.96 m 3 m behind the tip, the diamond on two streamlined humps, a silver skirt curving in
  between the bogie arches and a bowl round the Scharfenberg coupler. The ABDk leads, pantograph raised; the Bk trails.
  Deviations: the photographs' ratio gives a body about 2.6 m wide, the model keeps 2.94 m (heights, lengths and
  places along the car as measured); all double doors one width; 279's front lamp panels are known side-on only.
- **Mat '54 Hondekop** (`nlMat54.ts`, `nlMat54Face.ts`, `nlMat54Car.ts`). The four-car ElD-4: BDk (luggage), B, A
  (first class) and Bk, each with its own windows and doors; the ElD-2 is offered as the two cab cars. Green is the
  museum unit 766 with diamond pantographs, yellow is 790 (ex 778) with single arms, blue window bands and doors. The
  bonnet is a full superellipse in plan; both cab cars carry a pantograph behind the cab and one over the inner end,
  only the leading one raised. Measured side-on on 790, head-on on HUA-171803 (`assets/ns-mat54/SOURCES.md`).
  Deviations: the photographs give cars about 28 m long for their height, the model keeps the published lengths and
  sets everything behind the cab's door 9 % closer; a real ElD-2 has an ABDk with other windows and one pantograph a car.
- **Plan V** (`nlPlanV.ts`, face `nlPlanVFace.ts`, cars `nlPlanVCar.ts`). The Mat '64 "Apekop",
  measured with cameras solved together for eight photographs (mean error 2 px): three flat panes
  and a D-shaped quarter window behind each corner post, the raised lamp band ending just past the
  outer lamps, the coupler's bay open through the yellow and the apron, stripes 1.45 m wide leaning
  1.0 m, placed differently on each side. Two units, each in one state (`planVSeries`):
  `yellowGrey` museum unit 876 (ABk + BDk, its luggage door behind the cab), `yellowBlue` 454 about
  2009 (ABk + Bk, quarter windows painted over). The pantograph stands on the ABk. Heights and
  bogies (4.2 and 23.3 m behind the tip, 2.75 m wheelbase) are measured, not published.
- **DE-I** (`nlDe1.ts`). Museum unit 41, measured with one two-ended body fitted to six photographs
  at once, three of each end (mean error under 1 px): **the same streamlined cab stands at both
  ends**. The nose (`nlDe1Face.ts`) is one round sweep from the centre line to the cab door 2.1 m
  back, three front panes in one white frame, a slanted quarter pane and a side window in their own;
  the car (`nlDe1Car.ts`) has six windows, the double door, four windows, a narrow door and a second
  leaf behind the trailing cab door, alike on both sides, and a skirt that bulges out and curves
  down beside the open bogies. Published: 27.05 m, 2.78 m, 3.45 m, 18.35 m bogie centres, 57 t.
- **ICM** (`nlIcm.ts`). Cameras fitted to seven photographs give the head (`nlIcmFace.ts`): one
  skin of matched rows for the tapering yellow front, the skirt scooped back to the bogie round
  a wide coupler recess, and the grey hood with the raised cab, falling to the roof 10 m back.
  `yellowBlue` is the rebuilt ICMm (4011, four cars 4237: closed panel, two round lamps, the
  band's half round, displays); `yellowGrey` the unit as built (4064, four cars 4201: two gangway
  leaves, one lamp glass, square band end, roller blind). A four-car unit's end car has other
  roof grilles and no narrow window behind its door, so `icmSeries` picks the series by livery
  and length. Both pantographs stand at the second car's rear end, one up.
- **VIRM** (`nlVirm.ts`, `nlVirmNose.ts`, `nlVirmCar.ts`). NS's side drawings and cameras fitted to
  photographs of 9585, 9553 and 9409. The broad front, the grey hood round the wide windscreen and its
  two low fairings, sides folding at 2.4 m (`reshape`), paint, upper windows and doors laid on the bent
  skin, the pan and the lowered roofs with their louvres. `virmSeries` picks the state by livery:
  `yellowBlue` the original units (9585), `yellowGrey` the refurbished VIRMm (9404, "NS VIRMm": yellow
  doors in blue frames, no small rear lower window). One single-arm pantograph in the second car's
  front well. Not drawn: the mBv7's layout, the folded second pantograph.
- **DDZ** (`nlDdz.ts`, `nlDdzFace.ts`, `nlDdzCar.ts`; `test/face-ns-ddz.test.ts`). Measured with cameras fitted
  jointly to six photographs (7515, 7526, 7529, 7618, 7620, 7632); the unit drawn is 7515. The mBk motor car
  (Bo'Bo'Bo', one high level, the diamond pantograph) leads (`leadEnd`, `endMiddleBogies`), the coaches and the
  ABvk driving trailer follow, their lower deck in a well (`lowWell`); `sectionOf` cuts the roof to the cab's
  dome. Not drawn: the mBk's pipework. `yellowGrey` is the DD-AR as built
  (7847): three panes and side panes in a dark mask, grey dome and doors, light blue stripes; no camera fit.
  The game's power is per car (400 kW); the real set's 2,340 kW is all in the mBk.
- **SGM** (`nlSgm.ts`, `nlSgmFace.ts`, `nlSgmCar.ts`; `test/face-ns-sgm.test.ts`). Measured with cameras
  fitted jointly to seven photographs (2133, 2140, 2873, 2976, 2983, two yellow units): the crease at
  1.75 m over the lamp band, the panes at 2.69 - 3.42 m, the outer ones round the corners to the cab door, the skirt
  curving under to 0.53 m round the open coupler bay with its red cover. `yellowGrey` is 2873 as built;
  `sprinter` the SGMm 2133, a series of its own (the blue front's one curve from nose to roof edge, windows in
  blue bands, air conditioning, mirrors, the middle car's third door). One pantograph a unit, over the leading
  car's inner end (2140, the aerial view). The middle car is unpowered (1,280 kW a unit). Guessed: the middle car's roof.
- **SLT** (`nlSlt.ts`, `nlSltFace.ts`, `nlSltCar.ts`). Cameras fitted jointly to 2463, 2401, 2632 and two
  more units. End car 19.09 m, intermediate 15.59 m on Jacobs bogies. The dark bumper is one bowl round the
  open coupler bay (`lowerHalf` carries the cab face below the body), a louvred grille on each corner; the
  white lamp panel inside the blue U, the windscreen under the grey cap, the blue running along the roof's
  edge to a point 8.4 m behind the tip over a grey roof; the blue band's long point ahead of the cab door.
  Two single arms in dark wells at the pantograph car's ends (car 2, of six cars car 3), the front one
  raised; car 4 of six has first class between its doors.
- **SNG** (`nlSng.ts`, `nlSngFace.ts`, `nlSngCar.ts`). Measured with cameras fitted jointly to 2302,
  2324, 2340, 2710 and a Lelystad unit: the grey bumper round the open coupler bay, wedge lamps from
  1.6 to 2.08 m wrapped round the corners, the windscreen raked 38 degrees, the yellow front of 2022
  running up its pillars, one white band round the pointed cab window, the blue wedge and the cab door
  behind it. End cars 21.68 m, intermediate cars 16.2 m on Jacobs bogies; the white band over the
  yellow line, both stepping up over every bogie; a pantograph over each end car's inner end.
  Simplified: both ends of the three-car unit carry first class. Guessed: the covers on the roof's top.
- **ICNG** (`nlIcng.ts`, the cab `nlIcngFace.ts`, the cars `nlIcngCar.ts`; `test/face-ns-icng.test.ts`).
  Measured with cameras fitted to 3110, 3114, 3137, 3146 and 3303: black lamp housings wrapped round the
  corners, the wide coupler bay between them, the black round the windscreen dipping deep into the
  yellow, the lamp in the cap, the skirt arched over the bogies. End cars 24.45 m, intermediate
  19.85 m on Jacobs bogies; six doors a side over five cars, nine over eight; the second middle car has
  two. Deviations: the coupled joint with two bogies is drawn as a Jacobs joint. Guessed: the covers on
  the roof's top and the Jacobs cars' windows.
- **NS FLIRT** (`nlFlirt.ts`, the cab `nlFlirtNose.ts`, the cars `nlFlirtCar.ts`; `test/face-ns-flirt.test.ts`).
  Measured with cameras fitted together to five photographs: the low windscreen coming to a point, the yellow
  hanging under it in a bow and climbing the pillars, slanting lamp units in dark grey corners, ribbed crash
  absorbers either side of the open coupler pocket, the plough. The blue field's round front, the closed cowl
  over the first 12 m, then the equipment in a well between low fairings; the four-car units' second middle car
  has a window more in place of the toilet. The bogies are the FLIRT family's (`sbbFlirtCar.ts`). Guessed: the
  middle of the roof, seen in no photograph from above, and the vehicle numbers' check digits.
- **Fyra V250** (`nlV250.ts`, the nose `nlV250Nose.ts`, the cars `nlV250Car.ts`; `test/face-ns-v250.test.ts`).
  Measured with cameras fitted together to five of nine photographs: the bonnet breaking sharply into the
  windscreen 3 m back, the lens-shaped cab side window, four round lamps standing out of their scoops, the wide
  coupler opening, the red running out in a point at the front bogie. Every car wears its own fields (red;
  magenta into pink; white with FYRA; two striped ones), the rear half turned round, one door a side at the
  outer end, pantographs over the outer ends of cars 2 and 7. Guessed: the far middle cars' stripes (seen only
  at a distance) and the roof fairings' width. The makers' lettering of the test runs is left out.

### Locomotives, steam and coach

- **1600 / 1700** (`nl1700.ts`, `ns1700Front.ts`, `ns1700Body.ts`, `ns1700Under.ts`, `ns1700Roof.ts`). Redrawn
  2027-01 through nine cameras solved together, on the French engines' nose (`frNezCasse.ts`) with its own numbers:
  the crease at 2.12 m, the round top lamp facing ahead out of the bevel, paired lamps in one housing, the lip over
  the forward-leaning windscreens, the footplate over the headstock, the sill dropping to the buffers, springs,
  rubber stacks and boxes filling the bogies, a resistor hood with two different flanks. `yellowGrey` is 1768 with
  the fan housings beside the air conditioners; `railion` is 1616 in DB Cargo's red of 2012 without them, its front
  after 1604. The body is 2.94 m wide (3.047 published) for the gauge. Pinned by `test/face-ns-1700.test.ts`.
- **1100** (`nl1100.ts`, `ns1100Body.ts`, `ns1100Under.ts`). Redrawn 2026-12 through cameras fitted to
  1110, 1120, 1122/1125, 1147 and 1153. `blue`: the flat front with rounded corners, the lining round lamps
  in deep drums, the winged shield, the buffers on the bogies' red headstocks. `yellowGrey`: the collision
  nose of 1978 - 81, creased at 2.18 m with the face sloping back below and the bevel above, three lamps
  standing off it, NS's mark as two open arrows. The tail lamps in the small boxes are assumed: the
  photographs show only a portable one. Pinned by `test/face-ns-1100.test.ts`.
- **1300** (`nl1300.ts`, `ns1300Body.ts`, `ns1300Gear.ts`). Redrawn 2027-01 through seven cameras solved together:
  the face a shallow vee leaning back between round corners, the cab narrowing in plan from the door on, no brow (the
  CC 7100 has one), the skirt falling in a curve to 0.61 m round the buffer beam, wide buffer plates with a cut corner.
  The bogies, coupling and diamond pantographs are the CC 7100's (`frCc7100Gear.ts`) without what the skirt covers.
  `blue` is 1302 as delivered in 1952 (the lining's bright metal and the dark band are read from a black-and-white
  photograph, the turquoise is assumed), `yellowGrey` the museum's 1312 with single-arm pantographs; the Berlin blue
  and the 1970s grey and yellow are not drawn. Pinned by `test/face-ns-1300.test.ts`.
- **1200** (`nl1200.ts`, `nl1200Nose.ts`, `nl1200Under.ts`). Measured with one camera fit over 1205
  and 1201: the nose a shallow vee either side of a flat door panel, the raked cab front in the same
  vee, one wide cab window with a slanted front edge, the sides leaning in over 2.95 m, the skirt
  between the bogies, cast frames with equalisers, coil pairs and brake cylinders (axles 6.98, 4.42
  and 2.22 m from the middle, pivots 9.2 m apart, estimated). `blue` is the museum's 1201 of 1951,
  `yellowGrey` 1220 with the paired lamps. The beam's "N°" is written "NO".
- **2200** (`nl2200.ts`, `ns2200Body.ts`, `ns2200Under.ts`). Redrawn 2026-12 through cameras solved together
  for seven photographs (2205, 2207, 2208, 2225, 2278, 2299) and checked on two more: one end cab, its end
  leaning back over a seam, and the 1.77 m hood whose front stands right over the buffer beam; headlamps in
  drums, trough bogies with coil pairs, lockers and steps behind the cab, the driver's door on the right
  only. `brown` (2225): the cream wings read off the photograph. `yellowGrey` (2205): the yellow panel in the
  dark hood front, NS's mark. 2225's cab end follows 2208 and 2326; the red marker lenses are dark at rest.
  Pinned by `test/face-ns-2200.test.ts`.
- **3700** (`nl3700.ts`; `nl3700Engine.ts`, `nl3700Tender.ts`, `nl3700Kit.ts`). 3737 as the museum shows it, measured
  by cameras fitted to four photographs at once, which put the axles on round imperial pitches: the smokebox
  swept down to the board in a concave curve, the flared copper cap, brass dome and valve casing, air pump and
  reversing rod on the right, feedwater heater and feed pump on the left. All cylinders drive the leading axle;
  the valve gear is inside, so only its lever shows (`swing`, steamGear.ts). The engine is 12.18 m and the
  tender 6.30 m, split where the tank starts (18.48 m together). Lamps on the tender follow service photographs;
  the museum's has none. Pinned by `test/face-ns-3700.test.ts`.
- **ICR coach** (`nlIcrCoach.ts`, drawn by `nlIcrCoachBody.ts`). Turned half round the coach is the same: at its
  reader's left each side has the wide double door (1.45 m) under the roof's louvred intake, then ten 1.57 m windows,
  the narrow door and the toilet window. The side leans in above 1.97 m. `yellowBlue` is the ICRm (B 61 84 20-70 208-5):
  bright blue, one hopper window, white diamonds on the doors, the Belgian oval beside the logo; `yellowGrey` the coach
  as delivered (Brussels 1985, Maastricht 1986): deep blue, hoppers in bright frames, steel grab rails, a black logo;
  its foot line is blue too, only the roof is dark grey. First class has thin lines along the eaves and the yellow's
  edge. Pinned by `test/face-ns-icr-coach.test.ts`.

## Tests

`test/worldTrains.test.ts` (and its quarters), `test/loneJacobsCars.test.ts` (the Jacobs
units' lone cars), `test/seriesCabFace.test.ts` (the cab faces and the DE-I's square rear),
`test/vehicleEnds.test.ts` and the catalog sweep.
