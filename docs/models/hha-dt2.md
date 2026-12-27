# HHA DT2 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT2 two-car metro unit (1962), drawn as the rebuilt DT2-E on the series kit: the car and the unit, what it shares with the DT3, the published figures and what still differs.
**Code** - `generator/hhaDt2.ts` (series, side layout, paint), `generator/hhaDt2Face.ts` (the front), `generator/hhaDt3Car.ts` and `generator/hhaDt3Face.ts` (shared parts), `test/hhaDt2.test.ts`
**See also** - [hha-dt3.md](hha-dt3.md), [hha-dt4.md](hha-dt4.md), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/hha-dt2/SOURCES.md`

## The design

`proc-vehicle-hha-dt2` is one series design (`seriesDesign`) with two units:

| unit | what |
|---|---|
| `endCar` (default) | one car, 14.22 m over its couplers |
| `train` | the unit: two like cars back to back, 28.44 m |

Fed from a side conductor rail (`metro: true`): no pantograph. No gangway (`noGangways`). A motor bogie under
each cab (2.1 m) and one running bogie under the joint (2.4 m, `jacobs`); a lone car keeps its own axle of it.
The one paint is unit 770 (DT2.5) on the U3 to Barmbek.

## What makes it a DT2

- **Front**: one piece, all orange-red, upright, with wide rounded corners; one broad windscreen (the DT3 has
  three panes); the sign in a long frame with round ends; an oblong black lamp unit a side, clear inside and red
  outside; the Hochbahn emblem in a ring; a ribbed black bumper; two brown boxes beside the coupler.
- **Side**: the DT3 end car's rhythm: cab window, window, door, three windows, door, window. The first, the
  middle and the last window have an opening light, on both sides. Ribs below the windows, a pale grey
  collar at the inner end, the blue and orange indicators behind the cab.
- **Roof**: pale ribbed sheet with eight ventilators, five on the left and three on the right.

Its running sound is stated in `generator/soundTable.ts` (a resistor-controlled electric unit): the metro group has none.

The DT3's module draws the sides, collar, ventilators, underfloor box and bogies; the DT2 passes its own
measures (`lights`, `only`, the joint's wheelbase), and the DT3 stays byte-identical.

## Figures

From de/en.wikipedia (`assets/hha-dt2/SOURCES.md`): 28.44 m over the couplers, 320 kW (160 kW a car), 70 km/h,
34.4 t empty (17.2 t a car), 258 places (129 a car).

## What still differs

- The original front of 1962 is not drawn: only two small, unsharp photographs of it were found.
- The body keeps the DT3's section, 2.48 m wide where the DT2 is 2.508 m.
- The ventilators' places are read off two photographs to about 0.3 m; the inner end and the bogies are the DT3's.
