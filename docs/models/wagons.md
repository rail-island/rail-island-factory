# Freight wagons

**Covers** - the freight wagons transferred from vlakosimdb (Nas, Ua, Eas, Raj), the Rah tank wagon redrawn after photographs, the loads of the first three as hidden load parts, the Eas's `type` Eanos (CD Cargo's Eanos, measured on photographs), the shared wagon parts, the native-raster comparison and the tests.
**Code** - `generator/wagons.ts`, `generator/cdCargoEanos.ts`, `generator/rahTankWagon.ts`, `generator/wagonParts.ts`, `generator/wagonTransfers.ts`, `generator/coachTransfers.ts` (`ALL_TRANSFERS`), `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`, `generator/strokeFont.ts`, `test/wagons.test.ts`, `test/cdCargoEanos.test.ts`, `test/face-rah-tank-wagon.test.ts`, `assets/cd-cargo-eanos/`, `assets/wagon-rah/`
**See also** - [loads.md](loads.md), [freight-wagons.md](freight-wagons.md) (the container, flat, sliding-wall and hopper wagons that build on these parts), [vehicles.md](vehicles.md), [parameters.md](parameters.md), [csd-coaches.md](csd-coaches.md) (the comparison method), the sources under `assets/wagon-<name>/` (`SOURCES.md`, `COMPARISON*.md`)

## The designs

Thirteen vlakosimdb wagons (`db/train/truck/`) became five designs (the Rah no longer follows its one, see "The Rah"). A vehicle
that differs from another only by its load is the same model: each load it can
show is a hidden load part on its floor, which the game shows with what the
wagon carries ([loads.md](loads.md)). There is no `cargo` parameter any more; a
saved map's old value is ignored. The Eas's only parameter is `type` (below, "The Eanos").

| id | vlakosimdb | load parts | over buffers | triangles (at rest / with the largest load) |
|---|---|---|---|---|
| `veh-nas-flat-wagon` | `n_nas`, `n_nas-full#1..#3` | `wood` (logs), `steel` (tubes), `goods` (cable reels) | 20.9 m | 4,300 / 6,400 |
| `veh-ua-open-wagon` | `n_ua-empty`, `n_ua#1` (coal), `n_ua#2` (wood), `n_ua#3` (sand) | `coal`, `iron-ore`, `grain` (the coal heap for coal, the sand heap for ore and grain), `wood` | 13.5 m | 4,000 / 5,300 |
| `veh-eas-open-wagon` | `n_eas`, `n_eas-drevo` (wood), `n_eas-uhlo` (coal) | `coal`, `iron-ore`, `grain` (one heap), `wood` | 13.9 m (Eanos 15.74 m) | 4,000 / 10,300 (Eanos 9,700 / 14,700) |
| `veh-raj-hopper-wagon` | `n_raj` | - | 14.4 m | 4,200 |
| `veh-rah-tank-wagon` | first from `n_rah#1`, now from photographs | - | 12.79 m | 15,800 |

The webapp shows these vlakosimdb vehicles as `train-truck-n-nas-2`,
`-n-nas-full-1..3`, `-n-ua-1..3`, `-n-ua-empty`, `-n-eas`, `-n-eas-drevo`,
`-n-eas-uhlo`, `-n-raj-2` and `-n-rah-1-2`: the underscore folders, not the
older hyphenated duplicates (`n-nas`, `n-raj`, `n-rah#1`). `n_nas-full#4` (a
CKD T6 tram as the load) and `n_uaaikk` were not transferred.

All are rigid, one GLB node, `category: "Rail vehicles"`, `group: "wagon"`
(`WAGON_CATALOG`). They fit the 3.1 m by 4.7 m envelope; the Raj's hopper lids
are the highest point at 4.56 m.

## Source and coordinates

Every wagon is a JT7 `simplemodel`: the body is the intersection of `alongx`
(section), `alongy` (plan) and `alongz` (elevation) clip polygons, and the
colorizes map the BMPs at 0.1 m a pixel with the side canvas starting at source
x = 0 (`z_both` 21 x 3 m for the Nas, 14 x 4 m for the Ua, `z_dec`/`z_inc`
14.2 x 4 m for the Eas, 15 x 5 m for the Raj; ends 3 m wide).
`z_dec` paints the +z (right) side. The model is (source x - centre, y, z), the
centre midway between the buffer heads. Loads are XML too: Nas inlines
(`wood`, `tube`, `reel` sub-models placed by `tx/ty/tz` and scales), Ua `load`
clip shapes, Eas extra polygons; the Raj hoppers are `rotate`
shapes (a profile turned 10 times).

