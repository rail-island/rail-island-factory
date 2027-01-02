# North American passenger cars and urban rail

**Covers** - the Budd RDC (`proc-vehicle-budd-rdc`), the New York subway's R160 (`proc-vehicle-nyc-r160`) and the Chicago 'L' 5000-series (`proc-vehicle-cta-5000`): the car builder the metro cars share (also drawing the Pioneer Zephyr's coach and observation car), measures, variants, deviations and tests.
**Code** - `generator/usTransit.ts` (`US_TRANSIT`, `drawCar`, `CarDef`), `generator/usBuddRdc.ts`, `usBuddRdcEnd.ts`, `usBuddRdcUnder.ts` (the RDC), `generator/nycR160.ts`, `nycR160Body.ts`, `nycR160Ends.ts`, `nycR160Under.ts` (the R160), `generator/carbodyKit.ts`, `test/usTransit.test.ts`, `test/face-budd-rdc.test.ts`, `test/face-nyc-r160.test.ts`, `assets/budd-rdc/`, `assets/nyc-r160/`, `assets/cta-5000/`
**See also** - [pioneer-zephyr.md](pioneer-zephyr.md), [us-carbodies.md](us-carbodies.md), [us-freight.md](us-freight.md), [loading-gauge.md](loading-gauge.md), [doors.md](doors.md), [interiors.md](interiors.md)

## The designs

| id | title | parameters (default first) | over couplers | triangles |
|---|---|---|---|---|
| `proc-vehicle-budd-rdc` | Budd RDC | `variant`: `rdc1` (all coach), `rdc2` (a baggage section) | 25.91 m | 15,000 - 15,950 |
| `proc-vehicle-nyc-r160` | NYC Subway R160 | `unit`: `cabCar`, `trailer` | 18.35 m | 14,600 - 15,950 |
| `proc-vehicle-cta-5000` | Chicago 'L' 5000-series | fixed | 14.63 m | about 9,300 |

All on the US loading gauge ([loading-gauge.md](loading-gauge.md)): the RDC is a
diesel unit (group `unit`), the subway cars electric metro cars (`METRO_CATALOG`), both
with their third-rail shoes.

## The car builder (`drawCar`)

