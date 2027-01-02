# Freight wagons

**Covers** - the freight wagons transferred from vlakosimdb (Nas, Ua, Raj), the Eas, its `type` Eanos and the Rah tank wagon redrawn after photographs, the loads of the Nas, Ua and Eas as hidden load parts, the shared wagon parts, the native-raster comparison and the tests.
**Code** - `generator/wagons.ts`, `generator/easWagon.ts`, `generator/cdCargoEanos.ts`, `generator/openWagonKit.ts`, `generator/coveredWagon*.ts`, `generator/rahTankWagon.ts`, `generator/wagonParts.ts`, `generator/wagonTransfers.ts`, `generator/coachTransfers.ts` (`ALL_TRANSFERS`), `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`, `generator/strokeFont.ts`, `test/wagons.test.ts`, `test/cdCargoEanos.test.ts`, `test/face-eas-open-wagon.test.ts`, `test/face-rah-tank-wagon.test.ts`, `assets/wagon-eas/`, `assets/cd-cargo-eanos/`, `assets/wagon-rah/`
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
| `veh-eas-open-wagon` | `n_eas`, `n_eas-drevo` (wood), `n_eas-uhlo` (coal) | `coal`, `iron-ore`, `grain` (one heap), `wood` | 14.04 m (Eanos 15.74 m) | 14,300 / 15,900 (Eanos 13,800 / 15,400) |
| `veh-raj-hopper-wagon` | `n_raj` | - | 14.4 m | 4,200 |
| `veh-rah-tank-wagon` | first from `n_rah#1`, now from photographs | - | 12.79 m | 15,800 |

The webapp shows these vlakosimdb vehicles as `train-truck-n-nas-2`,
`-n-nas-full-1..3`, `-n-ua-1..3`, `-n-ua-empty`, `-n-eas`, `-n-eas-drevo`,
`-n-eas-uhlo`, `-n-raj-2` and `-n-rah-1-2`: the underscore folders, not the
older hyphenated duplicates (`n-nas`, `n-raj`, `n-rah#1`). `n_nas-full#4` (a
CKD T6 tram as the load) and `n_uaaikk` were not transferred
(the low loader is drawn after photographs, [remaining-models.md](remaining-models.md)).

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
`wagons.ts` builds three designs, `easWagon.ts`, `cdCargoEanos.ts` and `rahTankWagon.ts` the Eas, the Eanos and the Rah (below):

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
- **Eas**: see "The Eas". Its loads on the floor at 1.24 m: fifteen bundles of five
  logs laid across (wood), a height field with four mounds (coal, iron ore, grain, stone, sand).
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
| Eas / Eas-drevo / Eas-uhli (after photographs, its boxes loosened with the reason) | 38 / 40 / 38 | 0.328 / 0.386 / 0.328 | 2.350 / 2.945 / 2.350 |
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

## The Eas

The default `type` (`generator/easWagon.ts`, measures in `EAS`) is Vagonka Poprad's Eas as CD Cargo runs it,
drawn after photographs of `31 54 5954 664-6` and four sisters (`assets/wagon-eas/SOURCES.md`); where they
contradict the vlakosimdb drawing, the photographs win.

| measure | value | source |
|---|---|---|
| over buffers, pivots, wheelbase | 14.04 m, 9.00 m, 1.80 m | painted on the wagon and its bogie |
| inside; floor area; volume | 12.8 m by 2.77 m by 2.03 m; 35.5 m2; 72.0 m3 | painted |
| stanchions, doors' posts from the middle | 0, 1.1, 5.3 m; 2.16 and 4.21 m | camera solved from the wheels, buffers and rim |
| side's foot, door's sill, top | 1.02, 1.27, 3.285 m | the same |

- **Sides**: thin stanchions with doubling plates round their feet, two double doors with a round lock bar and two
  grip plates in the paint of the body, an ochre sill, the tray under it; a heavy box-section rim standing out
  over the stanchions; gussets at the corners; the handbrake's red wheel 1.73 m from the middle.
- **Ends**: the folding wall hangs from a slanted bar under the rim, with two ribs, a rail, rope rails and the lock tube.
- **Lettering**: yellow: load table, area, volume, lengths, tare, brake weight, number, the CD Cargo logo, a small table, "UIC".
- **Kit** (`openWagonKit.ts`, both wagons): the Y25 bogie (bowed I-beam frame, dark springs, round covers, Lenoir
  link, 1,500 triangles), stanchion, rim, signs, rectangular buffers, screw coupling, hoses, handwheel, log bundles.
