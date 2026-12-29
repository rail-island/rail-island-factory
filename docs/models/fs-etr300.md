# FS ETR 300 "Settebello"

**Covers** - `proc-vehicle-fs-etr300`, the Italian railways' luxury electric train of 1953: its end with the lounge, dome and cheeks, the three kinds of car, the groups on shared bogies, the train lengths and what differs from the real train.
**Code** - `generator/fsEtr300.ts` (sides, livery, train, distant model, game figures, `FS_ETR300_DESIGNS`), `generator/fsEtr300Nose.ts` (the end), `test/face-fs-etr300.test.ts`, `assets/fs-etr300/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [vehicle-rig.md](vehicle-rig.md), [recognisable-trains.md](recognisable-trains.md), [fs-e656.md](fs-e656.md)

Three sets (ETR 301 - 303) ran between Milan and Rome. One state is drawn: rebuilt in 1969 and running as a Trans Europ
Express, with the third headlight on the brow and the pantographs on the fifth and sixth car.

## Cars

| `unit` | length | car | in the train |
|---|---|---|---|
| `endCar` (default) | 24.5 m | lounge, dome, door, eight windows, name and lozenge | its own bogie 4.5 m behind the buffers, a shared one at the joint |
| `middleCar` | 24.125 m | nine windows between two doors, a tenth at the joint; the pantograph | its own bogie 4.125 m inside a group's end, a shared one at the joint |
| `kitchenCar` | 20 m | two doors, eight windows, no motors | a shared bogie at both ends |

The real train is three groups, Bo'2'Bo' + Bo'2'2'Bo' + Bo'2'Bo'. A shared bogie is always 20 m from the next, and the car
lengths add up to the published 165.5 m. `etr300Train(n)` lays the groups out:

| `cars` | groups |
|---|---|
| 4 (default) | end + middle, middle + end (the four-car sister, the ETR 250, is made up like this) |
| 5 | end + middle, middle + kitchen + end |
| 6 | end + middle, middle + middle, middle + end |
| 7 | end + middle, middle + kitchen + middle, middle + end: the real set |

Fewer than four cars would leave a group's end without its motor bogie or the train without its two pantographs. The rear
one is raised. A car on its own stands on two bogies of its own, 2.75 m inside an end that shares one in the train.

## The end

The cameras of the 1983 photograph and of the ETR 252 were solved together (at most 3.5 px of 1,280 off) on the first two joints and
the rails; two more photographs follow from them. Behind the buffers' front and above the rail:

- **Lounge**: a cab face (`ETR300_FACE`). Its tip is at 0.5 m, y 2.1 - 2.3; in plan half an ellipse 2.45 m deep; the chin curves
  back under it to y 1.34. The glass runs right round from y 2.34 to 2.94, with a pillar on the centre line and three a side, to a rounded end at 4.28 m.
- **Dome**: half an ellipsoid springing round 5.3 m, its top at 4.3 m, two panes a side ahead of a raised hoop, three small ones a side in the arch
  that runs down to the roof at 9.3 m.
- **Cheeks** (`ETR300_CHEEK`): green, 0.08 m proud of the side, from the buffers to 6.55 m, their foot rising from 0.43 to 0.78 m over the bogie.
  A lamp and a thin marker rod on each, a black rubber block at its front, the red panel with six louvres between them.
- **Window band**: starts at 4.7 m under the head and slants back to 5.58 m at its foot.

## What differs

- The 2.9 m width is assumed; no source gives it. It scales the heights by a few centimetres at most.
- The kitchen car's windows are read from one distant photograph of 1952; both sides of every car are drawn alike.
- The restaurant car and the car with 30 seats are drawn as the middle car.
- The tail lamps in the headlight housings, the roof grilles beside the joints and the bogies' details are estimates.
- The lozenge is a dark diamond with a white mark: its figures cannot be read on the photographs.
- The green is set between the faded paint of 1974 and 1983 and the brighter repaint of the ETR 252.
