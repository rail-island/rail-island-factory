# The United Kingdom's trains

**Covers** - the twenty British designs of the eight-country plan and London Overground's Class 378 Capitalstar, at their real size on the W6a gauge (`uk`): the InterCity 125 and 225, the Class 800 IET and the Class 390 Pendolino, the Eurostar e300, the Class 158 and the Class 142 Pacer, London's 1938 tube stock; the Class 55 Deltic, 37, 47, 66 and 86; the LNER A4 and A3, the GWR Castle, the LMS Black Five, the BR 9F and Stephenson's Rocket; the BR Mk1 coach. Their kits, figures, deviations and tests.
**Code** - `generator/ukUnits.ts` (`UK_UNITS`), `generator/brClass800.ts` (the Class 800's cab face, layout and liveries), `generator/gwrCastle.ts` (the GWR Castle), `generator/lmsBlackFive.ts` (the LMS Black Five), `generator/br9f.ts` (the BR 9F and its tender), `generator/eurostar373.ts` (the Eurostar's power car face, sides and liveries), `generator/brClass142.ts` (the Pacer's cars), `generator/brClass158.ts` (the Class 158's cars), `generator/brClass390.ts` (the Class 390's face, layout and liveries), `generator/lu1938Parts.ts`, `generator/ukLocos.ts` (`UK_LOCOS`), `generator/brClass37.ts`, `generator/brClass37Body.ts`, `generator/brClass37Nose.ts` and `generator/brClass37Under.ts` (the Class 37), `generator/brClass66.ts`, `generator/brClass66Body.ts` and `generator/brClass66Under.ts` (the Class 66), `generator/brClass86.ts`, `generator/brClass86Body.ts`, `generator/brClass86Roof.ts` and `generator/brClass86Under.ts` (the Class 86), `generator/loadingGauge.ts` (`uk`), `generator/worldLocoKit.ts` (the `bonnets` nose), `generator/worldSteamLocos.ts`, `generator/lnerA4.ts`, `generator/rocket.ts`, `generator/worldCoaches.ts`, `generator/lnerA3.ts` (the A3 and its corridor tender), `generator/brClass378.ts` (the Class 378's face, cars and livery), `generator/brIc225.ts` and `generator/brIc225Nose.ts` (the InterCity 225's cars and ends), `generator/brHst.ts` (the InterCity 125), `test/worldTrains.test.ts`, `test/lu1938.test.ts`, `test/ukPowerCars.test.ts`, `test/ukLocoFronts.test.ts`, `test/rocket.test.ts`, `test/brClass142.test.ts`, `test/brClass158.test.ts`, `test/brClass378.test.ts`, `test/brClass390.test.ts`, `test/face-lner-a3.test.ts`, `test/face-class378.test.ts`, `test/face-br-ic225.test.ts`, `test/face-br-hst.test.ts`, `test/face-br-class-37.test.ts`, `test/face-br-class-66.test.ts`, `test/face-lms-black-five.test.ts`, `test/face-br-9f.test.ts`, `assets/br-*/`, `assets/lner-*/`, `assets/gwr-castle/`, `assets/lms-black-five/`, `assets/lu-1938-stock/`, `assets/eurostar-373/`, `assets/rocket/`, `assets/br-class-378/`
**See also** - [loading-gauge.md](loading-gauge.md), [shinkansen.md](shinkansen.md), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [world-coaches.md](world-coaches.md)

The catalog had no British train before; the archived webapp Eurostar is now the
`eurostar-373` design. Every design is filed under the United Kingdom.

## The designs

| id | title | kit | parameters | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-br-hst` | InterCity 125 | series, its own cab face and Mk3 cars (`brHst.ts`) | `unit`, `cars` 3 - 8, `livery` (`swallow`, `blueGrey`) | power car 17.79 m, Mk3 23.0 m; 200 km/h |
| `proc-vehicle-br-ic225` | InterCity 225 | its own cars (`brIc225.ts`) | `unit`, `cars` 3 - 8, `livery` (`intercity`, `lner`) | Class 91 19.4 m, Mk4 23.0 m, driving van trailer 18.83 m; 225 km/h |
| `proc-vehicle-br-class-800` | Class 800 IET | series, its own cab face (`brClass800.ts`) | `unit`, `cars` 2 - 8, `livery` (`gwr`, `azuma`) | driving cars 25.85 m, intermediate 26.0 m, 2.7 m wide; 200 km/h |
| `proc-vehicle-br-class-390` | Class 390 Pendolino | series, cab face (`brClass390.ts`) | `unit`, `cars` 2 - 8, `livery` (`virgin`, `avanti`) | tilting, 2.73 m wide; end car 24.8 m, middle 23.9 m; 225 km/h |
| `proc-vehicle-eurostar-373` | Eurostar e300 | series, cab face, Jacobs trailers | `unit`, `cars` 3 - 8, `livery` (`eurostar`, `eurostar2011`) | power car 22.15 m, trailer 18.7 m; 300 km/h |
| `proc-vehicle-br-class-158` | Class 158 | its own cars on bogies (`brClass158.ts`) | `unit`, `livery` (`regional`, `northern`) | two cars of 22.57 m, 2.70 m wide; 145 km/h |
| `proc-vehicle-br-class-142` | Class 142 Pacer | its own two-axle cars (`brClass142.ts`) | `unit`, `livery` (`provincial`, `northern`, `walesTeal`, `provincialBlue`, `metro`, `walesWrap`) | two cars of 15.45 m; 120 km/h |
| `proc-vehicle-br-class-378` | Class 378 Capitalstar | series, cab face (`brClass378.ts`) | `unit`, `cars` 2 - 5 | Electrostar, 2.80 m wide, end car 20.4 m, middle 20.1 m; 2,400 kW a five-car unit; 121 km/h |
| `proc-vehicle-lu-1938-stock` | London 1938 Stock | series, metro, flat domed cab | `unit`, `cars` 2 - 7 | tube profile, 2.62 m by 2.88 m; 72 km/h |
| `proc-vehicle-br-class-55` | Class 55 Deltic | box locomotive, bonnets | `livery` (`twoToneGreen`, `brBlue`) | Co-Co, 21.18 m, 2,460 kW, 160 km/h |
| `proc-vehicle-br-class-37` | Class 37 | its own cab surfaces (`brClass37.ts`) | `livery` (`green`, `brBlue`, `railfreight`) | Co-Co, 18.745 m, 1,300 kW, 145 km/h |
| `proc-vehicle-br-class-47` | Class 47 | box locomotive, raked | `livery` (`twoToneGreen`, `brBlue`, `intercity`) | Co-Co, 19.38 m, 1,925 kW, 153 km/h |
| `proc-vehicle-br-class-66` | Class 66 | its own body and bogies (`brClass66.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`ews`, `freightliner`, `gbrf`) | Co-Co, 21.35 m, 2,385 kW, 120 km/h |
| `proc-vehicle-br-class-86` | Class 86 | its own body, roof and bogies (`brClass86.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`brBlue`, `intercity`) | Bo-Bo, 17.83 m, 3,010 kW, 160 km/h |
| `proc-vehicle-lner-a4` | LNER A4 | steam | `unit`, `livery` (`garterBlue`, `brGreen`) | 4-6-2, 2.03 m drivers |
| `proc-vehicle-lner-a3` | LNER A3 | steam | `unit`, `livery` (`appleGreen`, `brGreen`) | 4-6-2, 2.03 m drivers, engine 13.6 m; 4472 as in the 1920s, 60103 with the double chimney and deflectors of 1961 (`lnerA3.ts`) |
| `proc-vehicle-gwr-castle` | GWR Castle | steam, own spec (`gwrCastle.ts`) | `unit` | 4-6-0, 2.045 m drivers, Belpaire firebox, 19.86 m; 4079 Pendennis Castle |
| `proc-vehicle-lms-black-five` | LMS Black Five | steam, own spec (`lmsBlackFive.ts`) | `unit` | 4-6-0, 1.83 m drivers, tapered boiler and Belpaire firebox, 19.40 m; 45407 in BR lined black with the lion and wheel crest |
| `proc-vehicle-br-9f` | BR 9F | steam, own spec (`br9f.ts`) | `unit`, `livery` (`brBlack`, `eveningStar`) | 2-10-0, 1.52 m drivers, high boiler, double chimney, 20.17 m; 92203 Black Prince in black, 92220 Evening Star in lined green ([recognisable-steam.md](recognisable-steam.md)) |
| `proc-vehicle-rocket` | Stephenson's Rocket | steam, no cab, no valve gear | `unit`, `version` (`rainhill`, `rebuilt`) | 0-2-2, 1.435 m drivers; 47 km/h |
| `proc-vehicle-br-mk1-coach` | BR Mk1 coach | coach | `unit` (`tso`, `bsk`), `livery` (`crimsonCream`, `maroon`, `southernGreen`) | 19.66 m; 145 km/h |

## Deviations

- **Class 378.** Drawn by `generator/brClass378.ts` on the series kit: its own cab face (`cabFace`),
  valance, coupler, window layout, roof units and gangway ends; what makes it recognisable and the
  measurements are in [recognisable-trains.md](recognisable-trains.md#br-class-378). The London
  Overground scheme is one livery, so no `livery` parameter: 378 204's as refreshed, black from the
  window sills to the orange cantrail line, white below, blue skirt, the door leaves orange (the
  livery's `doors`), yellow only on the lower cab front. The three- and five-car trains raise one
  pantograph, on the middle car as on the 378/2; the four-car train raises two (the series kit's
  formation rule). The 750 V third-rail shoes are not drawn. The seats (272 a five-car unit, tip-ups
  included) and the 2,400 kW are shared evenly over the cars.

- **Power cars.** The Eurostar's power cars are locomotives with a cab face (see "The Eurostar
  e300" below). The HST's Class 43 is its own module (`generator/brHst.ts`): a short
  steep cab face on the series kit, the nose under it and every fitting drawn by the module,
  bogies 10.29 m apart. Each livery is its own `ShinkansenSeries` (`hstSeries` picks it),
  since the two are painted apart: `blueGrey`, the original InterCity 125 scheme, is blue
  round the windscreen and cab with yellow only below the waist and on the cab's dome;
  `swallow` has yellow on the nose's front alone. Its features and measurements are in
  [recognisable-trains.md](recognisable-trains.md#br-hst), its tests in
  `test/face-br-hst.test.ts`.
- **A4.** Its own module (`generator/lnerA4.ts`) on the steam kit's running gear: the casing is one
  skin through half sections (`a4Ring`), painted by cutting its triangles along the livery's line, so the
  black front ends in a smooth lined edge. A livery carries its engine's state: 4468 with the whole valance and
  a plain tender, 60022 with the valance cut away and the corridor tender. The middle cylinder is not
  drawn. What each part shows: [recognisable-trains.md](recognisable-trains.md), `test/face-lner-a4.test.ts`.
- **InterCity 225.** The `IC225` spec keeps the parameters and figures; `brIc225.ts` draws the
  cars on the railcar kit and `brIc225Nose.ts` their ends: the Class 91 with its raked No. 1
  end and blunt No. 2 end, the Mark 4 coach, and the driving van trailer with its own body
  (seen in the `train` unit only). The leading Class 91 alone raises a pantograph. No gangway
  reaches the locomotive: that joint carries the coupler and its cables. Features and
  measurements: [recognisable-trains.md](recognisable-trains.md#br-ic225); checks:
  `test/face-br-ic225.test.ts`.
- **Rocket.** Its own parts (`generator/rocket.ts`, on the steam kit's running gear): the
  level 6 ft boiler with its black smokebox, the white chimney with its bands, crown and
  four stays, the firebox at the rear, the bar frame with its springs, and the two
  cylinders inclined at 35 degrees beside the firebox, the crosshead sliding along their
  axis to the front wheels' cranks (`cylinder.incline`, docs/models/animation.md). The
  tender is a four-wheeled wagon on an outside frame, the axles 1.7 m apart, with slatted
  sides, coke and the water barrel lying across. The chimney's crown stops at 3.96 m,
  inside the W6a gauge; the real one stood about 4.4 m high.
  The feed pump on the right side runs along the cylinder: its ram rides on an arm
  from the crosshead (`crossheadParts`, docs/models/animation.md), its pipes go to a
  clack on the boiler and back to the tender. A driver in tailcoat and top hat stands
  on the footplate with a hand on the regulator, a fireman shovels coke on the tender.
  `version`: `rainhill` is the engine of the 1829 trials; `rebuilt` is the 1830
  rebuild, its cylinders lowered to 8 degrees beside the firebox (the pump above
  them), a drum smokebox ahead of the boiler and a plain black chimney on it, 3.88 m
  high. The tender is the same for both.
- **1938 Stock.** A metro on the series kit: no collector is drawn (the tube's conductor
  rails are not modelled), nor the shoe gear on the bogies.

## The Eurostar e300

Measured on the photographs in `assets/eurostar-373/` (3104 and 3308 in the original scheme, 3211
in the blue one) and the published figures there. `eurostar373.ts` holds the series; `ukUnits.ts`
only registers it.

- **Nose.** A cab face (`E300_FACE`, seriesCab.ts) 4.5 m long: the white bumper bulging to the tip
  at 1.1 m with its seam over the top and down the corners and the coupler cover's centre seam,
  the lamp band (two dark lamp housings, head and tail lamps, the perforated grille between them),
  the long bonnet rising to the canopy's visor at 2.27 m, 2.2 m back, the wrap-round windscreen
  raked back to 3.2 m, the roof lamp on the canopy and the crown (3.95 m) at the join. The plan is
  round, the corners' depth growing from the blunt bumper to the bonnet. The dark plough under the
  bumper is a fitting.
- **Paint.** The yellow band across the lamps and over the bonnet climbs the canopy's sides and runs
  on as a line along the cantrail of every car; the dark canopy covers the windscreen and the cab
  roof; both edges are [y, d] tables (`YELLOW_FOOT`, `CANOPY_FOOT`) shared by the two schemes.
  `eurostar` (original, 3104): white, a lower yellow band over the dark skirt on the power car and
  the trailers, "eurostar" in yellow under the three navy waves. `eurostar2011` (the 2011 brand as
  the refurbished sets carry it, 3211): the nose, its lamps and grille without a dark housing, the
  plough and the skirts silver-grey, Eurostar blue above a
  yellow line on both car types, the blue's front edge leaning on the cab side, the white "e" and
  "EUROSTAR". The interim 2011 logo on the original paint is not drawn.
- **Power car.** 22.15 m; the front bogie 5.1 m behind the tip (under the machine-room door, as the
  photographs show; the TGV power car's 14 m bogie centres) and the rear one 3 m from its inner end;
  outlines of the number hatch and the cab door on the nose's side, the porthole, the machine-room
  door, then the long grille of three ribbed panels between lighter frames; roof air intakes behind
  the canopy and over the machine room. Two single-arm pantographs over the rear bogie (25 kV and
  DC): in a train the trailing power car raises the rear one, the other stays folded, and the
  leading power car keeps both folded; a lone power car raises one.
- **Trailers.** 18.7 m, lower than the power car (crown 3.45 m, the series kit's `trailerSection`),
  one door at the front end and nine windows a side. In a train they ride on Jacobs bogies between
  each other, and the first and last on a motor bogie of their own 3 m inside the end beside the
  power car (`jacobsTrailers`); a lone trailer stands on two bogies 3 m inside its ends. The longer
  end trailers (21.845 m), the bar car and the louvres over the motor bogie are not drawn.
- **Not drawn.** The running number on the cab side (it is on the body near the inner end, as the
  kit draws it), the canopy's red pinstripe, the third-rail shoes (removed in 2007).

About 14,400 triangles the original power car, 15,300 the blue one, 7,100 a trailer.
`test/ukPowerCars.test.ts` checks the bogies, the Jacobs rake and the lower trailers.

## London 1938 Stock

Measured on the photographs in `assets/lu-1938-stock/` (the South Ealing and Amersham
heritage unit, the London Transport Museum's car 10012). The body is the tube profile:
2.62 m wide, upright sides to the window and door heads at 2.3 m, then a low dome to the
2.88 m crown, painted the roof's oxide red over the body's LT red; the side number (10012)
in gold. The driving motor car (16.0 m over the couplers) and the trailer (15.5 m) stand on
bogies centred 10 m apart. Each side has double doors parting in the middle either side of
a bay of four windows, a single door near each end (the driving car's at its rear) and, on
the driving car, the cab door behind the cab; the leaves open (docs/models/doors.md).

The cab front (`lu1938Parts.ts`) is flat, its corners rounded in plan and its roof domed
down to it with the fan vent on the dome: the centre door between two windscreens, the set
number box (747) on it and the car letter beside it, the destination blind and the marker
and tail lamps on the left seen from ahead, grab handles on stand-offs, the headstock and
step under it and the coupler under the floor at 0.45 m. All the equipment hangs under the
floor between the bogies, as the type introduced. What keeps the red from reading flat is
laid on the shell (`bodyDetail`): a polished frame around every side window, the dark rain
strip along the side just under the roof's edge, and the roof's transverse panel seams every
1.3 m in a darker oxide. About 10,500 triangles the driving car.
`test/lu1938.test.ts` checks the profile, the domed cab, the layout, the body detail and
the budget.

## The diesels' cab fronts

The box locomotive kit draws one shape per nose type; `ukLocos.ts` (`FRONTS`, `withFront`) gives the
Class 55 and 47 their own ends over the kit's spec. The Class 37 left the kit for its own modules
([recognisable-locos.md](recognisable-locos.md#br-class-37)):

- **Class 55 Deltic.** A short nose (1.5 m) whose top slopes down from the cab to a front
  rounded in plan, a headcode box on its brow, and the windscreen leaning well back (0.6 m
  from the bonnet to the roof).
- **Class 47.** The raked end with the four-character headcode panel in the cab roof's dome
  over the windscreens, in place of the kit's top headlight.

Where a front sets the cab back, the cab door and side window move back with it so they stay
on the side wall. `test/ukLocoFronts.test.ts` checks the bonnets, the rake, the headcode
boxes and the cab doors in every livery.

## The Class 800 IET

The Hitachi AT300 on the series kit with its own cab face (`brClass800.ts`, `C800`), after the
photographs and the five-car side drawing in `assets/br-class-800/` (9.73 px/m on a 26 m car for the
layout; the heights from the photographs):

- **Body.** Driving cars 25.85 m, intermediate cars 26.0 m over the couplers, 2.7 m wide, the crown at
  3.65 m; the body side down to 1.1 m, the dark skirt and the grey underframe covers with their louvre
  grilles below it between the bogies.
- **Nose.** The face meets the body 4.0 m behind the tip (the drawing's cab door at 4.1 m). The yellow
  coupler cover is a pod standing 0.2 m out of the face (the face's `reshape`), a dark crease round it:
  head on (the Kentish Town photograph, 270 px/m at the cover) 1.84 m across, two thirds of the face,
  from the nose's foot to its arched top at 1.86 m. Its yellow front, 1.24 m across under the arch and
  narrowing to the foot (0.6 of the face head on), lies between flanks about 0.4 m wide either side
  (LNER red behind a white line, GWR green); the flaps' split is drawn. Above it the yellow panel to the
  windscreen's foot at 2.3 m, narrower than the windscreen; two stacked lamps in an oval black housing on
  each flank just under the windscreen's lower corners; the windscreen a trapezoid (1.6 m across at its
  foot, 1.3 m at its head) raked about 28 degrees to 3.2 m in a black surround, white beside it on the
  Azuma; one long wiper, the headcode light on the cab roof. The plan is rounded right across and drawn
  to a point (the flanks a parabola 0.3 m behind the centre line at the corners up to the windscreen's
  foot), reaching full width about 3 m behind the face low down. The cab side window is raked with the
  windscreen's side.
- **Layout.** The driving car: the cab door 4.05 m behind the tip, the operator's panel (GWR / LNER)
  and the passenger door at 7.45 m, six windows 1.44 m wide 1.92 m apart (the drawing's first-class
  end), the door 3.0 m from the inner end. An intermediate car: nine windows 1.98 m apart between doors
  1.8 m in from each body end. Single-leaf doors 0.9 m wide with a narrow window. Bogies 5.0 m in from
  the coupling planes (16.0 m centres), the leading one 5.0 m behind the tip.
- **Roof.** The pantograph on each driving car 3.55 m from its inner end, the leading one raised, the
  rear one folded (endPantograph, trailingLowered: the DPTS and DPTF of the real formation); the long
  equipment cover on the driving car, two air-conditioning units on each intermediate car.
- **Liveries.** `gwr` (800 011): dark green, the gold cantrail line running across over the
  windscreen, black round the cab side window, a silver-grey roof. `azuma` (800 108): white, the grey
  line under the windows, the red band round the windows between the doors on every car, the red sweep
  from the lamp up the cab side and back to the passenger door with "LNER" on it, the red lower nose
  round the cover with its white rim, the black cab roof, the orange cantrail line.
- **Not drawn.** The 9-car sets' unpowered trailers (every intermediate car carries a generator unit),
  the doors' grab rails, the pantograph well; the cab roof's black ends at the face's join. The distant model keeps the plain
  slices (no pod, no point).

About 14,700 (GWR) and 15,500 (Azuma) triangles the driving car, 8,600 - 9,100 an intermediate car.

## The Class 142 Pacer

The Pacer keeps the series kit's parameters and figures (the `C142` spec in `ukUnits.ts`), but
its cars are drawn by `brClass142.ts` on the two-axle railcar kit the CD 810 uses (`dmuKit.ts`,
`cabNose.ts`; docs/models/czech-dmus.md), after the photographs in `assets/br-class-142/`:

- **Body.** The Leyland National bus body: straight sides tucked in at the foot, the shallow roof on
  small shoulders, 14.65 m from the inner end wall to the cab face, 2.74 m wide (the real 2.80 m
  narrowed so the window frames stay within the W6a gauge's 2.82 m). One cab-side window, the
  double plug door behind it, seven saloon windows with their hoppers.
- **Cab.** A flat face, upright to the windscreens' sill and leaning back over the blind into the
  roof, its corners rounded: the yellow end wrapping round them, the black surround over the three
  windscreens (the driver's, the centre one, the second man's) and the destination blind, the lamp clusters (head, marker, tail) low either side,
  the horn grille, the number, the wipers; the buffer beam with buffers and a screw coupling, the
  life guards and hoses.
- **Running gear.** Two single axles 9.0 m apart (no bogies: the rig's two supports carry one
  axle each), each axle box between horn guides with a coil spring up to the solebar, a damper
  leaning in from the solebar and brake blocks on hangers either side of each wheel; the solebars,
  cable conduits, the engine, gearbox, silencer, cooler, batteries, fuel and air tanks and brake
  cylinders between the axles; the roof pod, its vents and the exhaust at the inner end.
- **Unit.** `train` couples two cars, the rear one turned, as two sections hinged at the coupling
  plane between them under a bellows; a lone car keeps its gangway and coupling bar.
- **Liveries.** `provincial` (chocolate and cream, the default), `northern` (navy and silver),
  `walesTeal` (Arriva Trains Wales: teal, the yellow line, the white panel from the door to the cab,
  its foot sweeping down toward the cab, pale door leaves), `provincialBlue` (BR Provincial: light
  blue at the windows, a white line, dark blue below), `metro` (West Yorkshire Metro: teal with lime
  and leaf-green triangles along the saloon) and `walesWrap` (Transport for Wales: the teal with a
  navy wrap under the saloon windows). A livery's panels, sweeps and triangles are convex polygons
  laid on the flat of the sides (`Paint.shapes`). Every scheme has the full yellow cab end; the
  three new ones have no OpenTTD preset yet.

`test/brClass142.test.ts` checks the parameters, each livery's car (length over the buffers, the
gauge, the budget, no coplanar faces), the three panes, the panel and each axle's spring, damper
and brakes, the two axles, the coupled unit's sections and supports and
the distant models' budgets.

## The Class 390 Pendolino

The Pendolino keeps the series kit and its parameters, but its own module (`brClass390.ts`) gives it the
real face, layout and paint, after the photographs in `assets/br-class-390/` (measurements in its
`SOURCES.md`):

- **Body.** The tilting section: 2.73 m wide at the belly (1.25 m), the side leaning in to 2.29 m at the
  shoulder (3.12 m) under a narrow roof to 3.56 m, the grey valance under the side's paint from 1.0 m.
- **Cab face** (`SeriesCabFace`). The coupler cover's front 0.95 m over the rail at the tip, the face
  rounding back over the teardrop lamp clusters (1.37 - 1.84 m) to the windscreen's foot at 2.13 m, the
  windscreen raked about 40 degrees to 3.0 m, the dome to 3.48 m at the join 4.5 m behind the tip and the
  roof to full height 1.6 m further back; in plan a broad U, 2.3 m wide at the lamps and the windscreen.
  The black mask with its two grilles, the yellow (Virgin's smile, Avanti's whole lower front) round the
  corners and up beside the mask to the cab's roof edge, the orange line over the windscreen, the coupler
  cover's seams, the marker lamp on the dome, two wipers.
- **Layout.** The cab door with its tall window behind the nose, a door at each end of every car, rounded
  windows (the kit's `windowCornerRadius`): the leading end car the first-class car's five windows, the
  rear one in a train the standard car's six (`rearEnd`), the intermediate car eight. Bogies 6.3 and
  21.3 m behind the tip, 17.1 m apart under the intermediate cars.
- **Roof.** The end car's housing behind the cab and the intermediate cars' over their front ends, with
  grilles; the single-arm pantograph on the intermediate cars (the kit's third car and third from last).
- **Liveries.** `virgin` (2002, 390 013): the red end leaning back behind the cab door to a pale sweep,
  silver cars with a red band under the dark grey roof. `avanti` (2019, 390 130): dark teal end cars with a
  darker field round the windows and a white inner end with a coral flash, white intermediate cars with
  their windows in a dark band and a teal rear quarter behind a coral wedge, the orange cantrail line on
  every car, the triangle and the name behind the cab. The Avanti livery is a series of its own
  (`C390_AVANTI`: its face and its paint on the cars); both share the parameters. The distant model shows
  the colour fields through the livery's `lodSideFields`.
- **Deviations.** Avanti's intermediate cars alternate teal and white at alternate joints; every
  intermediate car is drawn as the second car. Virgin's script logo, the name on Avanti's mask and the
  Avanti lion are not drawn. In a train both pantograph cars raise their pantographs (the kit's rule).

## The Class 158

The Express Sprinter keeps the series kit's parameters and figures (the `C158` spec in
`ukUnits.ts`), but its cars are drawn by `brClass158.ts` on the railcar kit the Class 142 uses
(`dmuKit.ts`, `cabNose.ts`), after the photographs and the diagram in `assets/br-class-158/`.

- **Body.** 21.9 m from the inner end wall to the cab front's foot, 22.57 m over the couplers,
  2.70 m wide: the sides tucked in at the foot, upright to the cantrail, the roof's wide radius to
  the 3.81 m crown. The cab-side window, a double plug door at each end of each side and nine
  saloon windows between them (the diagram's layout); the side number at the inner end.
- **Cab.** A flat face upright at the valance, then raked back as one plane from the lamps to the
  top (0.2 m over 1.95 m) and rounding into the roof, its corners rounded in plan: the gangway
  door in its black frame standing off the face, its leaf recessed (with a light in the Regional
  Railways scheme); either side one black surround holding the windscreen, the running number
  under the right one and the head, marker and tail lamps; the wipers; the valance sloping back
  under the face with the coupler pocket and the BSI coupler at 0.9 m.
- **Running gear.** Two air-sprung bogies 16.0 m apart about the car's centre (`unitBogie`),
  2.6 m wheelbase on 0.84 m wheels; the engine, transmission, silencer, cooler, fuel and air tanks,
  batteries and the air-conditioning plant between them; the air-conditioning unit with its grille
  on the roof behind the cab, three vents and the exhaust stack at the inner end.
- **Unit.** `train` couples two cars, the rear one turned, as two sections hinged at the coupling
  plane under a bellows; a lone car keeps its gangway.
- **Liveries.** `regional` (Regional Railways Express, 158 819, the default): light grey, the navy
  window band and the navy and light blue lines under it, grey door leaves, the yellow end down to
  the valance. `northern` (158 784): white, the blue panel over the cab end of each side back past
  the first saloon window, its rear edge leaning, white door leaves, the yellow front over a dark
  grey valance. Northern's emblem and circles are not drawn; the panel's curved edge is a straight,
  leaning one.

`test/brClass158.test.ts` checks the parameters, each livery's car (length over the couplers, the
gauge, the budget, no coplanar faces), the raked face with the two windscreens and the gangway
door, the doors and windows, the two bogies, the coupled unit's sections and supports and the
distant models' budgets.

## Tests

`test/ukPowerCars.test.ts` (the Class 91's, the Class 43's and the Eurostar's bogies, their noses without
a gangway frame, the warning panels, the Class 43's radiator grille, the IC225's leading
and the Eurostar's trailing pantograph),
`test/face-lms-black-five.test.ts` (the Black Five's door, taper, steam pipes, cylinder casings, curved platform and tender),
`test/face-br-9f.test.ts` (the 9F's face, deflectors, high boiler, cab, tender and liveries),
`test/face-gwr-castle.test.ts` (what makes the Castle recognisable, [recognisable-trains.md](recognisable-trains.md#gwr-castle)),
`test/rocket.test.ts` (the Rocket's inclined cylinders, its chimney in the gauge, every
parametric tender's wheels apart), `test/worldTrains.test.ts` (with the `uk` gauge: every British design within 2.82 m by
4.0 m) and, for each module's first design, the catalog sweep.
