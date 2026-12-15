# Metrans Sggmrss 90'

**Covers** - the Metrans Sggmrss 90' articulated container wagon (`proc-vehicle-metrans-sggmrss`): what it is built on, its two sections and three bogies, the frame, spigots, brake gear and markings, the container loads, the published figures and the photo measurements, the distant model, the tests and what still differs.
**Code** - `generator/metransSggmrss.ts` (`METRANS_SGGMRSS`, `metransSggmrss`, `metransSggmrssLod`, `SGGMRSS`, `SGGMRSS_NUMBER`, `uicCheckDigit`), `generator/czModern.ts`, `test/metransSggmrss.test.ts`, `assets/metrans-sggmrss/`
**See also** - [freight-wagons.md](freight-wagons.md) (the Sqns, the other container wagon), [loads.md](loads.md), [vehicle-rig.md](vehicle-rig.md), [us-freight.md](us-freight.md) (the well car)

## The wagon

The Sggmrss 90' is Tatravagonka Poprad's articulated twin container flat wagon: two units
of 45 ft loading length on three Y25 bogies, the middle one a Jacobs bogie under the
articulation. Metrans, the Czech-based HHLA intermodal operator, runs large numbers of
them between the North Sea ports and its inland terminals. The model is a draft (not in
`catalogModels.json`), a wagon (`WAGON_CATALOG`) in the Czech registry `CZ_MODERN`, with no
parameters.

| figure | value | used as |
|---|---|---|
| length over buffers | 29.59 m | buffer heads at x = +-14.795 |
| bogie pivots | 12.025 m per unit | bogies at x = -12.025, 0, +12.025 |
| bogies | Y25Ls(s)e-K, 1.8 m wheelbase, 920 mm wheels | drawn in the module (`y25`) |
| loading plane | 1.155 m | spigot pads' top 1.14 m, the boxes' floor 1.16 m |
| loading length | 2 x 13.82 m | each unit 0.355..14.175 m from the articulation, the spigots symmetric about 7.265 m |
| tare / payload | 29.5 t / 105.5 t | `game.weight`, `capacityTable` (railCars.ts), OpenTTD 105 GOOD |
| speed | 120 km/h empty | `game.maxspeed` |

Sources: Tatravagonka's type sheet, the VTG and Duro Dakovic sheets of the same type (the
list in `assets/metrans-sggmrss/SOURCES.md`).

## Sections, bogies and the joint

The model frame puts x = 0 at the articulation. Section 0 is the front unit (+x), section 1
the rear unit drawn by the same code turned end for end (x and z mirrored, so its markings
are on the opposite side as on the real wagon). `articulate` (tramKit.ts) hinges section 1
at (0, 0.78, 0), the centre bowl. The Jacobs bogie is drawn with `m.bogie(fn, { sections:
[0, 1] })`; the outer bogies belong to their unit. The joint the rig requires between two
sections is the articulation's cover: a low box 0.6 m wide at 0.92..1.06 m spanning the
0.24 m gap between the units' end beams, bending up to 12 degrees.

## Frame and fittings

Per unit, from the articulation out (distance d):

- **Side beams** - an I-section: the web (1.20..1.24 m from the centre line), the top flange
  (1.04..1.31 m, top at 1.10 m) and a bottom flange following the lower edge: 0.90 m over
  the Jacobs bogie to d = 1.8, the fishbelly down to 0.36 m from 3.4 to 9.5, back up to
  0.90 m at 10.6 and to the headstock. Vertical stiffeners on the web at the cross members.
- **Cross members** at the spigot stations and at 4.88 and 9.44 (raised to 0.96 m where a
  wheel turns under them), the end beam and the chequer-plate walkway at the articulation,
  the bolster over the outer bogie, the centre sill from 10.6 to the headstock.
- **Spigots** - stations for 45 ft (d 0.41, 14.12), 40 ft (1.17, 13.36, fixed, frame
  colour), 30 ft (2.71, 11.83) and the 20 ft pair's middle (7.27, double); the folding ones
  yellow, with their housings hanging over the side beam's outer face as on Metrans' wagons;
  a locating cone on each pad.
