# Prague Metro M1

**Covers** - the Prague Metro M1 five-car unit (`proc-vehicle-prague-metro-m1`): what it is built on, its parameters, the published figures and the photo measurements behind it, and what still differs from the real train.
**Code** - `generator/pragueMetroM1.ts` (`PRAGUE_M1`, `PRAGUE_M1_DESIGN`), `generator/pragueMetroM1Nose.ts` (`M1_FACE`, the cab), `generator/pragueMetroM1Car.ts` (sides, doors, roof, underfloor, bogies), registered in `generator/czModern.ts` (`CZ_MODERN`); `generator/factTable.ts`, `generator/linkTable.ts`, `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`; `test/worldTrainsSuite.ts`, `test/face-prague-metro-m1.test.ts`; `assets/prague-metro-m1/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [india-trains.md](india-trains.md) (the Delhi Metro RS1, the closest kit metro), [france-trains.md](france-trains.md) (the MI 09, a raked cab face), [vehicles.md](vehicles.md) (the Soviet 81-71 that ran in Prague before it), [loading-gauge.md](loading-gauge.md)

The M1 is the metro train of Prague's line C: 53 five-car units built 1998 - 2011 by CKD Dopravni systemy
(bodies, assembly), Siemens (traction, doors) and Adtranz (bogies, motors), later by Siemens Kolejova vozidla
alone, to a design by architect Patrik Kotas. It entered service on 27 January 2000 and has run line C alone
since November 2003. The formation is always M1.1 + M1.2 + M1.3 + M1.2 + M1.1, every car motored on two
Bo'Bo' bogies; it collects 750 V DC from a third rail.

## Built on

The series kit (`shinkansen.ts`) with its own cab face (`seriesCab.ts`), whose painted surface runs back to the
cab module's joint, so the cab door's glazed field, the red pillar and the slots behind the chin are one skin
with the front. `metro: true` (no pantograph, filed with the metros), explicit doors and windows for the end and
the intermediate car, and the module's own door leaves (outside the body, wider than the opening, sliding),
marks, roof covers, underfloor, bogies with their collector shoes, coupler and mirrors. No gangways: a gap
between the cars with windows in the end walls. No kit file is changed. The loading gauge is the default UIC one
(the car is 2.712 m wide, 3.67 m high).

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

Five cameras on four photographs (4174 and 4176 at Kacerov, the row of units there, 4195, 4178 on the test
track) were fitted together with the vehicle's own points: 90 points, 1.3 px mean error, scaled by the 2.712 m
width. The full list stands at the head of the two modules (d behind the emblem's plane):

- **Side**: door centres 2.71 m and every 4.6 m, the leaves 1.58 m over the pair and 1.09 - 3.27 m high over the
  1.3 m opening; intermediate car 2.45 m from the body's ends. Red stripe 1.54 - 1.775 m, black band 1.94 - 3.04 m.
- **Cab**: joint d 1.31; cab door d 0.56 - 1.31, its field's foot rising from 1.70 to 1.88 m; the red pillar
  ahead of it up to 3.05 m.
- **Face**: windscreen 1.48 - 3.48 m, 0.8 m of rake; lamps lat 0.73 - 1.30, y 1.16 - 1.43; emblem 0.34 m wide.
- **Bogies**: from the published centres, the front one d 2.94.

## Livery

Silver (`b0`) down to the skirt, the red stripe, the black window band, a darker strip along the roof's middle.
Dark grey door leaves, black glass over their whole width at the band's height, the stripe with its grille
carried across them, a red strip beside the dark seal. On the end car the stripe ends in a point on the cab door
with a black wedge in it; the black panel behind the cab carries the number 4176 and the white winged M, which
the front repeats in red. An intermediate car carries 4456 in grey beside its last door.

## Triangles

| build | full | distant model |
|---|---|---|
| end car | 15,584 | 100 |
| intermediate car | 7,500 | 98 |
| 5-car train | 53,412 | 494 |

## What still differs

- The emblem's feathers are two a side, simplified; the lettering is the kit's stroke font, without diacritics.
- The coupler has no hoses; the slots behind the chin are plain dark fields without the equipment in them.
- The underfloor cases follow the photographs only on the side they show; the motors, springs and collector are
  simplified, and the roof covers' width is estimated.
- The cab has no visible desk or driver's seat behind the glass.
- The sides' small notices are reduced to one yellow sticker a leaf.
- The default four-car train has two intermediate cars; both carry the same number.
