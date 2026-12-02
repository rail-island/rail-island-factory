# Prague fleet

**Covers** - the trams, city buses and trolleybuses Prague (DPP) runs today that no other family models: each vehicle's module, its variants, sizes, references, game properties and deviations; how the fleet was checked against Prague's current fleet lists.
**Code** - `generator/pragueFleet.ts`, `generator/prague/`, `test/worldTrams.test.ts`, `test/worldBuses2.test.ts`, `test/worldFleet.test.ts`
**See also** - [world-trams.md](world-trams.md) (the tram kit), [world-buses.md](world-buses.md) and [world-buses-detail.md](world-buses-detail.md) (the bus kit and its detail), [trams.md](trams.md) (the Tatra T3 and KT8D5 already in the catalog), [buses.md](buses.md), [world-fleet.md](world-fleet.md)

## Prague's fleet and where each type lives

Prague's regular fleet as of late 2026 (cs.wikipedia "Tramvajová doprava v Praze",
"Autobusová doprava v Praze", "Trolejbusová doprava v Praze") and the model of each type.
A type with a model elsewhere keeps it; the rest are the drafts this page documents. The world
fleet's checks (test/worldFleet.test.ts) take the ids in this table as on the fleet list.

| Prague type | in service | model |
|---|---|---|
| Tatra T3R.P, T3R.PV, T3R.PLF | 266, 20, 87 | `veh-tatra-t3r-p` (this page) |
| Tatra T3M2-DVC | 6 | `veh-tatra-t3` (`t3m`, [trams.md](trams.md)) |
| Tatra KT8D5R.N2P | 62 | `veh-tatra-kt8` (`modern`, [trams.md](trams.md)) |
| Skoda 14T | 55 | `veh-skoda-14t` ([world-trams.md](world-trams.md)) |
| Skoda 15T | 249 | `veh-skoda-15t` ([world-trams.md](world-trams.md)) |
| Skoda 52T ForCity Plus | 34 | `veh-skoda-52t` (this page) |
| Tatra T2R (retro line 23) | 2 | `veh-tatra-t2` ([world-trams.md](world-trams.md)) |
| SOR NB 12 | 412 | `veh-sor-nb12` ([world-buses-2.md](world-buses-2.md)) |
| SOR NB 18 | 426 | `veh-sor-nb18` (this page) |
| Iveco Streetway 12M, 18M | 100, 52 | `veh-iveco-streetway` (this page) |
| Iveco Urbanway 18M Hybrid | 71 | `veh-iveco-urbanway` (this page) |
| SOR BN 12 | 51 | `veh-sor-bn12` (this page) |
| Solaris Urbino 10.5, 8.9 LE | 40, 39 | `veh-solaris-urbino-10` (this page) |
| SOR ICN 9.5 | 20 | `veh-sor-icn95` (this page) |
| SOR ENS 12, SOR TNS 12 (trolleybus) | 18, 4 | `veh-sor-ns12` (this page) |
| SOR TNS 18 (trolleybus), SOR NS 18 | 15, 1 | `veh-sor-ns18` (this page) |
| Skoda 36BB E'City, Skoda 36Tr (trolleybus) | 15, 1 | `veh-skoda-36bb` (this page) |
| Skoda-Solaris 24 m trolleybus | 20 | `veh-solaris-trollino-24` (this page) |
| Bozankaya SNG 12T (trolleybus) | 30 | `veh-bozankaya-sng12t` (this page) |
| Iveco Crossway LE City 12M-14.5M | 14 | `veh-iveco-crossway` ([world-buses-2.md](world-buses-2.md)) |

Not modelled: single vehicles outside the regular types (the Skoda 24Tr bought second-hand,
SOR BN 8.5, the Irisbus Crossway LE 12.8M withdrawn from accessible lines), the sightseeing
Tatra T4 and T3 Coupe, and service cars.

## The vehicles


### Iveco Urbanway (`veh-iveco-urbanway`)

