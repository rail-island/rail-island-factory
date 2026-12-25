# Austria's units and coaches

**Covers** - the eleven Austrian units and coaches: what each is built on, its parameters, the measurements that matched it to its photographs, its references and what still differs.
**Code** - `generator/atUnits.ts` (`AT_UNITS`), `generator/atRailjet.ts` (with `atRailjetSkin.ts`, `atRailjetNose.ts`, `atRailjetCar.ts`), `generator/atObb4024.ts` (with `atObb4024Nose.ts`, `atObb4024Car.ts`), `generator/atObb4744.ts` (with `atObb4744Nose.ts`, `atObb4744Car.ts`), `generator/atObb4020.ts`, `generator/atObb4010.ts`, `generator/atObb5047.ts` (with `atObb5047Body.ts`, `atObb5047Nose.ts`, `atObb5047Gear.ts`), `generator/atObb5022.ts` (with `atObb5022Nose.ts`, `atObb5022Car.ts`), `generator/atWestbahnKiss.ts`, `generator/atHimmelstreppe.ts`, `generator/atCityShuttle.ts`, `generator/atNightjet.ts` (with `atNightjetNose.ts`, `atNightjetCar.ts`, `atNightjetMarks.ts`); `assets/obb-railjet/`, `assets/obb-4024/`, `assets/obb-4744/`, `assets/obb-4020/`, `assets/obb-4010/`, `assets/obb-5047/`, `assets/obb-5022/`, `assets/westbahn-kiss/`, `assets/noevog-himmelstreppe/`, `assets/obb-cityshuttle-dd/`, `assets/obb-nightjet/`
**See also** - [austria-trains.md](austria-trains.md) (the overview), [austria-locos.md](austria-locos.md), [shinkansen.md](shinkansen.md) (the series kit), [switzerland-trains.md](switzerland-trains.md) (the KISS and the Allegra)

## OBB Railjet (`proc-vehicle-obb-railjet`)

- **Built on** the series kit, unwired, for the body, doors and windows (`atRailjet.ts`); the cab is `atRailjetNose.ts`, paint, roof, skirts, underframe, bogies and gangways `atRailjetCar.ts`, both on `atRailjetSkin.ts`. The Nightjet starts from the figures in `RAILJET`. The 1116 Taurus is its own design.
- **Parameters**: `unit` `endCar` (control car Afmpz, default), `middleCar` (coach), `restaurant`, `train` (`cars` 3 .. 7, default 4); `livery` `obb`, `cd`. In the train the OBB set runs control car, first class, restaurant car, coaches; the CD set has its restaurant car second.
- **Figures** (de.wikipedia "Railjet 1. Generation"): 26.85 m control car, 26.50 m coaches, 2.825 m wide, 4.05 m high, bogie centres 19.0 m, 2.5 m wheelbase, 920 mm wheels, 230 km/h; 61 / 59 / 60 t; seats 27 / 80 / 10.
- **Recognisable by** the tall face under a domed brow, the dark hood round the windscreen, the quarter-round cab window, the paint's smooth curve round the leading bogie and the half-round damper plate over each bogie; the paint fields are cut into the skin, no sheet lies on another. The measurements stand in the modules, taken from cameras fitted to four photographs.
- **Deviations**: the restaurant car is laid out from distant views; the first-class car takes the coach's windows; the coupling car Bmpvz is drawn as a coach.
- **Triangles**: control car 14,200, coach 10,600, restaurant car 9,900 (outside); the distant model 74 - 94 a car.

## OBB 4024 Talent (`proc-vehicle-obb-4024`)

