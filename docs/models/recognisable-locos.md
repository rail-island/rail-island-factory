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

`generator/sbbRe620.ts` on the cab end and side fittings of `generator/sbbBoFace.ts`, `test/face-sbb-re620.test.ts`, `assets/sbb-re620/`.
Green is 11646 "Bussigny" (round lamps, dark corner frames); red is 11611 "Rueti ZH" (wide rectangular lamps, a painted rim round the
top one, chrome corner frames). Both are series units, not the two prototypes with a divided body.

- **Face**: the Re 4/4 II's to the centimetre (the photographs fit with 1 to 1.6 px), with the slanting handrail and the tread on both
  units. Its own mark is below: buffers with **wide rectangular plates** (0.64 by 0.36 m).
- **Side**: **four windows** 1.39 m wide in two pairs, lower than the Re 4/4 II's (y 2.35 - 3.08); between the inner two the
  **town's arms with its name in an arc**, under them the number and the class plate; SBB and CFF in letters 0.80 m apart.
  Behind the cab window the cooling unit's plain cover with its yellow label; at each corner a folded mirror and two rungs.
- **Sill**: deep under the cabs, cut up 0.12 m between them (sloping from 6.5 to 7.1 m off the middle); round covers of the jacking
  points across the white line, a hanging link over each gap between two bogies, an air tank below it.
- **Roof**: **five ribbed grilles** a side with narrow roof strips between; along the middle five hoods of different lengths (the two
  long ones with dark fans on top), tall switch insulators in the gap before the front hood, a line on posts along each side;
  two single-arm pantographs with their knees toward the cabs; a ventilator pot and a pipe over each cab.
- **Running gear**: **three equal two-axle bogies**, pivots 5.70 m apart, 2.90 m wheelbase. The body rests by a bracket on each
  bogie's middle coil, in an open frame with a damper beside it; the middle bogie's bracket is wider. Its side play hardly shows.

The lower lamps shine white or red through one lens, so the lens has a pale core with the `tail` role ([lamps.md](lamps.md)); so has the
green Re 4/4 II.

Simplified or guessed: the far side of the roof and body is drawn like the photographed one (all side views but one show the same
side); the main switch is two pairs of insulators; the cock of Bussigny and the R of Rueti are plain shapes; the raised pantograph is
the rear one by the catalog's rule (the photographs show either); no small lettering, cables or sand pipes.

## sbb-ae66

`generator/sbbAe66.ts`, `test/face-sbb-ae66.test.ts`, `assets/sbb-ae66/`. Lettering and window helpers come from
`generator/sbbBoFace.ts`, the face does not. `green` is the cantonal engine 11411 "Zug", `red` is 11470 (Brugg) of the plain series.

- **Face**: its own, wide and round: a soft vee (0.27 m per metre) with 0.33 m corners under a low domed roof, two windscreens and
  a **slim curved pane in each corner** (0.22 m wide) under a small brow; lamps in round drums, the third high between the
  windscreens with a white signal lamp and the number plate below it. A riveted hatch at the viewer's right, a slanting handrail at
  the left, a belt rail in three lengths, a thin tread at the foot with the shunter's board at the left.
- **Chrome** (green only): a winged shield, the **band** round the face and along both sides, and **two shorter wings** under it on
  the face. The red unit has the bare shield with a metal rim, wipers from below instead of above, a white line over a grey-brown sill.
- **Side**: louvre and window in turn, **four of each, mirrored about the arms** (Zug: a blue bar on silver, the name in an arc
  above); the red unit's arms are off and only their holes are left. SBB and FFS, the number and the plates in the middle, the door
  with two tall handrails and steps at the right end.
- **Running gear**: two **three-axle bogies**, pivots 8.70 m apart, 2 x 2.15 m wheelbase, spoked wheels 1.26 m; round bolted cases on
  the outer axles, in the middle a long leaf spring in a cast box with three holes. The deep apron folds back below the corners and
  is cut up in an arc for the first axle.
