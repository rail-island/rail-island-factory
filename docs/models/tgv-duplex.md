# TGV Duplex

**Covers** - SNCF's double-deck high-speed train (`veh-tgv-duplex`): its references, dimensions, the `unit` parameter (the power car, the end trailer, the intermediate trailer, the bar car and the full train with its `cars`), the four liveries, the power car's nose (one painted surface) and pantographs, how the bodies are lofted (the shared slice body), the trailers' Jacobs bogies in the train, the deviations and the tests.
**Code** - `generator/tgvDuplex.ts`, `generator/tgvDuplexFace.ts` (the nose), `generator/seriesCab.ts` and `generator/cabNose.ts` (its surface), `generator/sliceBody.ts`, `generator/sliceLoft.ts`, `generator/unitParts.ts` (`unitBogie`, with `sections` for a Jacobs bogie), `generator/emuParts.ts` (`pantograph`, `centreCoupler`), `generator/tramKit.ts` (`articulate`), `test/tgvDuplex.test.ts`, `test/face-tgv-duplex.test.ts`, `assets/tgv-duplex/`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features and their measurements), [foreign-units.md](foreign-units.md) (the single-deck TGV), [shinkansen-0.md](shinkansen-0.md), [vehicles.md](vehicles.md), [parameters.md](parameters.md), [vehicle-rig.md](vehicle-rig.md), [lod.md](lod.md), [the source notes](../../assets/tgv-duplex/SOURCES.md)

## The design

| id | title | parameter | values (default first) | triangles |
|---|---|---|---|---|
| `veh-tgv-duplex` | TGV Duplex | `unit` | `powerCar`, `endTrailer`, `trailer`, `bar`, `train` | about 15,200 to 15,800 a power car, 5,400 to 6,900 a trailer |
| | | `cars` (with `train` only) | `4` (default), `5` .. `8` | about 43,000 (4) to 63,000 (8) |
| | | `livery` | `carmillon`, `original`, `inoui`, `ouigo` | |

