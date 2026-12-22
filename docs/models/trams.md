# Trams and metro

**Covers** - the trams and the metro car transferred from vlakosimdb: the Tatra T3 (eight variants and the Vario LF, five liveries), T6A5, KT8D5 (three liveries) and KT4, the GT4, and the 81-71 metro car (head and middle car, Prague and Budapest liveries); the shared tram builder and its source-to-Factory map, the articulated trams' sections and joints, pantographs, lamps and direction indicators, sources, deviations, the native comparison and tests.
**Code** - `generator/trams.ts`, `generator/tatraT3Face.ts`, `generator/tatraKt4.ts`, `generator/gt4Stuttgart.ts`, `generator/tramEnds.ts`, `generator/metro.ts`, `generator/tramKit.ts`, `generator/tramComparison.ts`, `generator/tramReport.ts`, `generator/orthoViews.ts`, `generator/treeIds.ts`, `test/trams.test.ts`, `test/rig.test.ts`
**See also** - [world-trams.md](world-trams.md) (the world trams on the dimension-driven kit), [vehicles.md](vehicles.md), [vehicle-rig.md](vehicle-rig.md), [parameters.md](parameters.md), [csd-coaches.md](csd-coaches.md) (the coach builder underneath), [../../.agents/skills/vlakosimdb-transfer/SKILL.md](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

| id | title | params (vlakosimdb) | build | triangles |
|---|---|---|---|---|
| `veh-tatra-t3` | Tatra T3 | `variant`: `t3` (tram_ckd_t3, default), `t3su`, `t3sucs`, `t3m` (tram_ckd_t3m), `t3g`, `t3m04`, `t3rpv`, `t3prototype` (tram_ckd_t3x), `variolf` (VKV Praha type drawing); `livery`: `standard` (default), `prague`, `liberec`, `brno`, `ostrava` | rigid, one node | 8,300 to 9,700 outside, 408 to 542 inside |
| `veh-tatra-t6` | Tatra T6A5 | - (tram_ckd_t6) | rigid | 8,200 |
| `veh-tatra-kt8` | Tatra KT8D5 | `livery`: `redWhite` (tram_ckd_kt8, default), `red` (tram_ckd_kt8#2), `modern` (tram_ckd_kt8m) | three sections, two joints | 14,700 to 15,300 |
| `veh-tatra-kt4` | Tatra KT4 | - (tram_ckd_kt4) | two sections, one joint | 10,400 |
| `veh-kvag-gt4` | GT4 | - (tram_kvag_gt4) | two sections, one joint | 11,300 |
| `veh-metro-81-71` | Metro 81-71 | `unit`: `headCar` (m_mmz_81-71l, default), `middleCar` (m_mmz_81-71v); `livery`: `prague` (default), `budapest` | rigid | 11,300 / 10,500 |

The trams take `TRAM_CATALOG` (category `Rail vehicles`, group `tram`, traction `electric`), the metro
car `METRO_CATALOG` (group `metro`). Every design has its `assets/<folder>/`
(`tatra-t3`, `tatra-t6`, `tatra-kt8`, `tatra-kt4`, `gt4`, `metro-81-71`) with
the native files, `SOURCES.md`, `PHOTOS.md` and `COMPARISON.md`.

`db/train/tram/rtram_t6` is archived in the game (`rail-island-webapp/db/archived.json`)
and was not transferred; the T6A5 is tram_ckd_t6 alone.

## Tatra T3 variants and liveries

Only the T3, T3M and prototype have vlakosimdb drawings. The five rebuilt and export
variants share the T3 body (tram_ckd_t3) and differ in fittings (`T3_FITTINGS`). Each fitting
comes from a photograph in `assets/tatra-t3/` (SOURCES.md, PHOTOS.md). Their ends are one drawn
surface (`T3End` in `generator/tatraT3Face.ts`, on `CabNose`) from the saloon's end plane, 0.84 m
behind the tip, to the tip: the paint, the glass and the display are layers of it, the lamps, the
plate, the bumper and the mirrors stand on it ([recognisable-trams.md](recognisable-trams.md#tatra-t3)).
The T3M carries the T3's route plate, as Prague's 8029 does, not the display its vlakosimdb
drawing shows, and the longer resistor box:

| `variant` | type | in service | fittings beyond the T3 | `standard` livery |
|---|---|---|---|---|
| `t3su` | T3SU, the Soviet export car | 1963 | two doors, no middle door: six windows at the left side's 1.6 m pitch between the end doors (the Soviet cars until 1978) | Prague |
| `t3sucs` | T3SUCS, the SU built for Czechoslovakia | 1983 | none: the body the T3 drawing gives, which the photographs of Prague's 7290 match (the closed cab does not show) | Prague |
| `t3g` | T3G, TV8 GTO thyristor rebuild | 1991 | the thyristor container and a dark control box on the roof ahead of the pantograph (Brno 1607) | Brno |
| `t3m04` | T3M.04 = Skoda 02T, IGBT rebuild, Liberec only | 1996 | a framed LED panel over the windscreen, a single-arm pantograph, a white equipment container over the front cab (Liberec 70, 67) | Liberec |
| `t3rpv` | T3R.PV, new VarCB3 body with TV Progress | 2003 | as the T3M.04, plus glued windows in black rubber with a top hopper (Liberec 20, 24); the classic T3 mask is kept, as on every Czech and Slovak car | Liberec |
| `variolf` | Vario LF (VKV Praha, Pragoimex), the T3's low-floor successor | 2004 | its own body (below) | Liberec |

### Vario LF

The `variolf` variant is not a T3 body: it is drawn from the VKV Praha type drawing the user
supplied (`assets/tatra-t3/drawing-vario-lf-liberec.png`, "Tramvaj Vario LF - Liberec, sedadla
1+1"), measured at 58.8 px/m along and 58.5 px/m up, in the T3's source units so the T3's lamps,
display, indicators and pantograph keep their sizes (`VARIO_MAP`; `vx`, `vy` and `vbox` turn the
drawing's metres from the front tip and above the rail into source units). It shares the T3's
cross-section and its paint (`livery`), nothing of its side:

- a 15.1 m body (16.2 m over the couplers), 2.48 m wide, 3.085 m high; bogie centres 7.5 m apart
  with 3.8 m overhangs, wheelbase 1.9 m, wheels 700 mm;
- the plan of each end and the roof line traced on the drawing (`VARIO_FRONT`, `VARIO_REAR`,
  `VARIO_BODY`): at each end the lower face leans a few centimetres back from the belt to the
  bumper over an apron; the windscreen is one straight rake, 0.8 m back a metre up, from the belt
  past the mirror to its top at 2.54 m, 0.635 m behind the tip; over it the visor with the
  destination display juts forward to 0.44 m, its underside open to the glass, the cab's air conditioner on top; the rear window is one straight rake
  0.255 m back to the roof edge;
- the low floor (350 mm, a third of the car) between the bogies: the skirt down to 0.215 m, the
  middle module's roof 65 mm lower carrying three equipment boxes; the bogie cut-outs 0.76 m up;
- three four-leaf folding doors on the right, two lights a leaf (`VARIO_DOORS`): front and rear at
  the high floor, the middle one at the low floor; windows 1.69 to 2.54 m with a hopper over the
  top, the low-floor ones down to 1.14 m (`VARIO_RIGHT`, `VARIO_LEFT`: nine on the left);
- a single-arm pantograph over the front bogie, its knee forward; round headlights 1.07 m apart.

The distant model stands on the high floor's level all along (`VARIO_LOD_BODY`): the LOD shell
starts at the body's lowest point, and the low floor's would set its ends back to the middle.
Capacity 102 (20 + 3 seats, 79 standing at 4 a square metre); the fleet numbers are illustrative.

The `livery` parameter paints any variant in an operator's colours (`T3_CITY_LIVERIES`).
`standard`, the default, is the variant's own paint, which `t3`, `t3m` and
`t3prototype` have had since they shipped:

- `prague`: a cream skirt and window band, a red belt and a brown bumper strip. Liberec ran the
  same paint until the 1990s (`photo-liberec-tatra-t3sucs-rok-1994-4.jpg`).
- `liberec` (DPMLJ today): a green skirt under an orange line, a white belt, a green window band,
  a white roof, and a white band over the rear window.
- `brno` (DPMB): a white skirt, a red belt under a white sill line, a light grey window band and
  roof, and grey doors.
- `ostrava` (DPO): a blue skirt, window band and roof round a white belt.

The route-number box takes the livery's colour; it is blue only in Prague. The fleet number
follows the operator (`T3_FLEET`). These numbers were photographed: Prague 7290 and 7001,
Liberec 70 and 20, Brno 1607, Ostrava 990. The rest are illustrative numbers in each
operator's series.

## The map: drawings onto published dimensions

A vlakosimdb tram is drawn at a convenient size, not to scale: the T3's body is
14.8 m, the KT8D5's 27.3 m, the KT4's 21.2 m. Each design keeps the drawing's
proportions and maps it onto the type's published length, width and height with
one factor per axis (`TramMap`, `tramKit.ts`):

```
X = (c - x) * kx,   Y = y * ky,   Z = -z * kz
```

`c` is the source x of the model's x = 0. The source's x_inc end (headlights) is
the Factory front (+X) and its z_inc side the Factory right (+Z): a 180 degree turn
about Y, nothing mirrored. Wheels (700 mm on the trams, 780 mm on the metro),
bogie wheelbases and the 1.435 m gauge are real sizes, not scaled. Each
`SOURCES.md` gives the factors and where the dimensions come from.

| design | kx | ky | kz | published |
|---|---|---|---|---|
| T3 | 14.0 / 14.8 | 3.05 / 3.4 | 2.5 / 2.4 | 14.0 x 2.5 x 3.05 m, bogie pivots 6.4 m |
| T6A5 | 14.7 / 15.2 | 3.165 / 3.5 | 2.5 / 2.4 | 14.7 x 2.5 x 3.165 m |
| KT8D5 | 30.3 / 27.3 | 3.145 / 3.4 | 2.48 / 2.4 | 30.3 x 2.48 x 3.145 m |
| KT4 | 18.11 / 21.2 | 3.1 / 3.25 | 1 | 18.11 x 2.2 x 3.1 m |
| GT4 | 18.2 / 14.1 | 3.3 / 3.6 | 2.2 / 2.4 | 18.8 m over the couplings, 2.2 m, bogie pivots 10.0 m |
| 81-71 | 19.21 / 20 | 3.65 / 3.7 | 2.7 / 3.0 | 19.21 m over the couplers, 2.7 x 3.65 m, bogie pivots 12.6 m |

## The builder

`Tram` (`tramKit.ts`) is the CSD coach builder (`Coach`, [csd-coaches.md](csd-coaches.md))
with the map: `vol()` lofts a body from the XML `alongx` section, scaled by the
`alongy` plan and clamped by the `alongz` elevation (raked windscreens, skirts
between the bogie cut-outs), cut to a source x range and painted in horizontal
bands. A cab is its own short volume whose bands include the glass, so the
windscreen wraps onto the cab sides as the BMPs draw it. On the bodies:

- `windows()`, `doors()` (seam, leaf, a glazed light per leaf), `paint()`,
  `endPaint()`: panels over native pixel boxes, `box()` / `endBox()` mapping them.
  Its `sidePanel` moves each split at the plan's stations and the section's corners
  by half the panel's standoff, so a door's seam, leaf and lights (closed slabs of
  three materials) never share a hidden end face.
- `lamp()` seats a lamp on the end surface where it really is (`endX()` follows the
  tapered plan); `cornerLamp()` and `sideLamp()` place the direction indicators
  (below); `endBlock()`, `roofBox()`, `coupler()`.
- `tramBogie()`: the coach bogie with traction motors.
- `diamond()`: the period double-arm pantograph (T3, KT8D5, KT4, GT4), two rhombic
  frames whose knees come from fixed arm lengths (`knee()`, two circles'
  intersection), so a folded collector keeps its arms. `singleArm()`: the T6A5's, and the
  half-pantograph of the T3M.04 and T3R.PV.

## Pantographs

Every tram has exactly one raised collector, its carbon strip's top at the game's
trolley wire, 5.50 m (`TRAM_WIRE`, `TRAM_COLLECTOR_TOP` in `collector.ts`;
[animation.md](animation.md)) - the T6A5's single arm included. The
KT8D5's source draws a second collector on the rear section, folded: the model
keeps it folded, as the railroad-vehicle rule for two collectors asks. Collectors
live under `roof-equipment/pantographs/`, which the fixed 4.7 m envelope check
leaves out. The metro car has none: third-rail shoes hang from both bogies.

The raised collector is a `liftable` mechanism ([animation.md](animation.md)), its
arms `rod`s: the game folds it at stops. A diamond folds to `diamondFolded`, the
lowest collector height at which its knees still stand below the collector - its
fixed arm lengths cannot lie flat, and lower the frames would cross into a V; about
1 m over the roof. The KT8D5's folded rear collector stands at that height too.

## Lamps and direction indicators

Head lamps (`lampHead`) and red tail lamps (`lampRed`) come from the end BMPs.
The drawings show no indicators, so their places come from photographs (two were
downloaded for this, the T3's and the T6A5's rear, each folder's `SOURCES.md`
lists the evidence). Every tram also draws amber direction indicators in `lampAmber` (role `indicator`,
[lamps.md](lamps.md)) where the photographs in its `assets/<folder>/PHOTOS.md` show
them, at both ends and on both sides, so the game's split - front from rear at the
lamps' `midX`, left (z < 0) from right (z > 0) - finds all four. No lens comes near
the centre line or the middle of the length. Each sits in an `indicators` (end) or
`indicator` (side repeater) scope.

| tram | front | rear | side repeaters | photographs |
|---|---|---|---|---|
| T3 (all variants) | the amber top of the upright cluster behind each cab corner, in the belt just above the headlights | the ambers either side of the red lamp in each oval cluster, or (T3SUCS and the rebuilds) the amber top of an upright cluster behind each corner | - | `photo-t3sucs-front-three-quarter.jpg`, `photo-t3sucs-7290-door-side.jpg`, `photo-t3-6102-rear.jpg` |
| T6A5 | the amber top of the lamp cluster at each corner of the end, above the headlights | the same at the rear corners | one a side, in a window pier | `photo-t6a5-8601-front.jpg`, `photo-t6a5-8626-rear.jpg`, `photo-praha-liben-krizovatka-sokolovska-zenklova-tatra-t6a5-c-8652.jpg` |
| KT8D5 (all liveries) | the amber top of the lamp column on each chamfered cab corner | the same (it is double-ended) | one a side on each outer section, in the pier between its two windows, at their foot | `photo-kt8d5-9090-front-three-quarter.jpg`, `photo-kt8d5-9009-door-side.jpg`, `photo-kt8d5rn2p-9074-modern.jpg` |
| KT4 | an upright amber over white lamp outboard of each headlight, round the corner | the outer chamber of each three-chamber tail-lamp cluster | - | `photo-kt4d-169-door-side.jpg`, `photo-kt4d-174-side.jpg`, `photo-kt4d-170-front-three-quarter.jpg` (the rear) |
| GT4 | - | - | one a side on each section, at the window sill: its only indicators | `photo-gt4-632-side.jpg`, `photo-gt4-629-three-quarter.jpg`, `photo-gt4-632-rear-side.jpg` |

The builder draws them three ways: `sideLamp()` lays a dark housing and an inset
rectangular lens on the side panel (it follows the plan, so it also sits on a
tapered cab corner); `cornerLamp()` stands a round lamp on the end along the
surface's normal, where `lamp()`'s lamp along x would sink into a steep corner; the
T6A5's and KT8D5's clusters are `AngularEnd.cluster()` on the cab side. The photographs show only the
left (window) side of the GT4; its right side carries the mirror image. The KT4's
rear clusters do not show which chamber is amber; the model takes the outer one.
Only the full detail draws them: the distant model has no lamps at all
([lod.md](lod.md)).

## Articulated trams

The KT8D5, KT4 and GT4 use the vehicle rig ([vehicle-rig.md](vehicle-rig.md)) without
steering: `articulate()` draws each rigid body as a part `section0`, `section1`, ...
(front first; a section's pivot is its hinge with the one ahead, in the middle of
the gap, at floor height) and each bellows as a part `joint0`, ... drawn by
`drawJoint`. Everything of a section - its body, sides, ends and roof equipment -
is inside its part, so it moves with it. The bogies are their own nodes and the
rig's supports ([vehicle-rig.md](vehicle-rig.md#rail-supports-and-turning-bogies)):
a bogie carries the section it is drawn in, or both neighbours when it stands under
a joint.

| design | sections (source x) | bogies | max bend |
|---|---|---|---|
| KT8D5 | 0.5..10.5, 11.2..17.1, 17.8..27.8 | one under each outer cab end and one under each joint, carrying both its neighbours | 40 deg |
| KT4 | 0.5..10.6, 11.5..21.7 | one under the middle of each | 40 deg |
| GT4 | 0.3..7.5, 7.64..14.4 | one under each, 10.0 m apart | 35 deg |

The game poses the sections on the track and calls `renderJoint()`; the site's
Pose block shows a slider per joint and no steering.

## Deviations from the drawings

- **GT4.** The source draws one rigid 14.1 m single-ended car and couples two copies
  (`tram2v`). The model keeps only its scale: body, joint, doors, windows and paint are
  those of Stuttgart's GT4 632 as photographed (`generator/gt4Stuttgart.ts`,
  [recognisable-trams.md](recognisable-trams.md)), the bogies the published 10.0 m
  apart. The drawing's cream and red is on no photograph and is not drawn.
- **KT4.** Doors, windows and bogies are the drawing's; the ends, the belt's exact height,
  the window heads (0.07 m lower) and the livery follow photographs of Goerlitz car 6
  (`generator/tatraKt4.ts`). The end BMPs draw the bands at other heights than the
  sides; the model follows the sides.
- **81-71.** The drawing is 3.0 m wide; the model is the published 2.7 m. The bogie
  pivots are the published 12.6 m apart about the drawing's bogie midpoint. The
  photographs (assets/metro-81-71/PHOTOS.md) refine the drawing: the corrugated sides
  are raised ribs over the lower side and in the piers between the windows (five and
  four, `LOWER_RIBS`, `PIER_RIBS`), the side windows, the door lights and the cab
  door's window with rounded corners (`WINDOW_ROUND` 0.14 m, `LIGHT_ROUND` 0.11 m,
  `Coach.window`'s `round`; their boxes stay the drawing's), a sill moulding runs under the windows from end
  to end but for the doors, a gutter under the roof's rounding; the head car's front
  is a dark mask above a light apron, with a wide windscreen (its destination sign)
  and the driver's window, the four lamps raised onto the mask's foot, a grey
  anticlimber across the apron; six roof ventilators. The doors slide apart into
  pockets in the body side (`pocket` 2, [doors.md](doors.md)).
- **81-71 liveries** (`METRO_LIVERIES`): `prague` the silver body, red doors with a
  yellow band, the dark mask; `budapest` (the M3's Soviet cars,
  `photo-budapest-metro-3-kobanya-kispest-58.jpg`) blue all over - body, roof,
  vents, doors and front - with dark grey mouldings and window frames, no door band.
  Both share the body; only the palette and the door band differ.
- **T3 / KT8D5 / T6A5.** The XML plan's ends (15.3 / 27.8 m) are kept where the BMP
  draws the body 0.2 m shorter.
- **T3 body.** The XML's section has a square roof edge and its plan a straight
  chamfer at each end; the real car is much rounder. The section's roof edge is a
  quarter ellipse (`T3_SECTION`), and the ends are curved surfaces whose plan and profile follow
  `drawing-t3r-type-plan.png` and the photographs (`T3_FRONT`, `T3_REAR` in
  `generator/tatraT3Face.ts`): upright to 1.73 m, then curving back into the roof. The distant
  model keeps a faceted body of the same outline (`T3_NOSE`, `T3_BODY.top`, the roof edge in three
  facets, `T3_LOD_SECTION`) with the face's own bands. The lamps and the route plate stand along
  the surface's normal, so neither is half buried in the slope.
- The KT8D5's `modern` drawing is not the KT8D5R.N2 low-floor rebuild (its middle
  section is the original), so it is a `livery`; the photographed cars carry the short roof
  covers, so the longer ones it draws are left out.
- **T6A5 and KT8D5 ends.** Flat facets of `generator/tatraAngularFace.ts` (`AngularEnd`): the raked face,
  its two cab sides, the cornice and the roof's front, each cut into its paint's own strips. The distant
  models keep a volume whose elevation leans the faces (`T6_LOD_BODY`, `KT8_LOD_BODY`).
- **T6A5 left side.** Six windows as photographed; the drawing has seven.

## Native comparison

`tramComparison.ts` measures each default build against native pixel boxes in
`assets/<folder>/native/<key>/landmarks.json` (13 to 23 per design, side and end
views): the orthographic extent of the named source-tree scopes, projected back
through the map, against the box, as percentages of the canvas
([vlakosimdb-transfer](../../.agents/skills/vlakosimdb-transfer/SKILL.md)). Windows
and doors were laid from the same measurements, so they agree to the pixel; the
remaining error is the deliberate constraints above - real wheel sizes, published
bogie spacing, the end BMPs projected over the tapered sides. The GT4's rows only record how far
the photographed car departs from the drawing; no box is held in the tests.
`pnpm exec tsx generator/tramReport.ts` writes `COMPARISON.md`; `--baseline` stores
the current boxes as `baseline.json`.

| transfer | boxes | MAE first geometry | MAE now |
|---|---:|---:|---:|
| tram_ckd_t3 | 20 | 1.574 pp | 1.922 pp |
| tram_ckd_t6 | 18 | 1.669 pp | 1.969 pp |
| tram_ckd_kt8 | 23 | 1.310 pp | 1.637 pp |
| tram_ckd_kt4 | 17 | 2.628 pp | 2.645 pp |
| tram_kvag_gt4 | 13 | 3.676 pp | 5.931 pp |
| m_mmz_81-71l | 15 | 1.195 pp | 1.726 pp |

The T3 rose when its ends were rounded from the works type drawing
(`drawing-t3r-type-plan.png`): the cab now tapers as the drawing does, narrower than the
end BMP's windscreen and belt, and its rear window curves as the drawing shows instead of the
XML's straight rake. It rose again (from 1.756) when the ends became curved surfaces measured on
photographs: the saloon's belt ends where they begin, and the route plate sits higher.
The T6A5 and KT8D5 rose when their ends and belts were measured on photographs: the windscreen
stands inside its posts and the face is narrower than the end BMP's canvas.
The KT8D5 and 81-71 rose slightly when the published length (the XML's 0.5 m body
end) and bogie pivot distance replaced the first mapping; the 81-71 rose again when
its cab front was drawn from the photographs (its windscreens and lamps, moved
deliberately off the end BMP, whose mask and glass are one colour).

## Reviewing a model

`pnpm exec tsx generator/orthoViews.ts <id> <dir> [name=value ...]` renders right,
left, front, rear and top orthographic views and the thumbnail of any parameter
combination; `pnpm exec tsx generator/treeIds.ts <id> [name=value ...] [filter]`
lists the source-tree scope ids with their extents, for writing landmarks.

## Tests

`test/trams.test.ts`: the ids, catalog and defaults; every parameter combination on
its wheels, in the rail envelope (3.1 m wide, 4.7 m fixed, 6.5 m with the
collector), under 16,000 triangles and free of z-fighting; the published lengths,
widths, heights and bogie spacings; the wheels on standard gauge; exactly one
raised collector at the wire (the KT8D5's second folded) and none on the metro;
amber indicators on both sides at both ends of every tram, clear of the centre
line and the middle, and each design's indicators in the scopes its photographs
put them in;
the articulated trams' sections, joints, hinges in their gaps and bogies on their
own sections; the windows and doors on their native boxes and the recorded MAEs.
The catalog sweep (`test/catalogSweep.ts`) and `test/rig.test.ts` pose them through their JS modules.
