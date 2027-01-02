# Germany's trains

**Covers** - the twenty German designs of the eight-country plan: the ICE 3, ICE 4, ICE T and ICE 2, the S-Bahn BR 423, the Desiro 642, the RegioShuttle 650, the Uerdingen railbus VT 98 and the Fliegender Hamburger; the BR 103, 101, 120, E 18, E 94, V 200 and 218 locomotives; the 01, 52 and Prussian P 8 steam engines; the Intercity coaches. Their modules, figures, the detail pass that matched each to its photographs, deviations and tests.
**Code** - `generator/deUnits.ts` (`DE_UNITS`, the units' registry), `generator/deLocos.ts` (`DE_LOCOS`, the locomotives' registry), one module per vehicle: `generator/deIce3.ts`, `deIce4.ts`, `deIceT.ts` (with `deIceTNose.ts`, `deIceTCar.ts`), `deBr423.ts` (with `deBr423Nose.ts`, `deBr423Car.ts`), `deBr642.ts` (with `deBr642Nose.ts`, `deBr642Car.ts`), `deBr650.ts`, `deVt98.ts` (with `deVt98End.ts`, `deVt98Car.ts`), `deSvt877.ts`, `deIce2.ts`, `deBr103.ts`, `deBr103Body.ts`, `deBr103Under.ts`, `deBr101.ts`, `deBr101Body.ts`, `deBr101Car.ts`, `deBr120.ts`, `deBr120Skin.ts`, `deBr120Body.ts`, `deBr120Roof.ts`, `deBr120Under.ts`, `deE18.ts`, `deE18Body.ts`, `deE18Gear.ts`, `deE94.ts`, `deE94Gear.ts`, `deV200.ts`, `deV200Skin.ts`, `deV200Body.ts`, `deV200Under.ts`, `deBr218.ts`, `deBr218Skin.ts`, `deBr218Body.ts`, `deBr218Under.ts`, `deSteam01.ts`, `deSteam01Parts.ts`, `deSteam01Tender.ts`, `deSteam52.ts`, `deSteamP8.ts`, `deSteamP8Parts.ts`, `deIcCoach.ts`; `generator/worldSteamLocos.ts`, `deIcCoachBody.ts`, `generator/worldCoaches.ts`, `test/worldTrains.test.ts`, `test/deE18.test.ts`, `test/face-drg-e18.test.ts`, `test/face-db-101.test.ts`, `test/iceTrains.test.ts`, `test/face-db-ice3.test.ts`, `test/face-db-423.test.ts`, `test/face-db-650.test.ts`, `test/face-db-ic-coach.test.ts`, `test/face-drg-svt877.test.ts`, `assets/db-*/`, `assets/drg-*/`, `assets/dr-52/`, `assets/kpev-p8/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [steam-locomotives.md](steam-locomotives.md), [world-coaches.md](world-coaches.md), [foreign-units.md](foreign-units.md) (the ICE 1), [mainline-electrics.md](mainline-electrics.md)

The catalog already had the DB 111, 212 and 628, the Dosto, the ICE 1, the DR 243,
the Berlin S-Bahn coach, the VT 18.16 and the Vectron; none is repeated here. Every
design is filed under Germany (`generator/factTable.ts`).

## The designs

| id | title | built on | parameters (default first) | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-db-ice3` | ICE 3 | series, own cab face (`deIce3.ts`) | `unit`, `cars` 2 - 8, `livery` (`dbIce`, `nsInternational`) | end 25.675 m, middle 24.775 m, 3.89 m high; 330 km/h |
| `proc-vehicle-db-ice4` | ICE 4 | series, own nose (`deIce4Nose.ts`) | `unit`, `cars`, `livery` (`dbIce`, `greenStripe`) | 29.106 / 28.75 m; 250 km/h |
| `proc-vehicle-db-ice-t` | ICE T | series, tilting section (`deIceT.ts`), own nose and car fittings (`deIceTNose.ts`, `deIceTCar.ts`) | `unit`, `cars`, `livery` (`dbIce`, `obb`) | 27.45 / 25.9 m, bogie centres 19.0 m; the end cars' pantographs; 230 km/h |
| `proc-vehicle-db-ice2` | ICE 2 | own cars and head (`deIce2.ts`, `deIce2Car.ts`, `deIce2Nose.ts`) | `unit` (`powerCar`, `coach`, `drivingTrailer`, `train`), `cars` (`2` .. `8`, `4`, with `train`) | 402 power car and 26.40 m 808 driving trailer with one shared head, coach, the full push-pull train; 280 km/h |
| `proc-vehicle-db-423` | DB 423 | series, own nose, doors and bogies, Jacobs (`deBr423.ts`) | `unit`, `cars` 2 - 4, `livery` (`sBahn`) | Bo'(Bo')(2')(Bo')Bo', end cars 18.24 m to the joint, middle cars 15.46 m, 67.4 m; one pantograph; 140 km/h |
| `proc-vehicle-db-642` | DB 642 Desiro | series, diesel, own cab, Jacobs (`deBr642.ts`) | `unit` (`endCar`, `train`), `cars` 2, `livery` (`dbRegio`, `erzgebirgsbahn`) | B'2'B', two cars, 41.7 m, 2 x 275 kW; 120 km/h |
| `proc-vehicle-db-650` | RegioShuttle RS1 | series, diesel, single, cab face (`deBr650.ts`) | `livery` (`dbRegio`, `odeg`) | 25.5 m over buffers, 2.9 m wide; 120 km/h |
| `proc-vehicle-db-vt98` | Uerdingen railbus VT 98 | series, diesel, single, cab face (`deVt98.ts`) | `livery` (`dbRed`, `orientRed`) | 13.95 m over buffers, 2.92 m wide, two axles 6 m apart; 90 km/h |
| `proc-vehicle-drg-svt877` | Fliegender Hamburger | series, diesel, cab face, Jacobs (`deSvt877.ts`) | `unit`, `cars` 2, `livery` (`drg`, `dbVt04`) | 2'Bo'2', two cars on three bogies, 41.92 m; 2 x 302 kW, 160 km/h |
| `proc-vehicle-db-103` | DB 103 | own body and bogies (`deBr103.ts`) | `livery` (`tee`, `orientRed`, `trafficRed`) | Co'Co', 20.2 m (103 216 - 245), 7,440 kW, 200 km/h |
| `proc-vehicle-db-101` | DB 101 | box locomotive, own profile (`deBr101.ts`) | `livery` (`trafficRed`, `intercity`) | Bo'Bo', 19.1 m, 6,400 kW, 220 km/h |
| `proc-vehicle-db-120` | DB 120 | electric, own skin (`deBr120.ts`) | `livery` (`orientRed`, `trafficRed`) | Bo'Bo', 19.2 m, bogies 10.2 m apart, 5,600 kW, 200 km/h |
| `proc-vehicle-drg-e18` | DRG E 18 | box locomotive, own profile and running gear (`deE18.ts`) | - | 1'Do1', 16.92 m, 1.6 m drivers, 3,040 kW, 150 km/h |
| `proc-vehicle-drg-e94` | DRG E 94 | own geometry (`deE94.ts`, `deE94Gear.ts`) | - | Co'Co' crocodile, 18.6 m, 3,300 kW, 90 km/h |
| `proc-vehicle-db-v200` | DB V 200 | own skin and body (`deV200.ts`), diesel | `livery` (`dbRed`, `orientRed`) | B'B', 18.53 m, 4.16 m high, bogies 11.5 m apart, 2 x 810 kW, 140 km/h |
| `proc-vehicle-db-218` | DB 218 | own skin and body (`deBr218.ts`), diesel | `livery` (`purpleRed`, `orientRed`, `trafficRed`) | B'B', 16.4 m, bogies 8.6 m apart, 1,840 kW, 140 km/h |
| `proc-vehicle-drg-01` | DRG 01 | steam, own spec (`deSteam01.ts`) | `unit` | 2'C1' h2, 2.0 m drivers, Wagner deflectors, 2'2' T 32 tender, 23.94 m; 1,670 kW, 130 km/h |
| `proc-vehicle-dr-52` | DR 52 | steam, own spec (`deSteam52.ts`) | `unit` | 1'E, 1.4 m drivers, the 52.80 rebuild with the T 30 tub tender, 22.975 m; 1,192 kW, 80 km/h |
| `proc-vehicle-kpev-p8` | Prussian P 8 | steam, own spec (`deSteamP8.ts`) | `unit`, `livery` (`kpev`, `drBlack`) | 2'C, 1.75 m drivers, T 21.5 tender, 18.585 m; 868 kW, 100 km/h |
| `proc-vehicle-db-ic-coach` | DB Intercity coach | own module (`deIcCoach.ts`, `deIcCoachBody.ts`) | `unit` (`avmz`, `bpmz`), `livery` (`tee`, `oceanBlue`, `intercity`) | 26.4 m over buffers, bogies 19.0 m, 200 km/h |
| `proc-vehicle-db-silberling` | DB Silberling coach | own module (`deSilberling.ts`) on the Intercity coach's end and section | `unit` (`bn`, `abn`, `hasenkasten`, `karlsruher`), `livery` (`silver`, `oceanBlue`, `mint`, `trafficRed`) | 26.4 m over buffers, bogies 19.0 m, 140 km/h (the Hasenkasten 120) |

