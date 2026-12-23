# Recognisable locomotives

**Covers** - what makes each redrawn Swiss and British locomotive recognisable: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/chLocos.ts`, `generator/ukLocos.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [recognisable-trains.md](recognisable-trains.md) (the other rail vehicles and the form of a section), [switzerland-trains.md](switzerland-trains.md), [uk-trains.md](uk-trains.md)

One section a model, by id, at most about 25 lines each.

## sbb-re420

`generator/sbbRe420.ts` with the cab end and side fittings in `generator/sbbBoFace.ts`, `test/face-sbb-re420.test.ts`, `assets/sbb-re420/`.
Green is 11173 as restored (round lamps, pale roof and grilles, chrome rails); red is 11267 (rectangular lamps, cab cooling unit, brown roof and running gear).

- **Face**: a softly rounded vee, each half falling back 0.27 m a metre, leaning back 7 degrees to a rolled roof edge; it is
  the paint's surface, the panes and frames are cut into it (`drawCabFace` with a `reshape`).
- **Glass**: two nearly square windscreens in broad chrome frames and a dark-framed curved pane wrapping each corner into the
  side, a painted rail under them all; wipers hang from over the outer half.
- **Front fittings**: the chrome-edged Swiss shield, the number under it, the top lamp between the screens, the lower lamps
  just over the white line. Red adds the slanting handrail and the tread on the beam at the viewer's left.
- **Beam**: the grey sill runs flush under the sides and stands out as a flat box ahead of the swept corners; the plough is
  one bent sheet, its flanks cut up in a slant toward the first axle.
- **Side**: three wide windows in thin frames; at the reader's right the cab door between long handrails with two steps let
  into the sill and a stirrup; at the left the cab window; SBB and CFF in wide metal letters, the number between them.
  Both sides read alike: the locomotive is point symmetric.
- **Roof**: ribbed grilles rolled over its edge in two pairs a side with a pale panel between, two single-arm pantographs
  with their knees toward the cabs, a conductor on posts along each side, low covers in the middle.
- **Bogies**: spoked-looking wheels, round axle box caps between two coils, one big coil in a low trough at the middle.

For the Re 6/6 `sbbBoFace.ts` takes the face's `tip` (and number, lamps, handrail) and places every cab-end part from it;
windows, letters, grilles and `sbbBogie` are placed by the caller.

Simplified or guessed: the covers and switchgear in the middle of the roof (no photograph from above), the underframe
between the bogies, one hose bundle a side, no jumper sockets, no small lettering, no interior behind the glass.

## sbb-re620

Not redrawn yet.

## sbb-ae66

Not redrawn yet.

## sbb-ce68

`generator/chCe68.ts`; photographs and figures: [SOURCES.md](../../assets/sbb-ce68/SOURCES.md) (14253, 14282, 14270).

- **Front**: a hood 2.0 m wide, its shoulders and corners rounded, on a black platform 2.7 m wide; a headlight with the
  small hooded signal lamp on top of it, two round lamps standing on the platform; louvred doors and an upright
  gangway plate (14253) or plain doors (14282); large round buffers, rail guards bent back ahead of the wheels. Over
  the hood the cab's end wall: two windows, the number between them, the roof running 0.62 m out as an arched visor.
- **Side**: a short body (5.4 m flat) with its corners cut off by a door with a narrow window; doors between long handrails
  over ladders. The right side has a middle window, the number under it and two louvres; the left is plain, its number
  high. Hoods level at 2.9 m, then falling to 2.3 m over the front third; three pairs of louvred doors, the recess with two
  motor covers.
- **Running gear**: leading wheel, then three spoked drivers; the jackshaft's gear case between the first two; the
  triangular rod from it over the first driver's slide block to the front shaft with its fan-shaped weight; coupling
  rods. The rods and weights move with the wheels ("running", [animation.md](animation.md)).
- **Roof**: two wide diamond pantographs near the ends (the rear one raised), boards beside them, the main switch between.
- **Measured** over the 16.5 m wheelbase on `photo-sbb-ce-6-8-ii.jpg` and `...-2019-10-19-03.jpg`: axles at 8.25, 6.3,
  3.28 and 1.55 m from the middle, wheels 1.35 and 0.93 m, end walls at 3.2 m, hood fronts at 8.75 m.
- **Liveries**: `brown` 14253 (SBB Historic: corner posts, dark rods); `green` 14282 (Sinsheim: red rod webs, weights and
  hubs, yellow hoops and handrails; the model's earlier 14305 is a Ce 6/8 III's number).
- **Differs or guessed**: the hoods stay in line with the body on curves, only the wheels turn under them (the real
  engine is hinged at the hoods); 2,700 kW and 65 km/h are an uprated engine's; heights known to about 0.05 m; roof wiring,
  the big air pipe of 14282 and the small lettering are left out.

## sbb-ae814

Not redrawn yet.

## rhb-ge443

Not redrawn yet.

## rhb-ge66

Not redrawn yet.

## br-class-37

Not redrawn yet.

## br-class-47

