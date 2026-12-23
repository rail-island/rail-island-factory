# Freight wagons: container, flat, sliding-wall and hopper

**Covers** - the seven freight wagons transferred from vlakosimdb after the first five (Sqns, Pao, Habis, Hadgs, Faccs, Falls, Wap), their loads as hidden load parts, their `livery` parameters, the JT7 clip solid, the shared parts, the native-raster comparison and the tests.
<<<<<<< ours
**Code** - `generator/freightWagons.ts`, `generator/sqnsWagon.ts`, `generator/hadgsWagon.ts`, `generator/hopperWagons.ts`, `generator/faccsHopper.ts`, `generator/fallsHopper.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/coachTransfers.ts` (`ALL_TRANSFERS`), `generator/strokeFont.ts`, `test/freightWagons.test.ts`, `test/face-sqns-container-wagon.test.ts`, `test/face-hadgs-hopper-wagon.test.ts`, `test/face-faccs-hopper-wagon.test.ts`, `test/face-falls-hopper-wagon.test.ts`
||||||| base
**Code** - `generator/freightWagons.ts`, `generator/sqnsWagon.ts`, `generator/hopperWagons.ts`, `generator/faccsHopper.ts`, `generator/fallsHopper.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/coachTransfers.ts` (`ALL_TRANSFERS`), `generator/strokeFont.ts`, `test/freightWagons.test.ts`, `test/face-sqns-container-wagon.test.ts`, `test/face-faccs-hopper-wagon.test.ts`, `test/face-falls-hopper-wagon.test.ts`
=======
**Code** - `generator/freightWagons.ts`, `generator/sqnsWagon.ts`, `generator/paoWagon.ts`, `generator/hopperWagons.ts`, `generator/faccsHopper.ts`, `generator/fallsHopper.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/coachTransfers.ts` (`ALL_TRANSFERS`), `generator/strokeFont.ts`, `test/freightWagons.test.ts`, `test/face-sqns-container-wagon.test.ts`, `test/face-pao-flat-wagon.test.ts`, `test/face-faccs-hopper-wagon.test.ts`, `test/face-falls-hopper-wagon.test.ts`
>>>>>>> theirs
**See also** - [loads.md](loads.md), [wagons.md](wagons.md) (the first five wagons, the `Wagon` builder and the comparison method), [vehicles.md](vehicles.md), [parameters.md](parameters.md), the sources under `assets/wagon-<name>/` (`SOURCES.md`, `PHOTOS.md`, `COMPARISON*.md`)

## The designs

Twelve vlakosimdb wagons (`db/train/truck/`) become seven designs. A wagon that
differs from another only by its load is the same model, each load a hidden load
part on its bed ([loads.md](loads.md)); one that differs only by its paint is a
value of `livery` ([parameters.md](parameters.md)).
The vlakosimdb wagons the game has archived are not transferred (below).

| id | vlakosimdb | parameter, load parts | over buffers | triangles |
|---|---|---|---|---|
| `veh-sqns-container-wagon` | `n_sqns`, `n_sqns-full#1` | load: a Maersk 40 ft box (a container: `goods`, `steel`, `lumber`, `cement`, `grain`), stepped in two: the box, then its Maersk livery | 19.8 m | 13,140 / 15,890 loaded |
| `veh-pao-flat-wagon` | `n_pao`, `n_pao-full#1` | loads, each stepped ([loads.md](loads.md)): nine steel tubes 0.7 m across on two bolsters (`steel`, 9 steps), 18 logs between stakes (`wood`, 9), four cable reels (`goods`, 4), lumber bundles (`lumber`, 12), cement pallets (`cement`, 10) | 15.3 m | 12,360 at rest / 15,960 with the cement |
| `veh-habis-sliding-wall-wagon` | `n_habis_tw1`, `n_habis_tw2` | `livery`: `tw1` (default, grey), `tw2` (weathered brown) | 23.2 m | 4,100 |
| `veh-hadgs-hopper-wagon` | `n_hadgs` | - | 16.52 m | 15,990 |
| `veh-faccs-hopper-wagon` | `n_faccs`, `viamont_faccs` | `livery`: `cd` (default), `viamont`; loads: `coal`, `iron-ore`, `grain`, `stone`, `sand` heaps | 12.54 m | 15,340 / 15,330 |
| `veh-falls-hopper-wagon` | `n_falls`, `sd_falls`, `viamont_falls` | `livery`: `cd` (default), `sd`, `viamont`; loads: `coal`, `iron-ore`, `grain`, `stone`, `sand` heaps | 13.5 m | 15,750 / 13,520 / 15,710 |
| `veh-wap-hopper-wagon` | `n_wap-full#2` | loads: `coal`, `iron-ore`, `grain`, `stone`, `sand` heaps | 13.5 m | 3,800 |