The figures are the published ones (each `assets/<name>/SOURCES.md`): Wikipedia's
articles on each class, cited there, and the works drawings where one was found.
Seats are in `generator/openttdTable.ts`, the years in service in `generator/factTable.ts`, and both in
[openttd-figures.md](openttd-figures.md).

## The detail pass (2026-11)

Every design was reshaped from photographs with the detailed-vehicle skill
(`.agents/skills/detailed-vehicle/`): at least three photographs of the class and
livery, measured in px/m (or a works drawing), published figures overriding photo
estimates, and a render-and-compare loop. Each vehicle moved to its own module so
its geometry is stated in one place; the registries only list them. The kits were
only extended with optional fields whose defaults keep every other design
byte-identical (hash-checked): the series kit's `endCrownStep`,
`pantographsBesideEnds`, `tiltSection`, `doorGlassR`, `exhaustAt`, `bufferBeam`,
`rearEnd` and `exhaustInFittings` ([shinkansen.md](shinkansen.md)), the steam
kit's `bogieFrameMat` and `drawOnTruckFrame`
([steam-locomotives.md](steam-locomotives.md)), the car kit's single rounded door
window, `bufferBeam`, a window row's `glass` and the doors' `glassInward`
([us-transit.md](us-transit.md)).

### Units

