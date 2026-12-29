# HHA DT1 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT1 two-car metro unit (1958), drawn in its delivery red and cream on the series kit: the car and the unit, what makes it a DT1, the published figures and what still differs.
**Code** - `generator/hhaDt1.ts` (series, sides, roof, paint), `generator/hhaDt1Face.ts` (the front), `generator/hhaDt1Emblem.ts` (the emblem on the sides), `test/hhaDt1.test.ts`
**See also** - [hha-dt2.md](hha-dt2.md), [hha-dt3.md](hha-dt3.md), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/hha-dt1/SOURCES.md`

## The design

`proc-vehicle-hha-dt1` is one series design (`seriesDesign`) with two units:

| unit | what |
|---|---|
| `endCar` (default) | one car, 14.22 m over its couplers |
| `train` | the unit: two like cars back to back, 28.43 m |

Fed from a side conductor rail (`metro: true`): no pantograph. No gangway (`noGangways`). Each car stands on two
motor bogies of its own, unlike the DT2 and the DT3, which share one under a joint. The one paint is unit
9030/9031 in the red and cream of 1958, with a destination in place of the party train's name and no advertisements.

## What makes it a DT1

- **Front**: bowed, leaning back above the waist, three windows with rounded corners in the cream, a dark sign in the
  red roof dome, a red tail lamp over a clear head lamp a side in red bezels, a black bumper ribbed in its middle.
- **Side**: smooth steel, red below the waist and cream above; three double doors a car with two windows between
  each pair, one window at the inner end, the cab window with its dropped sash, HOCHBAHN reading upward under the
  emblem. Every passenger window has an opening light over a cream bar.
- **Roof**: dull red with bright red edges, seven low ventilators on the left and five on the right.

Its running sound is stated in `generator/soundTable.ts` (a resistor-controlled electric unit): a metro derives the modern converters.
The bogies, the underfloor box and the coupler are the DT3's (`generator/hhaDt3Car.ts`, `generator/hhaDt3Face.ts`).

## Figures

From de/en.wikipedia (`assets/hha-dt1/SOURCES.md`): 28.43 m over the couplers, 2.55 m wide, 3.37 m high, bogie centres
7.7 m, wheelbase 2.1 m, 592 kW (296 kW a car), 80 km/h, 50.53 t empty, 276 places (138 a car).

## What still differs

- The grey paint of 1969 with orange-red front and doors is not drawn: no free photograph of it was found.
- The cars stand 0.5 m apart, the kit's gap; the photographs show about 0.3 m.
- The ventilators' places are read off two photographs to about 0.3 m. The inner end is drawn plain: no photograph shows it.
- The bogies are the DT3's; the two horns or aerials on each car's roof are left out.