A `CarDef` is a carbody spec ([us-carbodies.md](us-carbodies.md), `carbodyKit.ts`) and its
fittings: side paint bands, window rows (sill, head, spans; `onSide` a row on one side only, `cornerR` rounded corners, `glass` the panes' paint: a frosted toilet window), passenger doors (spans, sill,
head, the leaf's window; `spanSides` a span on one side only, `glassCornerR` the leaf windows' rounded corners (a single centred one with `glassW` alone: a porthole), `glassSurround` a rubber surround with a bright rim round them, `glassInward` a narrow window moved off the leaf's centre toward the car's middle: a folding door's inner leaf, `leafEdgeStripe` a stripe of paint down each leaf's meeting edge, its window moved `glassShift` toward it: the MI 09's jade) - plug doors that open onto the car's generic cabin (`openable`,
`plugMove`, `sliceCabin`; doors.md, interiors.md) - stainless fluting (one band or several) broken over windows and
doors, painted `strips` over the bands (d spans between two heights, down over the skirt: a
double-deck coach's door strips), a flat cab end's windscreen panes, front mask and lamps, both ends painted
apart (`ends`: their bands up to d from each end and the end walls' paint), the
diaphragm (`diaphragmW` its half width, default 0.5), trucks at d
(the diesel toolkit's bogie geometry), knuckle or centre couplers or buffers (`bufferHeadShape` `rect`: the Talgo III tail's flat plates), lettering (`letterStroke` its strokes' width over the letter height, default 0.13: Iryo's bold wordmark) and extras.
`drawCar` takes the ends inside an articulated set (no coupler or diaphragm there) and the
trucks a Jacobs bogie replaces.

- **Budd RDC** - drawn by its own modules, not by `drawCar`: two photographed Phase I cars, `rdc1`
  as Reading 9163 with its B end in front, `rdc2` as Boston and Maine 6211 with its baggage end in
  front. The end's panels sweep back from a door recessed 0.28 m; ribs in relief under the windows
  and on the roof; the radiator housing over the middle. An RDC-1 has only its four corner doors
  (they swing in), eleven windows a side and a toilet window on the left of each end; the RDC-2 a
  baggage door a side, a blank room, a narrow window and eight windows. Measures are comments in the
  modules. Guessed: the vents and equipment on the sides no photograph shows, the RDC-2's B end.
- **Pioneer Zephyr** - its own module ([pioneer-zephyr.md](pioneer-zephyr.md)): the power
  car's nose is a hull of its own; the coach and the observation car are `CarDef`s drawn here.
- **R160** - its own modules too: `nycR160Body.ts` (section, paints, flats), `nycR160.ts` (sides, roof,
  distant model), `nycR160Ends.ts`, `nycR160Under.ts`; the cab car as 9183, the trailer as 9184, two
  neighbours on one photograph. Measured on the photographs in `assets/nyc-r160/` (SOURCES.md): the
  F-train cab end nearly head-on (441 px/m in its enlargement), 9184 and a window close-up for the side, a
  camera fitted to 24 points of 8539 for the trucks, 8962 and a J train from above for the roof. The side
  folds at the belt (1.51 m out at 1.9 m, drawn in to 1.485 m at the sill and 1.43 m at the eave); the roof
  is an arc to 3.675 m. Plain stainless; four 1.27 m double doors a side, centred 2.34 m and 7.01 m from the
  middle, set back in a plain frame of the side's own steel with round upper corners, their leaves sliding
  into the wall; a 1.25 m window halfway between each pair of doors with a rail across it. The two sides are
  one layout turned end for end: the amber destination sign and the flag stand at the reader's left on
  either. Number plate, MTA roundel and door lamp by the ends; the cab is as wide as the car, so both of the
  cab car's sides have its drop window in front, the right one the number behind the first door, the left
  one the number over the flag. On the roof an air conditioner flush with it over each end (fan, louvres,
  matting), ribs between them and the car's number in large figures. Every end rolls over 0.2 m into the side and the
  roof. The cab end (`r160CabEnd`): a white moulding, a black field each side running from under the lamps
  to the black crown, which goes back over the roll; the route sign flush in it (under 3.61 m); the clear
  windscreen in a rubber gasket with a bright edge, its wiper and handle; a headlamp and, outside and
  0.1 m higher, a clear marker lamp (red when it is the tail) sunk in bright rings on a raised pod; the
  storm door 0.11 m deep and 0.015 m right of the middle in a raised white frame, three chains in black
  sleeves across it; the flag, the roundel, grab irons, the folded corner posts. An inner end
  (`r160InnerEnd`): a grey wall with its door, a window either side and half of the three sprung barriers
  to the next car; no diaphragm. Both have the ribbed anticlimber, the coupler, steps and cables. The
  trucks stand 1.95 m from each body end: 7 ft wheelbase, 34 in wheels, air springs, the third-rail beam
  with its red fuses and shoe. The distant model keeps the folded side, the black field, the windscreen,
  the windows, the trucks and the underfloor block.
- **5000-series** - a married-pair car measured on the photographs in `assets/cta-5000/` (SOURCES.md:
  the face at 211 px/m, the sides by projective fits over the doors and the car's ends). Bare stainless,
  no stripes: fluted panels under the windows (1.08 - 1.88 m, plain beside the doors and at the ends), a
  ribbed roof, a gutter at the eave. The cab (+X) end is the fibreglass bonnet, painted lighter, a little
  narrower than the body (`ctaCabEnd`: its corners swept 0.2 m back, its top rolling into the roof):
  two big rounded windscreens (the operator's wider) with a slot and bar under each and a parked wiper,
  the end door with its window in a raised frame, grab posts and the safety chains, the LED destination
  sign over it, four marker lamps a side in the roof line (white, blue, amber, red outward), head and
  tail lamps, the number on the door, the anticlimber, the crew's stirrup steps under the corners. The other end is the plain end the car couples
  to its mate with: the end door with a tall window, grab posts, chains and curved grab handles by the
  corners. The two sides differ: behind the cab window (a tall framed window with its sash) the left
  side has a wide framed window, the right side a narrow dark one and a slot; each side then has two
  double doors 3.15 m either side of the middle (leaf windows with rounded corners), three framed
  windows between them (transom bars, the side sign in the middle one's upper light) and a framed and
  a narrow dark window at the plain end. The CTA roundel under the cab window, the number (5636) and
  the amber door lamps by the doors at the forward side on the left, the rear side on the right. The
  trucks (`ctaTruck`, 33 ft 6 in centres, 7 ft wheelbase, 28 in wheels): an outside frame over
  chevron springs, the traction motors, disc brakes, and on each side the shoe beam with its
  third-rail collector shoe beyond the outer axle; under the floor the propulsion and auxiliary
  inverters, the braking resistor's grille box, batteries, compressor and air reservoirs. The distant
  model is a flat-ended box with one glass band.

## Deviations

- The cars' interiors beyond the generic cabin are not drawn. The R160's
  truck centres (13.95 m) are measured on the delivery photograph, not a published figure; guessed on
  it: the right side's underfloor (the left one turned end for end), the inner end's second window.
- 5000-series: the truck centres are estimated from one photograph (33 ft 6 in); the roof's
  equipment is not drawn (none shows on the photographs, taken from platforms); the destination
  texts are fixed (HOWARD on the face, a plain lit panel on the sides).

## Checking

`pnpm exec vitest run test/usTransit.test.ts` (ids, groups, references, value titles; every
combination inside its gauge and the budget, without coplanar faces, at its length on two
supports; the distant models; the Zephyr's three sections on four supports with the two
Jacobs bogies, which the same test file checks with the other US cars; the 5000-series' plain
stainless sides, its face's sign and the two sides' own windows behind the cab; the R160's door and
window layout, its cab's side windows, the cab end's lamps, fields and route sign and the
inner ends' barriers); `test/face-budd-rdc.test.ts` and `test/face-nyc-r160.test.ts` check those two cars' own features. The doors, cabins and rail supports are also checked by the generic suites.
