# Cable car cabins

**Covers** - the procedural cable car cabins (the aerial tramway car, the small gondola and the parametric chairlift chair), the reference GLBs and photos they reproduce, their dimensions, the rope, door-sill and seat datums the webapp hangs them by, the ropes the game draws for them, the chair's parameters, the triangle budget and the deviations from the references.
**Code** - `generator/cableCabins.ts`, `generator/chairliftChair.ts`, `generator/ulriksbanenCabin.ts`, `test/face-ulriksbanen-cabin.test.ts`, `test/chairlift.test.ts`, `test/referenceModels.test.ts`, `test/models.test.ts`, `test/jsModel.test.ts`
**See also** - [world-cabins.md](world-cabins.md) (the ten world cabins on the cabin kit), [vehicles.md](vehicles.md) (the `sweep` primitive, `vehicleParts.ts`), [skyscrapers.md](skyscrapers.md) (the mesh builder, "Flicker"), [export.md](export.md), [source-tree.md](source-tree.md)

## The designs

| id | title | reference GLB | photos | size (x * y * z) | triangles |
|---|---|---|---|---|---|
| `veh-cablecar-cabin` | Aerial Tramway Car | `db/cablecar/glb/cablecar-cabin.glb` | `assets/cablecar-cabin/` | 2.53 * 6.93 * 5.13 m | about 6,400 |
| `veh-gondola-cabin` | Small Gondola | `db/cablecar/glb/gondola-cabin.glb` | `assets/gondola-cabin/` | 2.08 * 4.89 * 2.11 m | about 3,100 |
| `veh-chairlift-chair` | Chairlift Chair | none (new design) | `assets/chairlift/` | 2.40-4.40 * 3.80 * 0.90 m (by seats; 1.10 with the bubble) | 4,500-7,400 |

Both stand in for the hand-authored GLBs of the same names in the webapp's model
database (`rail-island-webapp/db/cablecar/`), so they keep those models' axes and
bounding boxes (`test/referenceModels.test.ts` allows 10% per axis); the tramway car, redrawn from
photographs, keeps only the height. `CABLE_CABINS` lists them with `CABLE_CABIN_CATALOG` (category
`Cable car`, group `cabin`). Each is one mesh without parts. The budget for a
cable cabin is 8,000 triangles.

## Datums