- **ICE 3** (`deIce3Nose.ts`, `deIce3Car.ts`; paint and formation `deIce3.ts`; the AVE S-103 wears its own paint and
  roof on this shell, `NoseOwner`). One surface over the CRH3C's chart, 2.95 m wide, measured with nine fitted cameras:
  the wide glass oval with a clear lower pane and the dashboard behind it, the collar, the lamps and louvres in one
  slanted unit, the lounge window falling in one curve to its low front point, the lip under the coupler cover.
  Doors with an oval window; louvred skirts; dome and pantograph well on the second and next-to-last car, whose
  doors stand at both ends (the other cars have one a side). DB: 403 004-5 "Solingen"; NS: 406 051 "Amsterdam",
  4651, the NS mark. Deviation: the tail lamp is a bar under the head lamp (one lamp place in the photographs).
- **ICE 4** (`deIce4Shape.ts`, `deIce4Nose.ts`, `deIce4Car.ts`; paint and formation `deIce4.ts`). One surface fitted
  to seven photographs: the blunt hatch, the framed lamp panels under slats, the mask ending 3.4 m behind the tip under
  a white dome with the centre lamp, the slanted joint, arched fairings over both of the end car's bogies. The end
  car's roof rises from 3.87 to 4.1 m over its rear third. The middle car is the pantograph car, its roof lowered; a
  train's third car is the restaurant car, the rest powered cars. Sets 9026 (red) and 9034 (its end cars green).