## Builders

`wagonParts.ts` holds `Wagon`, a `Coach` (`csdCoachParts.ts`) with the wagon
palette and helpers in source coordinates: `box`/`sideBox`, a Y25-style
`freightBogie` (920 mm wheelsets, axle boxes, side frames, spring nests, bolster,
brake blocks), `drawGear` (buffer beam, the coaches' 1.75 m buffers and screw
coupling), `logX`/`logZ` (logs with light cut ends), `tube` (a hollow tube),
`heap` (a bulk load's height field) and `letters` (stroke-font lettering).
`wagons.ts` builds four designs, `rahTankWagon.ts` the Rah (below):

- **Nas**: deck with plank gaps every 0.4 m (native `y_dec`), 0.5 m drop sides,
  solebar and fishbelly, eight stakes per side and end walls with corner posts.
  Its loads on the deck at 1.2 m, each stepped ([loads.md](loads.md)): a five-layer
  pile of 25 logs (wood, 13 steps, the bottom layer first), five 0.9 m steel tubes
  (steel, 5), six 2 m cable reels standing across the wagon (goods, 6), and two
  looks from the load kit: bundles of sawn lumber four along, two across and two
  high on bearers (lumber, 16), 28 pallets of cement bags (cement, 14: a row of
  two a step). The Eas's 15 bundles of logs fill a bundle a step from one end, the
  Ua's 13 logs the lower layer first, the straps with the last.
- **Ua**: 0.2 m walls, lighter rim and painted stanchions, two doors per side
  with seams and J-shaped locking bars, end posts, a red handbrake box and
  underframe equipment. Its loads on the floor at 1.1 m: the coal heap and the
  sand heap are height fields of the XML `load` hull above the rim (coal; iron ore,
  grain, stone and sand), the logs two layers under four steel straps (wood).
- **Eas**: the 13 XML side stanchions, grey two-leaf door frames, end posts and
  rails, a black data panel, label and running number at diagonally opposite
  ends. Its loads on the floor at 1.1 m: fifteen bundles of five logs laid across
  (wood), a height field with four mounds (coal, iron ore, grain, stone, sand).
- **Raj**: the red sloped frame (a frustum between the XML alongx and alongz
  trapezoids), four 10-sided hoppers on the XML rotation profile with grey lids,
  two platforms with gratings, ladders and handrails, and the brake platform.

Running numbers are 12-digit UIC numbers with a valid check digit
(`WAGON_NUMBERS`); where the native digits do not verify, the check digit was
corrected, and where they are not legible the number is illustrative (see each
`SOURCES.md`). The stroke font gained the capitals A, E, I, P, R, V and X for
"RIV" and the Rah's former "CPAVEX".

## Deliberate deviations

- Buffers use the standard 1.75 m spacing and 0.44 m heads like the coaches; the
  BMPs paint 0.5 to 0.6 m dark boxes nearer 2 m apart.
- Wheels are 920 mm (`WAGON_WHEEL_R`) at the axle positions of the source
  geometry, and the bogies are generic Y25 shapes, not the low-poly XML clips.
- Where a BMP and the XML disagree, the XML geometry wins (Raj frame ends, Nas
  drop-side top) and the landmark says so; the Raj handrails
  follow the BMP, 0.05 m above the XML.
- The material bitmaps the loads use (`wood017`, `metal005`, ...) do not ship with
  vlakosimdb, so load colours are chosen: bark browns with light cut ends,
  steel grey tubes, brown reels with dark cable, black coal, grey sand.

## Measured comparison

`WAGON_TRANSFERS` lists the twelve vehicles that still follow their rasters (not the Rah); `ALL_TRANSFERS` in
`coachTransfers.ts` adds them to the coaches' comparison, so
`pnpm exec tsx generator/csdCoachReport.ts n_eas` (any keys) rewrites the
`COMPARISON*.md` beside each wagon's sources and the annotated review views
under `export/review/<key>/`. Each `assets/wagon-<name>/native/<key>/` holds the
unchanged `vehicle.xml`, model `index.xml`, BMPs (and inline sub-models), the
`landmarks.json` native pixel boxes and `baseline.json`, the first authored
geometry's measurement. Loads that the base canvas does not paint (Nas inlines,
Ua `load` hulls) are annotated from their XML bounds and marked so. A loaded
vehicle is compared with that load shown (`CoachTransfer.load`: the Nas's wood,
steel and goods, the Ua's coal, wood and iron ore for its sand, the Eas's wood and
coal, [loads.md](loads.md)).

