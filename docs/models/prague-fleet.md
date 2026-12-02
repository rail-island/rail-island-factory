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
| Solaris Urbino 10.5 (IV), Urbino 8.9 LE (III) | 40, 39 | `veh-solaris-urbino-10` (this page) |
| SOR ICN 9,5 | 20 | `veh-sor-icn95` (this page) |
| SOR ENS 12, SOR TNS 12 (trolleybus) | 18, 4 | `veh-sor-ns12` (this page) |
| SOR TNS 18 (trolleybus), SOR NS 18 | 15, 1 | `veh-sor-ns18` (this page) |
| Skoda 36BB E'City 12, Skoda 36Tr T'City 12 (trolleybus) | 14, 1 | `veh-skoda-36bb` (this page) |
| Skoda-Solaris 24 m trolleybus | 20 | `veh-solaris-trollino-24` (this page) |
| Skoda 36BB E'City, Skoda 36Tr (trolleybus) | 15, 1 | `veh-skoda-36bb` (this page) |
| Skoda-Solaris 24m (trolleybus, the Solaris Trollino 24 body) | 20 | `veh-solaris-trollino-24` (this page) |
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

### Skoda 36BB E'City (`veh-skoda-36bb`)

- **Module** `generator/prague/skoda36bb.ts`, a refined world bus (`detail: true`, own `extras`),
  references `assets/skoda-36bb/` (DPP 3005 and 3008; the trolleybus 509 in Prague, in the PID livery
  and side-on and from the rear in Skoda's 2023 white livery; Ostrava 3758's face). Skoda Electric
  builds it on the body of the Turkish **Temsa Avenue Electron** (not a Solaris Urbino, as first
  assumed), with Temsa's face; country `cz`, maker Skoda.
- **Variants** `variant`: `bus` ("36BB", default: the E'City 12 battery bus, 14 at DPP since
  2021-2022) and `trolleybus` ("36Tr": the T'City 12 on the same body, DPP's 509 bought in 2024): two
  trolley poles hinged at 6.15 m in a gap between the roof covers, the lowered poles' rack over the
  tail, the covers 3.1 m high instead of the battery cover's 3.3 m.