- `powerCar` - the power car (the default, the train's locomotive): the nose with
  its hatch, lamp glasses and windscreen, the cab door, the machine room's dark
  side panel, eight louvres along each shoulder, two pantographs - the rear one
  raised, the front one folded. The nose is at +X; the rear end has a centre coupler.
- `endTrailer` - the end trailer (R1 and R8): coupled to a power car at +X on its
  own bogie, seven upper-deck and five lower-deck windows, the door 3.9 m ahead of
  the far joint; its roof runs down to the power car's height at the coupler.
- `trailer` - an intermediate double-deck trailer (second class when alone): five
  windows on each deck, the vestibule's and stairs' small windows, the door 3.6 m
  ahead of the far joint, the air intakes at the other end.
- `bar` - the bar car R4: five wide and three small upper windows, three dark panes
  below, no passenger doors (as photographed) and so no cabin to look into.
- `train` - the whole train of `cars` vehicles (below).

A lone trailer stands on two bogies of its own 2.0 m in from its coupling planes,
with couplers and gangway frames at both ends, so it can be placed by itself; in
the train its joints sit on Jacobs bogies instead.

## Liveries

The nose's paint is layers of its surface (`NosePaint`): the swoosh, or the canopy
with its edge, and the disc. Behind it the power car has bands between fixed edges
(`power`), the trailers seven bands (`edges`, `trailer`):

- `carmillon` - silver over blue, the blue rising from the beak under a white line
  to the cab door, the dark machine-room panel, the red SNCF tile, the set number
  249; the trailers with a white line on either side of the blue, a white TGV on the
  end trailer, the door in a leaning field of the class colour: red in first class,
  green in second.
- `original` - the same silver and blue as delivered from 1996, before the red tile:
  plain white SNCF lettering and set 201 (both guessed, see the source notes).
- `inoui` - 2017, set 286: white, the dark canopy from the hatch over the windscreen
  to the cab's rear seam with its purple to carmine edge, TGV inOui on the flank; the
  rear third anthracite with a carmine line. Trailers anthracite below, light grey
  above a carmine line, carmine doors.
- `ouigo` - set 761: sky blue all over, the same canopy without an edge, the red disc
  with the white OUiGO round the cab side window, a pale ellipse behind it; trailers
  without a line, red doors in a white frame.

## Dimensions

| quantity | power car | end trailer | trailer |
|---|---|---|---|
| length | 22.15 m nose to coupling plane | 21.845 m coupling plane to joint | 18.70 m joint to joint |
| gaps | 0.70 m at the coupler | 0.30 m at a joint | 0.30 m |
| bogies | two, 14 m apart (4.75 m and 18.75 m behind the nose) | its own 3.4 m behind the coupling plane, a Jacobs bogie at the joint | Jacobs bogies at both joints |
| wheelbase, wheels | 3.0 m, 920 mm | 3.0 m, 920 mm | 3.0 m, 920 mm |
| width, height | 2.814 m, 4.10 m | 2.896 m, 4.32 m | 2.896 m, 4.32 m |

A ten-car train is 2 x 22.15 + 2 x 21.845 + 6 x 18.70 = 200.19 m, the published
length. The design offers four to eight vehicles (the skill's limit for full
trains), four by default; the prototype's ten-car formation stays the reference
of `duplexTrain` and its tests, and the retired 9- to 12-car values resolve to
the eight-car train.

## Construction

The first 6.25 m of the power car are one painted surface (`tgvDuplexFace.ts`, on
`drawCabFace`): the centre line `NOSE_PROFILE` (the hatch from 0.58 to 1.57 m, upright
in its middle, rounded over at the top and tucked in at the chin), a corner that is
broad and round in plan at the beak and tightens round the flat windscreen, the flanks
drawn in under the hatch (`NOSE_TUCK`), the plough 0.24 .. 0.6 m behind it, and the livery as layers,
so that windscreen, lamp glasses, grille, side window and paint lie flush in it. The
flank ends 2.5 m back at the leading bogie and runs on over it at 1.0 m; a plate and a
wall close it from inside. Seams, lenses, slats, the wiper and the lettering are thin
triangles laid on the drawn facets (`lay`), with a back so that none shows through at
the outline. One face object a livery is kept at module level, so its layers are
worked out once.

Behind the nose the power car is a shared slice body (`sliceBody.ts`) with a full,
flat-topped roof (`arcPower` 2.8). The pantographs are the shared single-arm
pantograph (`emuParts.ts`), 16.3 and 20.1 m behind the tip, the rear one raised.

A trailer's bottom is 0.3 m over the rail between its bogies (the lower deck) and
1.0 m over each bogie, with short ramps; the skirt leans in below the white line. Its
sides carry the door, two rows of round-cornered windows and the class numeral.

## The full train

`duplexTrain(n)` lays out a power car at each end, an end trailer behind each,
`n - 4` intermediate trailers between them, the fourth trailer the bar car when
there are six trailers or more; the trailers behind the bar car (in a
shorter train, behind its middle) and the rear power car are drawn facing +X about
their centres, then turned, so every door stands toward the train's middle. The
trailers ahead are first class, those behind second. Each vehicle is a section
(`articulate`) hinged at the coupling or joint plane ahead of it. The power cars
ride on their own two bogies, the end trailers on their own bogie by the power
car; under every joint between two trailers is one Jacobs bogie (`unitBogie`
with `sections: [k, k + 1]`), carrying the two cars on either side, so an eight-car
train has 4 + 2 + 5 supports. Bellows skin every gap.

## Distant model

`tgvDuplexLod` builds `UnitBody`s for `fitUnit`: the power car's beak, bonnet and
windscreen as the end's centre line and setback, its livery as bands with the
cab painted without the panel, and its bogies (no pantograph); a trailer's two
window rows and its own bogies; in the train every inner end hidden under the
bellows and the Jacobs bogies as optional parts. 100 triangles a vehicle, 500 at
most (`lodTriangles: 500`).

## Game properties

Power car 68 t, 4,400 kW; 320 km/h. Trailers 33 t (end), 30.5 t (bar) and 29.5 t
by estimate, no power; the ten-car prototype 380 t; the default four-car train 202 t, the
eight-car train 321 t, each 8,800 kW. The liveries do not
change the figures.

## Deviations

- The power car's roof well carries the breaker and one lead only; the louvres are
  flat panels with their dividers. Its rear wall is not on any photograph.
- The SNCF tile is a flat red without its gradient; the lettering is stroke lettering.
- The trailers' bogies are the shared two-axle bogie with air springs; the
  bar car has no interior.
- The single-deck TGV's design (`veh-tgv`) is separate and keeps its vlakosimdb
  reconstruction.

## Checking

`test/face-tgv-duplex.test.ts` holds the features the type is known by.
`pnpm exec vitest run test/tgvDuplex.test.ts` (ids and parameters, the four- and
eight-car figures, the retired lengths, the 200.19 m ten-car formation, every car in every livery: the triangle cap, the
envelope, its length, no coplanar faces; one raised and one folded pantograph;
the bogies; both decks' windows; the trains' sections, hinges and Jacobs
bogies; deterministic bytes, the distant models). Views: `pnpm exec tsx generator/orthoViews.ts proc-vehicle-tgv-duplex <dir> unit=<value> [cars=<n>] [livery=<value>]`.