| vehicle | boxes | baseline MAE (pp) | final MAE (pp) |
|---|---:|---:|---:|
| Nas / + Wood / + Tubes / + Reels | 19 / 20 / 20 / 20 | 0.045 / 0.158 / 0.079 / 0.045 | 0.045 / 0.158 / 0.079 / 0.045 |
| Ua Empty / Coal / Wood / + Sand | 41 / 42 / 46 / 42 | 0.386 / 0.382 / 0.383 / 0.382 | 0.386 / 0.382 / 0.383 / 0.382 |
| Eas / Eas-drevo / Eas-uhli | 40 / 42 / 40 | 0.312 / 0.368 / 0.312 | 0.300 / 0.328 / 0.300 |
| Raj | 18 | 0.484 | 0.484 |

## The Rah

`veh-rah-tank-wagon` first copied vlakosimdb's `n_rah#1`, a 0.1 m/px drawing of a silver tank wagon with
an orange band, "CPAVEK" (Czech for ammonia; earlier misread as "CPAVEX") and a number `33 .. 54 .. 792 1 779-.`.
The band, the 79xx number, the dome with the ladder beside it and the 12.6 m length make it a CSD
four-axle liquefied gas wagon, UIC Zagkks, by Vagonka Studenka (some vessels by Kralovopolska strojirna
Brno). No free photograph of one lettered for ammonia was found, so the model is the photographed chlorine
wagon of that type in the same silver and orange: `33 56 7716 042-6` of NCHZ Novaky, built in 1981
(`generator/rahTankWagon.ts`, figures in `RAH`). "Rah" is the database's name; CSD's own Rah was the heated Zaes.

| measure | value | source |
|---|---|---|
| over buffers, pivots, wheelbase | 12.79 m, 7.20 m, 2.00 m | painted on 7716 042-6, 7716 021-2 and 7916 037-6 |
| vessel | 39,000 l; radius 1.10 m about y = 2.25 m, cylinder 9.5 m in five strakes, 2:1 dished ends 0.55 m deep | the painted volume with the lengths and heights fitted on the side photograph |
| band; sunshade's edge; dome's top | 2.28-2.60 m; 2.72 m; 4.04 m | side photograph |
| load, tare in the game | 48 t, fuel first and oil allowed (gas is no commodity); 33 t | computed: 39,000 l at 1.25 kg/l of liquid chlorine; a sister wagon's board, about |

The heights and places come from a camera fitted to the side photograph on the axles, buffer height and
frame ends (residuals up to 6 px at 70 to 95 px/m, about 0.07 m).

- **Vessel**: 36 sides, the band and the ends' black belly cut at true heights, ridged weld seams, a
  five-sheet sunshade standing 5 cm off that overhangs the dished ends.
- **Top**: the valve dome with its lid, gratings and a rail on both sides of it, the transverse hoop, a cranked
  ladder on both sides. A chlorine wagon is emptied through the dome: there is **no outlet under the belly**.
- **Below**: skirts and slanted saddle plates (no straps), channel solebars and cross members with no deck, a grating
  and railing with the hand brake at +x only, yellow rope hooks, red crash buffers, plate-frame bogies whose
  leaf springs hang from splayed double links.
- **Boards**: number, "Zagkks", load grid and the 265/1017 plate at the reader's left, the maker's board at the
  right, on both sides; the hoop and ladder are at one place, so they stand right of the dome from -z.
- **Distant model**: 98 triangles: the octagonal vessel with its band, dome, boards, ladder, red buffers.

