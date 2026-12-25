# HHA DT4 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT4 four-car metro unit (1988), a confirmed model on the series kit: the cab body, the inner body and the unit (`cars` 2 .. 4), its cab, the original and DT4.5 liveries, the published figures and what still differs.
**Code** - `generator/hhaDt4.ts`, `generator/hhaDt4Nose.ts`, `generator/hhaDt4Car.ts`, `test/hhaDt4.test.ts`, `test/face-hha-dt4.test.ts`
**See also** - [shinkansen-0.md](shinkansen-0.md) (the series kit), [db-472.md](db-472.md), [prague-metro-81-71m.md](prague-metro-81-71m.md), `assets/hha-dt4/SOURCES.md`

## The design

`proc-vehicle-hha-dt4` is one series design (`seriesDesign`) with three units:

| unit | what |
|---|---|
| `endCar` (default) | the cab body, 15.3 m over its couplers |
| `middleCar` | the inner body, 14.84 m |
| `train` | the unit of `cars` 2 .. 4 bodies (default 4, 60.28 m) |

It is fed from a side conductor rail (`metro: true`): no pantograph. The sides lean inward from the
floor up and the red band under the roof runs across the doors, each leaf with one tall rounded
window. The cab body has three windows between its doors and two behind them, the inner body two
windows, a door, three, a door and one (the rear half's turned); the second and fourth open.
The cab is a surface of its own up to the first door (`hhaDt4Nose.ts`), measured with cameras fitted
to six photographs: the face leans back 0.35 m from the red stripe to the glass's head, dark glass
from corner post to corner post, its foot stepped down round the lamps; the red band turns down
behind the crew door's white-framed window and runs in one wide diagonal to the front's lower corner.

There are no gangways between the bodies: every inner end wall has a window (`endWindows`, the
series kit's option drawn in place of the diaphragm, on a lone body and inside the unit alike), and
the unit's joints are only a cover round the coupling bar below the floor (`jointShroudProfile`) -
the rig still poses them, but no bellows stands between the bodies.

## Liveries

| value | what |
|---|---|
| `original` | unit 128-4 in 2004: white, a light grey band at window height, the red HHA letters on the face, the round red emblem on the cab's side |
| `dt45` | unit 211-4 of the last series in 2018: the darker grey (from 2000, later on the older units too), the emblem and HOCHBAHN on the face, the name on the cab's side |

## Figures

From de.wikipedia (`assets/hha-dt4/SOURCES.md`): 60.28 m over the couplers, 2.58 m wide, 3.37 m
high, floor 1.03 m, 1,000 kW (250 kW a body here), 80 km/h, 76.9 t empty (19.6 t a cab body, 18.85 t
an inner body), 182 seats and 223 standing (102 places a cab body, 100 an inner body).

## What still differs

- The real unit is two halves, each a cab body and an inner body on **one shared trailer bogie** under
  their joint (Bo'2'Bo'). The game couples single cars, so every body keeps its own two bogies: the
  trailer bogie is drawn under each body 1.9 m inside the joint's coupling plane, so the unit shows
  two bogies at each half's joint where the real one has one. The second half's inner body takes its
  motor bogie at its front end (`middleCarAt`), so the motor bogies stand by the halves' coupling.
- The motor and trailer bogies share one wheelbase (2.3 m, between the real 2.1 m and 2.55 m).
- The fitted cameras put the roof's edge as high over the doors' sills as the published height allows
  for the crown: the heights here keep the photographs' proportions under a crown at 3.40 m, the sills
  0.08 m lower than published. The roof hoods and the underfloor cases are estimates.
- The window in each inner end wall is one pane at the side windows' height, its width an
  estimate.