The Sqns's two vlakosimdb folders (empty, with the Maersk box) and the Pao's
loaded one are one model each, the load a hidden part; the Wap's former `cargo`
parameter (loaded or empty) is gone the same way, and its game weight is the
empty wagon's 37 t, the load's tonnes adding in the game. The Hadgs is a covered
hopper: its grain stays under its roof, so it has no load part. The Habis, Faccs and Falls variants repaint one geometry (the XML
files of each family are identical but for their colorizes), hence `livery`.
The Wap is the older CSD name of the Falls type, but vlakosimdb models it as a
different body, so it stays its own design.

All are rigid, one GLB node, `category: "Rail vehicles"`, `group: "wagon"`
(`WAGON_CATALOG`, wagons.ts), registered by one `FAMILIES` line in
`generate.ts` (source `freightWagons.ts`, which re-exports the hopper builders
for the JS models). They fit the 3.1 m by 4.7 m envelope; the Pao's bus roof box
is the highest point at 4.56 m.

### Not transferred

The game's `db/archived.json` (rail-island-webapp) lists vlakosimdb wagons it no
longer offers; they are left out: `n-sqs` and `n_sqs-full#1..#7`, `n-pao` and
`n_pao` (both are `train-truck-n-pao`), `n-ra#1..#3`, `n-zaz`, `n_zaz`, `n_zts`,
`n_zts_orlen`, `n_ztsc`, `n_ztsc_post`, `n_wap`, `n_wap-full#1`,
`n_wap-full#3`, `n-wap` and `n_habbilns`.

## Source and coordinates

Every wagon is a JT7 `simplemodel`: each shape is the intersection of an `alongx`
section, an `alongy` plan and an `alongz` elevation clip polygon, and the
colorizes map the BMPs at 0.1 m a pixel with the side canvas from source x = 0.
The model is (source x - centre, y, z), the centre midway between the buffer
heads. The six colorize directions are -x, +x, -y, +y, -z, +z: the BMP on the
sixth paints the +z (right) side, which is `z_dec` in most folders but `z_inc`
in the two Viamont ones (their side BMPs are swapped, so VIAMONT still reads
correctly); `x_dec` paints the x = 0 end, `x_inc` the other.

## Builders

`freightWagonParts.ts` holds what the seven share, on the wagons' `Wagon`
(wagonParts.ts: boxes in source coordinates, the Y25-style `freightBogie`,
`drawGear` with standard buffers and screw coupling, `letters`, `heap`):

- `clipSolid` / `clipSolidFaces` - the JT7 clip solid: a box cut by the half
  planes of each convex view polygon, faces as outward loops; a `keep` filter
  drops faces another part covers (the open top over a load, the seam between
  two pieces). A concave view throws: the caller splits it into convex pieces
  (the Habis end frame is a trapezoid under a rectangle).
- `surfaceStrip` - a painted strip laid on the facets of a sloped section (no wagon
  uses it at present); `boldText` - stroke-font capitals with a
  chosen stroke, reading from outside.
- `FREIGHT_NUMBERS` - the running numbers, 12-digit UIC numbers with valid check
  digits (from photographs where legible), and `numberLines`.