- **Module** `generator/prague/ivecoUrbanway.ts`, a refined world bus (`detail: true`, own `extras`),
  references `assets/iveco-urbanway/` (DPP 5508, 5515, 5518 in Prague; DPMB 2038 in Brno).
- **Variants** `length`: `18m` ("18M", default; 17.97 m, two bodies jointed at 9.8 m, axles at
  2.77 / 8.125 / 14.8 m, doors at 0.35-1.65, 5.5-6.75, 10.45-11.7 and 15.55-16.8 m, the last behind
  the rear axle) and `12m` ("12M"; 12.06 m, axles at 2.77 / 8.89 m, three doors, the rear one
  behind the rear axle). `livery`: `dpp` ("Prague DPP", default: the PID livery of the 71 Urbanway
  18M Hybrids of 2024) and `dpmb` ("Brno DPMB": white with a red skirt, the CNG tanks' long
  roof pods).
- **Size** 2.55 m wide, body crown 2.92 m, the hybrid's rear roof pod to 3.39 m (published
  3.393 m); the published 17.91 m, wheelbases 5.355 + 6.675 m and overhangs 2.71 / 3.17 m
  (fr.wikipedia's technical table), plus about 6 cm for the 2024 face.
- **The face** (2024 facelift): the windscreen from 1.25 m (its frame from 1.21 m, about the lower 35 % of the face below it) with the display behind its top, the silver
  lip with the maker's name under it (1.0-1.19 m), corner clusters of two round lenses at 0.62-0.88 m with the daytime strip
  over them, the dark recess round the plate, fog lamps; PID's red half on the left (the right as seen from ahead) from the screen
  to the bottom with the fleet number, "pid" on the white half.
- **The sides**: glazing 1.2-2.56 m in a dark band along the sides only (the face keeps the body colour under the windscreen), white a light grey (#dfe1e3) as in daylight, red blocks round the wheels (1.95-4.64,
  6.9-9.35 and 13.19-15.67 m from the nose on the 18M) with a white line through them at 0.66-0.71 m,
  red stripes on the white cant rail over each block (2.64-2.77 m), measured on a 1-D projective
  fit of the side photo of 5518 (axles and tail).
- **The tail**: the dark upper panel with the route display, the grey plate with the name, the
  red left half with the number, the engine's mesh panel on the right, tall lamp clusters up the
  corners; roof hatches and the exhaust stack at the rear left.
- **Game** 16.7 t (12M 11.5 t), 210 kW, 80 km/h; OpenTTD 130 passengers (12M 100); country `fr`
  like the Iveco Crossway.
- **Triangles** 10,708 (18M DPP), 9,806 (18M Brno), 7,470 (12M DPP), 6,730 (12M Brno); budget
  15,000 jointed, 10,000 rigid.
- **Deviations**: the dark band (a lighter grey than the panes) shows the panes but no light frames; the
  lamp clusters are the kit's rectangles, not the facelift's swept shape; the rear plate under the
  dark panel is flat, not a V; the rear roof pod is centred where the real one sits to the right;
  no stickers or web addresses; Prague runs no 12M Urbanway (the 12M carries the same livery);
  door 2 and 3 positions read off three-quarter photos (approx.).

### SOR NB 18 (`veh-sor-nb18`)

`generator/prague/sorNb18.ts`, references `assets/sor-nb18/` (five DPP cars: 6630, 5096, 6772,
6802, 6609). A refined world bus (`detail: true`), no parameters: DPP Prague's livery only.

- **Nose**: the plan's corners rounded 0.55 m back along the side and 0.35 m across (`front.chamfer`).
- **Size** (cs.wikipedia infobox): 18.75 m long, 2.55 m wide, 2.9 m high (the roof units to 3.14 m);
  axles at 2.47, 8.65 and 15.22 m from the nose (wheelbases 6.18 + 6.57 m, overhangs 2.47 / 3.53 m),
  the rear axle driven (a pusher; the upright engine in the left rear corner).
- **Bodies**: front 0-10.0 m, rear 11.2-18.75 m, the joint's hinge at 10.6 m (the side photos put the
  front body's end 1.35 m behind the middle axle and the bellows about 1.2 m long).
- **Doors**: five double doors on the right, as every Prague car has (the three-door version was
  built for others): 0.2-1.45, 3.3-4.6, 6.15-7.45 (front body), 12.0-13.3, 16.3-17.55 m (rear body),
  measured with a projective fit through the published axles on the right-side photo.
- **Livery** (the head-on photo at 335 px/m): red skirt to 0.77 m, a white strip to 1.0 m round the
  sides and the nose's corners, the windows in a black band to 2.55 m; the nose black from the
  windscreen (1.27-2.70 m, its lower part lit glass, the 0.25 m destination display across its top with
  the route number, the destination and the metro symbol) down to 0.68 m in a mask narrowing between
  the white corners, the head lamps at the top of the red bumper, the plate and fog lamps in it, the DPP
  badge and the fleet number on the black. The tail white: the glazing band 1.83-2.6 m (the engine
  tower's louvred panel on its left, the rear window with the route number on its right), the louvre
  band of five slats, the maker's name, the plate on the engine lid at 1.15 m
  (`finish.rearPlateOnLid`), lamp columns from 0.77 m, the red bumper, two red marker lamps at the roof's corners.
- **Fittings**: the compact air conditioner over the cab, a saloon unit over each body, the engine
  tower's tall intake in the last bay on the left and a low louvre behind the rear arch, two hatches,
  ear mirrors.
- **Game**: 16 t (14.5-17.9 t published), 243 kW (Iveco Cursor F2B), 80 km/h; 150 passengers.
- **Triangles**: 11,939 exterior (budget 15,000, one joint).
- **Deviations**: the nose's corners are a plan chamfer (the elevation's top corners stay square);
  the windscreen is flat; the lamp columns are the kit's (reversing,
  red, red, amber bottom up; the real ones white-red-white-red); the windows are a regular 1.45 m
  pitch; the doors' leaves are the kit's glazed leaves.

