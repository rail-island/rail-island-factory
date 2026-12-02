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
