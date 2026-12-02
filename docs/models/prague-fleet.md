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