| | |
|---|---|
| Built on | the series kit (`generator/shinkansen.ts`): `generator/atObb4024.ts`, the cab in `atObb4024Nose.ts`, sides, roof, underframe and bogies in `atObb4024Car.ts`; test `test/face-obb-4024.test.ts` |
| Parameters | `unit` endCar / middleCar / train; `cars` 4 (default) or 3 (the 4023's length); `livery` obb (the delivery paint, default) / cityjet |
| Figures | 66.87 m over the couplers (end cars 18.685 m coupler to joint, intermediate cars 14.75 m joint to joint, from the 4023's 52.12 m), 2.925 m wide, crown 3.85 m (the hood over the cab 4.12 m, the roof boxes 4.28 m); Bo'2'2'2'Bo', Jacobs bogies at the joints; 116 t, 1,520 kW, 140 km/h; 199 seats + 252 standing |

- **Cab**: glass-fibre to a seam 3.62 m behind the tip; one mask (lamp panel, windscreen, display) in a U, a pillar
  sweeping round it to the roof, the triangular side window under it, the open coupler recess, the hollow plough.
- **Hood**: stands on the cab roof over the display with its lamp slot; slotted flanks fall back to 6.4 m.
- **Cars**: four, each with its own boxes, louvres and paint; high windows ahead of the end cars' door, low ones elsewhere; the
  first car carries the pantograph. Motor bogies under the cabs, own Jacobs bogies (`drawJacobsBogie`) under the joints.
- **Liveries**: delivery paint of 4024 103-6 (the red edges lean toward the last car), Cityjet of 4024 039-1. 12,800 / 13,400
  triangles (end car), 6,200 / 6,400 (intermediate car). Measurements are in the modules, photographs in `assets/obb-4024/`.

## OBB 4744 Cityjet (`proc-vehicle-obb-4744`)

| | |
|---|---|
| Built on | series kit (`atObb4744.ts`: `OBB4744`) with its own cab (`atObb4744Nose.ts`), sides, roof and conventional bogies (`atObb4744Car.ts`) |
| Parameters | `unit` (`endCar`, `middleCar`, `train`); one livery (Cityjet), so no `livery` or `cars` choice |
| Figures | Siemens Desiro ML, Bo'Bo' + 2'2' + Bo'Bo', 75.152 m over the couplers (end cars 25.18 m tip to coupler, middle car 24.79 m), 2.82 m wide, bogie centres 16.24 m, wheelbase 2.3 m, wheels 850 / 760 mm; 2,600 kW, 160 km/h, 145 t (end 52 t, middle 41 t); 254 seats |
| Number | 4744 036 (the photographed pantograph car) |

- **Cab** (cameras fitted jointly to the six photographs): a white shell in one round arc to the roof 2.6 m behind the coupler,
  the sunken black screen between two nearly parallel red strips under a curved cowl; lamp units, buffer blocks, plough.
- **Side**: a long unbroken dark strip between the bogies, higher windows over them; one doorway on an end car, two on the
  middle car (the 4746 has six a side). The red blends over orange in four flat bands; outlined "cityjet" on the end cars.
- **Differs**: the cars keep 25.18 / 24.79 m, the photographs give about 24.5 / 26.1 m, so features are stretched 4 %; the
  middle car's bogies stand 3.2 m inside its body's ends as photographed. Photographs and measurements: `assets/obb-4744/`.

## OBB 4020 (`proc-vehicle-obb-4020`)

- **Built on** the series kit with its own cab face (`generator/atObb4020.ts`, after the Renfe 440's
  module): the 6020 driving trailer and the 7020 trailer are the series, the 4020 motor car its
  `leadEnd` (own layout, cab-face number, 950 mm wheels on 2.5 m bogies, roof fittings, pantograph).
- **Parameters**: `unit` (`endCar` = the 4020 motor car, `middleCar` = the 7020, `train` = 4020 +
  7020 + 6020, the driving trailer at the rear), `cars` (`3`, `2` with `train`), `livery`
  (`original`, `trafficRed`). The driving trailer is built only in the train.
- **Figures** (de.wikipedia): Bo'Bo' + 2'2' + 2'2', 69.4 m over the couplers (23.3 / 22.8 / 23.3 m),
  2.872 m wide, 3.75 m high, bogie centres 16.0 m; 62.4 / 32 / 33 t, 1,200 kW, 0.7 m/s2, 120 km/h;
  56 / 64 / 64 seats, 600 places in a unit.
- **Shape** (6020 304 side-on by a projective fit, 4020 254, both cab sides side-on at about
  240 px/m, 4020 246 head-on): the face upright to the lamp band (1.79 m), leaning back about
  15 degrees to the roof lamp, the dome reaching the crown 0.78 m behind the tip; the windscreen
  (2.06 - 3.0 m) and the display in a trapezoid frame 2.38 m wide at its foot, 2.08 m at its head;
  head lamps at the corners, tail lamps inboard, the Scharfenberg coupler in its yellow frame.
  Doors (1.75 m between frames, a narrow window in each leaf) at 6.3 and 15.25 m behind the tip of
  both end cars; the driving trailer has two windows behind the cab, the motor car the crew door
  and one window; four windows between the doors and three behind; the 7020 three, door, four,
  door, three; windows 1.15 m at a 1.6 m pitch, 2.03 - 2.9 m. The cab window high (2.45 - 3.2 m)
  1.42 - 1.96 m behind the tip with the handle panel ahead of it. The motor car's roof: the
  resistors' mesh cage behind the cab, three louvred housings, the single arm 13.4 m behind the
  tip, its knee trailing; the trailers' roof ventilators.
- **Liveries**: `original` (4020 095-8 / 6020 095-3; 6020 095 in 1988): ivory, the blue window band
  (1.9 - 3.1 m), stripe (1.24 - 1.4 m) and eaves line, the blue cab panel with its leaning edge and
  the even ivory gap behind it, the blue lower front with the white S-Bahn "S", the blue frame.
  `trafficRed` (4020 310-1 / 6020 314-8, the repaints from 2004): light grey between the doors,
  red ends (the cab end to an edge leaning before the first door, square behind the second door
  and outside the 7020's doors), the grey front over the red lamp band with "OBB".
- **Deviations**: the face numbers and the lettering are ASCII ("OBB" with two dots for the
  umlaut); the 1993 - 2004 grey-white repaint with the white "smile" is not offered (same pattern
  as `original`); the half-drop windows' sashes are not drawn; the 2-car train (motor car and
  driving trailer, as 4020 056 ran in 1991) is offered as the shortest train. Motor car 15,481
  triangles, the three-car train 39,646; the distant model 94 a car.
- **References**: `assets/obb-4020/` (ten Commons photographs, SOURCES.md).

## OBB 4010 Transalpin (`proc-vehicle-obb-4010`)

- **Built on**: the series kit (`generator/shinkansen.ts`) with its own cab face (`generator/seriesCab.ts`),
  `generator/atObb4010.ts`: the 6010 driving trailer as the end car, the 7010 as the intermediate car and
  the 4010 power car leading through `leadEnd` (its own length, layout, grilles, bogies, pantograph and
  roof); the design maps its own `unit` values onto the kit's. No kit change.
- **Parameters**: `unit` - `powerCar` (default, 4010), `middleCar` (7010 open second), `endCar` (6010
  driving trailer), `train`; `cars` 3 - 6 (default 4) with `train`: the power car, 7010s, the driving
  trailer turned at the rear. `livery` - `blueIvory` (default; ultramarine and ivory with the Pflatsch,
  4010 027-3 / 6010 012-0) and `trafficRed` (the 1990s Valousek scheme, 4010 008-3 / 6010 008-8).
- **Figures** (German Wikipedia "OBB 4010"): 149.12 m in six cars - power car 16.82 m, intermediate cars
  26.4 m, driving trailer 26.7 m (buffers at the cab ends, centre couplers between the cars); `game` 64 t
  power car, 44 t intermediate car, 43 t driving trailer (283 t in six), 2,500 kW, 150 km/h. Width
  2.83 m and crown 3.85 m are estimates from the head-on photographs (not published).
- **Face** (head-on 4010 021, about 200 px/m from the buffer spacing; 4010 027 three-quarter): upright to
  the windscreens' foot (2.34 m), the two windscreens leaning back about 9 degrees to 3.2 m, the dome
  rounding back 1.0 m to the crown; corners rounded 0.42 m in plan; the corner windows wrapping round onto
  the cab sides to 0.98 m behind the tip; the round head lamps (1.9 m) over the tail lamps (1.6 m) on
  their rings at lat 1.0; the top lamp's round housing standing forward off the dome with the red marker
  under it; rectangular buffers.
- **Sides** (projective fits on 4010 008 and 6010 008, the Leoben photograph): power car - cab door and
  its high window, two louvred grilles, the luggage door and window, two grilles, two narrow windows by
  the gangway; the unpainted brake resistor housing on the roof from 2.4 to 8.6 m behind the tip, 0.22 m high, the single-arm
  pantograph at 11 m (knee to the inner end), Bo'Bo' 9.0 m apart. Driving trailer - cab door, luggage
  window, door at 6.6 m, seven saloon windows at a 2.3 m pitch, rear door. 7010 - a door at each end,
  eleven windows 1.22 m wide at 1.95 m. Bogies 19.0 m apart on the coaches.
- **Paint**: blueIvory - ivory with the blue window band (2.08 - 3.23 m), an ivory and a blue line under
  it and a blue line at 1.19 - 1.3 m; the face blue under the ivory dome with an ivory and a blue line
  over the windscreens, the lamps on red fields framed in ivory, the white Pflatsch and number; the face's
  blue sweeping back onto the cab side down to the low line. trafficRed - red, the grey-white band
  1.33 - 1.77 m (across the face under the lamps), red, the umbra grey window band 2.0 - 3.11 m starting
  behind the cab window, umbra grey round the windscreens and corner windows.
- **References**: `assets/obb-4010/` - eleven Commons photographs (SOURCES.md), 1970 to 2008.
- **Deviations**: the brief's `bloodOrange` is not modelled: the class never wore it (de.wikipedia lists
  sapphire/ultramarine and ivory, then the Valousek traffic red, as do all photographs); `trafficRed` is
  the later scheme. The 1965 sapphire scheme with the wing emblem is folded into `blueIvory`. The
  compartment cars (7110, corridor and compartment sides differ) and the dining car (7310) are drawn as
  7010s: no photograph of their sides was found. Both sides of each car are the same. The corner windows
  stay glazed in both liveries (the rebuilt units had them closed). The distant model's 100-triangle
  budget drops the resistor housing; like every distant model it draws no pantograph.
- **Budget**: power car 15,498 (blueIvory) / 12,267 (trafficRed), driving trailer 15,662 / 12,179,
  intermediate car 9,412 / 9,120; six cars 66,164; distant model 100 a car, 496 for six.

## OBB 5047 (`proc-vehicle-obb-5047`)

- **Built on** its own modules: `atObb5047Body.ts` (sides, chamfer, roof, doors, windows; the paint is cut into the surfaces, no layer lies on another), `atObb5047Nose.ts`, `atObb5047Gear.ts`; the liveries, the design and its own distant model in `atObb5047.ts`.
- **Parameters**: `livery`: `trafficRed` (default, 5047 011-1), `valousek` (the 1987 delivery paint with the old emblem, 5047 001-2). 25.42 m over the buffers, 2'B', 840 mm wheels, 419 kW, 120 km/h, 43.7 t, 62 seats.
- **Measured** in one adjustment of eight photographs (rms 1.2 px; tables in the modules): two flat face panels meeting in a sharp knee at 1.82 m, the upper raked back 0.4 m to the roof's edge, bevels closing to a point at the knee; one door behind the cab window at each end of each side; eleven windows 1.94 - 2.96 m on a 1.94 m pitch, the ninth narrow and frosted on the right side.
- **References**: `assets/obb-5047/` (eleven Commons photographs, SOURCES.md).
- **Deviations**: the leading end's roof fittings repeat the rear end's, the only end photographed from above; the underfloor behind the skirts is guessed; the wheelbase (1.95 m) is measured, not published. Triangles: 13,078 (traffic red), 13,302 (Valousek) with the cabin; distant model 98 / 100.

## OBB 5022 Desiro (`proc-vehicle-obb-5022`)

Series kit figures and paints in `atObb5022.ts`, the cab in `atObb5022Nose.ts`, sides, roof, skirt and bogies in
`atObb5022Car.ts`; measurements are comments there, photographs in `assets/obb-5022/`. The DB 642 is drawn on its body shell and bogies: a change here moves both.
`unit` endCar / train; `livery` obb (delivery paint, 5022 007-8) / cityjet (the repaint since 2017, 5022 056-3). 41.7 m, 2.83 m
wide, B'2'B', 70.3 t, 2 x 315 kW (021 - 060 2 x 335 kW), 120 km/h, 117 seats. Triangles: 12,657 an end car (Cityjet 13,924), 22,606 a train (Cityjet 25,124); distant model under 100 a car.
Test: `test/face-obb5022.test.ts`. Deviations: the advertising paints, the door leaves' lettering and most small
inscriptions are left out; the underframe's middle and the inner ends are estimates (no photograph shows them).

## WESTbahn KISS (`proc-vehicle-westbahn-kiss`)

The KISS 2 of 2017 as set 4010 008 (Melk photograph), not the 2011 sets' face and paint: series kit figures in
`atWestbahnKiss.ts`, nose in `atWestbahnKissNose.ts`, sides, roof, underframe and bogies in `atWestbahnKissCar.ts`,
paint fields in `atWestbahnKissPaint.ts`; measurements are comments there, photographs in `assets/westbahn-kiss/`.
`unit` endCar / middleCar / train, `cars` 2 - 6: 150.0 m as six cars, 100.36 m as four, 2.8 m wide, 4.595 m high,
6,000 kW, 200 km/h, 296 t, 501 seats. Only a long set's third and fourth cars carry the stripes (car 3 from five cars on).
15,403 triangles (end car), 10,936 (middle car); distant models 98 a car. Test: `test/face-westbahn-kiss.test.ts`.
Deviations: the door pictograms, "First" lettering and small inscriptions are left out.

## Himmelstreppe (`proc-vehicle-noevog-himmelstreppe`)

- **Built on** the series kit (`generator/atHimmelstreppe.ts`; shinkansen.ts) with its own head
  (`atHimmelstreppeNose.ts`, the cab face's `own`) and script (`atHimmelstreppeScript.ts`); kit field
  `ownCabCoupler`: the head draws the coupler. The NOVOG ET 1 - ET 9 of the Mariazellerbahn (Stadler
  2012 - 2013, 760 mm gauge, 6.5 kV 25 Hz).
- **Parameters**: `unit` `endCar` (default), `middleCar`, `train` (always three cars); one livery
  (`novog`, ET 5).
- **Figures** (de.wikipedia "NOVOG ET1-ET9"): 50.74 m over the couplers (end cars 17.07 m, middle car
  16.6 m, the three bodies alike on the side photograph), 2.65 m wide (3.01 m over the mirrors), roof 3.5 m (3.55 m over the roof
  equipment), 770 mm wheels, Bo'2'2'Bo'; 75 t (end car 26 t with 600 kW, middle car 23 t), 1,200 kW,
  80 km/h, 0.9 m/s2; 116 seats (36 / 44 / 36).
- **Section**: upright sides to a fold at 2.75 m, a flank leaning in to a dark seam (3.24 m, +-0.95 m), the
  roof fairing over it.
- **Head** (the cameras of four photographs solved together, about 0.01 m left over): the grey shield leaning
  back 19 degrees with an octagonal windscreen (foot 1.59 m in the middle, corners at 1.10 m / 2.75 m and
  0.71 m / 3.19 m), the gold chamfered frame, the crease under the lamps (1.01 m, rising to 1.25 m), the
  receding chin, two ribbed crash boxes (0.35 - 0.70 m high, 0.34 m ahead of the crease), the plough and the
  coupler with its electric boxes under a cover plate; mirrors on posts beside the slanted cab window.
- **Sides** (Himmelstreppe1.JPG at 91.3 px/m, d behind the crease): cab window 0.41 - 1.73 m, the emblem, a
  narrow and two wide windows (sill 1.67 m), the door 8.63 - 10.25 m, two low windows to the joint and a third
  on one side only; the middle car's windows 2 high, 2 low, door, 1 low, 2 high. Grey from 1.0 m, from 1.63 m
  between cab and door.
- **Script**: "Die Himmelstreppe" in white, 5.6 m wide, outlines traced from the ET 6 photograph (strokes of
  varying width) and reading the right way on both sides; small in gold on the face's plate and the middle car.
- **Roof**: two single-arm pantographs on the middle car in dark wells 2.7 m inside its ends, the +X one raised.
- **References**: `assets/noevog-himmelstreppe/` (seven Commons photographs, SOURCES.md).
- **Deviations**: the middle car's trailer bogies are drawn under the joints, carrying both cars
  (`jacobsInset` 2.0 m: a lone car stands on its own bogie 2.0 m inside its inner end); on the
  prototype they stand under the middle car and the end cars hang on it, hidden by the skirts either
  way. The kit's 2.2 m bogies everywhere (trailers 1.9 m) on the game's one track gauge; the station
  names over the windows and the registered mark are left out; which side of the rear car has the third
  low window follows the side photograph. Test: `test/face-noevog-himmelstreppe.test.ts`.
- **Triangles**: end car 11,414, middle car 9,598, train 27,946; distant model 98 / 74 / 286

## OBB CityShuttle double-deck coach (`proc-vehicle-obb-cityshuttle-dd`)

- **Built on** the series kit (`generator/atCityShuttle.ts`; shinkansen.ts, seriesCab.ts), unwired
  (`traction: "none"`) like the Railjet: the driving trailer (80-33 / 86-33, "Wiesel" Steuerwagen) is
  the series' end car with a cab face, the coach (26-33) its intermediate car; both double-deck with the
  lower deck in a well between the doors (`lowWell`). One small kit change (below).
- **Parameters**: `unit` `drivingTrailer` (default), `coach`, `train`; `cars` 3 .. 5 (default 4) with
  `train`; `livery` `cityShuttle` (default), `cityjet`.
- **Figures** (de.wikipedia "OBB Nahverkehrs-Doppelstockwagen"): driving trailer 27.1 m, coach 26.8 m
  over the buffers, 4.632 m high, 2.8 m wide, bogie centres 20 m (2.5 m wheelbase, 920 mm wheels),
  140 km/h (the brief's 160 km/h is not in the sources); 49 / 48 t, 86 / 114 seats (the 4-car set 428).
- **The train** (`wieselTrain`): the driving trailer leading, coaches behind it, every second one turned
  so the red halves meet as on the Meidling photographs; the locomotive (its own design) couples at the
  rear. A driving trailer and up to four coaches is the usual set, so 3 .. 5 cars.
- **Sides** (projective fits along the coach at Moedling on its six lower windows, 86-33 033 and 102):
  both decks on one 1.7 m pitch, six lower windows (1.15 - 1.95 m) between the 1.6 m double doors
  5.17 m either side of the well's middle, eight upper windows (3.28 - 4.1 m) with the outer ones over
  the doors; each end section over a bogie has a small upper window over a narrow intermediate-level
  window, a wider one (1.97 - 2.95 m), the tall louvred locker and two intakes under the roof's edge.
  The driving trailer's front section: the cab side window behind the mirror housing in the grey band,
  one tall window, the destination box, the front door 4.6 m behind the face's join; its leading bogie
  under the cab (the face's skirt cut open over it). Door leaves white, one narrow window each.
- **The face** (head-on 86-33 100, 129 px/m; three-quarter 102, 80-33 008): the grey buffer beam to
  1.21 m with the rectangular buffers, the red lower face (two lamp pairs at 1.70 m, the grille between,
  the white OBB letters and number), the grey windscreen band 2.38 - 3.35 m raked about 28 degrees and
  its glass wrapping round the corners onto the cab sides (rear edge raked) inside the grey frame that runs back round the cab side window, the red cap raked about 45 degrees with the marker lamp and two
  grilles, its arched top (4.3 m in the middle, 3.95 m at the corners) under the grey roof, the horn on it.
- **The red head**: the face reaches 1.8 m behind its tip (86-33 102: the red begins on the side just ahead of
  the cab side window's grey frame, 4.5 m ahead of the front door), red from the beam to the roof except the
  windscreen band.
- **CityShuttle** (1997, OBB wordmark): light grey, the rear half red behind a diagonal across the
  well's middle (1.9 m behind it at the belly, 2.2 m ahead at the shoulder), the red OBB letters ahead
  of it, CITYSHUTTLE in white on the red end section. **Cityjet** (2019 - , 86-33 113): white over a
  red band to 2.05 m, black window bands, dark grey doors, the anthracite cap swept back over the cab
  sides behind a red line, the white band with the red OBB under the windscreen.
- **Kit change** (sliceBody.ts `sliceCabin`, additive): the cabin's width is taken only from slices that
  reach down to its floor, so a door in a double-deck well (floor 0.5 m) no longer collapses the cabin to
  nothing over the raised end sections; every other design builds byte-identical (hash diff empty).
- References: `assets/obb-cityshuttle-dd/` (ten Commons photographs). 15,716 triangles (driving
  trailer, CityShuttle; Cityjet 15,872), coach 11,914, the 4-car train 49,958; distant model 100 a car.
- Deviations: lettering in capitals (the kit fonts have no lower case "CityShuttle" / "cityjet"); the
  first series' red front half and raised Pflatsch emblem, the Wiesel and "Wiener Szene" lettering, the
  two blanked lower windows of the rebuilt driving trailers and the Cityjet's darker red line are not
  drawn; the louvred locker is drawn on both sides of every end section; the upper deck has no interior
  (the kit's cabin is the lower deck behind the doors).

## OBB Nightjet (`proc-vehicle-obb-nightjet`)

- **Built on** the series kit, unwired, for the body, doors and windows (`atNightjet.ts`); the cab is `atNightjetNose.ts`, paint, window rows, roof, skirts, underframe and end walls `atNightjetCar.ts`, the lettering `atNightjetMarks.ts`, on the Railjet's surfaces and bogies. Its `NIGHTJET` series is the older face the CD ComfortJet starts from.
- **Parameters**: `unit` `endCar` (control car Bfmpz, default), `middleCar` (multi-purpose car ABbmpvz), `couchette` (Bcmz), `sleeper` (WLAmz), `train` (`cars` 3 .. 7, default 4): the control car leads, the sleeping cars stand at the rear, their doors toward the locomotive.
- **Figures** (de.wikipedia "Nightjet"): coaches 26.5 m, the control car taken as the Railjet's 26.85 m, 2.825 m wide, 4.05 m high, 230 km/h; 70 / 30 / 40 / 20 places; the couchette car's 57 t from its plate, the other weights estimated.
- **Recognisable by** the flat, angular face with its crease under the black belt, the upright panes, slanted lamp clusters and louvred panel, the small framed cab window behind its black field, the red swoosh with the grey wedge; the plain grey end wall with its rubber tubes; each car's own windows (nine panes; a low-floor row; seven columns of mini cabins; ten cabins).
- **Checked by** `test/face-obb-nightjet.test.ts`. The measurements stand in the modules, taken from cameras fitted to the eight photographs in `assets/obb-nightjet/`.
- **Guessed**: the multi-purpose car between 7 and 12 m, the sleeping cabins' panes beyond 14 m, the sides no photograph shows (drawn as the others), and no number on the sleeping car, since none can be read.