- **ICE T** (`deIceT.ts`). The section tucked in under the belly and drawn in over a flatter
  roof (`tiltSection`); a short egg-shaped nose of its own, fitted to eight photographs at once,
  with a compact oval windscreen, slanted lamp clusters, a tall outlined coupler hatch and the
  stripe unbroken past the cab; one door a side about a third along each car; the end cars carry
  the pantographs in a roof well. Mark, city and number are each livery's own (`ICE_T_OBB`).
- **BR 423** (`deBr423.ts`, the front in `deBr423Nose.ts`, doors, roof and bogies in `deBr423Car.ts`). Unit 423 449
  of the S-Bahn Rhein-Main, its original front. Cameras solved on five photographs give the front: the screen sunk
  between red pillars that stand 0.1 m ahead of it, big clear oval lamps lying round the corners, the open coupler's
  recess. Three double doors a side on every car, 1.6 m wide, light grey from the sill into the light line; the dark
  sill runs uncut to the nose; the round S and "Bahn Rhein-Main" under the first window. The end bogies stand on
  2.2 m, the Jacobs bogies on 2.7 m. Test: `test/face-db-423.test.ts`.
- **Desiro 642** (`deBr642.ts`, the cab in `deBr642Nose.ts`, sides, roof and hatch in `deBr642Car.ts`). The body
  shell, window places and bogies are the OBB 5022's (`atObb5022Nose.ts`, `atObb5022Car.ts`): cameras fitted to
  four photographs put the class on them. Its own: the grey dome, the lamp panel with the DB sign, the grey window arch,
  the white stripe, the humped roof fairings, the hatch. DB Regio 642 620 has the first class (yellow line) behind the
  leading cab, the Erzgebirgsbahn's 642 055-8 behind the far one, its large name on each car's left side only. The lamps
  and the display lie on the panel's glass, not 0.25 m behind it. Test: `test/face-db642.test.ts`.
- **RegioShuttle RS1** (`deBr650.ts` on the RS1 kit `rs1Nose.ts` and `rs1Car.ts`, shared with the
  [CD 841](cd-841.md)). Cameras solved for four photographs put the class on that shape within about 2 px. The
  German units' own (`Rs1Kind`, the optional fields of `Rs1Front`): posts 0.26 m broad in the window bands, louvres by one door a
  side only, doors 2.87 m high at the head, fairings running down to the cabs, horn-shaped exhausts, the blue desk behind
  the windscreen. DB Regio 650 322 is red over the roof too; ODEG VT 650.62 has the yellow lines at their photographed
  lengths and the Schlaubetal arms. The far sides are the seen ones turned about. Test: `test/face-db-650.test.ts`.
- **VT 98** (`deVt98.ts`). `deVt98End.ts` holds the two ends, a cab face measured head-on: upright, corners
  rounded 0.42 m, big front windows and corner windows wrapping onto the cab sides, the gutter standing 45 mm
  out over them all round the car, the dome with the third headlamp's drum, wide buffer heads cut flat over and
  under with no beam (`ownCabCoupler`), hoses, control cable and screw coupling. `deVt98Car.ts` draws the
  four-leaf folding doors, the waist strip at 1.80 - 1.91 m, lettering, radiator louvre (left side), roof
  stacks, two single axles 6.0 m apart on leaf springs and the two engines. The liveries are two units: dbRed
  798 752-2 (flat grey strip, white buffer rims, mirrors), orientRed a Heidelberg car (ribbed strip, tail lamps).