- **Roof**: two double-armed lozenge pantographs on ribbed insulators lying across the roof, two arched resistor hoods over open
  grids, the main switch between them, a copper line on posts, a raised kerb along each edge.

The lower lamps use the pale `lampTail` lens of the Re 6/6. Simplified or guessed: the brake resistors' and switch's small parts, the
brake gear between the wheels, the far roof side; the apron follows the photographs where the type sketch shows its foot 0.2 m further forward.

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

`generator/sbbAe814.ts`, `test/face-sbb-ae814.test.ts`, `assets/sbb-ae814/`. No. 11852 "Landilok" of 1939, the streamlined one of the
three Ae 8/14, **as it stands in the Swiss Museum of Transport**: green, pale roof, rectangular buffer plates, round lamps. The other
two (11801, 11851) have box cabs and are not this model.

- **Halves**: two bodies back to back, hinged at the middle over a dark recessed gangway (the model bends there, up to 14 deg in all);
  34.01 m over buffers. Each body is 2.98 m wide and narrows to 2.86 m at the joint; five raised bands run up its sides and over the roof.
- **Face**: bowed and **leaning back** 0.62 m from chin to gutter, rounded at the foot; a narrow screen (0.42 m) between two wide
  ones (0.72 m); two hinged doors below with a drum headlamp in each, plate digits between them. **On the brow a housing with the
  white lamp over the red one**; the roof behind it is a blunt dome. A brass whistle at the viewer's left.
- **Buffers**: rectangular plates (0.60 by 0.33 m) on casings in **square green boxes** with treads on top.
- **Side**: slanted cab window, door with three arched steps let into the skirt, then louvre, window, louvre, window, a plain panel with
  the number between two makers' plates, and the same four openings mirrored about the middle axle.
- **Running gear**: **seven axles a half**, 1.35 m drivers and 0.95 m carriers, spoked, in the open: the skirt is deep under the cab
  only and sweeps up over the first driver. Two long rounded oil coolers hang under each side.
- **Roof**: a pantograph with a pale spindle-shaped drive cover near the joint of each half, tall green insulators outside them; the
  isolators and the main switch's round tank on the front half only.

The type sheet gives the dimensions; three places follow the photographs instead: the roof's brow and shoulders are fuller, the headlamps
stand 0.1 m further out, and a long bar the sheet draws on the cab roof is on no photograph.