### SOR BN 12 (`veh-sor-bn12`)

`generator/prague/sorBn12.ts`, references `assets/sor-bn12/` (DPP 4511 and 4539 of the 2018 batch;
Brno and Liberec cars for the shape only). SOR's low-entry 12 m bus of 2003-2022 on its B-series
body, which DPP runs on lower-demand and suburban lines. A refined world bus (`detail: true`), no
parameters: the PID livery the 2018-2019 cars wear.

- **Size** (cs/pl.wikipedia): 11.79 m long, 2.525 m wide, 2.95 m high over the raised rear; axles at
  2.35 and 8.53 m from the nose (wheelbase 6.18 m, overhangs 2.35 / 3.26 m), the rear axle driven,
  the engine under the rear floor.
- **The raised rear** (the "hump", hrb): the floor 0.36 m up to the centre door, 0.8 m over the rear
  axle, and the rear's roof 0.15 m over the low front's (2.8 m): a shell of its own (`hump()`) from
  over the centre door (6.3 m) to the tail, 1 cm proud of the low body's sides from 2.5 m up, with a
  rounded cap at its front whose slope carries the black band's climb, and its tail carrying the
  rear window's upper part and the red marker lamps. On the left a slanted pane (6.3-7.65 m) climbs
  from the front's sill (1.66 m) to the rear's (1.8 m), as on the Brno and Liberec photographs.