Guessed: the hand brake wheel's form and place on the platform, the brake cylinder and reservoir, the hoses.
Simplified: the maker's board and small print are bars.

## The Eanos (`type: eanos`)

The Eas has one parameter, `type` ("Type"): `eas` (default, the vlakosimdb wagon above, its
bytes unchanged) and `eanos`, CD Cargo's Eanos high-sided open wagon (type 5377, Tatravagonka
Poprad 1999), measured on photographs (`generator/cdCargoEanos.ts`, `cdCargoEanos` and
`cdCargoEanosLod`; references in `assets/cd-cargo-eanos/` with its SOURCES.md, the design's
second reference folder). Both types show the same loads: a heap each of coal, iron ore, grain,
stone and sand, and logs (sixteen bundles, a bundle a step, on the Eanos).

The Eanos is CD Cargo's other everyday open wagon: built by Tatravagonka Poprad from the 1990s
and, since 2019, 500 more from Greenbrier's Wagony Swidnica for coal and timber (the CD Cargo
news of July 2019; Zdopravy.cz on the 2018 order of 500 used Eas and 200 new Eanos). It differs
from the Eas in every measure that shows: 15.74 m instead of 13.9 m over the buffers, fixed end
walls (`o`), a load limit over 60 t (`n`), wider door bays and Y25 bogies 10.70 m apart; it is
drawn in its own builder, not on the Eas's vlakosimdb geometry.

### Figures

| measure | value | source |
|---|---|---|
| length over buffers | 15.74 m | RCG fact sheet Eanos 5376/5377/5380 |
| bogie pivots | 10.70 m | RCG; painted "10.70m" on the wagon (photo-eanos-plzen3.jpg) |
| inside length, width, height | 14.49 m, 2.72 m, 2.10 m | RCG; DB Cargo Eanos-x 059 |
| floor, top over the rail | 1.24 m, 3.34 m | RCG |
| doors | two a side, 1.80 m by 1.80 m clear | RCG |
| wheels, bogie | 920 mm, Y25 with 1.80 m wheelbase | photographs |
| tare, load limit | 24 t (RCG 22.6-25.3 t), 66 t (load table D at 22.5 t axle load) | RCG |
| speed | 100 km/h loaded (`s`) | UIC lettering |
| buffers | UIC 526-1 category A, 450 by 340 mm heads | DB Cargo catalogue |

### Measured on the photographs