`sqnsWagon.ts` draws the Sqns from photographs of CD Cargo's Sgnss 31 54 4575 254-8: stiffened webs with a
belly 0.84 m deep, spigots with their hinged housings, tow hooks, open frame with brake gear, Y25 bogies; and the
Maersk box MRKU 467274 8 with corrugated walls and MAERSK as polygons. The box stays centred: 40 ft on a 60 ft wagon
<<<<<<< ours
leaves 3.8 m free at each end. `freightWagons.ts` builds the Pao (planked deck, fishbelly
frame, stake pockets; its loads: a stack of nine 0.7 m steel tubes, four, three
and two high, from end to end on two timber bolsters - a full load, no longer the
native's thin bundle of 21 tubes, so the comparison of `n_pao-full#1` measures the
frame, buffers and bolsters only (its tube-bundle landmarks R04/L04 were dropped) -
logs between stakes set in the pockets, cable reels as goods, lumber and cement) and the Habis (two sliding walls per side with posts and rails, the light
roof, the end frames, the TRANSWAGGON plate, label board and data panel). `hopperWagons.ts`
||||||| base
leaves 3.8 m free at each end. `freightWagons.ts` builds the Pao (planked deck, fishbelly
frame, stake pockets; its loads: a stack of nine 0.7 m steel tubes, four, three
and two high, from end to end on two timber bolsters - a full load, no longer the
native's thin bundle of 21 tubes, so the comparison of `n_pao-full#1` measures the
frame, buffers and bolsters only (its tube-bundle landmarks R04/L04 were dropped) -
logs between stakes set in the pockets, cable reels as goods, lumber and cement), the Habis (two sliding walls per side with posts and rails, the light
roof, the end frames, the TRANSWAGGON plate, label board and data panel) and the
Hadgs (body and curved roof, the two sliding doors with stiffeners and inverted-V
braces on their rails, posts, X-braced ends, roof hatches). `hopperWagons.ts`
=======
leaves 3.8 m free at each end. `paoWagon.ts` draws the Pao from photographs
of a Pao at Zdice and a Paov at Decin (measurements in its header): planked deck, six stakes a side with chains, flanged fishbelly
sills with openings, hooks and handwheel, the lettering of 84 54 4606 400-6, plate buffers, screw coupling, hose, steps, pressed bogies of
2.00 m wheelbase; the Paov's boards are left out (test/face-pao-flat-wagon.test.ts). Its loads lie between the stakes; the
tubes are a full load, not the native's thin bundle, so the comparison of `n_pao-full#1` measures the frame, buffers and
bolsters only (landmarks R04/L04 were dropped).
`freightWagons.ts` builds the Habis (two sliding walls per side with posts and rails, the light
roof, the end frames, the TRANSWAGGON plate, label board and data panel) and the
Hadgs (body and curved roof, the two sliding doors with stiffeners and inverted-V
braces on their rails, posts, X-braced ends, roof hatches). `hopperWagons.ts`
>>>>>>> theirs
builds the Wap (lower body with side flaps, upper bulge, the platform at the -x end).

