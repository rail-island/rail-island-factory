# TRA Chu-Kuang Express coaches

**Covers** - `proc-vehicle-tra-chu-kuang`, the orange coaches of Taiwan Railway's Chu-Kuang Express: the automatic-door coach, the older folding-door coach and the generator van, their measured sides, ends, roofs and running gear, the game figures and what differs from the real cars.
**Code** - `generator/traChuKuang.ts` (palette, parameter, distant model, game figures, `TRA_CHU_KUANG_DESIGNS`), `traChuKuangSkin.ts` (section, paint, windows, characters, emblem), `traChuKuangCars.ts` (the three cars), `traChuKuangEnds.ts` (end walls, air conditioner, van roof), `traChuKuangUnder.ts` (bogies, underframe), `test/face-tra-chu-kuang.test.ts`, `assets/tra-chu-kuang/`
**See also** - [tra-e1000.md](tra-e1000.md), [world-coaches.md](world-coaches.md), [recognisable-trains.md](recognisable-trains.md)

## Cars

The player couples the cars by hand, so there is no `train` value. All are 20 m long and about 2.98 m wide.

| `car` | car | what it shows |
|---|---|---|
| `coach` (default) | 35FPK10525, rebuilt by Tang Eng in 1999 from an express coach of the 1980s | one automatic door at each end over a dropped skirt, five wide windows between narrow ones, an air conditioner over each end, TR-52 air-spring bogies, 52 seats |
| `foldingDoors` | 40FP10037, Tang Eng 1980 | a double folding door at one end, the barred machine room at the other, a hinged service door, wide windows, a smooth roof, TR-50 coil-spring bogies, 52 seats |
| `generatorVan` | 45PBK10502 | louvres and engine room, baggage doors, guard's bay with an open platform, a silencer lying in a well of the roof, one air conditioner; no passengers |

The number in front (35, 40, 45) is the weight class, not part of the car number.

## Paint

Measured through cameras fitted to the photographs; heights above the rail.

- Orange to a white line at y 1.917 - 2.027, a narrow orange strip to y 2.09, cream to the eaves (y 3.40). At each end the orange rises to the eaves behind a slanted edge with a rounded foot. The end walls are all orange.
- The white emblem stands over the number in the middle of the side; seat numbers in blue beside the doors; a table of weights and the works plate low at the reader's right.
- `slantOf` (`traChuKuangSkin.ts`) is the edge; the van and the folding-door coach use it with another place and lean, and their louvres are painted on both sides of it.

## Sides, measured from the body end at the reader's left

| car | windows (m) |
|---|---|
| coach | `COACH_WIDE` in `traChuKuangCars.ts`; the display is over the first wide window |
| folding doors | `FOLD_WIDE`, from the machine room's end; the service door between |
| van | the right side after 45PBK10502, the left after 45PBK10503, which is blue: only its shapes are used |

## Ends, roof and bogies

- Rubber gangway tubes round the end door, rungs at one side and bent irons at the other, a lamp each side (behind a red disc at the van's guard end), high-voltage plates, jumper cables, knuckle coupler.
- The air conditioner is a box with leaning sides, a grille and a hatch, its sheets sloping into the roof at both ends; its top is at y 4.20.
- The bogies stand 2.66 m from the body ends: TR-52 with a dropped frame, air spring and dampers, wheelbase 2.54 m; TR-50 with two coils beside each axle box, wheelbase 2.2 m.

## What differs

- The underframe of every left side, the folding-door coach's destination panel and signs on its left side and the van's roof casings are inferred: no photograph shows them clearly.
- The end wall is taken from a sister car; its door is drawn shut.
- The curtains stand still as on the photographed cars. Lettering too small to read is drawn as lines.
- Left out: the business class, accessible and pantry cars, the refurbished coaches with other windows, and the advertising and tour-train paint. Grime is not drawn.
