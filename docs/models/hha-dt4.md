# HHA DT4 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT4 four-car metro unit (1988), a confirmed model on the series kit: the cab body, the inner body and the unit (`cars` 2 .. 4), its cab face, the original and DT4.5 liveries, the published figures and what still differs.
**Code** - `generator/hhaDt4.ts`, `test/hhaDt4.test.ts`
**See also** - [shinkansen-0.md](shinkansen-0.md) (the series kit), [db-472.md](db-472.md), [prague-metro-81-71m.md](prague-metro-81-71m.md), `assets/hha-dt4/SOURCES.md`

## The design

`proc-vehicle-hha-dt4` is one series design (`seriesDesign`) with three units:

| unit | what |
|---|---|
| `endCar` (default) | the cab body, 15.3 m over its couplers |
| `middleCar` | the inner body, 14.84 m |
| `train` | the unit of `cars` 2 .. 4 bodies (default 4, 60.28 m) |

It is fed from a side conductor rail (`metro: true`): no pantograph. Each body has two double
sliding plug doors a side, each leaf white with one tall window from hip height to the window
heads and the red stripe carried across its head; the cab body has a crew door behind the face.
The roof is white, its air conditioning hoods too. The face is drawn by the cab face kit
(`dt4Face`): upright from the skirt to the white panel, the big windscreen leaning back about 0.2 m
into the roof's roll, its glass and black surround running on down at the sides over the head and
tail lamps (the lamps sit behind the windscreen's glass, one dark band), the white panel rising
between the lamp pods to the driver's desk, the destination display inside the glass at its top,
the red buffer blocks on the grey skirt.

There are no gangways between the bodies: every inner end wall has a window (`endWindows`, the
series kit's option drawn in place of the diaphragm, on a lone body and inside the unit alike), and
the unit's joints are only a cover round the coupling bar below the floor (`jointShroudProfile`) -
the rig still poses them, but no bellows stands between the bodies.

## Liveries

| value | what |
|---|---|
| `original` | 1988: white, a light grey band at window height, a red stripe over it, a grey sweep edged in red on the cab sides (the sweep stops at the stripe's foot, so the stripe runs on unbroken into the red edge); red HHA letters on the face |
| `dt45` | the DT4.5's darker grey (from 2000, later on the older units too) and the HOCHBAHN emblem on the smooth face panel |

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
- Door and window positions, the sweep's edges and the face's heights are measured from three
  photographs, not a drawing; the cab body's length against the inner body's is an estimate.
- The window in each inner end wall is one pane at the side windows' height, its width an
  estimate.