- **Distant model**: at most 100 triangles with a load: the open box, its rim, ochre sills and stanchions.

Guessed: the underside's brake gear (only its outline shows), the inside's door frames, the far corner's step.

## The Eanos (`type: eanos`)

CD Cargo's other everyday open wagon, drawn as the photographed `31 54 5380 496-7` in today's wine red
(`generator/cdCargoEanos.ts`, measures in `EANOS`; `assets/cd-cargo-eanos/`, the design's second reference
folder). It was first a 5377 of 1999 with two doors a side and the 5380's logo, a mix no photograph shows.
Its loads are the Eas's, the logs in sixteen bundles.

| measure | value | source |
|---|---|---|
| length over buffers, bogie pivots | 15.74 m, 10.70 m | Rail Cargo Group's sheet for the 5376, 5377, 5380; painted |
| inside length, width, height; floor; top | 14.49, 2.72, 2.10 m; 1.24 m; 3.34 m | the same; DB Cargo Eanos-x 059 |
| stanchions from the middle; weld | 0.66, 2.0, 3.35, 4.2, 5.4 m; 1.56 m | camera solved from the photograph, 1 px a point |
| tare, load limit, speed | 24 t (22.6-25.3 t), 66 t, 100 km/h | the sheet; `s` |
| buffers | UIC 526-1 category A, 450 by 340 mm heads | DB Cargo catalogue |

- **Sides**: one narrow door a side between the two stanchions left of the bogie, its lock bar and orange handle; ten
  wide flat stanchions; the thicker foot plate with its weld; tie bolts between two small plates; the heavy rim.
- **Ends**: fixed, two stanchions and a wedge-shaped rib (after 5377 850-8); orange grab rails round the right-hand corner.
- **Lettering**: white: number block, load and bogie tables, hump sign, capacity signs, revision boxes, "10.70m", the logo.

`game.variants` for `type: eanos`: 24 t, 100 km/h (the Eas 23.5 t, 90 km/h); capacity variant 66 t (the Eas 58 t);
OpenTTD: a variant of 66 t and a preset `{ type: eanos }`. Fact table: `yearVariants` 1999 (the Eas 1970).
Simplified on both: the smallest tables' figures are bars. Guessed: the Eanos's second side is the first turned end for end.

## The covered wagon (`legacy-covered-wagon`)

Each `body` is one photographed wagon with its own number (`assets/legacy-covered-wagon/`): **Z** CD Cargo's grain-flap Gbgkks `21 54 1533 647-2`
(two axles 8.00 m apart, 14.02 m over the buffers), **Lp** Interfrigo's Ibbhps `01 54 8262 158-6` (the same lengths), **Zaz** the sliding-roof Taes
`81 54 0812 752-1` (two plate-frame bogies, 16.52 m). `coveredWagonGear.ts` holds the link suspension, the bogie and the underframe, `coveredWagonBody.ts`
the roof sheet, posts, shutters and signs. Guessed: the Lp's plain end, the Zaz's second end and its handwheel's side. `test/face-legacy-covered-wagon.test.ts`.

## Tests

`test/wagons.test.ts` checks the registration, ids and each design's load parts,
every landmark within its pixel tolerance, length over buffers, axle positions,
gauge and wheels on the rail, that each compared vehicle shows exactly its own
load up to its XML height, that the model at rest is the empty wagon (an old
`cargo` value builds the same), the running numbers'
check digits, the lettering on both sides and the Raj hoppers' rotation
profile. `test/face-rah-tank-wagon.test.ts` checks the Rah's figures and features, `test/face-eas-open-wagon.test.ts` the
features of the Eas and the Eanos, `test/cdCargoEanos.test.ts` the `type` parameter and
the Eanos: 15.74 m over the buffers, top 3.34 m, gauge, no coplanar faces, the supports at
+-5.35 m, the running number's check digit, its loads and the budget with the largest, and its
distant model. The catalog sweep (`test/catalogSweep.ts`) covers the
determinism, flicker, envelope, budget and JS model of the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)).