- **Side layout** (photo-eanos-plzen1.jpg, oblique; a 1-D projective fit through the body ends
  at +-7.42 m and the bogie centres at +-5.35 m, residuals up to 0.15 m): door jambs at -5.81 and
  -4.03 m, stanchions at -2.74, -1.44, -0.08, 1.31 and 2.72 m (pitch about 1.37 m), the second
  door between 2.9 and 4.9 m, the hand brake wheel at -3.5 m, the reservoir near 0.2 m. The
  CD Cargo 5380 photograph gives the same pitch independently (stanchions at -2.53, -1.26,
  0.02, 1.45, 2.86 m, its door at -5.77 to -3.86 m). Modelled: jambs -5.85/-3.9 and 2.7/4.75,
  stanchions -2.7, -1.35, 0, 1.35 (the 2.7 m one is the second door's jamb). The left end bay is
  1.57 m wide, the right one 2.67 m: the doors are not symmetric about the middle; the other side is
  the same turned end for end (rotational symmetry), so each end has one door near it on each side.
- **Y25 bogie** (photo-eanos-plzen3.jpg, 326 px/m over the 920 mm wheel): the frame's top chord
  0.82-0.94 m, the fish-belly to 0.46 m, the springs 0.34-0.58 m and about 0.22 m across, the
  axle box 0.34-0.70 m, its wings at 0.28-0.34 m about 1 m long, the frame about 3.1 m long.
- **End** (the RCG end view): two vertical stanchions at +-0.6 m, ribs at about 1.65 and 2.1 m,
  the top chord flared beyond the side.

The RCG drawing is schematic: it shows the doors symmetric at +-4.35 m, while both CD Cargo
photographs show the off-centre layout above; the photographs were followed.

### The model

- **Body**: side sheets 0.98-3.21 m, the box-section top chord flared out to 2.99 m, the sill,
  the floor line and a pressed rib at 1.62 m, hat-section stanchions to 2.93 m over their faces,
  the two-leaf doors with pressed panels, hinges, two locking bars and their handles, lashing
  rings, the yellow grab handle at each side's right-hand corner, the yellow hand brake wheel
  under the sill beside the first door, yellow lifting brackets near the bogies.
- **Ends**: plated walls with two stanchions, two ribs, corner posts with their flanges, the top
  chord across; the body-coloured headstock with rectangular category A buffers, the screw
  coupling and two brake hoses.
- **Underframe**: centre sill, body bolsters, four cross bearers, brake cylinder and distributor,
  the reservoir hanging near the side, the brake pipe and rods, and the hanging bow of the brake
  rigging under the second door.
- **Y25 bogies** at +-5.35 m (`m.bogie`): the side frame with its turned-down ends, the
  fish-bellied middle with two dark lightening holes, the spring caps, each axle box with its
  bearing cover on long wings carrying two coil springs, the slanted Lenoir link, brake blocks
  and beams, the transom with the pivot and side bearers.
- **Paint and markings**: CD Cargo red-brown (`#6b2b28`, the stanchions and chords a shade
  lighter), the number block "31 RIV / 54 CZ-CDC / 5377 100-0 / Eanos" in the left end bay with
  the load grid above it, the square mark left of the middle, the CD Cargo logo right of it (as
  repainted wagons carry it, from the 2023 photograph; the 1999 unit photographed in Plzen has
  none), the lighter "UIC St" patch, the bogie pitch "10.70m" and the revision box.
- **Loads** (hidden load parts on the floor at 1.24 m): a heap each of coal, iron ore, grain,
  stone and sand, level at the chord's foot along the walls and ridged up to about 0.4 m over the
  top; sixteen bundles of logs across the wagon, a bundle a step from the -x end (the pile's body
  hidden under the walls' top, two layers of logs showing over it).
- **Triangles**: about 9,700 at rest, 10,100 with a heap, 14,700 with the logs. The distant model
  (`cdCargoEanosLod`, the lod units kit): 94 triangles, the open box closed in the dark of its
  inside, bogies and underframe, a heap or the logs as hidden load parts.

### Game and table facts

`game.variants` for `type: eanos`: 24 t, 100 km/h (the Eas 23.5 t, 90 km/h). Capacity variant 66 t (the Eas 58 t) of coal, iron ore, grain, stone, sand or wood;
OpenTTD: a variant of 66 t and a preset `{ type: eanos }`. Fact table: `yearVariants` 1999 (the Eas 1970), its blurb names the Eanos.
The Eas is a confirmed model; its `type` value `eanos` is exported with it.

### What still differs on the Eanos

- The side layout is measured on oblique photographs (residuals 0.15 m); no works drawing with
  stanchion positions was found.
- Later Eanos batches (the Greenbrier 5380 of 2019 on, some 5377) have one door a side and more
  stanchions; this is the two-door Tatravagonka 5377.
- The CD Cargo logo is drawn as a frame with the stroke-font letters, not the exact logotype;
  the load grid and data panels are outlines, not readable lettering.
- The bogie's frame is built from convex pieces; the real frame's curves are polygons here.

## Tests

`test/wagons.test.ts` checks the registration, ids and each design's load parts,
every landmark within its pixel tolerance, length over buffers, axle positions,
gauge and wheels on the rail, that each compared vehicle shows exactly its own
load up to its XML height, that the model at rest is the empty wagon (an old
`cargo` value builds the same), the running numbers'
check digits, the lettering on both sides and the Raj hoppers' rotation
profile. `test/face-rah-tank-wagon.test.ts` checks the Rah's figures and features. `test/cdCargoEanos.test.ts` checks the `type` parameter (the Eas default unchanged), and
the Eanos: 15.74 m over the buffers, top 3.34 m, gauge, no coplanar faces, the supports at
+-5.35 m, the running number's check digit, its loads and the budget with the largest, and its
distant model. The catalog sweep (`test/catalogSweep.ts`) covers the
determinism, flicker, envelope, budget and JS model of the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)).
