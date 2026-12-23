# Skoda RegioPanter family (CD 640, 650, 660)

**Covers** - the Skoda RegioPanter family of Czech Railways as one design on the series kit, `proc-vehicle-cd-640` "CD RegioPanter / InterPanter", whose `variant` is the class: CD 640 RegioPanter (three cars), CD 650 RegioPanter (two cars) and CD 660 InterPanter (three or five cars); the parameters, the shared face, body and paint, each class's layouts, figures with sources, photo measurements and what still differs.
**Code** - `generator/skoda7ev.ts` (`CD_PANTER_DESIGN`, `PANTER_PARAMS`, `cdPanter`, the classes `CD640`, `CD650`, `CD660`, `PANTER_FACE`), registered in `generator/czModern.ts`; `generator/regioPanterNose.ts` (the cab); `generator/regioPanterCar.ts` (sides, lettering, roof, bogies); `assets/cd-640/`, `assets/cd-650/`, `assets/cd-660/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [austria-units.md](austria-units.md) (the Cityjet 4744, built the same way), [czech-emus.md](czech-emus.md), [traffic.md](traffic.md), [../site/openttd-export.md](../site/openttd-export.md)

## The family

| | CD 640 RegioPanter | CD 650 RegioPanter | CD 660 InterPanter |
|---|---|---|---|
| `variant` | `cd640` (default) | `cd650` | `cd660` |
| Factory type | Skoda 7Ev | Skoda 7Ev | Skoda 10Ev (the long-distance 7Ev) |
| In service | 2012 | 2012 | 2015 |
| Cars | 640 + 642 + 641 | 650 + 651 | 660.0 + 662.0 + 661.0; 660.1 + 662.1 + 064.1 + 662.2 + 661.1 |
| Over the couplers | 79.4 m | 52.9 m | 79.4 m / 132.4 m |
| Power | 2,040 kW | 1,360 kW | 2,040 kW / 2,720 kW |
| Mass | 159.5 t in service | 106.5 t in service | 154 t / 242.3 t empty |
| Seats | 234 (+273 standing) | 140 (+50) | 200 / 350 |
| Doors a side | two a car | two a car | one a car |
| `unit` | endCar, middleCar, train | endCar, train | endCar, middleCar, train |
| `cars` | - (3) | - (2) | 3, 4, 5 with `train` (default 3) |
| Running numbers | 640 006-3 / 641 006-2 | 650 005-2 / 651 005-1 | 660 002-7 / 661 002-6 |

Figures: cs.wikipedia "RegioPanter" and "InterPanter" (infoboxes): width 2,820 mm, height 4,260 mm (over the
roof equipment), 160 km/h, 3 kV DC and 25 kV 50 Hz, 340 kW a traction motor, every car Bo'2' (one motor bogie
under its cab or front end, a trailer bogie under the other), doors 1,500 mm clear, floor 550 mm at the doors,
one pantograph on one end car (the others fed through a roof cable). The end cars are 26.45 m and the
intermediate cars 26.5 m over the couplers (the 650's 52.9 m halved; 79.4 - 52.9; (132.4 - 79.4) / 3). The
InterPanter's 064.1 middle car has no motor bogie; it is drawn as the 662 (the body is the same).

## Parameters

One design, `proc-vehicle-cd-640` (the three classes were designs of their own until the drafts were merged,
2026-11; the 650's and 660's ids and OpenTTD entries were removed, not aliased, as no game file held them):

- `variant` ("Variant"): `cd640` "640 RegioPanter" (default), `cd650` "650 RegioPanter", `cd660`
  "660 InterPanter" (verbatim titles).
- `unit` ("Car"): `endCar` (default; the pantograph car leading), `middleCar` (not on the 650), `train`.
- `cars` ("Cars"), only on the 660: `3` (default), `4` and `5` with `unit` `train` (the 660.0 and the
  660.1, four between them by the kit's rule). The 640's train is three cars, the 650's two.

Each class is its own `ShinkansenSeries`; `cdPanter` hands the selection to the kit with the class's own
`unit` and `cars`, so every variant builds byte-identically to the class's former design (hashes of every
car and train, full and distant model, compared before and after the merge). The game figures, seats,
OpenTTD presets (each class's end and middle car) and formations (`3 cars`, `2 cars 650`, `5 cars 660`) and
the 660's year (2015, `yearVariants`) are keyed by the `variant`.

## Built on

The series kit (`shinkansen.ts`) gives the body, windows, doors, pantograph and trains; the cab, the roof, the
lettering and the bogies are the family's own (`fittings`, `drawBogie`). One livery (CD's Najbrt scheme), so no
`livery` parameter. Every measurement stands in the two modules' tables, taken through cameras fitted jointly to
nine photographs (1 - 3 px). The kit gained `rowSides` (a window row on one side only) and `bodyStep`.

- Cab: two broad white wings from the grey band up over the roof edge, a column of almost one width between them,
  a seam 2.335 m back; the features are listed in [recognisable-trains.md](recognisable-trains.md) (cd-640).
- The pantograph car leads: one single-arm pantograph over its inner bogie, the knee toward the cab.
- Sides: each class, car and side has its own windows and doors (`SIDES`): the toilet's blank wall on the 640's and
  650's right side only, one door a side on the 660. Each car carries its own number; yellow first-class lines
  on the 640, 650, 661 and the 662s, none on the 660 and the 064.

## Budget

| Car | 640 | 650 | 660 |
|---|---|---|---|
| End car (full) | 15,301 | 15,075 | 14,532 |
| Intermediate car | 9,716 | - | 9,068 |
| Full train | 38,960 (3 cars) | 28,937 (2 cars) | 36,941 (3) / 54,773 (5) |
| Distant model, a car / the longest train | 92 / 284 | 92 / 184 | 92 / 494 |

The pantograph (about 4,500 with its insulators) and the bogies (1,700 each) cost the most.

## What still differs

- Not photographed: the 642's right side beyond Blansko's far view and the 661's right side (taken like its left).
- The small lettering ("Narodni dopravce", the maintenance grids) is left out; the class pictograms are plain squares.
- The coupler's cover stands about 0.4 m further ahead on the prototype; the coupling plane is kept.
- The end cars' bogies stand about 0.15 m further back in the photographs; the joints are kept.
- The equipment between the roof units is laid out from side photographs, not from a drawing; the 064.1's lack of a
  motor bogie is not drawn. The later 650.2 (2021 on) and the regional liveries are not offered.
