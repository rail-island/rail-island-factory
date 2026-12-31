# North American passenger cars and urban rail

**Covers** - the Budd RDC (`proc-vehicle-budd-rdc`), the New York subway's R160 (`proc-vehicle-nyc-r160`) and the Chicago 'L' 5000-series (`proc-vehicle-cta-5000`): the car builder the metro cars share (also drawing the Pioneer Zephyr's coach and observation car), measures, variants, deviations and tests.
**Code** - `generator/usTransit.ts` (`US_TRANSIT`, `drawCar`, `CarDef`), `generator/usBuddRdc.ts`, `usBuddRdcEnd.ts`, `usBuddRdcUnder.ts` (the RDC), `generator/carbodyKit.ts`, `test/usTransit.test.ts`, `test/face-budd-rdc.test.ts`, `assets/budd-rdc/`, `assets/nyc-r160/`, `assets/cta-5000/`
**See also** - [pioneer-zephyr.md](pioneer-zephyr.md), [us-carbodies.md](us-carbodies.md), [us-freight.md](us-freight.md), [loading-gauge.md](loading-gauge.md), [doors.md](doors.md), [interiors.md](interiors.md)

## The designs

| id | title | parameters (default first) | over couplers | triangles |
|---|---|---|---|---|
| `proc-vehicle-budd-rdc` | Budd RDC | `variant`: `rdc1` (all coach), `rdc2` (a baggage section) | 25.91 m | 15,000 - 15,950 |
| `proc-vehicle-nyc-r160` | NYC Subway R160 | `unit`: `cabCar`, `trailer` | 18.35 m | 10,200 - 10,700 |
| `proc-vehicle-cta-5000` | Chicago 'L' 5000-series | fixed | 14.63 m | about 9,300 |

All on the US loading gauge ([loading-gauge.md](loading-gauge.md)): the RDC is a
diesel unit (group `unit`), the subway cars electric metro cars (`METRO_CATALOG`), the R160's
third-rail current collection not drawn (the 5000-series draws its shoes).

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
- **R160** - measured on the photographs in `assets/nyc-r160/` (SOURCES.md): the 9184 side by a
  1-D projective fit over its door edges, the F-train cab end nearly head-on (133 px/m on the
  10 ft width), the 8539 delivery for the trucks. Plain stainless sides (no fluting), the end
  corners rounded 0.12 m back in plan and the roof rolling down into each end wall (about 0.35 m
  radius); side 1.15 - 3.28 m, roof 3.65 m. Four 1.27 m double doors a side, centred 2.34 m and
  7.01 m either side of the middle, in a dark door pocket frame 0.14 m wide to 3.22 m, each leaf
  with a narrow rounded window in a rubber surround and bright rim (2.1 - 3.05 m); one 1.33 m
  window with rounded corners centred between each pair of doors (2.1 - 3.08 m), its upper light
  over a transom, the front one carrying the amber LED destination sign; a round plate under
  each window, the belt seam at 1.93 m and the rain strip under the roof. The end panels carry
  the car number on a black plate (8713, the trailer 8714) and the MTA logo, the first window's
  pier the flag (canton forward); the cab car's right side has the cab's side window in the front
  end panel instead. On the roof the fluting and an air-conditioning shroud at each end (0.42 -
  5.3 m from the end, flat top 3.70 m) with two condenser grilles; under the floor the auxiliary
  inverter, the propulsion box with its louvres, the battery box (yellow front), the braking
  resistor grids, the air reservoir and the compressor, turned end for end on the other side.
  The trucks (`r160Truck`) at 1.675 m from each body end, 2.0 m wheelbase, 28 in wheels:
  outside axle boxes under chevron springs, an H frame dropped between the axles, air springs,
  traction motors, and on each side the third-rail shoe beam with its shoe paddle and red fuse
  box. The cab end (`r160CabEnd`, cab car's front only): bare stainless with black fields either
  side of the stainless door (offset 0.08 m to the left) and over it, the black crown over the
  roof's roll; the windscreen on the right with its wiper and the grab handle under it; the
  door's rounded window and the safety chains strung across it in three vees; on each side a
  head lamp (0.75 m out) and a clear marker lamp (lit red, 1.12 m out) in bright bezels at
  1.6 m, inside the fields' rounded lower corners; the route sign's housing in the crown with a
  red F in its ring; the flag, the MTA logo and grab irons on the left field. Every other end
  (`r160InnerEnd`) has the stainless door with its window and, either side, three sagging
  safety barriers between the corner post and the door post; no diaphragm. Every end has the
  ribbed anticlimber at the floor and the boxes beside the centre coupler. The distant model
  keeps the cab end's black field over 1.3 m and its windscreen, the three windows, the roof
  shrouds, the trucks and the underfloor block.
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
  truck centres (14.5 m) and wheelbase are measured on the delivery photograph, not published
  figures; its marker lamps' colour when lit is the game's tail-lamp red.
- 5000-series: the truck centres are estimated from one photograph (33 ft 6 in); the roof's
  equipment is not drawn (none shows on the photographs, taken from platforms); the destination
  texts are fixed (HOWARD on the face, a plain lit panel on the sides).

## Checking

`pnpm exec vitest run test/usTransit.test.ts` (ids, groups, references, value titles; every
combination inside its gauge and the budget, without coplanar faces, at its length on two
supports; the distant models; the Zephyr's three sections on four supports with the two
Jacobs bogies, which the same test file checks with the other US cars; the 5000-series' plain
stainless sides, its face's sign and the two sides' own windows behind the cab; the R160's door and
window layout, its cab side window, the cab end's lamps, fields and route sign and the
inner ends' barriers); `test/face-budd-rdc.test.ts` checks the RDC's own features. The doors, cabins and rail supports are also checked by the generic suites.