Simplified or guessed: the axles turn in three groups a half (the prototype's middle driven axles sit in the main frame with side play);
the rear pantograph is raised by the catalog's rule; the underframe between the wheels, the hoses at the joint and the small lettering
are plain shapes. The game weight stays 240 t (published: 236 t).

## rhb-ge443

`generator/rhbGe443.ts`; photographs, the maker's cut-out sheet and figures: [SOURCES.md](../../assets/rhb-ge443/SOURCES.md). Drawn as 647 "Gruesch" in 2020-21, plain red.

- **Front**: a folded wedge. A flat upright lower face 1.7 m wide with corners swept back to the side, whose upper edge
  climbs to the fold along the body; a sloping apron; one raked plane for windscreen and brow. The one-piece windscreen
  wraps round the soft corner folds in a black rubber. On the brow the lamp panel (left of it a white pane) and 647 at the right.
- **On the face**: two twin-armed wipers, the red rail under the screen, two red jumper sockets, the jumper cable hanging in a
  loop at the left, the arms of Graubuenden (black and white, blue and gold quarters, the ibex), two pairs of air hoses.
- **Below**: dark lamp boxes at the corners, the white lamp outside the red one, a step under each; one centre buffer with a
  jaw at the right, the screw coupling beside it, no side buffers; a plough low in the middle with higher swept wings.
- **Side**: a cab door at the reader's left only, with a tall tapered window, long handrails and steps let into the skirt; the
  right cab window has a top light. RhB arrow emblem, "Raetische Bahn" (with its umlaut) 0.56 m high, "Ferrovia retica" and
  "Viafier retica"; arms and name of Gruesch by the door; "Ge 4/4 647" on the dark skirt. The other side is the same turned by 180 degrees.
- **Roof**: silver, a sunk flat middle between two slopes, eight brown mesh grilles a slope, sloped ends over the cabs; two
  single-arm pantographs with their knees inwards (the rear one raised), the busbar and the breaker between.
- **Running gear**: Bo'Bo', pivots at 4.53 m, wheelbase 2.40 m, wheels 1.07 m; the battery box is on the right side only.
- **Measured** by solving the cameras of six photographs over the sheet's panels (about 2 px): half width 1.40 m at the fold,
  1.32 m at the eave, side ends 7.18 m, front 7.74 m, eave 3.08 m, roof ridge 3.64 m, 16.0 m over couplers.
- **Gauge**: real body width on the game's standard-gauge wheelsets, like the other metre-gauge stock.
- **Differs or guessed**: the bogie frames (mostly hidden in every photograph), the roof apparatus's exact places (about 0.2 m),
  the coupling's depth and hoses are simplified; the raised collector is at the game's wire height, higher than the RhB's.

## rhb-ge66

`generator/chGe66.ts`; photographs and figures: [SOURCES.md](../../assets/rhb-ge66/SOURCES.md) (402, 407, 411, 412, 414, 415).

- **Front**: a hood 1.85 m wide with one hinged door and the number on it, a headlight on its brow, the pipe round its
  shoulders; two round lamps with lifting loops on the walkway; one centre buffer between two screw couplings, a deep
  curved snow plough. Over the hood the cab's end wall: two windows, a small red lamp between, a 1.3 m flat-arched visor.
- **Side**: the machine room (4 m) stands proud of the cabs, with light sloped upper panels, two frosted windows, six
  meshed grilles in two columns, the Rh.B. and number plates. The cab ends taper from 2.6 to 1.95 m: the left one has
  its door on the taper, the right one a window there and the door behind it. Yellow handrails, ladders below the doors.
- **Hoods**: a round motor cover over each jackshaft; louvres on the hood's left side, two meshed grilles and a two-leaf
  hatch on its right. Either side of the engine is the other turned by 180 degrees.
- **Running gear**: C'C', no carrying axles; outside frames and cranks, the jackshaft in a round gear case between the
  first two axles, the slanted rod to the innermost axle, coupling rods ("running", [animation.md](animation.md)). Hood,
  walkway, plough and buffer belong to the engine unit and turn with it on curves, as on the real engine.
- **Roof**: two diamond pantographs at the ends (the rear one raised), the busbar on ribbed insulators between.
- **Measured** by solving the cameras of five photographs together over the works sheet's axles: axles at 5.175, 3.18 and
  1.90 m from the middle, wheels 1.07 m, jackshaft 4.16 m, end walls 3.34 m, hood fronts 5.98 m, over buffers 13.3 m.
- **Gauge**: real body width on the game's standard-gauge wheelsets, like the other metre-gauge stock.
- **Liveries**: `brown` 414 as in 2008. `green` 415 is **not documented**: every photograph found, 415's included, shows
  brown (412 is said to have been blue from 2005/06 to 2008); it stays because saved maps store it.
- **Differs or guessed**: the roof's slope and visor plan (about 0.05 m), the brake rigging, hoses and small lettering are
  simplified or left out; the earlier single grilles (411) are not drawn.

## br-class-37

Drawn by `brClass37.ts` (paint, LOD), `brClass37Body.ts`, `brClass37Nose.ts` and `brClass37Under.ts`,
measured on ten photographs (`assets/br-class-37/SOURCES.md`). Each livery is one photographed locomotive
with the nose of its time (`NoseForm`):

- **Nose.** 1.8 m long: a nearly flat face with soft corners, arched on top, its crown rising to the
  windscreen; two louvred panels on each flank, a jumper socket in each corner.
- **`green`, D6712.** Split headcode boxes standing at the nose's corners (3 and 45), the gangway doors
  between them, round ventilators, the small yellow panel, a cowl round the buffer beam, red buffer
  shanks, grey roof (the pale nose top in the photograph is sky glare on green paint), the 1956 roundel.
- **`brBlue`, 37 263.** One centre panel with two marker lamps and no doors, a full yellow end, horns on
  the cab roof, a yellow snowplough, the double arrow.
- **`railfreight`, 37 019.** The boxes taken off: the doors and two round lamps on a flush yellow end,
  charcoal round the cab, two greys, the Railfreight Distribution emblem beside the radiator, tall louvres
  on the radiator end's nose.
- **Cab.** Three panes raked under a round brow and swept back, in a broad surround; a quarter light and
  a drop window; the door in a deep dark recess with a pale step.
- **Sides.** The radiator window with its leaning brace behind the -X cab, a pair of louvres with a third
  below, a tall one beside the +X door, the row of louvres in the cantrail (six right, five left).
- **Roof and running gear.** The radiator fan in its hatch, ribbed hatches; Co bogies with coils on a low
  equaliser beam, two tank groups with a gap.

`test/face-br-class-37.test.ts` checks these.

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

Drawn by `brClass55.ts` (paint, LOD), `brClass55Body.ts`, `brClass55Nose.ts` and `brClass55Under.ts`, measured
on eleven photographs (`assets/br-class-55/SOURCES.md`). Each livery is one photographed locomotive.

- **Nose.** Big and bulky: 1.7 m long, as wide as the body, its crown only 0.65 m under the roof; the plan
  one broad bow into the flanks, the top edge rolled over. The skirt hangs down round the buffers in round
  casings and is cut away between them. A wide box stands on the face, with a lamp and a slot below it.
- **Cab.** High, with **two** large curved windscreens and one pillar under an arched brow, swept back to a
  point low on the side; horns on the nose's shoulders.
- **Point symmetry.** Both sides read the same: the nose at the reader's left has the tall two-panel louvre,
  the one at the right is plain (`brBlue`: a hatch).
- **Sides.** The door behind each cab with rails, a steel sill and a foothole; three windows, a louvre over
  the nameplate, three windows; two long grilles of seven bays rolled into the roof, a plain panel between.
- **Roof.** Two engine rooms, each with two round radiator fans under mesh, between bulkhead bands.
- **`twoToneGreen`, D9009 Alycidon.** Headcode 2A16 in its silver frame, small yellow panel, lime band, cream
  cab with a quarter light, red buffer shanks, crest and number under each cab, grey crown. The nose top is
  green (pale in photographs: sky glare).
- **`brBlue`, 55 019 Royal Highland Fusilier.** The box plated over with two marker lamps, yellow end round the
  corners, double arrows, the number once a side, a two-line nameplate, oval buffers.
- **Running gear.** Co bogies 13.72 m apart, paired coils, brake cylinders over the frame; two tanks a side.

`test/face-br-class-55.test.ts` checks these.

## br-class-66

Own module (`brClass66.ts`, body `brClass66Body.ts`, gear `brClass66Under.ts`), test `test/face-br-class-66.test.ts`; liveries follow 66001 (EWS), 66501 as delivered in 1999 (Freightliner) and 66701 as repainted (GBRf).

- **Front**: the faceted roof (eaves 3.07 m, folds at 3.32 and 3.57, crown 3.89) runs on as a visor over a face set 0.1 - 0.15 m back; its lower edge is an arch from the corners up to 3.49. In its peak a hexagonal horn mesh, under it the headlight in a six-sided box, the orange line running on across the face.
- Two big windscreens (|z| 0.10 - 1.11, y 2.36 - 3.13) lean back 0.12 m over the waist, wipers hung from above; the lower face stands out from the waist at 2.32, with a handrail along it and down both corners.
- Lamp units (marker, headlight, red tail lamp from outside in) stand 0.12 m out on boxes, the number over the one on the viewer's right; a red jumper socket between them, footsteps under them. Oval buffers, hook and brake hose before a wide valance with round lower corners. The EWS yellow ends in a V, the GBRf amber straight at 1.33, the Freightliner yellow at 0.98.
- **Sides**: doors 6.95 - 7.47 at the No. 1 (+X) end and 7.68 - 8.28 at the radiator end, each rolling over into the roof under a curled gutter to 3.42, long handrails beside it, a ladder with orange treads below. Behind the +X door the **left** side has the tall filter screen (x 4.20 - 6.73); on the **right** the corrugated wall (16 grooves, y 1.85 - 3.0) runs on to the door. Two radiator screens at the -X end on both sides, a plain double panel before them.
- **EWS paint**: gold band 2.30 - 3.00 over maroon, ending in a slant from x -3.03 to -3.65; the gold of the lower half begins on a parallel slant (-1.73 at the sill, -2.28 at 2.30) and runs under the radiators to the -X door. "66001" and "EWS" keep their places on the body, so they trade order from side to side.
- **Roof**: the brown silencer drum (x 2.93 - 5.11) in its dark trough with an oval mouth right of the middle, the smaller casing behind it, two hatches, the radiator mesh over x -7.83 - -4.72.
- **Running gear**: radial Co bogies 13.26 m apart on 2.07 m axle spacing, frame high over the outer axles, bellied between, with links and dampers outside; a round-sided tank (x -2.73 - 1.73), battery boxes ahead of it, two louvred hoppers under the sill each side.
- **Simplified**: the roof is clean, not sooty; the body side's joints are lines; the EWS lion, on the cab at the viewer's right on either side, is a silhouette; the Freightliner logotype (its second i dotted in red, its t joined to the l) keeps a red shadow the photographs hardly show; the name on the right side is placed as on the left (no photograph of that side).

## br-class-86

Own module (`brClass86.ts`, body `brClass86Body.ts`, roof `brClass86Roof.ts`, gear `brClass86Under.ts`), test `test/face-br-class-86.test.ts`; both liveries are 86/2s: 86 261 "Driver John Axon G.C." (BR blue, 1987) and 86228 "Vulcan Heritage" (InterCity, 2002). +X is the end away from the pantograph.

- **Front**: a flat upright lower face (|x| 8.46) with a level top edge at 2.45; over it three screens (the middle 0.49 m wide, the outer |z| 0.39 - 1.02, y 2.53 - 3.155) leaning back 0.24 m a metre under a thin projecting gutter at 3.25.
- The headcode box is plated over: two marker lights in a framed panel, a full-width handrail above it, red tail lamps low at the corners, orange cable plates with a cable down to a socket. 86 261 has orange sockets and no headlight; 86228 has striped sockets, a headlight box in the middle and warning signs.
- **Cab roof**: a dome (crown 3.80) higher than the body, a louvre in its slope over the middle screen; it ends at |x| 6.07 in an open arch over the roof well.
- **Sides**: two cab windows, the front one with a raked edge, then the door between two long handrails; the upper cab stands in 0.1 m. The **-Z side** has nine grilles (a pair, five, a pair), the **+Z side** two pairs and two plain windows between them, all at y 2.5 - 3.02.
- The number is at the reader's left cab; on blue the double arrow is at the right one. Blue: yellow face and round the cab windows, plate in the middle. InterCity: yellow on the lower face only, red band 1.78 - 1.99 between white, orange cantrail line, plate at the pantograph's end.
- **Roof**: an open well (floor 3.22) between the shoulders. One single-arm pantograph over the -X end, hinge at -4.0, knee to the middle: one thick lower tube, a braced upper frame, a head with long horns. 86 261 has a long flat-lidded box and the breaker on brown insulators; 86228 the red cable along a row of insulators and an air reservoir behind the +X cab.
- **Under**: Bo bogies (axles at 3.35 and 6.63) with three tall flexicoil springs side by side on a tray, a deep lower bar, brake cylinders beyond the axles, the step frame under the cab door; a dark skirt slants up behind the buffers. Between them an open frame with the compressor on the -Z side, the battery box and two blowers on the +Z side.
- **Differs or guessed**: the pantograph is drawn raised, no photograph shows it above the knee's low position, so the arms' lengths are measured near the folded pose; the roof gear's places are good to 0.2 m; the +Z side of 86 261 follows 86258 and the -Z side of 86228 follows 86213; cable runs and pipes are simplified; the blue is the one shared with the Classes 37 and 47.