The Wap's open top shows an inner tub (`hopperTub`): the body is drawn without its top
face, a rim runs from the opening in to the tub, whose walls face in down to its
floor. The loads (`bulkLoads`, loadKit.ts) are a height field each of coal, iron ore,
grain, stone and sand spanning the opening, its edges on the rim, pivoted on the tub's floor so a
heap scaled down sinks into the tub (the Wap's heaped to the XML `load` hull).

The Faccs has its own module, `faccsHopper.ts`, drawn from photographs (measurements in
its header): the hopper on end plates with rounded cut-outs, open discharge bays between
the posts, the operating shaft from the lever stands (+x end) along both sides, tube
railings, the compressor at the -x end, Y25 bogies, one paint over body and frame.
It keeps only the vlakosimdb boxes of the hopper, frame and chutes, with the photographed
differences as tolerances (12.54 m over buffers, not 12.8 m; no end walls or stiffeners).
Guard: `test/face-faccs-hopper-wagon.test.ts`.

The Falls has its own module too, `fallsHopper.ts` (measurements in its header): the folded
hopper with slanted ends on its hinge rail, two flaps a side with a seam and a fold, the
recessed centre post with its locks, end walls open under the hopper, the platform with
ladder and handbrake, 26-2.8 bogies. Inside, a saddle runs between the gates. It keeps the
XML's axle positions; the painted pivot distance is 7.20 m, not 8.10 m. The SD wagon shows
its fleet number 279, the Viamont one a number read from a model maker's picture.
Guard: `test/face-falls-hopper-wagon.test.ts`.

The Hadgs has its own module, `hadgsWagon.ts` (measurements in its header): framed sliding doors
under a canopy with locking bars, discharge flaps and yellow levers, four X-braced hatches a side
with Y-shaped handles, the centre latch, one diagonal beside each door edge, the roof's grating
walkway and three round hatches, the ladder at the +x end, twelve chutes with flaps and handwheels,
26-2.8 bogies. It carries CD Cargo's mark, the grain signs, the notice board and the number block;
print too small to read is strokes of the words' lengths.
Guard: `test/face-hadgs-hopper-wagon.test.ts`.

## Deliberate deviations

- The Maersk box is an ISO 40 ft container (12.192 x 2.438 x 2.591 m) on the
  pins at 1.3 m, not the XML clip (11.9 x 2.6 x 2.6 m).
- The Hadgs is 16.52 m over buffers with its axles 2.00 m apart, as painted on it, not the XML's 16.8 m and 1.8 m.
- Buffers use the standard 1.75 m spacing and heads, wheels are 920 mm, bogies
  the generic Y25 shapes at the XML axle positions ([wagons.md](wagons.md)).
- Logos are simplified (the SD triangle, the Maersk star).
- Load and paint colours are chosen from the native BMPs; the material bitmaps
  the XML names (`metal005`, ...) do not ship with vlakosimdb.

## Measured comparison

`FREIGHT_TRANSFERS` (freightTransfers.ts) lists the compared vehicles - the
default of every design and both Sqns and Pao loads - and `ALL_TRANSFERS` in
`coachTransfers.ts` adds them to the coaches' and wagons' comparison, so
`pnpm exec tsx generator/csdCoachReport.ts n_sqns n_pao-full_2` (any keys)
rewrites the `COMPARISON*.md` beside each wagon's sources and the review views
under `export/review/<key>/`. The other liveries share their default's geometry
and are not measured apart. The bus's boxes come from its inline BMPs moved by
the inline placement onto the wagon canvas (rows above the canvas are negative).

| vehicle | boxes | final MAE (pp) |
|---|---:|---:|
| Sqns / Sqns + Maersk | 20 / 13 | 0.598 / 0.785 |
| Pao + Tubes | 12 | 0.476 |
| Habis Transwaggon 1 | 12 | 0.042 |
| Hadgs | 16 | 4.034 |
| N_Faccs | 8 | 4.984 |
| N_Falls | 10 | 0.017 |
| Wap - full#2 | 8 | 0.067 |

The annotations were measured once the geometry had been laid out from the XML
and the BMP columns, so each `baseline.json` equals the final measurement. The
largest residuals are the deliberate ones: the Sqns, Hadgs, Faccs and Falls redrawn from photographs (their
baselines are the first geometry), the ISO container (up to 3.5 px),
the bus's 11.8 m body against the painted 11.9 m and its 1 m wheels against
1.1 m.

## Tests

`test/freightWagons.test.ts` checks the registration (ids, `WAGON_CATALOG`, the
JS source module, the reference folders, parameter values and defaults), every
landmark within its pixel tolerance, every parameter combination inside the
rail envelope, under 8,000 triangles (16,000 for the Sqns, Hadgs, Faccs and Falls) and free of coplanar faces, length over
buffers, axle positions and wheels on the rail for every combination, the loads
(nothing at rest, the ISO box sits on the pins, the tubes stay under the XML hull;
each load free of coplanar faces and the largest within the budget), that
a livery changes only paint, the running numbers' check digits on both sides,
MAERSK and TRANSWAGGON reading from outside, and that the clip solid refuses a
concave view. The catalog sweep (`test/catalogSweep.ts`) covers every
design's determinism, source tree, JS model and parameters.

The former Nas tram load and Pao Karosa bus load are intentionally omitted. Legacy IDs map to their corresponding empty wagon with scale multiplier 1.