- **Headstock** - standard buffers (heads 0.62 m out, centres 1.04 m), the screw coupling,
  brake hoses and end cocks, UIC shunter's steps under both buffers with the handle on the
  headstock's face, the tail-lamp brackets.
- **Brake gear** - the auxiliary reservoir, brake cylinder, distributor, pull rods toward
  both bogies and the brake pipe under the frame; the front unit's parking-brake handwheels
  near its headstock.
- **Articulation** - the joint's housing over the centre bowl, the step hung under it and a
  grab handle on each unit end, as on photo-sggmrss-liben-2011-3.
- **Y25 bogies** - the top chord dropping at its ends, two struts and a lower chord round
  the side frame's oval window, axle boxes with double coil nests, the Lenoir links, brake
  blocks on the treads with hangers, brake beams, the bolster and side bearers.

## Markings

Metrans' oxide red frame (`#723629`) with white lettering on the web, on both sides of both
units: the number `33 54 4961 105-2` (illustrative: the Czech Sggmrss series 4961 with 33 for
TEN and a valid check digit), `TEN CZ-MT Sggmrss`, the home station, the GE box, the brake
and tare panel, the load table, and the loading height 1155 over the outer bogie.

## Loads

No `cargo` parameter: the boxes are hidden load parts ([loads.md](loads.md)) standing for
`CONTAINER_COMMODITIES`, one per section, pivoted on the loading plane:

- section 0: a 40 ft box (red) on the 40 ft spigots, stepped in two - the box, then its
  owner and size-type codes;
- section 1: two 20 ft boxes (blue, green), stepped in two - the outer box, then the inner.

Owner codes (`RIFU ...`) are made up. Triangles: 9,900 at rest, 1,700 and 2,400 for the two
loads, 13,900 for the budget (both loads stand for goods); the test cap is 16,000 a section.

## Measurements

| photo | scale | measured |
|---|---|---|
| photo-sggmrss-liben-2011-1 (side-on) | 34-37 px/m (projective fit over the three bogie centres) | fishbelly slopes 1.7-3.1 / 1.4-2.7 m (inner) and 9.5-10.7 m (outer) from the articulation; depth to about 0.35 m; frame top 1.18 m; 20 ft pairs spanning about 1.5..14.1 m |
| photo-sggmrss-liben-2011-3 (Jacobs bogie) | about 350 px/m at the wheels (1.8 m wheelbase) | bogie top chord 0.83 m, its dropped middle to about 0.45-0.49 m, frame ends 0.91..1.2 m |
| Metrans Sggnss photos (Ybbs, 2018) | - | frame colour, lettering layout, yellow folding spigot housings |

## Distant model

`metransSggmrssLod` (lodKit `fitLod`, two sections and the joint, 126 triangles, budget
200): each unit's frame as a deck from the articulation to the headstock, the fishbelly
plates under it, the headstock and buffers as one block, the bogies; the boxes as load parts.

## What still differs

- No free photograph of a Metrans-keeper Sggmrss was found: the structure follows CD
  Cargo's Sggmrss of the same type, the paint and lettering Metrans' Sggnss wagons.
- The 20 ft boxes on the photo sit about 0.3-0.4 m further out than the symmetric 20 ft
  spigot pair drawn here; the exact spigot table of the Sggmrss 90' was not available.
- The side beams' web and stiffeners are simplified; the Y25 is drawn from boxes and
  convex plates, no Lenoir link angle, no brake rigging levers on the bogie.
- The distant model's frame is a solid deck (the real frame is open between the beams).
- The lettering is the stroke font in capitals and figures; the RID and data panels are
  outlines.

## Tests

`test/metransSggmrss.test.ts`: registration and game figures, length over buffers, two
sections on three supports at -12.025, 0 and 12.025 m (the middle one carrying both),
the two stepped loads on the loading plane, the running number's check digit. The kit
families' suite (`test/worldTrainsSuite.ts`, as `czModern.ts` is a kit module) checks
coplanar faces, the gauge, the budget, the bogie gaps, the length and the LOD.