- **SVT 877** (`deSvt877.ts`). `deSvt877Nose.ts` holds the nose, a surface solved with the cameras of the
  photographs: a long half ellipse in plan, three panes, the violet brow that dips behind the corner panes and
  climbs to the roof's edge, the bumper horns, an open arch over the leading wheel (`openBottom` of the cab face).
  877 a has the luggage door, six windows and a door by the joint, 877 b (`rearEnd`) eight windows. `dbVt04`
  is a second series (`SVT877_DB`) with DB's taller panes, dome lamp, horns and coupler; `deUnits.ts` picks it by livery.

- **ICE 2** (`deIce2.ts`). `deIce2Nose.ts` holds the head the 402 and the 808 share, a surface solved with the
  cameras of six photographs; they differ in the sill line behind the split flap. `deIce2Car.ts` draws the cars:
  closed crew door, grilles and roof well on the 402, one unbroken window band and doors with an oval light on the
  others, its own bogies; roof, grilles and lettering come from `ice1Cars.ts`. The train (`cars` 2 .. 8, default 4) is
  `dbIce2Train(n)`: the power car, `n - 2` coaches and the driving trailer turned at the rear; eight are the
  published half train (205.36 m). It is articulated by the ICE 1's `iceArticulated` (foreign-units.md). Game figures:
  a variant per length, the cars' weights added up and 4,800 kW; the distant model 100 triangles a car, 500 at most.

### Locomotives

- **BR 103** (`deBr103.ts`: liveries, roof, distant model; `deBr103Body.ts`, `deBr103Under.ts`). Only the long-cab
  batch 103 216 - 245, from cameras fitted to its photographs. An egg: foremost at the waist, falling back in
  plan and profile, the wide framed windscreen wrapped round it; the short cab window with a slanted front edge and
  a divider; two rows of louvres with upright slats; lamps in bullet housings; a squarer skirt under a ledge; bogies
  9.6 m apart with axle beams, coils, cylinders and sand boxes under the skirt. TEE is 103 237-4 as delivered
  (black emblem, buffer fairings, apron), orient red 103 228-3 (light panel), traffic red 103 233-3 (white band,
  grey skirt), the last two with the open buffer beam.
- **BR 101** (`deBr101.ts`, ends `deBr101Body.ts`, sides, roof and gear `deBr101Car.ts`). Measured with cameras fitted
  over four photographs (`assets/db-101/SOURCES.md`): one flat face 2.33 m wide with crisp upright edges, leaning 11
  degrees at its foot and 31 across the rectangular two-pane windscreen, smooth corner panels back to a crease before the
  slanted cab window; clear lamp units at the outer edges; an open headstock between corner fairings with step
  openings. Grey roof slopes in three sections with filter windows, lids over them, pantographs knees inward on the deck;
  bogies 11.0 m apart. Traffic red is 101 104-8; the light grey "50 years of IC" 101 013-1 has its emblem in a gap
  of the red stripe behind one cab's door.
- **BR 120** (`deBr120.ts`, `deBr120Skin.ts`, `deBr120Body.ts`, `deBr120Roof.ts`, `deBr120Under.ts`). Measured through cameras solved
  on five photographs (`assets/db-120/SOURCES.md`). The face leans back 19 degrees over its kink at 1.95 m and falls back under it; a tight
  brow and a roof sloping straight up to the machine room. The chamfer's louvre and two filter bays stand toward the end on the left of
  whoever faces it, so the sides are each other turned half round. An open buffer beam, two separate rail guards, lamps in round bezels; three
  coil springs over each bogie's middle with a lying damper, jack brackets and door ladders. Orient red after 120 141-7 (grey bib, pale
  filters, red pantographs), traffic red after 120 149-0 (white bars, grey foot band). Test: `test/face-db-120.test.ts`.