- **Doors**: two on the right (the DPP cars' layout): the 810 mm single-leaf glazed front door
  (0.3-1.2 m) and the 1,210 mm double door with white leaves glazed above 1.22 m (6.35-7.62 m),
  ahead of the rear axle (`perDoorStyle`), measured with a projective fit through the published axles
  on the right-side photo of 4539.
- **Windows**: the front's 1.66-2.54 m with pillars at 2.02, 3.46 and 4.86 m (the Brno left side),
  the raised rear's 1.8 m up behind the black of its side to 2.74 m, pillars at 9.02 and 10.32 m,
  top-hung vents.
- **Livery** (PID): white; the red skirt to 1.08 m with a dark line to 1.12 m; the windows in a black
  band from 1.62 m to 2.6 m (the raised rear's to 2.74 m), ending 0.3 m before the tail so the rear
  corner pillars stay white; the roof and the sides over the band blue (#2b63b9), the air
  conditioning blue. The nose (the head-on photo of 4511 at about 190 px/m): the windscreen from
  1.3 m with the dark display and its amber text behind its top; the white face over the red, square
  across at 1.1 m and dipping between the head lamps (0.55-0.73 m) to 0.74 m, the service flap's seam,
  the DPP emblem, "pid" and the fleet number on it, the plate between the lamps
  (`finish.frontPlateAt`), the SOR badge, low indicators; ear mirrors; wipers parked rising to the
  left. The tail: the rear window 2.0-2.74 m with the route number on its right, the louvre band with
  the SOR badge, the engine lid's seam with "SOR BN12" on its right, the lamp columns from 1.06 m,
  the red bumper with the plate on a dark recess (`finish.rearPlateOnLid`), reflectors; the engine's
  louvres behind the rear axle on both sides; the DPP emblem and "pid" on the white band.
- **Game**: 8.8 t empty, 194 kW (Iveco Tector), 80 km/h (approx.); 100 passengers (26-40 seats and
  75 standing published).
- **Triangles**: 9,224 exterior (budget 10,000, rigid).
- **Deviations**: the raised rear's front is a straight slope, not the real cap's curve; its sides'
  foot (2.5 m) shows as a 1 cm step in the black band; the rear window is two panes (the low body's
  and the raised rear's) 1 cm apart in depth; the side window pillars are the kit's thin gaps; the
  door leaves are the kit's sliding plug leaves (the real front door swings out); no second livery
  (the hired four-door cars of 2008 are gone); the side slogans and stickers are left out.

### `veh-skoda-52t` - Skoda 52T ForCity Plus

`generator/prague/skoda52t.ts` (`SKODA_52T`), references `assets/skoda-52t/` (car 9503 on line 12,
the front of 9506). Prague's newest tram: ordered by DPP in December 2023 (40 firm, options to
200), in passenger service since 3 November 2025, 34 in service by November 2026.

- **Size**: 31.99 x 2.5 x 3.6 m (length and width published; the height over the roof covers
  read off the photographs). Five sections of 9.5, 3.55, 4.29, 3.55 and 9.5 m with 0.4 m joints,
  from a projective fit of the right-side photograph to the published length, the end sections
  taken as alike. Single-ended, 100 % low floor, no parameters.
- **Running gear**: four bogies (1.8 m wheelbase, 640 mm wheels): the pivoting ones 4.2 m from
  each end, under the cab and the rear end, the part-pivoting ones mid section 2 and 4; the
  middle section floats. The skirts hang down over them (`skirted`). One single-arm pantograph
  3.7 m behind the nose, over the first bogie.
- **Doors**: five double plug doors on the right, black glazed leaves: two in each end section
  with a red panel between them (5.65 and 8.0 m from each end), one near the front of the
  middle section.
- **Nose** (`SKODA_52T_NOSE`, the new front, distinct from the 15T's): a flat face whose corners
  round back in a quarter metre; the windscreen leaning back about 0.35 m with its sides leaning
  in (2.2 m wide at the bumper, 1.95 m at the display's head) and wrapping round the corners,
  framed from the side by a grey pillar (a `taper` side field); the black cap over the display
  rounding over the cab roof (`cabRoof`); the black lamp mask (a nose `paintPanels` field) with
  two round head lamps and a tail lamp each side and the Skoda badge; the grey bumper with the
  red panel, the fleet number 9503 and PID's "pid" (`noseLabels`); one wiper parked at 36
  degrees (`wiperAngle`), mirrors on arms, route 12 on the display.
- **Livery** (DPP's new scheme): silver grey under the sill (1.26 m) and over the black window
  band (to 3.12 m); red blocks under the windows and red roof covers over the first section's
  rear (its front edge leaning forward), the whole middle section and the last section's front
  (`sideFields`); the fleet number high in the band behind the cab and "pid" in red on the
  bogie modules (`sideLabels`).
- **Game**: 48 t, about 720 kW (eight asynchronous motors; approx.), 70 km/h; OpenTTD 243
  passengers (70 seated), introduced 2025.
- **Triangles**: 11,830 (budget 30,000); distant model 466 (of 500).
- **Deviations**: the rear end is drawn as the front (no photograph of it); the driver's door
  and the grab rails beside the cab are not drawn; the side windows are laid out at the kit's
  pitch in the black band, not pane by pane; the roof covers are flat, with no equipment shown
  above them.

### Tatra T3R.P (`veh-tatra-t3r-p`)

`generator/prague/tatraT3rp.ts`, references `assets/tatra-t3r-p/` (eight photographs: 8218, 8418,
8446, 8538 and 8543 for the T3R.P, 8263, 8270 and 8754 for the T3R.PLF). Prague's most numerous
tram: Tatra T3 cars rebuilt by CKD Tatra and Pragoimex from 1999 (the T3R.PV looks the same).

- **Variants** (`variant`): `t3rp` "T3R.P" (default) and `t3rplf` "T3R.PLF", the rebuild with a
  low-floor middle section. One motor car; Prague's coupled pairs are not modelled.
- **Size**: 14.0 x 2.5 x 3.05 m, one body on two bogies at 3.8 and 10.2 m from the nose (6.4 m
  centres, 1.9 m wheelbase, 700 mm wheels); the diamond pantograph at 4.0 m (every photograph up
  to 2025 shows a diamond, none a single arm).
- **Sides**: three four-leaf folding doors on the right at 1.05-2.33, 7.42-8.72 and 11.68-12.92 m,
  three windows between the first two and two behind the middle one; eight windows on the left
  (the Bulovka and Kobylisy photographs). Heights measured on 8446 from the rail: a thin cream
  skirt from 0.3 to 0.62 m, the red belt to 1.57, windows 1.63-2.52, the cream band to the eave at
  2.7 and the cream dome over each end (`cabRoof`), the light grey roof most cars carry with a darker
  equipment box over the rear half.
- **Front** (`frontShape`, `nose`): the T3's round plan (half the body's width at the tip, full
  width 0.9 m back) narrowing further toward the eave so the dome's corners round off, the screen
  leaning back 0.2 m to the display, one large screen round the corners with two silver posts at 0.74 m, the LED display
  box on the dome (route 18 / 2), two round head lamps at 1.05 m, 0.66 m out, the fleet number in
  yellow between them (8218 / 8754), indicators on the corners, wipers and arm mirrors; the dark
  bumper strip (T3R.P) or a chrome one (T3R.PLF). The rear end has the rear window and tail lamps
  over the bumper, no display box.
- **T3R.PLF**: the current red and cream (8754, 2025) with the cream vee coming down the red apron
  to above the lamps (`faceFields`), the chrome bumper strip, the driver's air-conditioning box on
  the cab roof, and the windows either side of the middle door running down to 1.15 m (`lowSills`).
- **Game**: 16.9 t, 180 kW, 65 km/h (the T3R.PLF 18 t); OpenTTD 110 passengers (106), approx.
- **Triangles**: 8,842 (T3R.P) and 8,974 (T3R.PLF) of the 10,000 of a rigid tram.
- **Deviations**: the PLF's first silver and dark red livery (8263, 8270) is not a value; the
  doors' leaves carry one light each instead of an upper and a lower one; the wipers park toward
  the middle (the real ones both lean left); the side fleet number and DPP emblem are left out.
