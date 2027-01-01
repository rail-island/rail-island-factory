# CD Cargo Sggmrss 90'

**Covers** - the CD Cargo Sggmrss 90' articulated container wagon (`proc-vehicle-metrans-sggmrss`): what it is built on, its two sections and three bogies, the frame, spigots, brake gear and markings, the container loads, the published figures and the photo measurements, the distant model, the tests and what still differs.
**Code** - `generator/metransSggmrss.ts`, `generator/metransSggmrssBogie.ts` (`METRANS_SGGMRSS`, `metransSggmrss`, `metransSggmrssLod`, `SGGMRSS`, `SGGMRSS_NUMBER`, `uicCheckDigit`), `generator/czModern.ts`, `test/metransSggmrss.test.ts`, `assets/metrans-sggmrss/`
**See also** - [freight-wagons.md](freight-wagons.md) (the Sqns, the other container wagon), [loads.md](loads.md), [vehicle-rig.md](vehicle-rig.md), [us-freight.md](us-freight.md) (the well car)

## The wagon

The Sggmrss 90' is Tatravagonka Poprad's articulated twin container flat wagon: two units
of 45 ft loading length on three Y25 bogies, the middle one a Jacobs bogie under the
articulation. The one drawn is CD Cargo's, the
only Sggmrss photographed with a legible number. It was titled Metrans until 1 January 2027; the id and
the file names keep that name, because saved maps store the id. The model is a wagon
(`WAGON_CATALOG`) in the Czech registry `CZ_MODERN`, with no parameters.

| figure | value | used as |
|---|---|---|
| length over buffers | 29.59 m | buffer heads at x = +-14.795 |
| bogie pivots | 12.025 m per unit | bogies at x = -12.025, 0, +12.025 |
| bogies | Y25Ls(s)e-K, 1.8 m wheelbase, 920 mm wheels | `sggmrssBogie` |
| loading plane | 1.155 m | the boxes' floor at 1.16 m |
| loading length | 2 x 13.82 m | each unit 0.355..14.175 m from the articulation; the 45 ft box stands in its middle |
| tare / payload | 29.5 t / 105.5 t | `game.weight`, `capacityTable` (railCars.ts), OpenTTD 105 GOOD |
| speed | 120 km/h empty | `game.maxspeed` |

Sources: Tatravagonka's type sheet, the VTG and Duro Dakovic sheets (`assets/metrans-sggmrss/SOURCES.md`).
The photographs confirm the pivots and the frame's ends. One figure is not followed: buffers stand at
1.04 m (1.025 m on the sheet), the height the model has coupled at since it was first exported.

## Sections, bogies and the joint

The model frame puts x = 0 at the articulation. Section 0 is the front unit (+x), section 1
the rear unit drawn by the same code turned end for end (x and z mirrored). `articulate`
(tramKit.ts) hinges section 1 at (0, 0.78, 0), the centre bowl; the joint the rig requires is a
low box under the tongue, bending up to 12 degrees. The Jacobs bogie is drawn with
`{ sections: [0, 1] }`; the outer bogies belong to their unit.

## Parts

Distances d are from the articulation out.

- **Side beams** - a web with flanges; its lower edge (`BELLY`) curves from the arch over the Jacobs
  bogie (0.90 m high, to d 1.1) down to the 0.32 m belly at 3.8, and from 8.6 up to the arch over the
  outer bogie at 11.3. Folded box ribs at 3.87, 6.99 and 7.9, short ribs over the bogies.
- **Joint** - the front unit's tongue with its bolt, the deck plates with their rounded opening, the
  walkway plates over the gap, the step hung off the front unit and a yellow hoop on each unit.
- **Spigots** - yellow upright ones at 1.26 and 13.27 for a 45 ft box's 40 ft castings; folding ones on
  hinge bars with hanging flaps at the corners and the middle of a 20 ft pair.
- **Headstock** - a 0.38 m deep box behind the buffer plate, base plates with bolts, thick crash
  buffers, the screw coupling, four hoses, step boards, handles below and rails above the buffers.
- **Bogies** - the Y25 side frame as an I-beam with its window and sagging lower edge, round axlebox
  covers, bare coil springs on the boxes' wings, Lenoir links, clasp brake blocks and their carriers.
- **Brake gear** - reservoirs, cylinder, distributor and rods in the belly; the front unit's red
  three-spoke handwheels on the web at d 3.3.

## Markings

The number, keeper line and data fields of the one photographed Sggmrss, CD Cargo's
`31 54 4961 092-4` / `RIV CZ-CDC Sggmrss` (C with a caron), on the number side of each unit, so each
side of the wagon shows it once; the yellow and black towing hook field and `R 75M`. No photograph of a
Metrans-keeper Sggmrss was found. CD Cargo's trade mark is left out.

## Loads

No `cargo` parameter: the boxes are hidden load parts ([loads.md](loads.md)) standing for
`CONTAINER_COMMODITIES`, one per section, pivoted on the loading plane:

- section 0: a 45 ft high cube (red) filling the unit's loading length, stepped in two - the box, then its codes;
- section 1: two 20 ft boxes (blue, green), stepped in two - the outer box, then the inner.

The photographed 20 ft pairs stand 1.6..13.8 m from the articulation, 0.43 m outside the middle of the
loading length, which leaves 3.2 m between the boxes of two units so loaded. The model follows that
for its pair; with the 45 ft box opposite, its gap is 2.0 m. Owner codes (`RIFU ...`) are made up.

## Measurements

| photo | scale | measured |
|---|---|---|
| photo-sggmrss-liben-2011-1 (side-on) | 1-D projective fit over the six axles, residuals under 0.08 m; 34.5 px/m upright | the belly's curves, ribs at 3.72/3.99, 6.85-7.2 and 7.74-8.1 m, frame ends 14.15-14.26 m, boxes 1.6..13.8 m, handwheel 3.42 m, number 8.9..10.1 m |
| photo-sggmrss-liben-2011-3 (Jacobs bogie) | 362 px/m in the axle boxes' plane | side frame 2.94 m long, top 0.87 m, lower edge 0.69 m and 0.46 m in the middle, springs 0.29 m from the axle, upright spigots 1.2 m from the articulation |

## Distant model

`metransSggmrssLod` (lodKit `fitLod`, two sections and the joint, budget 200): each unit's frame as a
deck, the belly plates under it, the headstock and buffers as one block, the bogies; the boxes as load parts.

## What still differs

- The underframe between the side beams, the far side of the wagon and the headstock's draw gear are
  not on a photograph: they follow the type's usual layout.
- The small print of the data fields is drawn as outlines.

## Tests

`test/metransSggmrss.test.ts`: registration and game figures, length, two sections on three supports,
the loads and where they stand, the side beam's curves and springs, the number's check digit. The kit
families' suite (`test/worldTrainsSuite.ts`) checks coplanar faces, the gauge, the budget, the bogie
gaps, the length and the LOD.
