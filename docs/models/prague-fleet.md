# Prague fleet

**Covers** - the trams, city buses and trolleybuses Prague (DPP) runs today that no other family models: each vehicle's module, its variants, sizes, references, game properties and deviations; how the fleet was checked against Prague's current fleet lists.
**Code** - `generator/pragueFleet.ts`, `generator/prague/`, `test/worldTrams.test.ts`, `test/worldBuses2.test.ts`
**See also** - [world-trams.md](world-trams.md) (the tram kit), [world-buses.md](world-buses.md) and [world-buses-detail.md](world-buses-detail.md) (the bus kit and its detail), [trams.md](trams.md) (the Tatra T3 and KT8D5 already in the catalog), [buses.md](buses.md), [world-fleet.md](world-fleet.md)

## Prague's fleet and where each type lives

Prague's regular fleet as of late 2026 (cs.wikipedia "Tramvajová doprava v Praze",
"Autobusová doprava v Praze", "Trolejbusová doprava v Praze") and the model of each type.
A type with a model elsewhere keeps it; the rest are the drafts this page documents.

| Prague type | in service | model |
|---|---|---|
| Tatra T3R.P, T3R.PV, T3R.PLF | 266, 20, 87 | `veh-tatra-t3r-p` (this page) |
| Tatra T3M2-DVC | 6 | `veh-tatra-t3` (`t3m`, [trams.md](trams.md)) |
| Tatra KT8D5R.N2P | 62 | `veh-tatra-kt8` (`modern`, [trams.md](trams.md)) |
| Skoda 14T | 55 | `veh-skoda-14t` ([world-trams.md](world-trams.md)) |
| Skoda 15T | 249 | `veh-skoda-15t` ([world-trams.md](world-trams.md)) |
| Skoda 52T | 34 | `veh-skoda-52t` (this page) |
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
