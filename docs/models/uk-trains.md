# The United Kingdom's trains

**Covers** - the twenty British designs of the eight-country plan and London Overground's Class 378 Capitalstar, the LMS Coronation, the GNR A1 and Raven's LNER A2, at their real size on the W6a gauge (`uk`; the A1 as built and the A2 stood over it): the InterCity 125 and 225, the Class 800 IET and the Class 390 Pendolino, the Eurostar e300, the Class 158 and the Class 142 Pacer, London's 1938 tube stock; the Class 55 Deltic, 37, 47, 66 and 86; the LNER A4 and A3, the GWR Castle, the LMS Black Five, the BR 9F and Stephenson's Rocket; the BR Mk1 coach. Their kits, figures, deviations and tests.
**Code** - `generator/ukUnits.ts` (`UK_UNITS`), `generator/brClass800.ts` (the Class 800's layout and liveries), `generator/brClass800Nose.ts`, `generator/brClass800Car.ts`, `generator/lnerA3.ts`, `generator/gnrA1.ts` (the LNER A3 and the GNR A1), `generator/lnerA2Raven.ts` (Raven's LNER A2), `generator/thompsonA1.ts` (the A1 as Thompson rebuilt it), `generator/gwrCastle.ts` (the GWR Castle), `generator/lmsBlackFive.ts` (the LMS Black Five), `generator/lmsCoronation.ts`, `generator/lmsDuchess.ts` (the LMS Coronation, streamlined and without the casing), `generator/br9f.ts` (the BR 9F and its tender), `generator/eurostar373.ts` and `generator/eurostar373*.ts` (the Eurostar's series, nose, cars and bogies), `generator/brClass142.ts`, `generator/brClass142Face.ts` and `generator/brClass142Gear.ts` (the Pacer's cars), `generator/brClass158.ts`, `generator/brClass158Face.ts` and `generator/brClass158Gear.ts` (the Class 158's cars), `generator/brClass390.ts`, `generator/brClass390Nose.ts` and `generator/brClass390Car.ts` cars, face and gear), `generator/brClass390.ts` (the Class 390's series and paint, its nose, its cars), `generator/lu1938Parts.ts`, `generator/ukLocos.ts` (`UK_LOCOS`), `generator/brClass37.ts`, `generator/brClass37Body.ts`, `generator/brClass37Nose.ts` and `generator/brClass37Under.ts` (the Class 37), `generator/brClass47.ts`, `generator/brClass47Body.ts` and `generator/brClass47Under.ts` (the Class 47), `generator/brClass55.ts`, `generator/brClass55Body.ts`, `generator/brClass55Nose.ts` and `generator/brClass55Under.ts` (the Class 55), `generator/brClass66.ts`, `generator/brClass66Body.ts` and `generator/brClass66Under.ts` (the Class 66), `generator/brClass86.ts`, `generator/brClass86Body.ts`, `generator/brClass86Roof.ts` and `generator/brClass86Under.ts` (the Class 86), `generator/loadingGauge.ts` (`uk`), `generator/worldSteamLocos.ts`, `generator/lnerA4.ts`, `generator/rocket.ts`, `generator/rocketKit.ts`, `generator/rocketBoiler.ts`, `generator/rocketEngine.ts`, `generator/rocketTender.ts`, `generator/rocketCrew.ts`, `generator/worldCoaches.ts`, `generator/lnerA3.ts` (the A3 and its corridor tender), `generator/brClass378.ts` (the Class 378's face, cars and livery), `generator/brIc225.ts` and `generator/brIc225Nose.ts` (the InterCity 225's cars and ends), `generator/brHst.ts` (the InterCity 125), `test/worldTrains.test.ts`, `test/lu1938.test.ts`, `test/ukPowerCars.test.ts`, `test/rocket.test.ts`, `test/brClass142.test.ts`, `test/brClass158.test.ts`, `test/brClass378.test.ts`, `test/brClass390.test.ts`, `test/face-br-class-390.test.ts`, `test/face-lner-a3.test.ts`, `test/face-class378.test.ts`, `test/face-br-ic225.test.ts`, `test/face-br-hst.test.ts`, `test/face-br-class-37.test.ts`, `test/face-br-class-47.test.ts`, `test/face-br-class-55.test.ts`, `test/face-br-class-66.test.ts`, `test/face-lms-black-five.test.ts`, `test/face-br-9f.test.ts`, `test/face-br-class-158.test.ts`, `test/face-br-class-142.test.ts`, `assets/br-*/`, `assets/lner-*/`, `assets/gwr-castle/`, `assets/lms-black-five/`, `assets/lu-1938-stock/`, `assets/eurostar-373/`, `assets/rocket/`, `assets/br-class-378/`
**See also** - [loading-gauge.md](loading-gauge.md), [shinkansen.md](shinkansen.md), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [world-coaches.md](world-coaches.md)

