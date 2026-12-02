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

