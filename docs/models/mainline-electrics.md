# Mainline electric locomotives from vlakosimdb

**Covers** - `veh-cd-180` (CD 180 / 181 / 182), `veh-dnt-184-5` (DNT 184.5), `veh-db-111` (DB 111), `proc-vehicle-db-e10` (DB E 10 / 110, built from photographs), `veh-dr-243` (DR 243 / DB 143 / 112), `veh-obb-1012` and `veh-obb-1040`: what each design covers, the data-driven box-cab builder they share, the native comparison, deviations, what was left out and the tests. The DB 180 is a livery of `veh-cd-263` ([loco-liveries.md](loco-liveries.md)).
**Code** - `generator/mainlineElectrics.ts` (`MAINLINE_ELECTRICS`), `generator/boxLocoKit.ts`, `generator/cd181.ts`, `generator/cd181Body.ts`, `generator/cd181Under.ts`, `generator/dnt184.ts`, `generator/dnt184Body.ts`, `generator/dnt184Under.ts`, `generator/db111.ts`, `generator/db111Body.ts`, `generator/db111Under.ts`, `generator/dbE10.ts`, `generator/dbE10Body.ts`, `generator/dbE10Under.ts`, `generator/dr243.ts`, `generator/dr243Body.ts`, `generator/dr243Under.ts`, `generator/obb1012.ts`, `generator/obb1012Body.ts`, `generator/obb1012Under.ts`, `generator/obb1040.ts`, `generator/obb1040Body.ts`, `generator/obb1040Under.ts`, `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`, `test/face-cd-180.test.ts`, `test/face-obb-1012.test.ts`, `test/face-obb-1040.test.ts`, `test/face-db111.test.ts`, `test/face-db-e10.test.ts`, `test/face-dnt184.test.ts`, `assets/cd-181/`, `assets/dnt-184/`, `assets/db-111/`, `assets/db-e10/`, `assets/dr-243/`, `assets/obb-1012/`, `assets/obb-1040/`
**See also** - [vehicles.md](vehicles.md), [parameters.md](parameters.md), [cz-electrics.md](cz-electrics.md) (the kit this builds on), [loco-liveries.md](loco-liveries.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

All seven are rigid rail vehicles in `ELECTRIC_LOCO_CATALOG` (group `loco`, traction `electric`), registered as
one family in `generate.ts` (`mainlineElectrics.ts`, which also exports their
build functions for the JS models). A `livery` value names its vlakosimdb model; the DB E 10 has no vlakosimdb model and is measured on photographs (`assets/db-e10/SOURCES.md`).

| id | `livery` | vlakosimdb model | number | look |
|---|---|---|---|---|
| `veh-cd-180` | `cd180` | `cd_180` | 180 001-0 | two greens, silver panoramic screens; five windows on one side, louvre banks on the other |
| | `cd181` (default) | `cd_181` | 181 105-8 | cream over green, pale lines, six windows a side |
| | `cd181Okd` | `cd_181-okd` | 181 056-3 | OKD Doprava: cream, a navy window band, the navy cab band |
| | `cd182` | `cd_182` | 182 168-5 | two greens, a silver waist stripe and a narrow lower one, both edged red; the 182's window order |
| `veh-dnt-184-5` | `dnt1845` (default) | `dnt_184.5` | 184 503-1 | SD - Kolejova doprava green, white V over black, white-edged buffers |
| | `dnt1845No1` | `dnt_184_5#1` | 184 501-5 | brighter green, light roof, yellow pantograph arm |
| | `dnt1845No2` | `dnt_184_5#2` | 184 502-3 | navy instead of black, brown roof |
| `veh-db-111` | `db111` (default) | `db_111` | 111 147-5 | verkehrsrot, the white field across the ends |
| | `db111Bb` | `db_111_bb` | 111 174-9 | ozeanblau-beige |
| | `db111S` | `db_111_s` | 111 143-4 | S-Bahn orange and white |
| `proc-vehicle-db-e10` | `stahlblau` (default) | - (photographs) | 110 145-0 | steel blue (RAL 5011) over black, the light waist strip, single lamps, horizontal louvres |
| | `orientrot` | - | 110 228-4 | orient red (1987), the pointed white bib under the windscreens, ending between the lamps |
| | `verkehrsrot` | - | 110 166-6 | traffic red (1997), grey below 1.46 m and round the ventilators, the white field and badge between the lamps |
| `veh-dr-243` | `dr243` (default) | `dr_243` | 243 864-6 | DR red with the white band |
| | `db143` | `db_143` | 143 617-9 | S-Bahn orange, white and yellow |
| | `db143vr` | `db_143vr` | 143 837-3 | verkehrsrot, grey frame, the white band across the ends |
| | `db112` | `db_112` | 112 171-4 | orient red, the white bib under the windscreens, one lamp a side; 8.4 m pivots |
| `veh-obb-1012` | - | `obb 1012` | 1012 001-2 | white, the red machine room and cab sweeps |
| `veh-obb-1040` | - | `obb_1040` | 1040 013-3 | blood orange with the cream line |

The DNT 184.5 is the Skoda 93E of Doly Nastup Tusimice (now SD - Kolejova
doprava), four built in 1994-1999 for the Kadan - Tusimice coal line. The DB 112
(the former DR 212) shares the 243's LEW body, so it is a `veh-dr-243` livery
whose bogie pivots stand 8.4 m apart instead of 8.5 m.

| id | over buffers | body | pivots | wheelbase | wheels | collectors | triangles |
|---|---|---|---|---|---|---|---|
| `veh-cd-180` | 18.80 m | 17.6 m | 8.2 m | 2 x 2.4 m (Co'Co') | 1.25 m | diamond | 15,500 to 15,800 |
| `veh-dnt-184-5` | 20.346 m | 19.3 m | 2 x 5.5 m (Bo'Bo'Bo') | 3.2 m | 1.25 m | single-arm | 15,800 |
| `veh-db-111` | 16.75 m | 15.5 m | 7.9 m | 3.4 m | 1.25 m | single-arm | 15,900 to 16,000 |
| `proc-vehicle-db-e10` | 16.49 m | 15.2 m | 7.9 m | 3.4 m | 1.25 m | diamond (DBS 54) | 15,400 to 15,900 |
| `veh-dr-243` | 16.64 m | 15.4 m | 8.5 / 8.4 m | 3.3 m | 1.25 m | single-arm | 14,700 to 15,700 |
| `veh-obb-1012` | 19.30 m | 18.4 m | 10.3 m | 2.8 m | 1.15 m | single-arm | 15,500 |
| `veh-obb-1040` | 12.92 m | 11.5 m | 5.95 m | 3.1 m | 1.30 m | diamond | 15,900 |

Every design has two collectors: the rear (-X) raised to the game's contact wire
(5.88 m, [animation.md](animation.md)) and the front
folded. Dimensions are the published ones where they exist (each folder's
`SOURCES.md`); where vlakosimdb's body is shorter (the OBB 1012 by 6 %, the
1040 by 5 %) its x is scaled to the published length and the scale is part of
the native mapping.

## The builder (`boxLocoKit.ts`)

`buildBoxLoco(spec)` turns a `LocoSpec` - data, no code - into a locomotive:

- **the shell** - the end's centre line `tip(y)`, the half width `hw(y)` and the
  end's plan, from the XML `alongz`, `alongx` and `alongy` clips, lofted by
  `shell` from [cz-electrics.md](cz-electrics.md)'s kit with the livery's side
  and end bands; `corner` picks whether the plan's last segment takes the side's
  or the end's paint;
- **side items** (`SideItem`, u = x): framed windows (optionally divided),
  grilles with horizontal or vertical slats, doors (seams, window, handrails,
  steps), paint (rectangles or convex outlines, layered), raised panels, ribs
  and the number plate; `sides` puts an item on one side only, `mirror` draws a
  cab item at both ends;
- **end items** (`EndItem`, u = z): windscreens with wipers, lamps, paint,
  grilles and the number plate, laid with `surfacePanel` so they follow the
  raked and curved ends - an item is cut at the end plan's corners at every
  height it spans, and paint is cut into slabs at the profile's kinks so a
  slanted edge (a chevron, a sweep) stays on the skin;
- **running gear** - the kit's two-axle `bogie`, or `bogie3` (three wheelsets on
  a long dipping plate frame) for a Co'Co' car; the kit's `buffers`, or a centre coupler at
  `centreCoupler`'s height in their place (the metre-gauge MGB HGe 4/4 II,
  [switzerland-trains.md](switzerland-trains.md)), with the optional `knuckle` an
  AAR-type knuckle coupler (`usHoodKit.ts`) in place of the plain head (the CR
  DF8B, [china-locos.md](china-locos.md)); a plough;