The catalog had no British train before; the archived webapp Eurostar is now the
`eurostar-373` design. Every design is filed under the United Kingdom.

## The designs

| id | title | kit | parameters | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-br-hst` | InterCity 125 | series, its own cab face and Mk3 cars (`brHst.ts`) | `unit`, `cars` 3 - 8, `livery` (`swallow`, `blueGrey`) | power car 17.79 m, Mk3 23.0 m; 200 km/h |
| `proc-vehicle-br-ic225` | InterCity 225 | its own cars (`brIc225.ts`) | `unit`, `cars` 3 - 8, `livery` (`intercity`, `lner`) | Class 91 19.4 m, Mk4 23.0 m, driving van trailer 18.83 m; 225 km/h |
| `proc-vehicle-br-class-800` | Class 800 IET | series, its own nose and fittings (`brClass800.ts`) | `unit`, `cars` 2 - 8, `livery` (`gwr`, `azuma`) | driving cars 25.85 m, intermediate 26.0 m, 2.7 m wide; 200 km/h |
| `proc-vehicle-br-class-390` | Class 390 Pendolino | series, its own nose, skirts and bogies (`brClass390.ts`) | `unit`, `cars` 2 - 8, `livery` (`virgin`, `avanti`) | tilting, 2.73 m wide; end car 24.8 m, middle 23.9 m; 225 km/h |
| `proc-vehicle-eurostar-373` | Eurostar e300 | series, cab face, Jacobs trailers | `unit`, `cars` 3 - 8, `livery` (`eurostar`, `eurostar2011`) | power car 22.15 m, trailer 18.7 m; 300 km/h |
| `proc-vehicle-br-class-158` | Class 158 | its own cars on bogies (`brClass158.ts`) | `unit`, `livery` (`regional`, `northern`) | two cars of 22.57 m, 2.70 m wide; 145 km/h |
| `proc-vehicle-br-class-142` | Class 142 Pacer | its own two-axle cars (`brClass142.ts`) | `unit`, `livery` (`provincial`, `northern`, `walesTeal`, `provincialBlue`, `metro`, `walesWrap`) | two cars of 15.45 m; 120 km/h |
| `proc-vehicle-br-class-378` | Class 378 Capitalstar | series, cab face (`brClass378.ts`) | `unit`, `cars` 2 - 5 | Electrostar, 2.80 m wide, end car 20.4 m, middle 20.1 m; 2,400 kW a five-car unit; 121 km/h |
| `proc-vehicle-lu-1938-stock` | London 1938 Stock | series, metro, cab face (`lu1938Face.ts`) | `unit`, `cars` 2 - 7 | tube profile, 2.62 m by 2.88 m; 72 km/h |
| `proc-vehicle-br-class-55` | Class 55 Deltic | its own cab surfaces (`brClass55.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`twoToneGreen`, `brBlue`) | Co-Co, 21.18 m, 2,460 kW, 160 km/h |
| `proc-vehicle-br-class-37` | Class 37 | its own cab surfaces (`brClass37.ts`) | `livery` (`green`, `brBlue`, `railfreight`) | Co-Co, 18.745 m, 1,300 kW, 145 km/h |
| `proc-vehicle-br-class-47` | Class 47 | its own body and bogies (`brClass47.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`twoToneGreen`, `brBlue`, `intercity`) | Co-Co, 19.38 m, 1,925 kW, 153 km/h |
| `proc-vehicle-br-class-66` | Class 66 | its own body and bogies (`brClass66.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`ews`, `freightliner`, `gbrf`) | Co-Co, 21.35 m, 2,385 kW, 120 km/h |
| `proc-vehicle-br-class-86` | Class 86 | its own body, roof and bogies (`brClass86.ts`; [recognisable-locos.md](recognisable-locos.md)) | `livery` (`brBlue`, `intercity`) | Bo-Bo, 17.83 m, 3,010 kW, 160 km/h |
| `proc-vehicle-lner-a4` | LNER A4 | steam | `unit`, `livery` (`garterBlue`, `brGreen`) | 4-6-2, 2.03 m drivers |
| `proc-vehicle-gnr-a1` | GNR A1 | steam, the A3's parts (`gnrA1.ts`) | `unit`, `livery` (`gnr`, `lner1470`, `lner`, `thompson`) | 4-6-2, 2.03 m drivers, engine 13.6 m; 1470 Great Northern as built in 1922, 4.06 m high with brown frames, the same engine as 1470N in LNER green, 4474 Victor Wild of 1928, all with the coal-rail tender; `thompson`: 4470 as rebuilt in 1945 (`thompsonA1.ts`), 14.41 m, blue, with a flush high-sided tender |
| `proc-vehicle-lner-a2-raven` | LNER A2 Raven | steam, own spec (`lnerA2Raven.ts`) | `unit`, `livery` (`lner`, `lner1930`, `ner`, `worksGrey`) | 4-6-2, 2.03 m drivers, engine 14.9 m, 22.25 m with the tender; 2402 City of York as new in 1924, 2400 City of Newcastle later, in North Eastern green in 1923 and in works grey; 4.04 m high, over the W6a gauge ([recognisable-trains.md](recognisable-trains.md)) |
| `proc-vehicle-lner-a3` | LNER A3 | steam | `unit`, `livery` (`appleGreen`, `brGreen`, `usTour`, `preserved`, `wartimeBlack`), `tender` (`corridor`, `coalRails`, `water`), `headboard` | 4-6-2, 2.03 m drivers, engine 13.6 m; 4472 as in the 1920s, 60103 with the double chimney and deflectors of 1961, 4472 on its American tour of 1969 and as preserved in 2004, 502 in wartime black; three tenders and a train headboard (`lnerA3.ts`) |
| `proc-vehicle-gwr-castle` | GWR Castle | steam, own spec (`gwrCastle.ts`) | `unit` | 4-6-0, 2.045 m drivers, Belpaire firebox, 19.86 m; 4079 Pendennis Castle |
| `proc-vehicle-lms-black-five` | LMS Black Five | steam, own spec (`lmsBlackFive.ts`) | `unit` | 4-6-0, 1.83 m drivers, tapered boiler and Belpaire firebox, 19.40 m; 45407 in BR lined black with the lion and wheel crest |
| `proc-vehicle-lms-coronation` | LMS Coronation | steam, own spec (`lmsCoronation.ts`) | `unit`, `livery` (`crimson`, `blue`, `black`; without the casing `duchess`, `brBlue`, `brGreen`, `brMaroon`, `lmsBlack`, `blueGrey`; streamlined `grey`) | 4-6-2, 2.057 m drivers, 22.50 m; streamlined: 6229 Duchess of Hamilton in crimson and gold, 6220 Coronation in blue and silver, 6245 City of London in wartime black, 6229 in the works grey of 1938; without the casing (`lmsDuchess.ts`): 6233 Duchess of Sutherland in LMS crimson, 46242 City of Glasgow in British Railways blue, 46233 in green, 46238 City of Carlisle in maroon with the yellow cab stripe of 1964, 6230 Duchess of Buccleuch in lined black, 6234 Duchess of Abercorn in blue-grey |
| `proc-vehicle-br-9f` | BR 9F | steam, own spec (`br9f.ts`) | `unit`, `livery` (`brBlack`, `eveningStar`) | 2-10-0, 1.52 m drivers, high boiler, double chimney, 20.17 m; 92203 Black Prince in black, 92220 Evening Star in lined green ([recognisable-steam.md](recognisable-steam.md)) |
| `proc-vehicle-rocket` | Stephenson's Rocket | steam, no cab, no valve gear | `unit`, `version` (`rainhill`, `rebuilt`) | 0-2-2, 1.435 m drivers; 47 km/h |
| `proc-vehicle-br-mk1-coach` | BR Mk1 coach | coach | `unit` (`tso`, `bsk`), `livery` (`crimsonCream`, `maroon`, `southernGreen`) | 20.27 m over the gangways, 19.66 m body; 145 km/h |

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
- **Coronation.** Its own module (`generator/lmsCoronation.ts`) on the steam kit's running gear, painted with the A4's
  skin cutting. The body's shape was read through the solved cameras of four photographs of 6229. The chimney is drawn
  at 3.99 m where the real one is 4.04 m (the `uk` gauge's 4.0 m). The two inside cylinders are not drawn; the outside
  pair drives the middle axle. 6220's blue is not measured: its photographs are black and white. Power is the 2,511 hp
  at the drawbar recorded in 1939 with 6234, an engine without the casing. Its features are in
  [recognisable-steam.md](recognisable-steam.md#lms-coronation), its tests in `test/face-lms-coronation.test.ts`.
  The livery also chooses the body: every livery of `DUCHESS_LIVERIES` is the engine without the casing
  (`generator/lmsDuchess.ts`), on the same running gear, tank and tender frames, measured on the side photograph of 6233.
  Its chimney and dome are held to 3.99 m too. The blue, the wartime black, the blue-grey and the works grey are estimates
  (no free colour photograph); the maroon is read off 46238 at Chester in 1964.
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
- **Rocket.** Its own parts on the steam kit's running gear: `generator/rocket.ts` with `rocketKit.ts`
  (measures, colours), `rocketBoiler.ts`, `rocketEngine.ts`, `rocketTender.ts` and `rocketCrew.ts`. `rainhill`
  follows the replicas: lagged boiler, the white chimney down to a low black bowl, its crown at 3.96 m (gauge; the
  working replica's is as low), black firebox, 35 degree cylinders on two beams. `rebuilt` is the original in the
  Science Museum: bare dark iron, 8 degree cylinders, a drum smokebox, a thin chimney, a wooden beam "No 1".
  The feed pump's ram rides on the right crosshead (`crossheadParts`, `cylinder.incline`: animation.md). The
  tender, its barrel across it, is the same for both. Test: `test/rocket.test.ts`.
- **Mark 1 coach.** Its own modules (`generator/gbMk1Coach.ts`, its shape, body, end and gear files beside it;
  [world-coaches.md](world-coaches.md)). Each type and livery is one photographed coach (assets/br-mk1-coach/SOURCES.md)
  with its number and bogies: BR1, and cast Commonwealth ones under the green brake second S 35464. The length is over
  the gangways' faces, which stand before the drawn-back buffers. The passengers' doors open, the guard's and luggage
  doors are drawn shut. Tests: `test/face-br-mk1-coach.test.ts`.
- **1938 Stock.** A metro on the series kit: no collector is drawn (the tube's conductor
  rails are not modelled); the bogies carry the shoe gear on its grey beam.

## The Eurostar e300

Measured on the photographs in `assets/eurostar-373/` (3104 and 3308 in the original scheme, 3211
and 3015 in the blue one) with cameras fitted to seven of them. `eurostar373.ts` holds the series,
`eurostar373Shape.ts` the nose's surface, `eurostar373Skin.ts` its painting, `eurostar373Nose.ts` the
nose, `eurostar373Car.ts` the sides and roofs, `eurostar373Bogie.ts` the bogies.

- **Nose** (5.05 m, one painted mesh behind an open cab face, as the TGV M's). The coupler hatch bulges
  0.75 - 1.48 m up with its dark seam and centre seam; over it lamp panels slant back to 1.82 m either
  side of the punched grille; the hood's seam arches over the bonnet 1.45 m back. The dark cap starts
  1.74 m back at the visor's lip; its windscreen is a rounded trapeze 1.16 m wide, well inside it.
  Under the bulge a recess, then the plough flaring forward and down to 0.2 m.
- **Paint.** `eurostar` (3104): yellow from under the lamps to the cap, ending as a point 0.85 m behind
  it, a red line over the cap and along the cantrail, yellow 1.07 - 1.33 m over the navy skirt, waves, star and
  name. `eurostar2011` (3211): grey nose, yellow only over the lamps with a white edge that runs on as the
  cantrail stripe, blue over a yellow line at 1.36 - 1.47 m that rises under the trailers' windows
  behind the first door, silver doors. The interim 2011 logo on the original paint is not drawn.
- **Power car.** 22.15 m; the front bogie 5.1 m behind the tip and the rear one 3 m from its inner end
  (14 m centres); a windowless crew door between tall handrails, four ribbed grilles (7.2 - 21.4 m),
  a ribbed roof with two dark intakes, the pantographs' open well. In a train the trailing power car
  raises its rear pantograph, the others stay folded; a lone power car raises one.
- **Trailers.** 18.7 m, lower than the power car (crown 3.45 m, the series kit's `trailerSection`; the
  photographs show them level with it), three wide windows and a door; the one beside a power car has
  a grille and stands on its own motor bogie 3 m inside that end (`jacobsTrailers`), the others on
  Jacobs bogies. The end trailers' real length (21.845 m) and the bar car are not drawn.

About 15,600 triangles the original power car, 16,000 the blue one, 7,900 a trailer.
`test/ukPowerCars.test.ts` checks the bogies, the Jacobs rake and the lower trailers.

## London 1938 Stock

Measured on the photographs in `assets/lu-1938-stock/`, with cameras fitted to four of them. The cars
(`lu1938Parts.ts`): three bays of four windows with hinged top lights, two double doors and a single one near each
inner end, every doorway cut up into the roof under a rain hood; rounded inner ends with a door and no gangway;
the black solebar and bogies 2.4 m from the ends with their grey shoe beams. The cab end (`lu1938Face.ts`): a bowed
face whose red ends in an arch, the outer windows' heads following it, the dome with its fan of slots over the door,
and the coupler, step beam, cocks and hoses under it. It is the A end of set 747 (10012) as at Amersham.
Tests: `test/lu1938.test.ts`, `test/face-lu-1938-stock.test.ts`.

## The locomotives

The Classes 37, 47, 55, 66 and 86 are drawn by their own modules, each livery after one photographed
locomotive: [recognisable-locos.md](recognisable-locos.md). `ukLocos.ts` registers them and re-exports
their build functions; none stands on the box locomotive kit any more.

## The Class 800 IET

The Hitachi AT300 on the series kit (`brClass800.ts`, `C800`) with its own nose (`brClass800Nose.ts`), car
fittings and bogies (`brClass800Car.ts`); measurements in the modules' comments, features in
[recognisable-trains.md](recognisable-trains.md). Driving cars 25.85 m, intermediate cars 26.0 m, bogie centres
17.0 m. `gwr` is 800 011, `azuma` 800 108. The paint is cut into the nose's own triangles; the kit's body is open
at the join (3.4 m behind the tip). Guessed: the intermediate car's roof and the louvres' places in the underframe
covers. The nine-car sets' unpowered trailers are not drawn. Driving car about 14,300 (GWR) and 15,700 (Azuma)
triangles, intermediate car 9,100; `test/face-br-class-800.test.ts`.

## The Class 142 Pacer

The series kit gives parameters and figures (`C142` in `ukUnits.ts`); `brClass142.ts` draws the cars on `dmuKit.ts`,
`brClass142Face.ts` the cab end (visor, three framed panes, lamp housings, bumper, plough and coupler, no buffers),
`brClass142Gear.ts` the two sprung axles, the underframe and the roof pod. Measured through cameras fitted to the photographs
(`assets/br-class-142/SOURCES.md`). Each car has a door by the cab on both sides and one by the inner end on its right
side; `provincial` and `provincialBlue` have the four folding leaves and round lamps as built, the Wales liveries the later
diode clusters. Side paint is laid on the section's facets, clear of the doorways (`sidePaint`). Guessed: the left side's
underframe and the exhaust's place. A car about 14,600 to 15,700 triangles; `test/brClass142.test.ts`, `test/face-br-class-142.test.ts`.

## The Class 390 Pendolino

The series kit's cars and parameters under its own nose (`brClass390Nose.ts`: the short domed cab on the
nose chart, its paint fields, lamps, mask and lettering), skirts, livery fields, roof and tilting bogies
(`brClass390Car.ts`), after `assets/br-class-390/`; the measurements stand in the modules. The body is drawn
3.87 m high, as the photographs show it, not the published 3.56 m. `virgin` is 390 013 of 2002, `avanti`
390 136 of 2019, each with its own nose paint (`C390`, `C390_AVANTI`). Every intermediate car is drawn as
the second car, and both pantograph cars of a train raise their arms (the kit's rule). `test/face-br-class-390.test.ts`.

## The Class 158

The Express Sprinter keeps the series kit's parameters and figures (`C158` in `ukUnits.ts`); its cars are drawn on the railcar
kit (`dmuKit.ts`) by `brClass158.ts` (body, layout, liveries, distant model), `brClass158Face.ts` (the nearly upright cab face,
the gangway standing 0.32 m before it from the coupler to 3.49 m, the rectangular lamp units, the black recesses, the one-piece
valance) and `brClass158Gear.ts` (bogies, underfloor equipment that differs by side, roof units); the measurements are comments
there. A lone car shows its inner gangway; `train` couples two under a bellows. The destination text is not drawn, and the
inner end wall and the exhaust's side are assumed. Tests: `test/brClass158.test.ts`, `test/face-br-class-158.test.ts`.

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
