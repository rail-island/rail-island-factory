# Small and shunting diesels from vlakosimdb

**Covers** - `veh-cd-704` (CD 704 / CSD T 234.0), `veh-cd-710` (CD 710 Rosnicka), `veh-cd-714` (CD 714), `veh-cd-742` (CD 740 / 742 / 743), `veh-db-212` (DB V 100 / 212) and `veh-muv-69` (MUV 69): what each design covers, the shared kit (boxes with tables by height, windows, grilles, railings, striped beams, rigid axles with rods), the native comparison, the deviations, what was left out and the tests.
**Code** - `generator/smallDiesels.ts` (`SMALL_DIESELS`), `generator/smallDieselKit.ts`, `generator/cd704.ts`, `generator/cd704Body.ts`, `generator/cd704Under.ts`, `generator/cd710.ts`, `generator/cd710Body.ts`, `generator/cd710Under.ts`, `generator/cd714.ts`, `generator/cd714Under.ts`, `generator/cd742.ts`, `generator/cd742Body.ts`, `generator/cd742Under.ts`, `generator/db212.ts`, `generator/db212Body.ts`, `generator/db212Under.ts`, `generator/muv69.ts`, `generator/muv69Crane.ts`, `generator/smallDieselComparison.ts`, `generator/smallDieselReport.ts`, `test/smallDiesels.test.ts`, `test/face-cd704.test.ts`, `test/face-cd-710.test.ts`, `test/face-cd714.test.ts`, `test/face-cd742.test.ts`, `test/face-db-212.test.ts`, `test/face-muv-69.test.ts`, `assets/cd-704/`, `assets/cd-710/`, `assets/cd-714/`, `assets/cd-742/`, `assets/db-212/`, `assets/muv-69/`
**See also** - [vehicles.md](vehicles.md), [parameters.md](parameters.md), [cz-electrics.md](cz-electrics.md) (the shell and panel kit these build on), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

All six are rigid rail vehicles in `RAIL_CATALOG` (group `loco`), registered as
one family in `generate.ts` (`smallDiesels.ts`, which also exports their build
functions for the JS models).

| id | parameter value | vlakosimdb model | number | look |
|---|---|---|---|---|
| `veh-cd-704` | `livery` `cd704` (default) | `cd_704` | 704 014-0 | blue, yellow band, grey frame |
| | `t2380` | `csd_t238_0` | 704 518-0 | the same paint: the folder shares every BMP with cd_704 (the industrial T 238.0, later 704.5) |
| `veh-cd-710` | - | `cd_710.620-6` | 710 620-6 | dark red, a yellow band round the hood ends, light grey frame, red and white striped buffer beams |
| `veh-cd-714` | - | `cd_714` | 714 017-1 | blue hoods, red cab, red hood ends with the white arrow |
| `veh-cd-742` | `variant` `viamont742` (default) | `viamont_742.507` | 742 507-7 | Viamont yellow and black |
| | `viamont740` | `viamont_740.627` | 740 627-5 | the same paint on the 740's plain cab, eight louvres and cut-away sill |
| | `cd743` | `cd_743_002` | 743 002-8 | dark blue over white and light blue, changing places across leaning bars, the red line, a green frame |
| `veh-db-212` | `livery` `oldRed` (default) | `db_212` | 212 325-5 | old red, cream lines |
| | `oceanBlue` | `db_212bb` | 212 364-4 | ocean blue, beige lines |
| | `trafficRed` | `db_212nr` | 212 260-4 | traffic red, white lines |
| `veh-muv-69` | - | `muv_69` | 960 | red and white cab, black frame, green crane |

| id | over buffers | running gear | wheels | height | triangles |
|---|---|---|---|---|---|
| `veh-cd-704` | 7.50 m | two axles, 3.20 m | 1.00 m | 3.74 m (exhaust) | 15,500 |
| `veh-cd-710` | 9.44 m | three axles, 2.2 + 2.0 m | 1.00 m | 4.06 m (4.10 m the exhaust) | 14,900 |
| `veh-cd-714` | 14.24 m | Bo'Bo', pivots 7.60 m, bogies 2.40 m | 1.00 m | 4.55 m (antenna) | 14,900 |
| `veh-cd-742` | 13.60 m | Bo'Bo', pivots 6.70 m, bogies 2.40 m | 1.00 m | 4.48 m | 12,900 to 13,800 |
| `veh-db-212` | 12.30 m | B'B', pivots 6.00 m, bogies 2.20 m | 0.95 m | 4.28 m | 14,400 to 14,500 |
| `veh-muv-69` | 6.76 m (couplers) | two axles, 4.20 m | 0.72 m | 3.41 m (crane), roof 2.44 m | 13,000 |

