# Aircraft

**Covers** - the eight procedural aircraft (the Aero A.10 biplane, the Airbus A380, the
Boeing 737-800, MD-11, Boeing 747-400, Airbus Beluga, the light business jet and the small
two-seat airplane), the reference GLBs and photos they reproduce,
their axes, datums, sizes and triangle budget, the airline liveries of the A380 and the
737, the small airplane's colours, the retractable-gear parts, the body/decal technique they are built with, and where
they deviate from the references.
**Code** - `generator/aircraft.ts`, `generator/a380.ts`, `generator/boeing747.ts`, `generator/aeroA10.ts`, `generator/lightJet.ts`, `generator/strokeFont.ts` (the Beluga's titles), `generator/meshCore.ts` (`sweep`, `loft`, `slab`, `facets`, `part`), `generator/vehicleParts.ts` (`block`), `test/referenceModels.test.ts`, `test/aircraft.test.ts`, `test/models.test.ts`, `test/jsModel.test.ts`, `.agents/skills/aircraft/SKILL.md`
**See also** - [vehicles.md](vehicles.md) (the road and rail vehicles, `sweep`, parts), [skyscrapers.md](skyscrapers.md) (the mesh builder, "Flicker"), [export.md](export.md), [source-tree.md](source-tree.md)

## The designs

The original designs replace the hand-authored GLB of the same name in the game's model
database (`rail-island-webapp/db/aircraft/glb/<name>.glb`), so it keeps that model's
axes, nose direction and bounding box: the game's `yaw` and `targetLength` in
`db/aircraft/aircraft.meta.json` are measured off them. `AIRCRAFT` in
`aircraft.ts` lists them; `AIRCRAFT_CATALOG` holds the shared catalog fields (category
`Aircraft`, group `aircraft`, scale 1, CC0 by Rail Island). **The ids are stored in
saved maps: never rename one.**

| id | reference GLB | photos | axes | size x / y / z (m) | triangles (reference) |
|---|---|---|---|---|---|
| `veh-aero-a10` | `aero-a10.glb` | `assets/aero-a10/` | fuselage on Z, nose +Z, wings on X | 14.17 / 3.57 / 10.23 | about 8 600 (10 852); `aeroA10.ts`, `test/face-aero-a10.test.ts` |
| `veh-airbus-a380` | `airbus-a380.glb` | `assets/airbus-a380/` | fuselage on Z, nose +Z, wings on X | 78.86 / 23.50 / 74.30 | about 8 400, a livery up to 10 000 (16 748); `a380.ts`, `test/face-airbus-a380.test.ts` |
| `veh-boeing-737` | (the earlier factory model) | - | fuselage on X, nose -X, wings on Z | 39.48 / 12.55 / 35.78 | about 4 500 |
| `veh-light-jet` | `light-jet.glb` | `assets/light-jet/` | fuselage on X, nose +X, wings on Z | 17.56 / 4.31 / 14.58 | about 8 700 (15 064); `lightJet.ts`, `test/face-light-jet.test.ts` |
| `veh-small-airplane` | `assets/small-airplane/small-airplane.glb` (community model, not a game asset) | `assets/small-airplane/` | fuselage on Z, nose +Z, wings on X | 8.76 / 2.17 / 7.46 | about 3 050 (20 006) |

The A380 matches the reference bounds to the centimetre; the light jet has the real
Learjet 45XR's size (the reference stood 6.16 m high);
the small airplane is within 1% of its inspiration model's (`test/aircraft.test.ts`);
the 737 has the real aircraft's size. The budget is **10 000 triangles per aircraft**,
every livery included (`test/aircraft.test.ts`, `test/referenceModels.test.ts`, the
`aircraft` skill).

### Aero A.10

Drawn by its own module, `generator/aeroA10.ts`, whose header holds the measurements: the works
drawing and photographs of L-BALB in Kbely (`assets/aero-a10/`), the only ones in colour. A deep
flat-sided plywood fuselage with an aluminium cowling, split nose radiator, big spinner, ribbed side
radiators, three arched windows a side (and the starboard door), the open cockpit cut into the deck
behind the cabin, ailerons with horns on the upper wing only, a rudder without a fin, and the
registration on fuselage, wings, tailplane and rudder. Its one part is `propeller` (hub at
(0, 1.97, 4.4)), turned by the clip `propellers`, with its blur disc ([animation.md](animation.md#spin)).

### Airbus A380

Drawn by its own module, `generator/a380.ts`, whose header holds the measurements: the
three-view and photographs in `assets/airbus-a380/`, in the reference's box (nose +Z). A
deep double-deck fuselage with the tall forehead over the low six-pane cockpit, both window
rows and eight doors a side, the belly fairing, the gull-bent wing with fences and five
flap-track fairings a side, four engines, the long swept fin and 22 wheels. `paint` cuts the
faces of the hull and the fin along the exact edges of a livery's fields, so a field runs
from one onto the other; windows, doors and titles are cut along the faces they lie on.

### Boeing 737-800

The narrow-body airliner at its real size: 39.5 m long, 35.8 m across the winglets,
12.55 m to the fin tip, nose at -X (yaw 0), as the earlier model it replaces. It is
drawn nose at +X and turned 180 degrees about Y by `TurnedBuilder`, a `MeshBuilder`
whose frame maps (x, y, z) to (-x, y, -z). The fuselage is 32-point ovals (exponent
2.1): a two-station parallel cabin 3.76 m wide, a tail cone sweeping up to the APU
exhaust, and the nose from `b737Nose()` - superellipse closing curves for the crown
(falling from x = 14.2 through the windscreen), the sides (from 13.2) and the keel
(rising from 12.0) to a radome tip 2.7 m up, eleven stations densest at the tip. Two
flat windscreen panes on the nose and two side panes a side, cabin windows every
0.508 m broken by the two overwing exits, the forward and aft doors, a belly fairing.
The cranked wing has 6 degrees of dihedral and blended winglets; three flap-track
fairings a side; CFM56 nacelles with the flat-bottomed intake (`NacelleSpec.squash`)
on short pylons ahead of the leading edge; the tailplane and the fin with its dorsal
fillet. The gear part has a twin-wheel nose leg and two twin-wheel main legs (track
5.72 m, wheelbase 15.6 m).

### Boeing 747-400

Drawn by its own module, `generator/boeing747.ts`, whose header holds the measurements: a three-view and
photographs in `assets/boeing-747/`, at the real size (70.66 m, nose +X). The hull of two circles carries the
stretched upper deck with its six high cockpit panes; both window rows, five doors a side and the upper deck's
door, the belly fairing, the cranked wing with canted winglets and four flap-track fairings a side, the fin and
18 wheels. Engines as the photographed aircraft has them: CF6 with a bare metal core, or British Airways'
RB211 with one long cowl. Fields are cut with `paint` as on the A380. Up to 9,300 triangles;
`test/face-boeing-747.test.ts`.

### Light jet

A Learjet 45XR, drawn by its own module, `generator/lightJet.ts`, whose header holds the measurements
(photographs in `assets/light-jet/`). A deep round fuselage with a drooping nose, the two-piece wraparound
windscreen cut into the skin, eight windows a side, the port door and the starboard escape hatch; a low wing
curving up into winglets striped on their inner side, engines on pylons, T-tail and two delta fins. The works
paint without names or numbers. Wheels on y = -2.55 as in the reference; part `gear`: one nose wheel, twin main wheels.

### Small airplane

A two-seat light sport aircraft after the community model the user supplied
(`assets/small-airplane/small-airplane.glb`, see its `SOURCES.md`); it does not
replace a game asset. It keeps that model's axes and size: nose (the spinner tip) at
+Z, z 3.74; wings along X, 8.76 m across the navigation lights; 2.17 m to the fin tip;
wheels on y = 0. Parts, front to back:

- a white **spinner** and a **three-blade propeller** (0.81 m radius, broadest at a
  third of the span, twisted from 43 to 14 degrees of pitch), each blade a loft of
  six-point airfoils along its radius;
- the **fuselage**, 14 stations of a 28-point superellipse (exponent 2.3): the
  cowling with a chin intake and two cooling inlets on its front face and two exhaust
  stubs under it, the 1.12 m wide cabin, the tail cone rising to y 1.22. It is painted
  by `paintedBody`: the `color` above, white below the widest point, with a white
  cheatline decal that follows the centre line down the tail cone;
- the **bubble canopy**, a body of eight oval stations whose lower half sinks into the
  fuselage, with a windscreen arch and a centre bow in the `color`; a dorsal antenna;
- the **low wing** (1.42 m root chord, 1.0 m at the tip, 3.5 degrees of dihedral)
  through the fuselage, with the hinge lines of the flaps and ailerons as decals on
  the upper skin, a pitot tube under the left wing and the **navigation lights**: red
  on the left wing (+X), green on the right, white on the tail;
- the **tailplane** with the elevator hinge line, the swept **fin** with its dorsal
  fillet, white with a coloured tip band, and the rudder hinge line;
- the fixed **tricycle undercarriage**: spring legs from the wing roots to the main
  wheels (track 2.32 m), the nose leg 1.85 m ahead, all three wheels in coloured
  teardrop **spats** with the tyres showing below.

The `color` parameter (finish) is `blue` (the reference's, default), `red`, `yellow`
or `green`. The gear is fixed; its one part is the propeller and spinner, `propeller`
(`MeshCore.spin`, pivoted on the hub at (0, 1.0, 3.47)), which the clip `propellers`
(`propellers.ts`, drive `time`, 0.24 s a turn) turns clockwise seen from behind, and the clip
`spin` spins up, with its blur disc `propeller-disc` ([animation.md](animation.md#spin)). Deviations from the
inspiration model: its navigation lights were swapped (red on the right wing); here
red is on the left as on a real aircraft. The canopy is opaque tinted glass, like the
other aircraft's glazing, and there is no cabin interior.

## Liveries

The A380, 737, MD-11 and 747 take a `livery` parameter (a finish parameter); its first value,
`neutral`, is the default. The others reproduce the colour fields of the main carriers'
schemes, with simplified tail emblems and no titles:

| design | liveries |
|---|---|
| A380 | with the registration as photographed, no title: `neutral`, `emirates` (A6-EDY, UAE flag from the belly up the fin), `singapore` (9V-SKK, gold bird on navy, navy, orange and gold bands), `qantas` (VH-OQJ, red tail, white kangaroo, silver edge), `lufthansa` (D-AIMA, the crane's yellow disc on the navy fin, grey belly), `britishAirways` (G-XLEA, navy belly and engines, speedmarque, waving flag fin) |
| 737 | `neutral` (navy fin and winglets), `ryanair` (blue belly, engines and fin, yellow harp), `southwest` (Heart: bold blue over silver, sunrise yellow and warm red stripes), `united` (2019: runway grey belly, rhapsody blue swoop, blue fin with globe, blue engines), `klm` (sky blue over white, dark blue cheatline, white crown), `turkish` (red fin with white roundel) |
| 747 | with the registration as photographed, no title: `neutral` (navy fin), `britishAirways` (G-CIVG, navy belly and engines, speedmarque on the upper deck, waving flag fin), `lufthansa` (D-ABVM, 2018: navy tail from a slant, the crane in its ring), `klm` (PH-BFG, sky blue over a dark blue line and pale grey, blue crown on a white fin) |

A `Livery` (`aircraft.ts`) gives the fuselage paint `skin(s, a)` by section height
(s = the sine of a section edge's angle, -1 keel to 1 crown) and position along the
axis, applied by `paintedBody` (each triangle of the sweep takes its own material, so
a colour boundary follows a section edge and needs no decal); thin `stripes` as
`skinStripe` decals; the fin's colour `bands` by height (`paintedFin` adds rings at
the band edges); `finArt`, convex shapes in (chord fraction, height) laid on both
sides of the fin by `finDecal` (cut where the foil's thickness bends, so each piece
lies flat on the skin); and the cowl and winglet materials.

## Retractable gear: the parts

The game hides the GLB node named exactly **`gear`** in flight (see the `_comment`
of `aircraft.meta.json`). All jets are therefore drawn as two
`MeshBuilder.part`s, both with pivot `[0, 0, 0]`:

- `airframe` - everything that stays visible;
- `gear` - every strut, bogie, axle, wheel and gear door.

The game measures the lift that puts the wheels on the ground once, with the gear
down, so retracting it does not drop the fuselage. The A.10 keeps its gear down for
ever and has no parts.

## How they are built

- **Bodies.** A fuselage, a nacelle, a fairing or a wing is a list of equal-length
  convex cross-sections at stations along an axis, joined by open `sweep`s (`body`)
  and closed by a cone or a flat fan (`fan`). A wing's sections are six-point
  airfoils (`foil`) along the span; fins and winglets are `loft`s through airfoil
  rings at rising heights (`fin`). Struts and wires are `rod`s, `slab`s along any
  direction.
- **Decals.** Windows, doors, windscreens, louvres and the cheatline are one-sided
  `facets` laid 6 mm to 50 mm off the skin. `secAt` interpolates a body's section
  exactly as the sweep draws it, and a ray cast inside that section (`skinY` at a
  height, `skinAng` at an angle, `skinEnd` along the axis onto a nose) finds the skin;
  `skinDecal` cuts an outline into bands so the triangles hug a curved surface. No
  two materials ever share a plane, so the coplanar check passes without insets.
- Every primitive sits in a named scope (fuselage / skin, cabin windows, wings /
  right wing / engine 1 / pylon, nose gear...), which the site shows as the source
  tree.

## Deviations from the references

- The A.10 keeps the reference's length and axes but the real height and span (3.56 m and 14.17 m, not
  3.99 m and 14.68 m); its wheels are between the drawing's (1.04 m) and L-BALB's (0.8 m).
- The A380 keeps the reference's box but not its shapes: the real aircraft is 72.72 m long,
  79.75 m across and 24.09 m tall.
- The light jet keeps the reference's length, axes and datum, not its shapes: the real aircraft is
  4.31 m high and 14.58 m across, not 6.16 m and 15.30 m.


## New wide-body aircraft

The MD-11, 747-400 and original Beluga (A300-600ST, not BelugaXL) are new
factory designs, not replacements for game assets. They use metres, nose +X,
yaw 180, wings on Z, and wheels on y = 0. Each has `airframe` and `gear` parts
and belongs to the aircraft LOD family. Publishing them to the game remains a
separate import step.

| Design id | Length / span / height (m) | Finishes |
|---|---|---|
| `proc-vehicle-mcdonnell-douglas-md11` | 61.21 / 51.66 / 17.60 | neutral, KLM, Swissair classic, FedEx Express |
| `proc-vehicle-boeing-747` | 70.66 / 64.44 / 19.41 | neutral, British Airways, Lufthansa, KLM |
| `proc-vehicle-airbus-beluga` | 56.15 / 44.84 / 17.24 | Airbus Transport International white and blue |

### How the MD-11 and the Beluga are shaped

Their fuselage section is the outline of two egg-shaped **lobes** (`hullSec`):
the lower lobe is the round fuselage, the upper one the
Beluga's cargo bulge (the MD-11 has none). The outline is their convex hull with
the switch between the lobes blended over 0.3 m, so the join is a smooth, slightly
waisted flank and the seam never jumps between section points from one station to
the next. Point k of every section sits where the outline's normal is at
(k + 0.5) / n of a turn, as on an `oval`, so `paintedBody` paints it by height.
Each lobe's keel, crown, half-width and widest height are functions of the
distance behind the nose tip: superellipse closures (`closeTo`) towards the tip,
which give a blunt nose with a vertical tangent, and monotone keyframed curves
(`curve`) along the tail cone. Stations are densest at the nose and along the
tail cone. Because a blended section can be slightly concave, the windscreen
(`skinEnd`) uses the crossing rule (`insideAny`) instead of the convex test.

Reference dimensions used (metres, gear down):

| | MD-11 | Beluga A300-600ST |
|---|---|---|
| fuselage | 6.02 round, keel 1.99 | A300 lobe 5.64 under a 7.7 m bulge, crown 11.62 |
| nose tip height | 4.25 | 3.95 (lowered cockpit) |
| wing | LE sweep ~38 deg, crank at 9.4 m, upper and lower winglets | LE sweep ~32 deg, crank at 8.6 m, wingtip fences |
| engines (semi-span) | 8.6 and the centre engine through the fin root | 7.6 |
| gear | nose, two 4-wheel bogies (track 10.6), 2-wheel centre leg | nose, two 4-wheel bogies (track 9.6) |

The MD-11 has the DC-10's round nose, a long tail cone ending under the centre
engine, the centre engine on a broad fairing with the fin rising from its top,
winglets above and below the tip, and a belly fairing under the wing box. FedEx
represents the freighter and omits passenger windows. Swissair uses a red
cheatline under the windows, silver belly and engines, and a white cross on a red
tail; KLM uses sky blue over a white belly with a dark blue line between and a
simplified white crown; FedEx uses a purple fin and orange accent.

The Beluga's front is unlike an ordinary airliner's: the lower fuselage runs
forward as a long, narrow bill whose chin rises gently over the last 17 m to a
low tip (4.4 m), and the cockpit sits tucked low on top of it, below the
fuselage's upper line. Right above the windscreen the cargo door's forehead
slants up and back at about 50 degrees and rounds over into the bulge's crown,
which runs level and slopes down over the raised tail cone. The Beluga's lobes
are keyframed curves from tip to tail. Its section is an inverted pear (the
bulge's lobe over the A300's). It has the A300-600's wingtip fences, the
enlarged fin and the endplate fins on the tailplane. The livery is white with the
tail cone and fin in Airbus blue. The blue starts behind a slanted plane (a
livery's `cut`, drawn by `cutBody`, which clips every skin triangle the plane
crosses), so its edge is one straight diagonal from the keel at x = -16 up and
back, not a staircase of whole triangles. "AIRBUS BELUGA" titles run along the bulge on
both sides, drawn with the stroke font (`strokeFont.ts`) and split into short
triangles (`splitLong`) so the flat letters follow the curved skin. It has no
passenger windows or airline selector. The MD-11 omits operator
titles and detailed logos. All finishes remain below 10,000 triangles, with finite geometry, real
bounding dimensions and no coplanar material overlaps checked in
`test/aircraft.test.ts`.
