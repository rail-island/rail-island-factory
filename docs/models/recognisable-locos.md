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

Not redrawn yet.

## sbb-ce68

Not redrawn yet.

## sbb-ae814

Not redrawn yet.

## rhb-ge443

Not redrawn yet.

## rhb-ge66

Not redrawn yet.

## br-class-37

Not redrawn yet.

## br-class-47

Not redrawn yet.

## br-class-55

Not redrawn yet.

## br-class-66

Not redrawn yet.

## br-class-86

Not redrawn yet.