Dimensions are the published ones (atlaslokomotiv.net, cs.wikipedia,
de.wikipedia; each folder's `SOURCES.md`). Where a native body disagrees, the
mapping says how: the 742's heights above the deck are scaled to the published
height.

## The kit (`smallDieselKit.ts`)

It builds on [cz-electrics.md](cz-electrics.md)'s `shell`, `surfacePanel`,
`bogie` and `buffers`:

- **`boxSpec`** turns a box -- a hood, a cab -- into a lofted shell: a straight
  plan with chamfered corners whose half width (`hw`) and end setback
  (`inset`) follow tables by height. `rolled` gives a hood top rolled in two
  steps; a cab's tables lean its walls in or rake its ends. `ends` drops the
  end hidden in the cab; `corner` decides whether the chamfers take the side's
  or the end's paint.
- **`pane`** (frame and glass), **`plate`**, **`grille`** (a rim, the dark
  louvre and its slats, upright or across) lay outlines on a box's surface
  (`onSide`, `onEnd`) or a flat wall (`wallAt`, `faceAt`), cut where the
  surface kinks; `numberText` writes a running number in any colour.
- **`tubeSeg`**, **`tubeRun`**, **`railing`** (posts, top and middle rails):
  handrails and deck railings; **`steps`**: treads with stringers.
- **`hazardBeam`**: a buffer beam or plough painted with diagonal stripes
  falling to the middle (the 742's black and yellow).
- **`headlamp`**: a round lamp, rim and lens, on an end face.
- **`axleGear`**: rigid wheelsets in a plate frame for the two- and three-axle
  shunters: wheels as the bogies draw them (treads at |z| 0.665..0.8 m),
  axle boxes with leaf springs and horn guides, the frame plates dipping
  between the axles; optional cranks and coupling rods outside (no design uses them now).

## The bodies

- **CD 704**: redrawn from photographs, not from the native drawing: square
  hoods 2.1 m wide with tall horizontal louvres, one radiator grille off the
  middle of the long end, two louvred doors in the short one, white over red
  lamps in upright boxes and a big lamp on the hood's edge at both ends, the
  sheet roof far over the 2.8 m cab; below, deep end plates with cut-out
  yellow-edged steps, air tanks, sand boxes, axle arms and coil springs. Its own
  modules: `cd704Body.ts`, `cd704Under.ts`; `test/face-cd704.test.ts` checks these.
- **CD 710**: redrawn from photographs, not from the native drawing (0.85 of the
  real height over the deck): tall boxy hoods with louvred doors under a rounded
  cover, the cab's window band leaning in under a thin roof whose ends stand out as
  visors, the wide exhaust casing up its long-hood end, a door beside a different
  hood on each side, step wells in the frame's corners, sprung axle boxes and no
  rods outside. Its own modules: `cd710Body.ts`, `cd710Under.ts`.
- **CD 714**: redrawn from photographs, not from the native drawing: low hoods
  1.76 m wide under a cab 3 m wide, the cab's tall windows and its door beside
  the hood, changing sides at the two ends, the flat red roof sloping down all
  round, the black stack before the cab, the white arrow on both red ends, under
  a wide grille set toward +Z on the long one, the lamp boxes on the platform,
  the battery box between two air reservoirs. `cd714Under.ts` holds the
  underframe; `test/face-cd714.test.ts` checks these.
- **CD 740 / 742 / 743**: redrawn from photographs, not from the native
  drawing: one full-height hood with chamfered corners, the cab standing out of
  it under a sloped roof, the end boxes, steps and rails, and what tells the
  three classes apart ([recognisable-trains.md](recognisable-trains.md#cd-742)).
  Its paint is a list of fields, so the slats of a louvre take the colour of the
  paint they lie in. Its own modules: `cd742Body.ts`, `cd742Under.ts`.
- **DB V 100 / 212**: redrawn from photographs, not from the native drawing:
  hoods nearly the full width without handrails, the ribbed radiator on the
  long end only and two louvred doors on the short one, red lamps over white,
  the cab under a thin arched roof with drooping eaves and two stacks, wide
  rounded panes, trailing-arm bogies. Its own modules: `db212Body.ts`, `db212Under.ts`.
- **MUV 69**: MUV 69.960 from photographs, its cameras solved ([SOURCES](../../assets/muv-69/SOURCES.md)):
  the radiator box with its mesh and number, the flat roof plate, sliding doors, lashing posts and no
  buffers, open wheels on leaf springs, the blue hydraulic unit, and the crane folded over the steel deck
  (`muv69Crane.ts`). Tested by `test/face-muv-69.test.ts`.

## Comparison

`smallDieselComparison.ts` measures the default build of each design (actual
GLB vertices of named scopes, orthographically projected) against 6 to 16
boxes per design annotated on the native BMPs
(`assets/<folder>/native/landmarks.json`): the end at +X seen from ahead, and
the side the native side texture is painted on (+Z; -Z for the 742 and the
MUV 69, whose source x is flipped). `pnpm exec tsx
generator/smallDieselReport.ts` writes each folder's `COMPARISON.md` and
review views and overlays into `export/review/<id>/`; `--views <id> <dir>
[k=v]` renders any combination. The first complete run against the final
annotations recorded `native/baseline.json`. Mean absolute errors at this
revision: 704 1.39, 710 1.50, 714 1.16, 742 1.48, 212 1.16, MUV 69 3.26
percentage points; every box is within its stated tolerance. The 742 keeps only
the 6 boxes, the 714 and the 212 the 8, the 710 the 11 and the 704 the 13 their photographs agree with: they
contradict the drawings' hoods, cabs and paint, and the photographs win
([742](../../assets/cd-742/SOURCES.md), [714](../../assets/cd-714/SOURCES.md), [710](../../assets/cd-710/SOURCES.md),
[212](../../assets/db-212/SOURCES.md)).

## Deviations

- Published dimensions over native ones where they differ: wheelbases and
  pivots (704, 710, 714, 742, 212), the 710's longer buffers.
- Not modelled: cab interiors, cables and hoses. Each folder's `SOURCES.md` lists its
  own.

## Left out

`cd_704 red` is archived in the game (`rail-island-webapp/db/archived.json`)
and was not converted.

## Tests

`test/smallDiesels.test.ts`: the ids, parameters and defaults; for every
parameter combination the length over the buffers, the axle positions, wheel
contact and gauge, the height, the 3.1 m width and the triangle budget; every
native landmark within its tolerance; valid running numbers.
`test/face-cd-710.test.ts`, `test/face-cd714.test.ts` and `test/face-cd742.test.ts`: the
features of the 710, the 714 and the 742 family. The catalog sweep (`test/catalogSweep.ts`)
covers the designs with the others (determinism,
flicker, the JS model).
