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