- **E 18** (`deE18.ts`, body `deE18Body.ts`, running gear `deE18Gear.ts`). Measured on the DR drawing of E 218 019 and
  through cameras solved on five photographs (`assets/drg-e18/SOURCES.md`). Cab ends semicircular in plan, 1.5 m deep,
  with three leaning windows over a ledge, white-rimmed buffers and a lamp on the roof's edge; the raised roof with its
  grilles and insulators. Four 1.6 m drivers behind plate frames with leaf springs and drive cups, sand boxes between
  them, and two 1.0 m carrying wheels: four turning units (`test/deE18.test.ts`). DR green after E 18 31.
- **E 94** (`deE94.ts`, running gear `deE94Gear.ts`). Measured through cameras solved on three photographs
  (`assets/drg-e94/SOURCES.md`). The fish-belly girder is a plate with its openings cut through, daylight in
  the middle ones; five upper and three lower louvre panels a side; cabs stepped in, with a corner face and a
  1 m visor; the ventilator off the middle; hoods with three louvred doors a side, front louvres at end 2 only.
  The bogies' deep outside frames hide the wheels but for their feet, behind sandboxes, axle covers and springs;
  hoods and buffer beams stay with the body, only the bogies turn. DB green after E 94 192
  (`test/face-drg-e94.test.ts`).
- **V 200** (`deV200.ts`, `deV200Skin.ts`, `deV200Body.ts`, `deV200Under.ts`, `test/face-db-v200.test.ts`). Measured through the
  solved cameras of five photographs. One net of rows makes the nose that swells over the skirt and curves back into the hood, and the
  leaning upper wall; paint and fittings are polygons in the head-on or side-on view. Two windscreens either side of one post, the
  silver V, dark grilled ovals close over the lamp pairs, the lettered emblem over the number, the blue-grey skirt cut out over
  the bogies with the barrelled tank between. Each livery follows its engine: V 200 007, and V 200 002 without ovals or emblem, its hood silver white with slate only in the nose's V.
- **BR 218** (`deBr218.ts`, `deBr218Skin.ts`, `deBr218Body.ts`, `deBr218Under.ts`). Measured through the solved cameras of
  five photographs. One skin over three plan curves carries the family's crease, level across the face and rising along
  the cab to the window band; the band's panes and grilles lie flush in it, its two sides differ, and each cab has a wide
  window on the driver's side and a narrow one opposite. The top lamp stands in its own housing on the dome. Each livery
  follows its engine: 218 209 has no exhaust hoods, 218 137 and 218 400 have the pair; lettering and brackets differ too.

### Steam

- **DRG 01** (`deSteam01.ts`, `deSteam01Tender.ts`). 01 118 with its original boiler, measured on the
  DEWAG side drawing (axles, boiler on 3.1 m) and its photographs: the domed door, Wagner plates bent
  in at the top, red wheels and rods, and the T 32 tender's cut corners, hatches and ladders.
- **DR 52** (`deSteam52.ts`, `test/face-dr-52.test.ts`). The DR's rebuilt 52.80 as 52 8154, never the wartime
  52: the preheater's flat-topped box ahead of the chimney, the bowed deflectors half a metre off the smokebox, the
  domed door with clamps, handwheel and headlight, the apron, cylinder, valve and steam chest in one tall black
  block (`cylinderDressing`) under slanted steam pipe casings, two square sand boxes round the steam dome, air
  reservoir and pump to the right, feed pump and pipes to the left, red rods (`eccentricMat`), and the
  round-bottomed T 30 tub tender on cast trucks. The tail lamps are guessed.
- **Prussian P 8** (`deSteamP8.ts`, `deSteamP8Parts.ts`, `test/face-kpev-p8.test.ts`). The domed door in its bolted
  ring, lanterns on the platform, tall cylinder blocks with the valve chest over them, open plate frames, the
  "Windschneide" cab, and the box tender with low coal boards set inside, open at the rear. 2455 Posen in KPEV green,
  38 2267 in DR black ([world-steam.md](world-steam.md)).