- **roof** - trapezoidal boxes, an optional high-voltage line, and the kit's
  `diamond` or `singleArm` pantographs; a single arm's knee points toward its cab
  end unless the optional `pantograph.kneeIn` turns both toward the middle, the
  folded arm lying inboard of its base (the CR HXD3C,
  [china-locos.md](china-locos.md)); every other design is unchanged.

## The bodies

- **CD 180 / 181 / 182**: built from photographs, not by `buildBoxLoco` (`cd181Body.ts`,
  `cd181Under.ts`): a bowed end over a ledge and a wide plough, two faces. The 180: a silver
  frame with two broad panes and a corner pane each side, a drum lamp and two scoops on the
  brow, lamps on pods, three narrowing silver bars. The 181 and 182: two pale-framed screens
  with vent strips, a large roof lamp between two vents, a bar with the lamps and the number.
  Their two sides are the same turned half round; closed bogies with coil and leaf springs.
- **DNT 184.5**: built from photographs and the type drawing, not by `buildBoxLoco` (`dnt184Body.ts`,
  `dnt184Under.ts`): an upright waist with paired lamps set inboard, screens leaning 26 degrees under a rounded
  brow; ribbed sides, four windows right, five grille banks left; the louvred hood; three bogies with tall coils.
- **DB 111**: built from photographs, not by `buildBoxLoco` (`db111Body.ts`,
  `db111Under.ts`): a wide, nearly flat face with two large panes at a thin post,
  the third headlamp and the badge under it, round lamps in the body colour, two-panel
  grilles with gaps to the windows, a cut-out over the black beam, tall springs at
  the pivots. The native plan's wedge is wrong; the landmarks' tolerances say where.
