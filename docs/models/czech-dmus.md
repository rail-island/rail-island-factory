# Czech diesel railcars

**Covers** - the six Czech diesel railcar designs transferred from vlakosimdb: `veh-cd-810` (CD 810), `veh-cd-812` (CD 812 / 912 Esmeralda), `veh-cd-843` (CD 843 / 943 / 043), `veh-csd-m131` (CSD M 131.1 Hurvinek and its trailer), `veh-csd-m240` (CSD M 240.0) and `veh-csd-m296` (CSD M 296.1 / CD 853 / 854): what each parameter value builds, the railcar kit, the photographed cab faces (`cabNose.ts`), the scales to the published dimensions, CD's current blue (the Najbrt scheme) read from photographs, the measured comparison and the tests.
**Code** - `generator/czDmus.ts` (the family), `generator/dmuKit.ts`, `generator/cabNose.ts`, `generator/dmu810.ts`, `generator/cd810Cab.ts`, `generator/dmu812.ts`, `generator/dmu843.ts`, `generator/dmuM131.ts`, `generator/dmuM240.ts`, `generator/m240Cab.ts`, `generator/m240Under.ts`, `generator/dmuM296.ts`, `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `generator/csdCoachParts.ts` (the coach builder), `test/czechDmus.test.ts`, `test/face-csd-m240.test.ts`, `assets/cd-810/`, `assets/cd-812/`, `assets/cd-843/`, `assets/csd-m131/`, `assets/csd-m240/`, `assets/csd-m296/`
**See also** - [vehicles.md](vehicles.md), [parameters.md](parameters.md), [czech-emus.md](czech-emus.md) (the electric units and the same body builder), [csd-coaches.md](csd-coaches.md) (the coach builder and the comparison method), the source notes of [CD 810](../../assets/cd-810/SOURCES.md), [CD 812](../../assets/cd-812/SOURCES.md), [CD 843](../../assets/cd-843/SOURCES.md), [M 131.1](../../assets/csd-m131/SOURCES.md), [M 240.0](../../assets/csd-m240/SOURCES.md), [M 296.1](../../assets/csd-m296/SOURCES.md)

## The designs

One design per body; the vehicles that share a body are values of a parameter.
Every car is built on its own, facing +X - a single-cab car with its cab at +X -
centred between its buffer faces, so the cars of a set couple in any order.

| design | parameter | value | vlakosimdb (db/train/dmu/...) | vehicle |
|---|---|---|---|---|
| `veh-cd-810` "CD 810" | `livery` | `red` (default) | cd_810#1 | the two-axle railcar in its original CSD red and cream (M 152.0604) |
| | | `yellowBand` | cd_810#2 | red with the yellow band (810 225-3) |
| | | `blueWhite` | cd_810#3 | blue and white with the yellow lamp band (810 563-7) |
| | | `ivoryBand` | cd_810#4 | red with an ivory band (810 545-4) |
| | | `cdBlue` | - (photographs) | CD's current blue, the Najbrt scheme (810 290-7) |
| `veh-cd-812` "CD 812 / 912 Esmeralda" | `unit` | `motorCar` (default) | 812/cd_812.613 | the 812 "Esmeralda", the one 810 rebuilt in 2001 with new noses |
| | | `drivingTrailer` | 812/cd_912.001 | its driving trailer 912 001 (Bfbdtanx 792), with the low centre door |
| `veh-cd-843` "CD 843 / 943 / 043" | `unit` | `motorCar` (default) | cd_843 | the 843 motor car, a cab at each end |
| | | `drivingTrailer` | 843/cd_943 | the 943 driving trailer, cab at +X, gangway at -X |
| | | `trailer` | 843/cd_btn753-043 | the 043 trailer, gangways at both ends |
| | `livery` | `red` (default) | the three above | vlakosimdb's red and cream on every car |
| | | `cdBlue` | - (photographs) | CD's current blue on every car (843 007-6, 943 010-9, 043 007-4) |
| `veh-csd-m131` "CSD M 131.1 Hurvinek" | `unit` | `motorCar` (default) | m131/csd_m131 | the Tatra two-axle railcar |
| | | `trailer` | m131/csd_m031 | vlakosimdb's "M 031" trailer, the same body without the engine, radiator and exhausts |
| `veh-csd-m240` "CSD M 240.0 Singrovka" | - | - | csd_m240 | the bogie railcar with a cab at each end |
| `veh-csd-m296` "CSD M 296.1 / CD 853 / 854" | `variant` | `m296` (default) | csd_m296 | the express railcar in its CSD paint |
| | | `cd853` | csd_853 | the same car renumbered 853 (vlakosimdb paints it in the same scheme) |
| | | `cd854` | cd_854 | the rebuilt 854: its own window layout, its cab ends with two windscreens (photographs) and the CD red and cream |
| | | `cd854Blue` | - (photographs) | the 854 in CD's current blue (854 023-9), on the 854's layout and cab ends |

Choices:

- **The 810 and the 812 / 912 are two designs.** The 812 is a rebuilt 810, but
  its laminate noses, its length, its livery and its trailer share nothing with
  the 810's body any more, so `veh-cd-812` is its own design whose `unit` picks
  the motor car or the driving trailer (the steam locomotives' tenders and the
  843's cars do the same). Until this split they were `variant` values of
  `veh-cd-810`; the game's legacy ids of the 812 and 912 now map to `veh-cd-812`
  (`legacyTargets.json`). The title is not "Regionova": that is the 814 / 914.
  db/train/dmu/810/* (the archived 810 and its trailers) is out of scope.
- **The 843 family is one design**, its cars the `unit` values. The motor car
  comes from cd_843 (24.1 m, the only motor car in the database; dmu/843 holds just
  the 943 and the 043). The 943 and the 043 are drawn only 19.3 and 19.4 m long in
  vlakosimdb; their layouts are stretched along x to the 843's 24.1 m body, the
  real cars' common length. All three take the 943's detailed XML section (the
  843's own is a plain chamfered box), its roof raised to the 4.0 m roof line every
  native side view draws.
- **The M 296.1, 853 and 854 are one design.** The 853 is the renumbered M 296.1:
  vlakosimdb's side BMP repeats the M 296's layout six columns to the left, so
  `cd853` changes only the shades and the number. The 854 is the same body with
  its own windows, cab ends and paint. vlakosimdb's 853 and 854 XML is a plain box of the
  same size; all three take the M 296's XML shapes.
- **The M 031 is a `unit` of the Hurvinek,** as the steam locomotives' tenders are.

| design, car | over the buffers | triangles |
|---|---|---|
| CD 810 (each livery) | 13.97 m | about 14,000 to 14,800; 15,100 in CD's blue (the wordmarks) |
| CD 812, 912 | 14.47 m | about 14,700 and 14,400 |
| CD 843, 943, 043 | 25.20 m | about 6,800, 6,000 and 5,400; in CD's blue 7,700, 6,500 and 5,400 |
| CSD M 131.1, M 031 | 12.10 m | about 4,000 and 3,900 |
| CSD M 240.0 | 18.50 m | about 15,900 |
| CSD M 296.1, 853, 854 | 24.79 m | about 6,300; 7,100 for the 854, 7,600 for the blue 854 |

## The railcar kit (`dmuKit.ts`)

- `Car`: the coach builder (`Coach`, csdCoachParts.ts) with a frame: scales from
  the XML's metres to the model (`kx` along, `ky` up, `kz` across), the source x of
  the car's centre and the heights of the side and front canvases (all 0.1 m a
  pixel). `side()` and `front()` turn native pixel boxes into coach boxes,
  `project()` turns model points back into native pixels for the comparison.
- `loft()`: `Coach.volume` with one change - where the elevation clips a paint
  band away at a station (a band above a sloping nose), the band's 2 mm sliver
  stays inside the body instead of floating at the band's own height. The coach
  builder itself is unchanged, so no existing GLB changes.
- `sideItems()` / `endItems()`: windows, doors, flat panels and lamps from pixel
  boxes, each a named scope; end items are laid shallow enough that no face meets
  the end cap's own slab.
- `cdSideLogo()`: CD's current logo on a side - the emblem filling a native box's height,
  "České dráhy" after it as the reader sees it (letters.ts), the group over the same
  stretch of the body on both sides, the running number small under it; `endMarks()`:
  the running number and the emblem on a flat end; `clipY()`: a section cut to heights.
- `sideEmblem()`, `sideNumber()`, `buffersBoth()`, `underBoxes()`, `tankX()`,
  `exhaust()` and the catalog fields `DMU_CATALOG` (rail vehicles, group `unit`, traction `diesel`).
  The single-arm pantograph and the centre coupler of the electric units are not
  needed; `tractionNumber()` and `enumParam()` are re-exported from `emuParts.ts`.

## The cab faces (`cabNose.ts`)

vlakosimdb's fronts are 30 px wide; they place windows and lamps but cannot
show a face's shape, and the 812's is far from the real one. The 810 and 812 /
912 cab ends are therefore drawn from photographs (each folder's PHOTOS.md) by
`CabNose`: one painted surface over the face, its rounded corners and the cab
sides back to a join, where the body volume takes over with the same section.

- **Geometry.** Horizontal slices from the bottom row to the crown, each a
  rounded rectangle seen from above: the centreline face's distance back from
  the tip (`profile`, by height: an upright apron, a raked windscreen, the roof
  rounding to the crown), the body's half width (`half`, its section), the plan
  corner's radius and an optional plan bulge; an optional `cornerDepth` by height
  makes the corner an ellipse reaching further back than its radius, so the face
  tapers in plan (the RhB Allegra's and the ICN's, switzerland-trains.md); an optional
  `planInset` by height stands the face and its corners inside the body's half width, the
  straight run flaring out to the body's side (the Shinkansen 700's hump over its beak,
  shinkansen.md). Across a slice, u runs over the
  face (|u| <= 1), the corner arc (1..2), a straight run back to `dSide` (2..3)
  and the cab side to `dJoin` (3..4). Crown and bottom caps close it. An optional
  `reshape(lat, y, d)` returns the depth drawn in place of the slice's on the face
  and corners (the run starts at the corner's reshaped depth): a relief no rounded
  slice holds, the N700S's canopy, valleys and wing crests (shinkansen.md).
- **Paint.** A base material and layers on top of it, each a predicate on a
  surface point (height, distance back, lateral position, side or face) that
  holds on one height interval at each u (found by testing the predicate every
  6 mm up the nose and bisecting each end; the slice at each of those heights is
  looked up once a nose, not once a column, which was most of its build time;
  the surface points at a column are worked out once for all the layers, and a
  layer's optional `where` - only the face, only the cab sides, between two
  heights - skips the columns and heights where it cannot hold).
  The grid's columns are refined until
  every layer boundary is straight within 12 mm, each cell is cut along the
  boundaries, and cells of one colour are merged, so a rounded windscreen, a
  lamp mask wrapping into the corners or a livery sweep is an exact boundary on
  the curved skin. Everything inside a coarse cell is mapped bilinearly onto its
  corners, so the refined pieces leave no cracks. A layer's pieces are drawn in
  a scope of its name (`front-end/skin/mask`), which the comparison measures.
- **Fittings** stand on the surface's local frame: `plate` (a housing, a tail
  lamp), `lamp` (a bezel and its lens), `decal` (the CD emblem, the running
  number, wipers), each following the face.
- The plough or apron under the face is a second, smaller `CabNose` tucked 5 mm
  inside the first, closed at its back.

## CD 810

The native drawing gives the frame (lengths scaled by 13.103 / 12.5 to the
published body, 13.97 m over the buffers); the photographs, measured in
[recognisable-trains.md](recognisable-trains.md#cd-810), correct it. The body
between the cab ends (`dmu810.ts`): walls to the 3.04 m eave, the arched roof to
3.42 m, the floor line at 0.7 m under the cabs and doors and cut up to 0.905 m
between them; six windows 1.345 m wide at a 1.536 m pitch with a light rim round
the upper hopper light; one outward sliding leaf at each door with its class
numeral; the long handrail and the mirror (folded to 48 mm off the side, the
loading gauge's room); the two leaning engine covers in the body's colour, the
boxes, louvres and tanks beside them and the door steps on their brackets (plate and edge coloured per livery); the axles 8.0 m apart
(published) on 840 mm wheels with leaf springs.

Each cab end (`cd810Cab.ts`, one `CabNose` over another): the face upright to
the sill, the windscreens raked back 115 mm to a crease at 2.98 m, the roof peak
standing 60 mm out over it and near upright, 35 mm of vee, 0.12 m corners; the
lamp boxes standing 0.14 m out and running back round the corners; the beam and
the apron 70 mm behind the skin, the apron's lower corners cut from the full
width at 0.7 m to 1.76 m at 0.26 m. A livery (`Paint810`) states the bands of
the side and of the face, the peak, the apron and its edge, the lamp boxes, the
rubber and the lettering; `red` is the original CSD paint of M 152.0604, with
that number, the CSD crest and a black apron.

## CD 812 / 912 Esmeralda

The body between the noses follows the XML and the BMP: the section with the
skirt tucked in below 1.2 m and the roof rounding to the 3.7 m crown, the skirt
to 0.5 m cut up over the wheels, grey to 1.12 m, a dark grey line, white to
1.9 m and green above; lengths scaled to the published 14.47 m over the buffers;
axles at the XML's 3.35 and 11.6 m. The 812 carries its exhaust, cooler and
engine; the 912 has the low windows and the double centre door its BMP draws,
and no engine or roof equipment.

Each nose, after 812 613-8 and 912 001-5, runs 1.2 m from its tip to the body:
the apron upright to the buffer beam, the face raked 0.15 m up to the lamp
mask's top, the windscreen at about 21 degrees, the roof rounding back to the
crown; 0.36 m plan corners and a 40 mm bulge. The windscreen is nearly the
face's width with its top falling toward the corners, in a black frame, with
the silver roof cap and top lamp over it; the silver lamp mask under it wraps
into the corners with the larger upper and smaller lower lamps at each side, the
CD emblem and a small plate; the running number on the green below; the white
sweeps down from 1.9 m at the cab door to 1.32 m round the corner, over the
grey line and the grey skirt; the cab side window sits behind the corner, the
mirrors folded against the sides. Under the face the grey apron reaches 0.24 m
with the yellow edge between the buffers and the coupling slot; small red tail
lamps sit low on the corners.

## CD 843 / 943 / 043

The 943's section with the raised roof, the plan's 0.1 m corner chamfers and, at
a cab end, the roof rounding down to 3.55 m over the last 0.6 m (the 843 XML
rounds 0.8 m from 3.5 m). Bands: red, the cream band 1.0 to 1.6 m, red, the grey
roof from 3.2 m. The cab front (843_x_both; the 943's x_inc is the same 10 rows
lower) carries the two windows, the door with its window, the dark red lines and
the lamps; the gangway end (943 x_dec) its door with two windows. The cab ends
get the deep apron with a yellow edge and, in every livery, the roof headlamp box
the photographs show over the windows (`LAMP_BOX_843`, read from
photo-843-007-cd-blue.jpg, photo-943-010-cd-blue.jpg and photo-843-024-holasovice.jpg):
0.82 m wide and 0.3 m tall from 3.33 m, standing 6 cm out of the end and reaching
back into the roof's rounding, a housing in the end's paint (grey in the red and
cream, where the model's end is grey above the eave; light blue in CD's blue) with
a black face and three lamps. The 043's gangway ends carry none; the
distant model leaves the box out (below its 100 triangles). Bogies 17.2 m apart,
2.4 m wheelbase, 920 mm wheels with traction motors under the motor car, 840 mm
under the trailers; the motor car carries two power packs, the rectifier, the
fuel tank and two exhausts.

## CSD M 131.1 Hurvinek

The XML section and the plan that rounds both ends in to 1.8 m (the right end's
full-width station moved from 9.4 to 9.85 m so the +X door does not straddle a
plan station), the roof rounding into the ends, the end doors standing 0.1 m
proud (XML `dve`, carried up to 2.75 m as the BMP frames them). Lengths scaled to
the published 12.1 m over the buffers; the axles where the XML has them (7.05 m
apart, 0.35 m off centre). The motor car's roof radiator (to 9.5 m, as the BMP
draws it), two exhausts at the roof edge, engine and gearbox; the number is the
Kryspin designation M 131.1238.

## CSD M 240.0

Drawn from photographs of M 240.0113 and M 240.0100 through solved cameras; the XML and its
raster are a check only (seven rows of the comparison differ on purpose, each with its reason
in `landmarks.json`). The ends (`m240Cab.ts`) are two `CabNose` surfaces, the face and the
roof's longer dome: half an ellipse in plan, wrapping windscreens, a small window over the
luggage door, domed round lamps. The skirts, step wells and bogies (`m240Under.ts`): pivots
12.7 m, wheelbase 2.3 m, the driven one under the luggage room at -X. Each side has one cab
door, at its left end as seen from outside; the toilet window is on +Z only.

## CSD M 296.1 / CD 853 / 854

The XML section, the plan rounding the ends in to 1.6 m, the roof rounding down
to 3.2 m at the ends; the radiator grille on the roof's side slope over the -X
bogie (XML `roof` clip) under a low roof hump, the exhaust, the underfloor
engine, transmission, tank and boxes. Lengths scaled to the published 24.79 m;
bogies at the published 17.2 m pivots and 2.4 m wheelbase, the powered one under
the radiator end. The M 296.1's and 853's fronts (x_dec) carry the side panes,
the gangway door pair, the lamps and the headlamp in the roof dome.

The 854 (`cd854`, `cd854Blue`) has its own cab ends, the 1990s rebuild's, read from
photo-854-032-turnov.jpg and photo-854-023-cd-blue.jpg (`FRONT_854`, `cab854`): two
large windscreens about 1 m wide either side of a 0.12 m pillar, from 2.15 to 3.1 m,
a narrow pane on each rounded corner, all in black rubber; two pairs of round lamps
in proud housings on the light band (cream, or white in the blue); the number and
the emblem (black on the cream, or the number white on the navy line and the navy
emblem on the white); the headlamp box standing 0.12 m out over the face's top
(1.0 m wide, 3.24 to 3.6 m, in the roof's grey or navy, a black face round the
lamp); behind it on the -X end the air conditioning on the roof; the deep apron
under the buffer beam (red or navy) over a yellow edge. No gangway door, no
coupling plate. The body's plan and roof ends stay the M 296's. The distant model
(`m296Lod`) joins the windscreens and corner panes into its windscreen; the lamp
box, the air conditioning and the aprons are below what its 100 triangles keep.

## CD's current blue

CD repaints its railcars into the Najbrt scheme (navy, white and light blue, from
2008). Each class wears its own drawing of it, read from photographs (each
folder's SOURCES.md, "CD blue livery"); the shared colours are navy #1f3a7a,
light blue #3c97de and white #eef0f2, the logo is `cdSideLogo`.

| design, value | number | the paint | photographs |
|---|---|---|---|
| `veh-cd-810` `cdBlue` (CD 810 blue) | 810 290-7 | sides navy to 0.92 m, white to the navy line (1.86 m) under the windows, light blue to the eave, a white band on the roof's edge, the navy roof, navy doors; the face's navy cap over the windscreens in black rubber, light blue round them, the navy line at the sill, the white lamp band (from 1.21 m) with the navy emblem (0.25 m) and number, navy below; the logo near the -X end | `assets/cd-810/photo-810-290-cd-blue.jpg`, `photo-810-641-cd-blue.jpg` |
| `veh-cd-843` `livery=cdBlue` (CD 843 blue) | 843 007-6, 943 010-9, 043 007-4 | every car white to 1.58 m, the navy line to 1.74 m, light blue to the eave, the grey roof, navy doors and aprons; the cab fronts light blue up over the roof's rounding (a skin 4 mm over the last 0.6 m, each of its quads folded along the diagonal that bulges out so the grey roof never shows through), the door black down to the navy line, a red and a white lamp each side over it, the number in white on the line, the emblem on the white under the door; the motor car's windows and door in one black surround; the logo near the -X end, the trailer's emblem without the wordmark | `assets/cd-843/photo-843-007-cd-blue.jpg`, `photo-943-010-cd-blue.jpg`, `photo-043-liberec-cd-blue.jpg` |
| `veh-csd-m296` `cd854Blue` (CD 854 blue) | 854 023-9 | the 854's layout; white to 1.72 m, the deep navy line to 1.94 m, light blue to the eave, a white line round the roof's edge and over the ends, the navy roof and domes; navy passenger doors, the cab and luggage doors in the bands; the 854's cab ends (above) with the number in white on the navy line and the navy emblem on the white, the navy apron and lamp box; the logo behind the -X cab door | `assets/csd-m296/photo-854-023-cd-blue.jpg` |

Deviations: the blue 843 / 943 keep their vlakosimdb fronts (the lamps move up to
where the photographs show them); "Národní dopravce", the class numerals and the
UIC numbers' prefixes are left out; the 843 family's roof is one grey on every
car. The 843's game figures repeat its trailers' variants in the blue (variants
match the selection exactly). Adding the blue left every existing parameter combination's GLB
unchanged; the later cab corrections (the 854's cab ends, the 843 / 943 headlamp
box) changed exactly the `cd854` and `cd854Blue` builds and the motor car's and
the driving trailer's in both liveries; the M 296.1, the 853 and the 043 are as
they were.

## Measured comparison

`dmuComparison.ts` measures the default car of each design against native pixel
boxes in `assets/<folder>/native/<key>/landmarks.json` (12 to 17 boxes each, side
and front), orthographically from the GLB's vertices with the documented scales
undone. `pnpm exec tsx generator/dmuReport.ts` writes `COMPARISON.md` in each
folder (the first run recorded `baseline.json`); `--views <id> <dir> [k=v ...]`
writes orthographic and three-quarter review views and prints the triangle count
and any coplanar overlap. At the current revision: 810 0.95 -> 1.9 pp, 812
1.16 -> 0.20 pp, 843 0.21 -> 0.01, M 131 0.59 -> 0.22, M 240 0.66 -> 2.1, M 296
0.35 pp. The 810 moved away from its drawing on purpose: it follows photographs (roof
height, door feet, windscreens), and its test limit is 2 pp; the M 240 did the same (its limit 2.2). The 810's and 812's baselines are the models before their cab faces were
redrawn, measured on the same annotations. The 812 is compared on its side only
(11 boxes): its face follows photographs, not the BMP. The 810's windscreen rows
(F01, F02) stand 0.2 m taller than the BMP's, as photographed; its F07 was
re-annotated from the strip over the windscreens to the whole cream upper face,
the visor no longer being a part of its own. The rows left outside their
tolerance are deliberate and named in each table.

## Tests

`test/face-cd810.test.ts`: what makes the 810 recognisable, in every livery.
`test/czechDmus.test.ts`: the six designs and their parameters; every
combination within 16,000 triangles, on the rail, centred, within 3.1 m and
4.7 m, its length over the buffers and its axles' positions, gauge and wheel
radii; the 843's three cars sharing the 24.1 m body and which carry cabs; the
trailers without engines and roof equipment; the 810 liveries sharing the body
and the 812 / 912 their longer one; the cab faces' parts (the 810's apron, its
foot 0.26 m over the rail and behind the face, and its two windscreen panes;
the 812 / 912's apron to 0.24 m, the windscreen 2.4 m wide over the lamp mask);
the 854's cab ends (two windscreens, no gangway door, the headlamp box standing
out, the apron) while the M 296.1 and 853 keep the gangway front; the 843's and
943's headlamp box on every cab end in both liveries and none on a gangway end;
the running numbers' check digits; CD's blue on the cars' own layouts, the logo with or
without the wordmark, the cab fronts' number, emblem and light blue hood (from above, light blue across the whole width of every cab end's last 0.5 m); every
default car within its landmarks' pixel tolerances and MAE limit. The catalog sweep (`test/catalogSweep.ts`)
covers every design generically.