### Coaches

- **Intercity coaches** (`deIcCoach.ts`, drawn by `deIcCoachBody.ts`). `avmz` is the UIC-X compartment
  coach (Avmz 111, `intercity`: 109.5), `bpmz` the UIC-Z open coach (Bpmz 291, `intercity`: 294.5); each has its
  own doors, windows, steps, grilles and roof on one shell, end and MD 36 bogie. TEE and ocean blue show them as
  built (ends in the sides' colours, drop lights), Intercity as refurbished: dark grey ends between white corners,
  white down to 1.0 m, the red band broken at the DB logo. The gangway's tubes stand 0.12 m off the wall.
  Guessed: the ocean blue ends, a TEE Bpmz (never photographed), the numbers of both.
- **Silberling** (`deSilberling.ts`; a player's request, not one of the twenty). The n-Wagen in bare stainless
  steel, which the DB 628's `unit` coaches show only in their mint and red paint ([german-coaches.md](german-coaches.md)):
  staggered discs in two sheens stand for the peacock-eye brushing under the windows. `bn` second class, `abn` with
  five first-class compartments and the yellow line, `hasenkasten` the driving trailer BDnf 738 (an upright end,
  door between rubber posts under a visor, a small window each side), `karlsruher` the BDnrzf 740 (`drawFaceOn`).
  `silver` has black solebars, and orange wedges on the Karlsruhe cab; `oceanBlue` ocean blue solebars and that cab
  ocean blue and ivory. `mint` (light grey, the mint window band over a pastel line, a light front with a mint band
  under the screens) and `trafficRed` (light strips, light grey doors, the red up on the roof's shoulder, a grey
  cab front over red) paint the steel over, so they carry no brushing; their Karlsruhe cab car has a one-piece window
  where the luggage door was (`silberlingLayout`), as the photographs in `assets/db-n-wagen` show. The end shell, gangway, buffers and draw gear are the Intercity coach's (exported by
  `deIcCoachBody.ts`), the bogie its own MD 42. Its distant model takes up to 200 triangles, for the cab's paint.
  Guessed: what stands under the floor, the second-class coach's and the Hasenkasten's numbers,
  and the Hasenkasten's end in mint and red (no photograph of either was found).

## Deviations

- **Units.** The series kit has one wheel size and one wheelbase per series: the
  bogies of the SVT 877's joint use the end bogies'.
  Lettering uses the stroke font (capitals, thin). A lone ICE 4 middle car is always
  the pantograph car; the slogan of 9034 is set in capitals.
- **ICE 2.** Every coach is the second-class type; the restaurant car (807) and first class are not drawn. The roof of
  the 402 behind the cab is the ICE 1's, and the 808's number is too small to read on the photographs.
- **Locomotives.** The V 200's bogie wheelbase and the far side of its running gear are estimated. The E 94's hoods are part of
  the body (the real ones ride on the bogie frames). The E 18's air tanks and brake
  rigging are simplified.
- **Steam.** Each engine's own spec places boiler, domes and cab from its drawing or photos;
  pipework, air pumps and smokebox door dogs are simplified. The P 8's roof ends
  0.4 m short of the photographs' overhang, clear of the tender on curves.

## Tests

`test/worldTrains.test.ts` holds every new design to its country, to its loading
gauge's width, to the triangle budget and to its published length; the catalog
sweep (`test/catalogSweep.ts`) runs every per-design check on the defaults and a
sampled combination. `test/iceTrains.test.ts` holds the ICE 2's full train: its formations,
sections, joints and supports, length, budgets, distant model, game figures and the driving
trailer turned; `test/face-db-ice2.test.ts` holds its head, stripe and window band. `test/deE18.test.ts` holds the E 18's turning units on a curve, `test/face-drg-e18.test.ts` its face, roof and running gear.
