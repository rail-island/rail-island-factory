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
