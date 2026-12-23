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

Not redrawn yet.

## br-class-55

Not redrawn yet.

## br-class-66

Not redrawn yet.

## br-class-86

Not redrawn yet.