The webapp positions a cabin by two fractions of the model's height, measured
off the reference (once kept in the webapp's `db/cablecar/cablecar.meta.json`) and
now stated in each design's game properties ([game-properties.md](game-properties.md)):
`ropeFrac` (the rope through the sheaves or grip) and `boardFrac` (the door sill
the station's boarding platform is built to). The models are drawn so both stay true:

| design | height | rope | ropeFrac | sill | boardFrac |
|---|---|---|---|---|---|
| tramway car | y 0 .. 6.93 | 6.66 (the sheaves' tread) | 0.961 (meta 0.9603) | 0.25 | 0.036 (meta 0.0361) |
| gondola | y -0.10 .. 4.795 | 4.14 (grip jaws) | 0.866 (meta 0.866) | 0.43 | 0.108 (meta 0.109) |

The constants are `ULRIKSBANEN.rope` and `GON.rope` / `GON.sill`; change a
datum only together with the meta entry.

**No cabin draws its rope**: the game draws every rope of a line from the cabin's
`game.ropes` ([world-cabins.md](world-cabins.md#ropes)). The gondola, the chair and the
classic cabin (`legacyVehicles.ts`) state one haul rope at the datum (`ONE_HAUL_ROPE`); the
tramway car its track rope under the sheaves and its haul rope through the grip beside the
carriage (model x 0.72, y 6.23: `TRAMWAY_ROPES`, the catalog's yaw 90 turning model +x to the
game's -z). All four keep `ropeway: "circulating"`, the counts the game has always offered them.

The chairlift chair has no meta entry yet (no webapp model); its datums are fixed
for every variant so one entry will fit them all: the rope at **y 3.60** (`CHAIR.rope`,
through the grip jaws, along x) and the **seat top at y 0.62** (`CHAIR.seat`). The
footrest's lowest point is y 0.0 and the grip rollers' top 3.80, so ropeFrac is
0.947 and the seat 0.163 of the height; a boarding platform belongs about 0.45 m
below the seat, at y 0.17 (0.045).

## Aerial tramway car

Car 2 of Ulriksbanen in Bergen (Garaventa, 2021, 50 places), measured from the photographs in
`assets/cablecar-cabin/`: 2.5 m high and wide, 5.04 m long, long on **z** (`yaw` 90), uphill end +z.
One skin runs over the roof and both bowed ends between two red hoops; each side has a red band under
four panes, ULRIKEN and the number stand on the ends. One solid arm flares along the roof, leans out to a
knee and stands beside the carriage (eight sheaves on the rope, the grip at the haul rope), with a ladder.
Deviations: the real car rides two track ropes with the haul rope between them, the game one.
`test/face-ulriksbanen-cabin.test.ts` checks the features.

## Small gondola

The rope runs along **x** (yaw 0); the door faces +z.

- **Body** - a 36-sided lathe: a red belly dish, the black rubber bumper whose
  top is the door sill (0.43 m), the red skirt swelling to a proud waist rail at
  1.0 m, the tinted glazing leaning in to the roof rail at 2.6-2.7 m and a red
  dome. Six red ribs follow the glass; the two either side of the door run down
  to the sill. The door has a dark centre joint, dark edges in the skirt and a
  steel handle.
- **Roof** - six dark vents and the steel hanger plate.
- **Hanger** - a steel arm with a dark collar, then the detachable grip: its
  body under the rope, two steel jaws closing on a short piece of haul rope at
  y 4.14 (the game's rope), a spring box beside it and a carriage carrying two
  running wheels on top (to 4.795 m), as in the photo where the grip head rises
  above the cable.

Deviation from the reference GLB: the reference's hanger put the rope at the
very top (y 4.74, a fraction of 0.989) and its floor pan at 0.315 (0.085),
neither of which matches the meta entry (0.866 and 0.109, measured on an
earlier, taller version). This model follows the meta, so the game's rope runs
through the grip jaws and the platform meets the door sill. The reference's
interior benches and skid bars are left out (the glass is opaque).

## Chairlift chair

A detachable chair, redrawn from the photographs in `assets/chairlift/` (measurements in `chairliftChair.ts`). The rope
runs along **x** (yaw 0) through the grip; the seats line up across it (along **z**) and the riders face **-x**, the travel, as
the game carries a cabin with its +x along -travel. The chair is drawn with the riders facing +z and turned a quarter by
`CHAIR_TURN`; the hanger bows out to the riders' left (+z), the side the game turns away from the line's centre.
Parameters (defaults first), 36 variants:

| parameter | values | what changes |
|---|---|---|
| `seats` | `6`, `4`, `8` | the chair's width: 0.50 m a place, 2.0 / 3.0 / 4.0 m of seats; the photo's six-seater is the default |
| `cover` | `none`, `bubble` | an open chair (the default), or the closed weather bubble of the photo; the frame, safety bar and footrest stay either way |
| `color` | `orange`, `blue`, `red`, `yellow`, `green`, `grey` | finish only: the bubble and, a shade darker, the cushions and the backrests' wings |

- **Hanger and carrier** - a box arm from the grip out to 0.55 m and in a flat sweep back to the bolt of a deep, tapered
  plate carrier with holes, its number and a clamp on rubber at each end; the grip has jaws on the rope, two springs, rollers.
- **Bail** - one bent tube with round corners, down behind the back and forward under the seat, bolted to a moulded side panel.
- **Bench** - rolled cushions, shaped backrests with headrests, a pale back panel; the safety bar is down, a footrest a place
  (their pads on y 0, the ground datum, hang 0.2 m lower than the real ones).
- **Bubble** - closed: a see-through tinted shell (`seeThrough`, `glass`) from over the heads to the seat's front edge, with a
  dark rim up to the pivots and ribs. The distant chair's bubble is opaque.

The parts: one mesh, no rig. The LOD keeps the `body` scope (the chair and its
bubble). The budget is the cabins' 8,000 triangles; the eight-seater with the
bubble is the largest at about 7,400.

## Checking

`pnpm exec vitest run test/chairlift.test.ts`,
`pnpm exec vitest run test/referenceModels.test.ts -t "cablecar|gondola"`
and `pnpm exec vitest run catalog -t "cablecar|gondola"` (the catalog sweep); look at
`export/thumbs/<id>.png` after `pnpm build:models`.
