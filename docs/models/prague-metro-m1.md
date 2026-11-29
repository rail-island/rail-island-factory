# Prague Metro M1

**Covers** - the Prague Metro M1 five-car unit (`proc-vehicle-prague-metro-m1`, a draft): what it is built on, its parameters, the published figures and the photo measurements behind it, and what still differs from the real train.
**Code** - `generator/pragueMetroM1.ts` (`PRAGUE_M1`, `M1_FACE`, `PRAGUE_M1_DESIGN`), registered in `generator/czModern.ts` (`CZ_MODERN`); `generator/factTable.ts`, `generator/linkTable.ts`, `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`; `test/worldTrainsSuite.ts`; `assets/prague-metro-m1/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [india-trains.md](india-trains.md) (the Delhi Metro RS1, the closest kit metro), [france-trains.md](france-trains.md) (the MI 09, a raked cab face), [vehicles.md](vehicles.md) (the Soviet 81-71 that ran in Prague before it), [loading-gauge.md](loading-gauge.md)

The M1 is the metro train of Prague's line C: 53 five-car units built 1998 - 2011 by CKD Dopravni systemy
(bodies, assembly), Siemens (traction, doors) and Adtranz (bogies, motors), later by Siemens Kolejova vozidla
alone, to a design by architect Patrik Kotas. It entered service on 27 January 2000 and has run line C alone
since November 2003. The formation is always M1.1 + M1.2 + M1.3 + M1.2 + M1.1, every car motored on two
Bo'Bo' bogies; it collects 750 V DC from a third rail.

## Built on

The series kit (`shinkansen.ts`) with its own cab face (`seriesCab.ts`), like the Delhi Metro RS1:
`metro: true` (no pantograph, filed with the metros), an explicit door and window layout for the end and the
intermediate car, the livery's `endSweeps` for the cab side, and the module's own fittings (roof ventilator
covers, underfloor boxes, third-rail collector shoes on both sides of every bogie, the end car's coupler and
its two rear-view mirrors). No kit file is changed. The loading gauge is the default UIC one (the car is
2.712 m wide, 3.67 m high).

## Parameters

| parameter | values | default |
|---|---|---|
| `unit` | `endCar` (M1.1, the cab car), `middleCar` (M1.2 / M1.3, one body), `train` | `endCar` |
| `cars` (with `train`) | 2, 3, 4, 5 | 4 |

Prague runs only five-car units; the default train is four cars by the railroad-vehicle skill's rule. The
M1.2 and M1.3 differ only in their underfloor equipment (compressor, train computer), so they are one value.

## Figures

| figure | value | source |
|---|---|---|
| length over couplers | 19.521 m end car, 19.206 m intermediate, 96.66 m the unit | cs.wikipedia, metroweb.cz |
| width, height, floor | 2.712 m, 3.67 m, 1.15 m | cs.wikipedia, metroweb.cz |
| doors | four 1.3 m double doors a side | metroweb.cz |
| bogies | centres 12.6 m, wheelbase 2.1 m, wheels 850 mm | metroweb.cz |
| weight | 27.9 t end car, 25.9 t (M1.2), 25.6 t (M1.3) | cs.wikipedia |
| power, speed | 4 x 160 kW a car, 80 km/h, 1.2 m/s2 | cs.wikipedia, metroweb.cz |
| capacity | 40 + 242 standing (end car), 48 + 252 (intermediate), 224 + 1,240 the unit at 8/m2 | cs.wikipedia |

Game: 27.9 t and 640 kW the end car, 25.9 t an intermediate car, 80 km/h; capacity 282 / 300 a car (seats
and standing), OpenTTD presets the intermediate car and the five-car formation.

## Measurements

- **Side, end car** (Strasnice, side-on, about 49 px/m over the 19.52 m car): door centres 3.1, 7.8, 12.5 and
  17.2 m behind the tip; the depot three-quarter (4174, about 196 px/m over the 1.3 m door) gives the cab door
  0.82 m and the black panel 0.6 m ahead of the first door, its centre 2.85 m behind the tip. Modelled: the
  first door 2.9 m behind the tip, the last 2.5 m from the inner coupling plane, the cab door 0.98 - 1.72 m.
- **Side, intermediate car** (Strasnice, Letnany): doors 2.5 m from each coupling plane, three even pitches
  (4.74 m) between them; two windows in each bay with a narrow pillar, one window in each end section.
- **Heights** (Letnany, about 181 px/m over the door; the floor at 1.15 m): the red stripe 1.54 - 1.76 m, the
  black window band 1.88 - 2.93 m, the windows 1.97 - 2.85 m, the door head 3.07 m, the door leaves' windows
  1.96 - 2.88 m, the shoulder 3.3 m.
- **Face** (4176 head-on, about 151 px/m across its 2.71 m; 4195 and Chodov for the rake): the chin upright
  to 1.45 m, the windscreen from 1.62 m to 3.3 m raked back about 0.55 m and wrapping round the corners, the
  silver cap over it reaching the roof 0.95 m behind the tip; the lamp units 0.62 m wide at 1.28 - 1.52 m at
  the corners, the emblem between them, the number on the chin's left.
- **Bogies**: from the published centres, the front bogie 3.32 m behind the tip, under the first door's rear
  half as in the depot photograph.

## Livery

Silver (`b0`), the red stripe, the black window band, dark grey door leaves with the stripe carried across
them as a red panel and a red seal strip down each leaf's meeting edge. On the end car the cab side is silver
up to the cab door's rear edge, the red stripe runs on over the cab door to a point at its foot, a red pillar
stands at each front corner, and a black panel with the car's number fills the side between the cab door and
the first door. The face is silver with the black windscreen surround, the destination display behind the
glass's head, the two lamp units in dark surrounds, the red emblem with its white M.

## Triangles

| build | full | distant model |
|---|---|---|
| end car | 15,719 | 94 |
| intermediate car | 10,968 | 98 |
| 5-car train | 63,798 | 442 |

## What still differs

- The Prague metro emblem is a red triangle with a white M, not the exact logo; the side emblem on the black
  panel is left out (the number is there).
- The doors' red panels are plain red, without their grille pattern; the door leaves' yellow stickers and the
  "Dopravni podnik" lettering on the chin are left out.
- Every car carries the end car's number 4176 (the series kit has one number per livery).
- The coupler is a simple box; the real one is a large automatic coupler with its head and hoses.
- The underfloor equipment is generic boxes; the collector shoes are simple blocks.
- The face's rake and the windscreen's wrap are taken from three-quarter photographs: no works drawing was
  found.
- Translations of the title are done by the master after the merge (`text/*.json`).