Own module (`brClass47.ts`, body `brClass47Body.ts`, gear `brClass47Under.ts`), test `test/face-br-class-47.test.ts`; liveries follow D1705 (two-tone green, headcode 2B32), 47 401 (BR blue) and 47 828 (InterCity Swallow).

- **Front**: a flat lower face (|x| 9.30, waist 2.45) standing ahead of a rounded ledge; over it two big screens (|z| 0.07 - 1.045, y 2.575 - 3.185) in a shallow vee, leaning back 0.31 m a metre under a projecting gutter at 3.24. The cab roof is a dome; the louvred air intake rides on its brow (mouth at |x| 8.60, 1.1 m wide, up to 3.785) and runs back into it.
- D1705 has the four-character headcode box (1.25 by 0.49 m) between the red lamps, its yellow panel ending at 1.67 over a dark green foot. 47 401 and 47 828 have the box plated over: two marker lights in a raised frame, the headlight under it on the driver's side, yellow down to the foot and round the corner; 47 828 adds the orange socket and warning signs.
- The cowl narrows round a recessed buffer beam and sweeps up to the sill at |x| 7.84: body green with a red beam, black with a red beam, all black by livery.
- **Sides** mirror each other: the cab stands in 0.1 m from the body over the waist; door 7.30 - 7.79 between long handrails, window 8.05 - 8.91 with a raked front edge, one porthole behind each cab, a tall door at 0.11 - 0.72 and three small vents beside it. No grille is in the wall.
- **Roof**: in its shoulder (y 3.20 - 3.62) one grille alone at the +X end, three together, then the radiator's two shutters (to 3.74) at the -X end, straps between them; two round fans over the shutters, the lifted engine hatch with the exhaust in the middle.
- **Under**: Co bogies (axles 2.21 m apart) with a plate frame arched over the boxes, coils on boat-shaped equalisers, the step box under the cab door; the white brake pipes are on one side of each bogie only (-Z at +X, +Z at -X). Two battery boxes with louvred lids between the bogies.
- **Differs or guessed**: the exhaust's place in the hatch and the fans' to 0.2 m; the emblem, crests, plates and data panels are simplified; the blue is the one shared with the Class 37, lighter than 47 401 photographs; D1705's oval works plate is drawn on both sides, one is photographed; seat and cab interiors are not drawn.

## br-class-55

Not redrawn yet.

## br-class-66

Own module (`brClass66.ts`, body `brClass66Body.ts`, gear `brClass66Under.ts`), test `test/face-br-class-66.test.ts`; liveries follow 66001 (EWS), 66501 as delivered in 1999 (Freightliner) and 66701 as repainted (GBRf).

- **Front**: the faceted roof (eaves 3.07 m, folds at 3.32 and 3.57, crown 3.89) runs on as a visor over a face set 0.1 - 0.15 m back; its lower edge is an arch from the corners up to 3.49. In its peak a hexagonal horn mesh, under it the headlight in a six-sided box, the orange line running on across the face.
- Two big windscreens (|z| 0.10 - 1.11, y 2.36 - 3.13) lean back 0.12 m over the waist, wipers hung from above; the lower face stands out from the waist at 2.32, with a handrail along it and down both corners.
- Lamp units (marker, headlight, red tail lamp from outside in) stand 0.12 m out on boxes, the number over the one on the viewer's right; a red jumper socket between them, footsteps under them. Oval buffers, hook and brake hose before a wide valance with round lower corners. The EWS yellow ends in a V, the GBRf amber straight at 1.33, the Freightliner yellow at 0.98.
- **Sides**: doors 6.95 - 7.47 at the No. 1 (+X) end and 7.68 - 8.28 at the radiator end, each rolling over into the roof under a curled gutter to 3.42, long handrails beside it, a ladder with orange treads below. Behind the +X door the **left** side has the tall filter screen (x 4.20 - 6.73); on the **right** the corrugated wall (16 grooves, y 1.85 - 3.0) runs on to the door. Two radiator screens at the -X end on both sides, a plain double panel before them.
- **EWS paint**: gold band 2.30 - 3.00 over maroon, ending in a slant from x -3.03 to -3.65; the gold of the lower half begins on a parallel slant (-1.73 at the sill, -2.28 at 2.30) and runs under the radiators to the -X door. "66001" and "EWS" keep their places on the body, so they trade order from side to side.
- **Roof**: the brown silencer drum (x 2.93 - 5.11) in its dark trough with an oval mouth right of the middle, the smaller casing behind it, two hatches, the radiator mesh over x -7.83 - -4.72.
- **Running gear**: radial Co bogies 13.26 m apart on 2.07 m axle spacing, frame high over the outer axles, bellied between, with links and dampers outside; a round-sided tank (x -2.73 - 1.73), battery boxes ahead of it, two louvred hoppers under the sill each side.
- **Simplified**: the roof is clean, not sooty; the body side's joints are lines; the EWS lion, on the cab at the viewer's right on either side, is a silhouette; the Freightliner name on the right side is placed as on the left (no photograph of that side).

## br-class-86

Not redrawn yet.
