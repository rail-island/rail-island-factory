# Prague Metro 81-71M

**Covers** - the Prague Metro's 81-71M (`proc-vehicle-prague-metro-81-71m`), the Soviet 81-717/714 cars rebuilt by Skoda in 1996-2011: its references and figures, the `unit` and `cars` parameters, the 81-71 shell it keeps, the slice body and its paint edges, the glass-fibre cab face, the train, the distant model, the game figures, what still differs, and the tests.
**Code** - `generator/pragueMetro8171m.ts`, `generator/czModern.ts` (registry), `generator/metro.ts` (the 81-71's bogie figures), `generator/sliceBody.ts`, `generator/seriesCab.ts` (`drawCabFace`), `generator/unitParts.ts` (`unitBogie`, `coupledTrain`), `generator/emuParts.ts` (`centreCoupler`), `generator/lodUnits.ts`, `test/pragueMetro8171m.test.ts`, `test/worldTrainsSuite.ts`, `assets/prague-metro-81-71m/`
**See also** - [trams.md](trams.md) (the unrebuilt Metro 81-71), [mtr-m-train.md](mtr-m-train.md) (the same slice body and train), [shinkansen.md](shinkansen.md) (the series kit's cab face), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/prague-metro-81-71m/SOURCES.md)

## The design

| id | title | parameter | values (default first) | triangles |
|---|---|---|---|---|
| `proc-vehicle-prague-metro-81-71m` | Prague Metro 81-71M | `unit` | `endCar` ("End car 2Mt"), `middleCar`, `train` | 11,545 the end car, 8,508 the middle car |
| | | `cars` (with `train` only) | `4` (default), `3`, `5` | 31,744 (3), 40,324 (4), 48,884 (5) |

- `endCar` - the 2Mt with the driving cab, the default and the train's "locomotive": the
  new glass-fibre front, the cab door behind it, four double doors a side.
- `middleCar` - the 3Mt / 4Mt (alike outside; the 4Mt carries the compressor underfloor):
  four double doors, a small window at each inner end.
- `train` - `cars` cars as one articulated vehicle: an end car at each end (the rear one
  turned), middle cars between, each car a section on its own two bogies
  (`m8171Train`). Prague always runs five (2Mt-4Mt-3Mt-4Mt-2Mt); the default is four, as
  the railroad-vehicle skill asks. The cars are coupled without a gangway, so each joint
  is a small cover round the couplers (`COUPLER_COVER`), not a bellows.

The design is confirmed (listed in `catalogModels.json`, 2026-12). Catalog: rail vehicles, group
`metro`, traction electric (third rail, no pantograph: shoes on the bogies, as the 81-71).

## Figures and sources

cs.wikipedia (Souprava metra 81-71M): 19.398 m over the couplers (2Mt), 19.21 m (3Mt,
4Mt), 2.712 m wide, 3.662 m high, 32 t / 31 t, four 110 kW motors a car, 80 km/h
permitted. Seven Commons photographs (SOURCES.md) give the rest; scales noted there.

| quantity | value | from |
|---|---|---|
| length over couplers | 19.398 / 19.21 m (model: exact) | published |
| front coupler face ahead of the bumper; inner coupling plane beyond the wall | 0.32 m; 0.30 m | photographs 3101, 3189 (estimated) |
| body: bumper tip to rear wall / wall to wall | 18.778 m / 18.61 m | derived |
| doors | four, 1.42 m outline, 4.55 m apart, outer ones 2.47 m from the inner wall | the 81-71 drawing (metro.ts) scaled 0.969 |
| windows | 1.82 m between the doors (the drawing's 1.74 m widened: 1.27 door widths on the bridge and depot photos), 0.68 m at the inner ends; sill 2.07, head 3.06 m | drawing, photos |
| cab door | 0.42 - 1.02 m behind the face, a tall light with a cross bar | side drawing of the cab end (about 115 px/m), depot photo |
| paint edges | white to 1.50, red line 1.50 - 1.63, white rule to 1.70, grey to 3.19, red line 3.19 - 3.30, light band to the shoulder (3.33), roof | side drawing, bridge photo pixel columns (about 19 px/m), close-up 3349 |
| the kink | the lower red line and the grey's foot step down 0.19 m on a ramp from 1.25 to 1.60 m behind the face: just behind the cab door, ahead of the first door | side drawing |
| face heights | bumper 0.96 - 1.47 (white), chin to 1.68 (hood), lamp panel 1.69 - 2.13, windscreen 2.19 - 3.12, display 3.17 - 3.41, hood crown from 3.47 | head-on 3101 (124 px/m across, 139 px/m up) |
| face widths | windscreen +-1.08 m, lamps at +-0.74 (head) and +-0.92 m (tail), corners 0.26 - 0.33 m in plan | head-on 3189 (230 px/m) |
| face profile | upright from the skirt's slight rounding (1.02 m) to 3.30 m - bumper, lamp panel, windscreen and display in one vertical plane - then a 0.36 m quarter circle into the roof, which the body meets 0.36 m back | side drawing; photographs 3101, 3189 |
| bogies | 0.78 m wheels, 2.1 m wheelbase, 12.6 m pivots about the shell's middle | the 81-71 (metro.ts) |

## How it is built

- **The body** is a slice body (`profile`): vertical sides from the belly to the
  shoulder at 3.33 m, a flattened roof arc (superellipse power 2.6) to the 3.662 m crown.
  The livery's five paint edges are the body's own `edges(d)`, so the kink is the
  shell's paint, with extra stations over its ramp. The end car's body starts at the
  face's join, 0.36 m behind the face.
- **The cab face** is a `SeriesCabFace` (`M8171_FACE`) drawn by `drawCabFace`: the
  profile above, a slight bow, the black windscreen surround with the lamp panel
  over it, the windscreen and the display as panes, a lamp unit a side (head lamp
  inward, tail lamp outward), the M emblem's triangle, the number 3101 on the bumper
  and the one wiper. Its sides wrap the hood's silver back to the join.
- **Fittings**: double doors in the doorways cut through the shell, their leaves red
  above the grey's foot and white with the red line below, each with a tall light rounded at both ends (0.36 m of the 0.68 m leaf),
  sliding apart into pockets in the wall as the 81-71's (`openable`, `plugMove` with
  `-DOOR_POCKET_IN`: 32 mm in behind the skin, then along inside the wall by the leaf's width and
  6 mm, so the open free edge stands clear of the jamb's outline); the cab door with its light and
  handrails; windows with a silver surround and a hopper bar; the kept shell's horizontal
  ribs (in the white, under the windows and in the piers); the red fleet number by the last
  door's head; mirrors on arms out of the hood's sides, their housings hanging ahead of the face; the coupler's round cover; the roof's
  ventilator hoods along both edges and its ribs, clear of the cab hood; inner ends with
  the end door and two windows; underfloor equipment; the 81-71's third-rail shoes.
- The 81-71 itself (`metro.ts`) is not changed: this module imports its exported bogie
  figures only. `scripts/hash.mts proc-vehicle-metro-81-71` gives the same hashes before
  and after.

## Distant model

`pragueMetro8171mLod` (lodUnits.ts `fitUnit`), 100 triangles a car, 300 a train: the
section and the bands (white, grey, the upper red line to the shoulder, roof; the
lower red line is left out), the windows, the bogies. The end car's front is drawn by
hand (`lodFront`, four rows) rather than with `cabFaceLod`, whose rows follow every edge of
the body's section and left the side windows no share of the budget; its windows are one
band a side.

## Game figures

`game`: 32 t, 440 kW, 80 km/h, no published acceleration; the middle car 31 t; a train its
cars added up. Capacity (generator/capacity/railUnitsB.ts): 254 places the end car, 266 a
middle car (seats + standing). OpenTTD (openttdTable.ts): 250 / 260 passengers, the
five-car formation, a middle-car preset.

## What still differs

- The face's profile, the cab door and the kink follow a side drawing of the cab end the user
  supplied (not stored: no licence); the face's colour fields are from the photographs.
- The windows' corner radius, the door lights and the roof ventilators are simplified (the
  real roof has more, smaller louvred hoods).
- The hood's crown and the roof are one colour; on the cars the cab hood's top is often a
  darker, warmer grey.
- The train's numbers besides 3101 and 3349 are illustrative.

## Tests

`test/pragueMetro8171m.test.ts`: the parameters and game figures, each car's length over
the couplers, budget, gauge and no coplanar faces, the kept 81-71 layout, the kink, each
train's formation, length, sections, joints and supports, the door leaves sliding into the
wall (never out over the side) with no coplanar faces open, the distant model's budget and
determinism. `test/worldTrainsSuite.ts` checks it with the other kit families (country cz,
length 19.398 m).