- **Size** (cs.wikipedia infoboxes): 12.02 x 2.55 m, wheelbase 5.805 m, overhangs 2.757 / 3.433 m (axles
  at 2.757 and 8.562 m), 3.30 m over the battery cover (36Tr 3.42 m over the poles' base); the body's
  crown 2.98 m over the front dome.
- **Doors**: three double doors on the right at 0.3-1.55, 5.25-6.6 and 9.95-11.2 m (the last behind the
  rear axle), from a 1-D projective fit of photo 3005 over the axles; none on the left.
- **The face** (photo 3005 head-on, heights scaled between the windscreen's foot and the dome): the deep
  windscreen from 1.12 m with the clear glass to 2.28 m, black over it round the display (2.44-2.7 m)
  up to the black dome; under it the black V (0.93 m at the corners, down to the Skoda badge at
  0.77 m) with the pictograms and the fleet number; the slit lamps from the corners sloping down
  toward the middle; PID's red on the left half (the right seen from ahead) from the badge to 0.24 m
  short of the corner, the PID emblem on it, "pid" in red on the silver; the plate, fog lamps low in
  the corners. The face's paint is cut along the plan's rounded corners so it lies on the shell.
- **The sides**: silver (#d3d6d9) to the sill, the glazing in a black band from 1.13 m to the eave
  (photo 509 side-on at 93 px/m), starting behind the nose's rounded corners and ending 0.28 m before
  the tail (the tail's corner silver, the last bay a blank black panel); red blocks from the skirt to
  the band round the wheels at 1.62-3.9 and 8.0-9.9 m (projective fits of 3005 and 3008, both sides
  alike), red stripes on the roof covers' sides over them; the black dome over the cab to 1.5 m.
- **The tail** (photo 6 of 509): the black upper part from 1.6 m round the rear window, black edges
  down the corners, slim red lamp bars low in the corners (with the kit's lamp columns), the service
  flap in the lower middle.
- **Game** 36BB 13 t (approx.), 160 kW, 80 km/h; 36Tr 12.5 t (approx.), 65 km/h; OpenTTD 80
  passengers (36Tr 110); engine sound `electric-engine-converter`.
- **Triangles** 8,073 (36BB) and 8,303 (36Tr) of 10,000; distant model 72 and 92.
- **Deviations**: the black dome is the flat roof painted black, not the real bulging cap; the roof
  covers are straight sweeps; the slit lamps are the kit's horizontal cluster with a sloping inner
  piece, not one swept slit; the windows are the kit's regular 1.3 m pitch; no rear photograph of a
  PID-liveried car was found, so the tail has no red; the 36Tr's trolley gear under its covers is not
  drawn; the distant model shows no red blocks and no poles (the bus LOD's limits).

### Solaris Urbino 10.5 and 8.9 LE (`veh-solaris-urbino-10`)

- **Module** `generator/prague/solarisUrbino10.ts`, a refined world bus (`detail: true`, own `extras`),
  references `assets/solaris-urbino-10/` (DPP 2302, 2308, 2314 and 2326 for the 10.5; 2035, 2039, 2044
  and 2048 for the 8.9 LE; an Urbino IV 10.5 in Goetzis for the door positions and an Alpino 8.9 LE
  at a fair for the tail, both sisters). Country `pl` like the other Solaris entries.
- **Variants** `variant`: `urbino105` ("Urbino 10.5", default: the 4th-generation Urbino 10,5 of the
  2020 batch, 2301-2320, in DPP's red, white and black), `urbino105pid` ("Urbino 10.5 PID": the
  September 2021 batch, 2321-2340, in the PID livery) and `urbino89le` ("Urbino 8.9 LE": the
  3rd-generation low-entry midibus, 40 bought 2012-2015, 2031-2070).
- **Size** (cs.wikipedia infoboxes): the 10.5 10.55 x 2.55 m, 3.04 m over the roof shroud (the body's
  crown 2.9 m), wheelbase 4.45 m, overhangs 2.70 / 3.40 m, 22.5" wheels; the 8.9 LE 8.95 x 2.40 m,
  2.85 m (3.05 m over the air conditioning), wheelbase 4.07 m, overhangs 2.08 / 2.80 m, 17.5" wheels
  (0.8 m, `test/rolling.test.ts` takes the diameter per variant).
- **Doors** on the right, from projective fits of side photographs over the published axles: the 10.5
  three double doors at 0.36-1.71, 4.82-6.26 (ahead of the rear axle) and 8.26-9.65 m (behind it);
  the 8.9 LE two at 0.12-1.18 and 3.5-4.9 m.
- **The faces**, measured head-on (2308 and 2326 at 300-325 px/m, 2044 at 300 px/m): the light lower
  face's top is lower on the door side, where the windscreen reaches deeper for the kerb - 0.9 m
  rising straight to 1.12 m on the 10.5, 1.03 m curving up to 1.27 m on the 8.9 LE - drawn as strips
  over the black face, the windscreen's deeper part as glass strips under the kit's screen. Above it
  the face is black: the windscreen (to 2.55 / 2.42 m), the display (2.6-2.84 / 2.48-2.76 m) and its
  cap. The 10.5 (Urbino IV): the red bumper to 0.6 m (PID: light grey with PID's red block on the
  driver's half from 0.44 m up to the light face's top, the fleet number and the DPP emblem in white on
  it, "pid" and the pictograms on the grey), dark lamp pods at the corners running down into the
  bumper with three slats and a fog lamp, the Solaris badge, pictograms and the fleet number. The 8.9 LE
  (Urbino III): the red bumper to 0.58 m, the chrome strip with the maker's name between the lamp
  clusters (three lenses and the indicator each), the panel seams, the DPP emblem high in the middle.
  Only the face's flat part is black down to the light face's lowest point; the rounded corners are
  black only above its highest, so the side ahead of the front door stays light as photographed.
- **The sides**: DPP's red skirt to 0.8 m, the white belt, the glazing band from 1.22 m (10.5) or
  1.35 m (8.9 LE) in black (2314, 2035, 2048); PID's red blocks round the wheels (1.75-3.6 and
  6.3-8.2 m) with stripes on the roof's edge, approx.: no side photograph of the 2021 batch. The 10.5's
  engine louvre in the last bay on the left, the 8.9 LE's low on the right behind the rear axle (7.78-8.49 m).
- **The tails**: the Urbino IV's light lower panel under the black upper tail from 1.58 m (2302), the
  8.9 LE white with the big rear window and the louvred engine flap on the right of the lower panel
  (the sister); both with the red bumper and the lamps in a row low on each corner (`back.rowLamps`,
  the kit's lamp columns left out), red marker lamps high on the corners.
- **Roof**: the Urbino IV's shroud over the saloon (1.25-10.1 m, to 3.04 m); the 8.9 LE's air
  conditioning (2.95-4.75 m), the cooling over the tail and a hatch.
- **Game** 10.6 t, 220 kW (Cummins B6.7), 80 km/h; the 8.9 LE 9.0 t, 160 kW (approx.); OpenTTD 80
  passengers (8.9 LE 65), introduced 2016 (8.9 LE 2008).
- **Triangles** 8,297 (10.5), 8,759 (10.5 PID), 8,048 (8.9 LE) exterior of 10,000; distant model 80,
  72, 92.
- **Deviations**: the light face's top edge steps in 16 strips; the 10.5's white arch surrounds over the
  wheels (DPP livery) are not drawn; the roof shroud is a flat box, without the real one's grooves and
  dark visor; the side panes are the kit's pitch; the PID batch's sides follow PID's usual scheme, not
  a photograph; the distant model shows no PID blocks (a limit of the bus LOD); no stickers.

### Iveco Streetway (`veh-iveco-streetway`)

- **Module** `generator/prague/ivecoStreetway.ts`, a refined world bus (`detail: true`, own `extras`),
  references `assets/iveco-streetway/` (DPP 12M 4157 and 4184; 18M 5106, 5126, 5127 and 5164).
  Built by Otokar in Sakarya (Turkey) on its Kent C for Iveco Bus; country `fr` with maker Iveco,
  as the Iveco Bus Urbanway and Crossway (the factory's rule: the maker the type is known by).
- **Variants** `length`: `12m` ("12M", default; 12.0 m, axles at 2.7 / 8.6 m, three doors at
  0.3-1.6, 5.0-6.27 and 9.88-11.15 m, the last behind the rear axle) and `18m` ("18M"; Prague's
  18.75 m version, bodies 0-9.9 and 11.1-18.75 m, axles at 2.7 / 8.6 / 15.34 m, four doors at 0.3-1.6,
  6.15-7.42, 12.8-14.1 and 16.35-17.62 m: the second ahead of the middle axle, the rear body's two
  either side of its axle). Published (cs.wikipedia): wheelbases 5.9 m and 5.9 + 6.74 m, overhangs
  2.7 / 3.4 (3.41) m, 2.54 m wide, 3.245 m high over the air conditioning (the body's crown 3.05 m).
- **The face** (the original one: 12M 4101-4183 and the first 18Ms; later cars have a new mask with a
  red sweep, not modelled): the tall windscreen from 1.36 m with the display behind its top, the black
  mask from 1.0 m with the pictograms and the fleet number, PID's red block on the left half (the right
  as seen from ahead) from the mask to the bumper's foot, the thin dark lamp band low across the middle
  (0.53-0.63 m) rising to the corner lamps (0.6-0.76 m, the band's top 0.86 m at the edge), "IVECO",
  "pid" in red and the DPP emblem over it; the rest of the lower face light grey (the sides' black band
  starts 0.5 m behind the nose, clear of the rounded corners).
- **The sides**: the glazing and the cant panel over it in a black band from the sill at 1.42 m to the
  eave, light grey under it, red blocks from the skirt to the sill round the wheels (1.8-3.42, and on
  the 18M 7.55-9.9 and 14.25-16.3 m; the 12M's second 7.85-9.8 m; the left's first runs on to 3.9 m),
  red stripes on the roof's edge over them; measured with 1-D projective fits of the side photographs
  of 4157, 5106 and 5127 over the published axles.
- **The tail**: the black upper panel from 1.5 m with its foot's corners cut, the engine's louvre on its
  left half, the route display right of the middle, the name at its foot; PID's red left half under it
  with the fleet number, lamp columns on the corners, marker lamps at the roof's corners; the louvred
  engine flap low on the right behind the last door.
- **Roof**: an air-conditioning unit over each body (to 3.245 m), the engine's cooling low over the
  tail, hatches.
- **Game** 11.5 t (approx.), 228 kW (18M 17.8 t, 265 kW), 80 km/h; OpenTTD 90 passengers (18M 150).
- **Triangles** 7,867 (12M), 11,265 (18M); budget 10,000 rigid, 15,000 jointed.
- **Deviations**: the face's lamp band is drawn in straight pieces; the tail lamps are the kit's
  columns, not the real crescents; the panes are the kit's pitch, not photo by photo; the distant
  model shows the sides' dominant colours only (no red blocks, a limit of the bus LOD); no stickers or
  web addresses.

### SOR NS 18 / TNS 18 (`veh-sor-ns18`)

`generator/prague/sorNs18.ts`, references `assets/sor-ns18/` (TNS 18 105, 106, 107, 112 in
Prague; the NS 18 demonstrator 5998). A refined world bus (`detail: true`) on the NS body: SOR's
articulated city bus since 2018 (the NB 18's successor) and its trolleybus.

- **Variants** `variant`: `tns18` ("TNS 18", default: the battery-assisted trolleybus, DPP 101-115,
  delivered 2023-2024, line 58 Palmovka - Miskovice since February 2024, PID livery) and `ns18`
  ("NS 18": SOR's 2021 diesel demonstrator 5998, leased to DPP and taken into its fleet in January
  2026, in DPP's red, white and black; no poles, an air conditioner over the rear body and the
  engine tower's intake at the rear left).
- **Size** (cs.wikipedia): 18.75 m long, 2.55 m wide, overhangs 2.7 / 3.4 m, wheelbases 5.9 + 6.75 m
  (axles at 2.7, 8.6, 15.35 m, the rear one driven). The shell's crown 2.85 m, the window band
  1.06-2.72 m, the front body's full-width roof fairing (batteries, traction gear, air
  conditioning) to 3.15 m, the rear body's fairing round the poles' base to 3.02 m.
- **Bodies**: front 0-10.25 m, rear 11.8-18.75 m (both side photos, projective fits through the
  published axles and the tail: the bellows read 1.55 m).
- **Doors**: four double doors on the right (2-2-2-2): 0.5-1.82, 4.85-6.17 (front body), 12.8-14.1,
  16.35-17.65 m (rear body, either side of the rear axle).
- **The face** (photo of 112 head-on): black from the roof cap down to a silver "smile" dipping
  from 1.02 m at the pods to 0.8 m in the middle; silver pods round the corners with two round
  lamps each (`finish.lampBezel`) and a row of LEDs over them; the windscreen from 1.28 m to the
  cap with the display at 2.34-2.6 m; a light pillar up each corner turning into an arc over the
  cab's black roof cap; the fleet number and the pictograms on the black, the SOR badge; PID's red
  wedge under the smile on the left (the right as seen from ahead) and "pid" on the silver, the
  black bumper with a trapezoid round the plate. The NS 18: red under the smile across, red pillars
  and arc.
- **Livery** (TNS 18, PID): silver grey (#c3c6c9) with red blocks low on the sides at 1.85-3.66,
  6.2-7.8 and 14.2-16.3 m and on the front fairing at 1.55-3.45 and 5.75-7.5 m, a red stripe on the
  rear body's cant rail, the black window band; the cab's side black under its window. The tail
  black above 1.4 m (rear window, number, route display), the red left half below, black lower
  corners, lamp columns from 0.68 m, the plate at 0.7 m, red marker lamps at the roof's corners.
- **Trolley gear**: the poles' base on the rear body just behind the joint (12.4 m), the poles
  trailing back to the hooks near the tail (17.75 m); vents low on the left behind the rear arch.
- **Game**: TNS 18 about 19.5 t empty (29 t gross published; approx.), 240 kW, 65 km/h; NS 18 about
  16.5 t (approx.), 243 kW, 80 km/h. OpenTTD 136 passengers (41 seats, 95 standing), the NS 18 150
  (approx.); engine sound the inverter's, the NS 18 the bus diesel.
- **Triangles**: 12,514 (TNS 18) and 11,620 (NS 18) exterior (budget 15,000, one joint).
- **Deviations**: the roof cap and fairings are drawn as straight lofts (the real cap sweeps
  round in plan); the smile and the red wedge are straight-edged; the pods' lamps are the kit's
  pair of lenses with its amber indicator; the side windows are a regular 1.45 m pitch; the tail's
  lamp columns are the kit's rectangles (the real ones three round lamps); the NS 18's tail, roof
  units and engine intake are not photographed and follow the NB 18 (approx.).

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

### SOR NS 12 (`veh-sor-ns12`)

`generator/prague/sorNs12.ts` (`SOR_NS12`), references `assets/sor-ns12/` (DPP ENS 12s 3017, 3021,
3023, 3024; DPP TNS 12s 511 and 514; Brno's TNS 12 3068 side-on and DPP's earlier NS 12 electric
4002 for the body only). SOR Libchavy's low-floor city bus of 2016 on (designed by Patrik Kotas, the
NB 12's successor). A refined world bus (`detail: true`, own `extras`).

- **Variants** `variant`: `ens12` ("ENS 12", default: the battery-electric bus, the NS 12 electric
  renamed in 2025; DPP's 18 of 2025, Skoda Electric gear) and `tns12` ("TNS 12": the trolleybus on the
  same body, DPP's four of 2023 taken from December 2025, 511-514): the trolley poles (bases 5.0 m
  behind the nose, the lowered tips at 11 m) and their hooks at 10.3 m. Both in the current PID livery.
- **Size** (SOR's NS 12 electric brochure): 12.0 m long, 2.55 m wide, 3.2 m over the roof's battery
  fairing (the eave at 2.92 m, the fairing's edge rounding over above it); wheelbase 5.9 m with the
  front axle 2.55 m behind the nose (a projective fit of the side photo of 3068 through the doors' centres
  and the tail gave 2.48 m and a 5.99 m wheelbase), the rear axle driven; wheels 0.96 m.
- **Doors**: three double doors 1.2 m wide on the right at 0.40-1.62, 4.71-5.95 and 9.61-10.81 m
  (the brochure's floor plan at 74 px/m): ahead of the front axle, between the axles, behind the rear one.
- **Face** (3017 head-on at about 240 px/m): black from the road to the dark roof cap; the deep
  windscreen from 1.0 m to 2.84 m with the amber display at 2.42-2.66 m; light grey pillars (the kit's
  `chrome` made matt by the livery) up both corners into grey lamp pods (the LED arc of seven dots,
  two round head lamps, the fog lamp, the indicator); the grey smile across the face between the pods,
  dipping to 0.55-0.75 m in the middle, its left half red with the dpp emblem, "pid" in red on the right
  half; the SOR badge, the fleet number and the blue accessibility pictograms at the glass's foot; the
  plate low in the black; ear mirrors.
- **Sides** (PID): silver grey, the windows in a black band 1.08-2.52 m (glass 1.15-2.45 m), red blocks
  low round the wheels (1.62-3.75 and 7.7-9.45 m), the fairing's red panels over them (2.56-2.89 m, their
  edges leaning forward 0.15 m), the dark cap over the front 1.1 m with the silver swoosh at its edge,
  the dark lower front behind the pillars on both sides, "pid" on the silver behind the front block.
- **Tail** (3021): black above the lid (1.57 m) with the rear window, the fleet number and the SOR
  badge; the grey lid and bumper with PID's red left half, black bumper corners, the plate on the lid;
  grey lamp columns with three round red lamps; the amber (left) and red (right) roof-corner lamps; the
  low dark box at the rear of the roof; a roof hatch at 6.6 m.
- **Game**: ENS 12 13.5 t (approx.; 20 t gross published), 160 kW (the brochure's motor), 80 km/h;
  TNS 12 13.0 t (approx.). OpenTTD 85 passengers (29-35 seated, approx.), introduced 2017 (TNS 12
  2023). Sound: the converter's electric engine (soundTable.ts), both variants.
- **Triangles**: 9,325 (ENS 12) and 9,483 (TNS 12) with the cabin, of the rigid bus's 10,000.
- **Deviations**: the roof cap's dome is the kit's short raked cap with the cap painted dark (the
  real one rounds down over the windscreen in a large curve); the windscreen is flat, not wrapped; the
  pillars and the smile are flat panels, not the swept mouldings; the kit's lamp clusters and lamp
  columns sit hidden under the pods and grey columns; door leaves are the kit's; the distant model loses
  the short red blocks (the kit's LOD paints the colour over most of a side); the ENS 12's charging
  collector (cs.wikipedia: charged from the trolleybus wire) is not seen on any photograph and not drawn;
  the TNS 12's roof equipment beyond the poles is under the fairing and not drawn; weights estimated.

### SOR ICN 9.5 (`veh-sor-icn95`)

`generator/prague/sorIcn95.ts`, references `assets/sor-icn95/` (DPP 2087 from the right and from the
front left; the Brno sister car DPMB 7531 square-on from the left). The real type is the "SOR ICN 9,5":
SOR's low-entry midibus on its ICN intercity body (prototype 2022, series from 2023), which Prague runs
as a city bus - 20 cars from 2023 (2081-2100) that replaced the SOR BN 8,5 midibuses. A refined world
bus (`detail: true`), no parameters: the PID livery only.

- **Size** (SOR's data sheet): 9.55 m long, 2.525 m wide (not 2.55), 3.12 m high over the air
  conditioning (body crown 2.93 m, eave 2.86 m), 285/70 R 19.5 tyres (0.447 m radius); the front axle
  steered, the rear driven (FPT NEF 6.7 at the rear). The data sheet gives a 4.30 m wheelbase, but both
  near-orthographic side photos (2087 by a projective fit, 7531 at 100 px/m, its height check agreeing
  with the published 3.12 m) put the hubs 4.46 m apart over the 9.55 m body: axles at 2.42 and 6.88 m
  from the nose (overhangs 2.42 / 2.67 m), as photographed.
- **Doors** (right): the single-leaf front door ahead of the front axle (0.26-1.25 m; 800 mm published)
  and the double middle door between the axles (3.74-5.13 m; 1,200 mm), the low floor between them.
- **Windows**: the panes between the left side's pillars (1.5, 3.05, 4.0, 5.25, 6.82, 8.37 m), the
  glazing 1.40-2.60 m in a black band 1.36-2.64 m whose rear end follows the last window's raked edge
  in four steps (9.03 m at the foot to 9.46 m at the head).
- **Livery**: PID light grey; red blocks from the skirt to the glazing round the wheels with red stripes
  on the cant panel over them - right side 1.25-2.9 and 5.14-7.0 m, left side 1.5-3.13 and 5.4-7.21 m
  (each side measured; the shared parts are paint, each side's own ends `sideSlab` patches); a dark
  rubbing strip at 0.985-1.025 m along both sides.
- **The face** (front three-quarter of 2087): the windscreen from 1.40 m nearly to the eave with the
  amber display behind its top; black from the windscreen's foot down to the lip at 1.12 m (the dark
  band behind the nose's rounded corners), the fleet number and PID's blue pictograms on it; the light
  lip 0.92-1.12 m stepping up over the lamp pods to the corners; the grey lamp pods round the kit's
  clusters (0.64-1.04 m); PID's red on the left half of the lower face (z -0.86 to +0.15 m) with the DPP
  emblem, "pid" in red on the grey, SOR's badge, the plate and fog lamps. Heights as shares of the face
  (0.3-2.93 m): lower face 23 %, lip 8 %, black mask 11 %, glass 55 %.
- **The tail**: the rear window 1.95-2.66 m with the route number, the louvre band 1.56-1.84 m, PID's red
  on the left half to 1.45 m with the fleet number, the plate on the engine lid at 1.0 m, lamp columns
  up the corners from 0.9 m, marker lamps at the roof's corners.
- **Fittings**: the air conditioning over 5.4-8.0 m, a hatch ahead of it, the engine louvre low on the
  right behind the rear arch with a service flap, the left's cooling louvre and the vents at the rear
  corner, ear mirrors.
- **Game**: 9.2 t (kerb, cs.wikipedia), 184 kW, 100 km/h (design speed); 60 passengers (25-29 seats,
  the standing places taken, approx.).
- **Triangles**: 8,937 exterior (budget 10,000), interior 404; distant model 82.
- **Deviations**: the face is the kit's upright face with a plan chamfer, not the real bulging lower face
  and wrapped windscreen; the lip and the pods are stepped slabs, not the real swept curves; the lamp
  clusters are the kit's rectangles with an amber indicator outside; the rear window's raked edge is
  stepped; the rear louvre is the kit's flat slats (the real one is a chevron); no stickers, web
  addresses or the cant panel's slogans; the distant model shows the black band but not the red blocks
  (the LOD paints whole-length bands only).

### Skoda-Solaris 24m (`veh-solaris-trollino-24`)

`generator/prague/solarisTrollino24.ts` (`SOLARIS_TROLLINO_24`), references `assets/solaris-trollino-24/`
(DPP 401, 405, 407, 413, 414, 416, 420). The double-articulated battery trolleybus of line 59 to the
airport (in service since 6 March 2024; 20 cars, 401-420, delivered 2023-2024; Bratislava has 16).
The type is "Skoda-Solaris 24m" (cs.wikipedia; "Skoda-Solaris Trollino 24" in Bratislava, unofficially
"Skoda 38Tr"): Solaris builds the Trollino 24 body (an Urbino IV with a third body), Skoda Electric
in Plzen fits the BlueDrive traction gear and the batteries and completes the cars, so the fact table
gives Skoda and `cz`. A refined world bus (`detail: true`), no parameters: DPP's PID livery only.
The id keeps its draft name.

- **Size** (cs.wikipedia): 24.7 m long, 2.55 m wide, 3.5 m over the lowered poles (the body's crown
  3.0 m, the shoes at 3.5 m), floor 0.32 m; axles at 2.7, 8.6, 14.6 and 21.95 m (wheelbases 5.9 + 6.0
  + 7.35 m, overhangs 2.7 / 2.75 m), the second and third driven (2 x 160 kW).
- **Bodies**: three, the joints' middles at 10.3 and 17.2 m (1-D projective fits over the nose, the
  axles and the tail on the left-rear photographs of 401 and 413): 0-9.9, 10.7-16.8, 17.6-24.7 m.
- **Doors**: five double doors on the right, from a projective fit on the right-side photo of 407:
  0.3-1.55, 5.25-6.5 (front body), 12.0-13.25 (middle body, ahead of its axle), 19.6-20.85 and
  23.0-24.25 m (rear body, either side of the last axle). None on the left.
- **Livery** (head-on photos of 416 and 420, 161-171 px/m): the Urbino IV face black from 0.97 m to
  the roof (the windscreen 1.08-2.83 m, the display behind its top), the lower 25 % light grey with
  PID's red block on the left half (0.14 m left of the middle to 0.25 m from the corner), lamp
  clusters at 0.56-0.68 m with dark sweeps down and in to the foot, "pid", the pictograms, the
  Solaris oval and the Skoda name on the grey, the fleet number on the red; the face's black runs round
  the corners to the front door. The sides light grey, the glazing in a black band from 1.18 m to the
  eave, red blocks round the four arches from the skirt to the band (1.72-3.62, 7.82-9.42,
  13.82-15.4, 21.18-22.75 m, both sides), silver bellows. The tail black from 1.72 m with the rear
  window and the warnings, PID's red left half under it with the long-vehicle plate.
- **Roof**: the louvred air-conditioning unit behind the face; white fairings over the batteries and
  the traction gear on the front body (2.05-9.75 m) and the middle body (10.85-16.65 m), with
  "Prazska integrovana doprava" and leaning red stripes (3.3-4.2 and 8.6-9.45 m; 13.7-15.0 m); the
  rear body's short fairing (17.75-18.2 m), then the poles' base at 18.95 m (the kit's `trolley`; the
  photographs show the poles on the rear body, not the front one), the retrievers' drums ahead of it,
  the converter's low box under the lowered poles and the rack with the hooks over the tail.
- **Game**: 38 t empty, 320 kW, 70 km/h; 180 passengers (52-60 seated + 100-127 standing).
- **Triangles**: 14,397 exterior (budget 20,000, two joints), 948 interior, 254 distant (300).
- **Deviations**: the first and fourth axles both steer on the real car, the kit steers the first
  only; the windscreen is flat and the face's lower edge straight (the real one waves slightly); the
  fairings are boxes inset 0.13 m from the side (the real ones run up from the side in a curve); the
  door leaves are the kit's; the tail's lamp columns are the kit's (the real lamps are a row of round
  lenses at 0.62 m); the ropes from the retrievers are not drawn (world-buses-detail.md, `trolleyGear`).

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

### Bozankaya SNG 12T (`veh-bozankaya-sng12t`)

`generator/prague/bozankayaSng12t.ts`, references `assets/bozankaya-sng12t/` (DPP 515 on test in
February and June 2026, 527, 530 on line 52). Prague's newest trolleybus: a 12 m low-floor battery
trolleybus from Bozankaya (Ankara) with Medcom's traction gear; DPP's framework contract of January
2025 covers up to 70, 30 ordered (the type-approval car 510 of June 2025, the series from 511); line
52 opened with them on 21 September 2026, lines 51 and 53 that autumn (fully from 2 November). A
refined world bus (`detail: true`) with trolley poles, no parameters: the PID livery only.

- **Size** (Bozankaya's brochure): 12.15 x 2.55 m, 3.4 m high over the roof fairings; the body's
  crown 3.2 m (the face's top in the head-on photo of 527), the sides upright to 3.14 m.
- **Axles** at 2.45 and 8.9 m from the nose (wheelbase 6.45 m, overhangs 2.45 / 3.25 m), the rear one
  driven; from 1-D projective fits of the two three-quarter photos of 515 (2.35 / 2.55 and 8.76 / 9.1
  m), scaled by the tyres (275/70 R22.5) and the body's height at each end: no side-on photograph
  exists yet.
- **Doors**: three double doors on the right: 0.28-1.55 (behind the face), 6.45-7.75 (ahead of the
  rear arch) and 9.65-10.95 m (behind it).
- **Livery**: light grey; the glazing in a dark band from 0.96 to 2.9 m along the sides only (the face
  keeps the body colour under the windscreen), red blocks round the wheels (1.65-4.1 and 7.95-9.9 m)
  from the skirt to the band, red on the cant panel over them (1.7-4.2 and 8.05-10.0 m), PID's "pid"
  behind the front block and the slogan on the cant.
- **The face** (head-on photo of 527, 314 px/m): the windscreen from 1.05 m nearly the face's width,
  its dark surround with the display to 2.92 m under the light roof cap; PID's red block on the left
  half (the right as seen from ahead; 0.23-1.09 m from the middle) from the windscreen's foot to the
  bottom, crossed by the dark lamp band (0.5-0.66 m) with the corner clusters; "dpp" and the fleet
  number on the red, the pictograms and "pid" on the grey, the maker's badge, the plate, ear mirrors.
- **Roof**: the cab's cap, the long fairing over the converter and the batteries with the poles' base
  at 3.2 m, the lower fairing over the rear axle with the hooks the lowered poles rest in.
- **The tail** follows the maker's render (no photograph of a Prague car's rear): the large rear
  window with the route display, tall red lamps up its corners, lamp columns from 0.55 m and PID's
  red left half under it as on DPP's other new buses.
- **Game**: about 12 t empty (19 t allowed), 160 kW (Bozankaya: 160 or 240 kW; approx.), 80 km/h;
  OpenTTD 82 passengers, 32 seated (the Prague order); introduced 2025, country `tr`.
- **Triangles**: 7,508 exterior (budget 10,000), cabin 428; distant model 98.
- **Deviations**: the axle and door positions are measured on three-quarter photographs only (about
  +-0.2 m); the tail is unverified; the lamp clusters are the kit's (two round lenses) where the real
  ones are slim LED strips; the roof fairings are plain boxes; the poles' base stands at 3.5 m, 0.1 m
  over the published height; the driver's door on the left is not drawn.
