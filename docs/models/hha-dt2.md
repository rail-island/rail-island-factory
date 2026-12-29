# HHA DT2 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT2 two-car metro unit (1962) on the series kit, as the rebuilt DT2-E and with the front it was built with: the car and the unit, what it shares with the DT3, the published figures and what still differs.
**Code** - `generator/hhaDt2.ts` (series, side layout, paint), `generator/hhaDt2Face.ts` (the two fronts), `generator/hhaDt3Car.ts` and `generator/hhaDt3Face.ts` (shared parts), `test/hhaDt2.test.ts`
**See also** - [hha-dt3.md](hha-dt3.md), [hha-dt4.md](hha-dt4.md), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/hha-dt2/SOURCES.md`

## The design

`proc-vehicle-hha-dt2` is one series design (`seriesDesign`) with two units:

| unit | what |
|---|---|
| `endCar` (default) | one car, 14.22 m over its couplers |
| `train` | the unit: two like cars back to back, 28.44 m |

Fed from a side conductor rail (`metro: true`): no pantograph. No gangway (`noGangways`). A motor bogie under
each cab (2.1 m) and one running bogie under the joint (2.4 m, `jacobs`); a lone car keeps its own axle of it.

The `livery` parameter picks the build:

| livery | what |
|---|---|
| `dt2e` (default) | the DT2-E of the 1984 - 1992 rebuild: unit 770 (DT2.5) on the U3 to Barmbek |
| `dt2` | as built in the 1960s: unit 9432/9433, a DT2.5 too, so on the same bogies |

## What makes it a DT2

- **Front of the DT2-E**: one piece, all orange-red, upright, with wide rounded corners; one broad windscreen (the DT3 has
  three panes); the sign in a long frame with round ends; an oblong black lamp unit a side, clear inside and red
  outside; the Hochbahn emblem in a ring; a ribbed black bumper; two brown boxes beside the coupler.
- **Front as built** (`dt2`): all orange-red, upright to the sign, then a brow that rolls back in a dome; the
  windscreen between two windows that wrap round the corners, each in a thin bright line; four round lamps on
  raised collars, clear inside and red outside; the destination alone in the sign, no line box; no emblem.
- **Side as built**: no blue and orange door indicators (they came with the driver-only conversion of 1977 -
  1982), and the car's four-figure number on a plate ahead of the front door.
- **Side**: the DT3 end car's rhythm: cab window, window, door, three windows, door, window. The first, the
  middle and the last window have an opening light, on both sides. Ribs below the windows, a pale grey
  collar at the inner end, the blue and orange indicators behind the cab.
- **Roof**: pale ribbed sheet with eight ventilators, five on the left and three on the right.

Its running sound is stated in `generator/soundTable.ts` (a resistor-controlled electric unit): a metro derives the modern converters.

The DT3's module draws the sides, collar, ventilators, underfloor box and bogies; the DT2 passes its own
measures (`lights`, `only`, the joint's wheelbase), and the DT3 stays byte-identical.

## Figures

From de/en.wikipedia (`assets/hha-dt2/SOURCES.md`): 28.44 m over the couplers, 320 kW (160 kW a car), 70 km/h,
34.4 t empty (17.2 t a car), 258 places (129 a car).

## What still differs

- The original front is measured on photographs of the 1970s and 1980s and one of the 1960s mock-up; the unit's state
  in the 1960s (no emblem, no marks, bright window lines) follows a colour photograph of an undated train.
- The DT2.1 and DT2.2 ran on single axles at the joint (Bo'1'1'Bo'); the model's shared bogie is the DT2.3 - 2.5's.
- The sign's Barmbek and the more orange paint are read off photographs of other units.
- The body keeps the DT3's section, 2.48 m wide where the DT2 is 2.508 m.
- The ventilators' places are read off two photographs to about 0.3 m; the inner end and the bogies are the DT3's.