- **DB E 10 / 110**: built from photographs, not by `buildBoxLoco` (`dbE10Body.ts`,
  `dbE10Under.ts`): the E 10.1 "Kasten" body (110 101-287), a blunt, slightly bowed
  front with wide round corners, two low panes under a deep brow, the third headlamp
  standing out of the roof's edge, the sides' foot sweeping down to the buffers; both
  sides alike, six ventilators round one window. Each livery has its own lamps,
  ventilators and gutters. The later creased front ("Bugelfalte") is not drawn.
- **DR 243 / DB 143 / 112**: built from photographs, not by `buildBoxLoco` (`dr243Body.ts`,
  `dr243Under.ts`): a flat face with a crease under the third headlamp, both panes in one
  frame, big round lamps with the white outside and the red inside, the paint going on below
  them round an open foot with the buffer beam and two separate ploughs; thirteen ribs, louvres
  in the slanting roof edge, coil-sprung bogies. The native drawing has the lamps the other way
  round and the front black below them; its landmarks name the photograph that contradicts each.
- **OBB 1012**: built from photographs, not by `buildBoxLoco` (`obb1012Body.ts`,
  `obb1012Under.ts`): a blunt nose with rounded corners, a low windscreen under a
  deep dark brow, the emblem and number on the nose, small lamp clusters in the red
  band, slatted sides with the white emblem, one door a side, a deep skirt and coil
  sprung bogies. The native drawing's wedge nose is wrong; its landmarks carry wide
  tolerances with the photograph that contradicts each.
- **OBB 1040**: built from photographs, not by `buildBoxLoco` (`obb1040Body.ts`,
  `obb1040Under.ts`): a lightly creased face with rounded corners under a dark domed
  roof, two low windscreens, big round headlamps on drums and one on the roof, the white
  emblem and number, six louvres and two windows a side, and an open bogie frame with
  round axle boxes between coil springs. The headstocks, on the real one part of the
  bogies, stay with the body. The native axles and end are wrong; see its landmarks.

## Comparison

`mainlineComparison.ts` measures the default build of each design (actual GLB
vertices of named scopes, orthographically projected) with
`czElectricComparison.ts`'s `compare` against 9 to 17 boxes per design annotated
on the native BMPs (`assets/<folder>/native/landmarks.json`; the front at the
+X end and the +Z side). `pnpm exec tsx generator/mainlineReport.ts` writes each
folder's `COMPARISON.md`; the first run recorded `native/baseline.json`. Mean
absolute errors at this revision: CD 181 2.05 (from photographs), DNT 184.5 2.62 (from photographs), DB 111 2.22 (also from photographs),
DR 243 2.80 (also from photographs), OBB 1012 4.95 (drawn from photographs, see above), OBB 1040 2.09 (also from photographs) percentage points; every box is
within its stated tolerance. A band seen on the end includes the side bands of
the corners where the corners carry the side's paint.

## Deviations

- The OKD livery is photographed on no freely licensed picture; its paint is the native
  drawing's, on the photographed body. The 182 wears the photographed 182 168's two greens,
  not the native drawing's cream, yellow and green.
- The DNT's three liveries are the photographed 184 503, 501 and 502 on one body; the natives' dark green
  with a cream band is on no photograph and is not drawn.
- Emblems are plain panels (not the 1012's); lettering other than the running number, cab
  interiors, cables and hoses are not modelled.

## Left out

`db_143 007` is archived in the game (`rail-island-webapp/db/archived.json`)
and was not converted.

## Tests

`test/mainlineElectrics.test.ts`: the ids, parameters and defaults; for every
parameter combination the length over the buffers, the axle positions, wheel
contact and gauge, the 3.1 m x 4.7 m envelope and 6.5 m operating height, the
triangle budget, and the collectors (the rear raised to 5.88 m and the front
folded, level strips, the diamond's eight arms or the single arm's A-frame);
every native landmark within its tolerance; valid running numbers; each side's
own equipment (the DNT's windows and grille bays, the 180's windows and louvres) and the
112's pivots. The catalog sweep (`test/catalogSweep.ts`) covers the designs
with the others (determinism, flicker, the JS model).
