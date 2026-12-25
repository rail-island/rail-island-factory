# HHA DT3 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT3 three-car metro unit (1968), a confirmed model on the series kit: the end car, the middle car and the unit, its two versions (the original front and the DT3-E's), the published figures and what still differs.
**Code** - `generator/hhaDt3.ts` (series, layout, paints), `generator/hhaDt3Face.ts` (the two fronts), `generator/hhaDt3Car.ts` (sides, roof, underfloor, bogies), `test/hhaDt3.test.ts`, `test/face-hha-dt3.test.ts`
**See also** - [hha-dt4.md](hha-dt4.md), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/hha-dt3/SOURCES.md`

## The design

`proc-vehicle-hha-dt3` is one series design (`seriesDesign`) with three units:

| unit | what |
|---|---|
| `endCar` (default) | the end car, 14.25 m over its couplers |
| `middleCar` | the middle car, 11.02 m |
| `train` | the unit (`cars` 3, 39.52 m; 2 offered by the kit) |

It is fed from a side conductor rail (`metro: true`): no pantograph. The sides are unpainted stainless
steel, seventeen raised ribs from the floor to the window sills and smooth above, two red double doors a
side under pale covers, pale collars at the inner ends, low ventilators no higher than the crown (3.35 m).
There are no gangways (`noGangways`). The unit stands on four bogies (Bo'Bo'Bo'Bo'), one under each cab
(2.1 m) and one under each joint (2.55 m, `jacobs`); a lone car keeps its own axle of a joint's bogie.

## Versions (the `livery` parameter)

| value | what |
|---|---|
| `dt3` | the original front as units 921 - 926 (DT3-LZB) kept it: red, a framed screen between two windows wrapped round the corners, the lit sign (U2 Niendorf-Nord), square lamps on a raised box over a black ribbed bumper |
| `dt3e` | the DT3-E (1994 - 2000), unit 817: a white panel widening downward between red corners, a black screen notched by the white hood, black lamp housings, a red ribbed bumper, the emblem and HOCHBAHN |

## Figures

From de/en.wikipedia (`assets/hha-dt3/SOURCES.md`): 39.52 m over the couplers, 2.48 m wide,
3.35 m high, 640 kW (213 kW a car here), 80 km/h in service, 46.65 t empty (16.0 t an end car,
14.65 t the middle car), 364 places (131 an end car, 102 the middle car).

## What still differs

- The unit number of `dt3` is read off an unsharp plate (92x), the ventilators are kept below the crown
  though the real ones stand a little over it, and the outer face of the bogies is simplified.
- The first front had round lamps (none photographed for the model); the DT3-DAT's one-piece windscreen and
  the DT3-N (outwardly a DT3-E) are not drawn apart.
