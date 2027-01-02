# Prague Metro 81-71M

**Covers** - the Prague Metro's 81-71M (`proc-vehicle-prague-metro-81-71m`), the Soviet 81-717/714 cars rebuilt by Skoda in 1996-2011: its references and figures, the `unit` and `cars` parameters, the 81-71 shell it keeps, the slice body and its paint edges, the glass-fibre cab face, the train, the distant model, the game figures, what still differs, and the tests.
**Code** - `generator/pragueMetro8171m.ts` (parameters, palette, train, distant model), `generator/pragueMetro8171mNose.ts` (the cab), `generator/pragueMetro8171mCar.ts` (the cars behind it), `generator/czModern.ts` (registry), `generator/metro.ts` and `generator/metro8171Under.ts` (the 81-71's bogie figures, its bogie and coupler), `generator/sliceBody.ts`, `generator/seriesCab.ts` (`drawCabFace`), `generator/unitParts.ts` (`coupledTrain`), `generator/lodUnits.ts`, `test/pragueMetro8171m.test.ts`, `test/face-prague-metro-81-71m.test.ts`, `test/worldTrainsSuite.ts`, `assets/prague-metro-81-71m/`
**See also** - [trams.md](trams.md) (the unrebuilt Metro 81-71), [mtr-m-train.md](mtr-m-train.md) (the same slice body and train), [shinkansen.md](shinkansen.md) (the series kit's cab face), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/prague-metro-81-71m/SOURCES.md)

## The design

| id | title | parameter | values (default first) | triangles |
|---|---|---|---|---|
| `proc-vehicle-prague-metro-81-71m` | Prague Metro 81-71M | `unit` | `endCar` ("End car 2Mt"), `middleCar`, `train` | 15,982 the end car, 12,284 the middle car |
| | | `cars` (with `train` only) | `4` (default), `3`, `5` | 44,394 (3), 56,750 (4), 69,086 (5) |

- `endCar` - the 2Mt with the driving cab, the default and the train's "locomotive": the
  new glass-fibre front, the cab door behind it, four double doors a side.
- `middleCar` - the 3Mt / 4Mt (alike outside; the 4Mt carries the compressor underfloor):
  four double doors, a small window at each inner end.
- `train` - `cars` cars as one articulated vehicle: an end car at each end (the rear one
  turned), middle cars between, each car a section on its own two bogies
  (`m8171Train`). Prague always runs five (2Mt-4Mt-3Mt-4Mt-2Mt); the default is four, as
  the railroad-vehicle skill asks. The cars are coupled without a gangway, so each joint
  is a flat cable bridge over the couplers (`COUPLER_COVER`), not a bellows.

The design is confirmed (listed in `catalogModels.json`, 2026-12). Catalog: rail vehicles, group
`metro`, traction electric (third rail, no pantograph: shoes on the bogies, as the 81-71).

## Figures and sources

cs.wikipedia (Souprava metra 81-71M): 19.398 m over the couplers (2Mt), 19.21 m (3Mt,
4Mt), 2.712 m wide, 3.662 m high, 32 t / 31 t, four 110 kW motors a car, 80 km/h
permitted. Seven Commons photographs (SOURCES.md) give the rest: the cameras of four of them
(3101, 3189, 3315 and the test track at Zlicin) were adjusted together on 101 points, 1.3 px mean
error, the scale from the published width and height. `d` is metres behind the emblem's plane, `lat`
metres beside the centre line, heights over the rail.

| quantity | value | from |
|---|---|---|
| length over couplers | 19.398 / 19.21 m (model: exact) | published |
| front coupler ahead of the emblem; inner coupling plane beyond the wall | 0.32 m; 0.30 m | photographs, estimated |
| face in plan | bowed 0.12 lat^2 to the pillars at lat 1.12, then rounded back to the body at d 0.56 | the four cameras |
| face in profile | upright to 3.30 m, then a dome, a quarter ellipse 0.515 m deep and 0.362 m high | the four cameras |
| hood | its arched lip y 3.385 (middle) to 3.28 (lat 1.1), 28 mm proud of the face and the roof | 3101, 3189, 3315 |
| glass; display | y 1.945 - 3.00; 3.035 to the hood | 3101 |
| emblem's panel; lamps' panel | y 1.695 - 1.885, 45 mm ahead of the glass; down to y 1.41 (middle), 1.545 (lat 1.12) | 3101, 3315 |
| silver's foot | y 1.20 (middle), 1.31 (lat 1.2), 1.50 at the joint; white under it to 0.95 | 3101, 3315 |
| lamps | white lat 0.74, red lat 0.92, y 1.595, 0.14 and 0.15 m square | 3189, 3101 |
| bumper's corner blocks | y 0.61 - 0.905 from lat 0.80 round to d 1.0 | 3189, 3315, Zlicin |
| doors | 1.34 m over the joints, 4.55 m apart, the outer ones 2.47 m from the inner wall, y 1.11 - 3.07; lights 0.46 m wide, y 1.87 - 2.98 | Zlicin, 3315; the 81-71's drawing |
| windows | 1.67 m between the doors, 0.64 m at the inner ends, y 2.165 - 3.10, a white bar at 2.80 | Zlicin, 3349, the bridge |
| cab door | d 0.60 - 1.19, y 1.20 - 3.06 | Zlicin, 3315 |
| paint edges | white to 1.565, red line to 1.67, white to 1.80, grey to 3.11, white to 3.18, red line to 3.265, light to the gutter (3.33) | Zlicin, 3315, 3349 |
| the kink | the lower edges 0.24 m lower ahead of a straight ramp, d 1.48 - 1.76 | Zlicin, 3315 |
| roof | 12 scoops a side every 1.39 m from d 2.15, lat 0.80 - 1.03; six ribs; the gutters | 3189, the depot |
| cases under the floor | 3.15 m and 2.05 m long, 2.2 and 7.2 m behind the front pivot | Zlicin, 3349, the bridge |
| bogies | 0.78 m wheels, 2.1 m wheelbase, 12.6 m pivots about the shell's middle | the 81-71 (metro.ts) |

## How it is built

- **The body** (`m8171Body`) is a slice body: vertical sides from the belly to the shoulder at 3.33 m,
  a flattened roof arc (superellipse power 2.6) to the 3.662 m crown, rounded corners and a falling roof at
  the inner ends. The livery's paint edges are the body's own `edges(d)`, so the kink is the shell's
  paint; its upper edges lead the lower one by 40 mm, which keeps the red line's breadth up the ramp.
- **The cab face** (`M8171_FACE`) is drawn by `drawCabFace` with its depth given point by point
  (`reshape`: the plan's fall drawn in with the dome, so every height ends on the body's section). The
  paint is `layers`: the silver, its darker lower band, the lamps' panel, the black surround, the
  glass and the display's glass. Standing on it: the **hood**, a shell from its arched lip over the dome to the
  joint with a shaded underside and sides and a step down onto the roof (the skin behind it is left
  out); the **emblem's panel**, a curved board with its own lip; the winged M (the M1's `emblem`); the lamp pairs; the
  destination "Nemocnice Motol" and the order number 6 as 3101 carried them; the wiper; the joints.
- **Under the face** (`bumper`): the two white corner blocks round the corners, the number 3101 on the one
  to the viewer's left, a dark joint over them, the opening with its rod and plate, and the
  coupler's half-barrel hood with a slanted rim round the coupler's face (`cabCoupler`).
  The mirrors hang ahead of the face on arms from ribbed feet on the pillars.
- **The sides**: double doors in doorways cut through the shell, red above the grey's foot, white with
  the red line below it, the line stopping short of the black meeting edge; a lamp's tab over each. The leaves
  slide apart into pockets in the wall as the 81-71's (`openable`, `plugMove` with `-DOOR_POCKET_IN`:
  32 mm in behind the skin, then along inside the wall by the leaf's width and 6 mm, so the open free
  edge stands clear of the jamb's outline). The shell's pressed ribs; the windows in black rubbers; the fleet number
  in red by the second door from the viewer's left (3349); the cab door with its lock and white handrails.
- **Bogies and inner couplers** are the 81-71's own (`bogie8171`, `coupler8171`), which the rebuilding
  kept: 3349's photograph shows the same long beam, coil springs, pale shoe beam and yellow shoe. The cases under the floor are new.

## Distant model

`pragueMetro8171mLod` (lodUnits.ts `fitUnit`), 100 triangles a car, 300 a train: the
section and the bands (white, grey, the upper red line to the shoulder, roof; the
lower red line is left out), the windows, the bogies. The end car's front is drawn by
hand (`lodFront`, four rows: the white bumper, the silver, the dark hood, the screen and the dark
panels under it as one pane) rather than with `cabFaceLod`, whose rows follow every edge of the body's
section and left the side windows no share of the budget; its windows are one band a side.

## Game figures

`game`: 32 t, 440 kW, 80 km/h, no published acceleration; the middle car 31 t; a train its
cars added up. Capacity (generator/capacity/railUnitsB.ts): 254 places the end car, 266 a
middle car (seats + standing). OpenTTD (openttdTable.ts): 250 / 260 passengers, the
five-car formation, a middle-car preset.

## What still differs

- A side drawing of the cab end the user once supplied (not stored: no licence) has the cab door, the kink
  and the dome further forward and a smaller step in the red line (0.19 m). The model follows the photographs,
  which agree among themselves to about 20 mm.
- The cab behind the glass is not modelled: the screen is one dark pane.
- The pressed vents in the roof are 12 even scoops a side; the wall with the end door between two cars is
  partly guessed (only its dark windows are visible at Hostivar).
- The fleet number's place on an end car, and on the side not photographed, follows 3349's.
- The train's numbers besides 3101 and 3349 are illustrative.

## Tests

`test/face-prague-metro-81-71m.test.ts`: what makes the front recognisable - the bow and rounded pillars, the
hood's reach ahead of the glass, the curved feet, the emblem's panel, the paired lamps, the corner blocks, the barrel hood
and the door lights. `test/pragueMetro8171m.test.ts`: the parameters and game figures, each car's length over
the couplers, budget, gauge and no coplanar faces, the kept 81-71 layout, the kink, each
train's formation, length, sections, joints and supports, the door leaves sliding into the
wall (never out over the side) with no coplanar faces open, the distant model's budget and
determinism. `test/worldTrainsSuite.ts` checks it with the other kit families (country cz,
length 19.398 m).
