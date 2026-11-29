# CD Cargo Eanos open wagon

**Covers** - `proc-vehicle-cd-cargo-eanos`, CD Cargo's Eanos high-sided open wagon (type 5377, Tatravagonka Poprad 1999): why the Eanos and not a second Eas, the published figures and the photo measurements, the body, the Y25 bogie, paint and markings, the loads, the distant model, what still differs and the tests.
**Code** - `generator/cdCargoEanos.ts` (registered in `generator/czModern.ts`), `test/cdCargoEanos.test.ts`, `assets/cd-cargo-eanos/` (SOURCES.md); its table entries in `generator/capacity/railCars.ts`, `generator/openttdTable.ts`, `generator/factTable.ts`, `generator/linkTable.ts`
**See also** - [wagons.md](wagons.md) (the vlakosimdb Eas, Ua and others), [freight-wagons.md](freight-wagons.md), [loads.md](loads.md), [vehicles.md](vehicles.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md), [the detailed-vehicle skill](../../.agents/skills/detailed-vehicle/SKILL.md)

## Why the Eanos

The catalog already holds a CD-lettered Eas (`proc-vehicle-eas-open-wagon`, the vlakosimdb
transfer of the 1980s Tatra Poprad wagon, [wagons.md](wagons.md)). A second Eas would duplicate
it. CD Cargo's other everyday open wagon is the Eanos: built by Tatravagonka Poprad from the
1990s (type 5377, like the photographed CZ-CDC unit of 1999) and, since 2019, 500 more from
Greenbrier's Wagony Swidnica for coal and timber (the CD Cargo news of July 2019; Zdopravy.cz
on the 2018 order of 500 used Eas and 200 new Eanos). It differs from the Eas in every
measure that shows: 15.74 m instead of 14.04 m over the buffers, fixed end walls (`o`), a
load limit over 60 t (`n`), wider door bays and Y25 bogies 10.70 m apart. So this model is the
Eanos; the Eas stays the vlakosimdb design.

One design, no parameters: the paint is the photographed one, and the load is the game's load
parts, not a parameter ([loads.md](loads.md)).

## Figures

| measure | value | source |
|---|---|---|
| length over buffers | 15.74 m | RCG fact sheet Eanos 5376/5377/5380 |
| bogie pivots | 10.70 m | RCG; painted "10.70m" on the wagon (photo-eanos-plzen3.jpg) |
| inside length, width, height | 14.49 m, 2.72 m, 2.10 m | RCG; DB Cargo Eanos-x 059 |
| floor, top over the rail | 1.24 m, 3.34 m | RCG |
| doors | two a side, 1.80 m by 1.80 m clear | RCG |
| wheels, bogie | 920 mm, Y25 with 1.80 m wheelbase | photographs |
| tare, load limit | 24 t (RCG 22.6-25.3 t), 66 t (load table D at 22.5 t axle load) | RCG |
| speed | 100 km/h loaded (`s`) | UIC lettering |
| buffers | UIC 526-1 category A, 450 by 340 mm heads | DB Cargo catalogue |

## Measured on the photographs

- **Side layout** (photo-eanos-plzen1.jpg, oblique; a 1-D projective fit through the body ends
  at +-7.42 m and the bogie centres at +-5.35 m, residuals up to 0.15 m): door jambs at -5.81 and
  -4.03 m, stanchions at -2.74, -1.44, -0.08, 1.31 and 2.72 m (pitch about 1.37 m), the second
  door between 2.9 and 4.9 m, the hand brake wheel at -3.5 m, the reservoir near 0.2 m. The
  CD Cargo 5380 photograph gives the same pitch independently (stanchions at -2.53, -1.26,
  0.02, 1.45, 2.86 m, its door at -5.77 to -3.86 m). Modelled: jambs -5.85/-3.9 and 2.7/4.75,
  stanchions -2.7, -1.35, 0, 1.35 (the 2.7 m one is the second door's jamb). The left end bay is
  1.57 m wide, the right one 2.67 m: the doors are not symmetric about the middle; the other side is
  the same turned end for end (rotational symmetry), so each end has one door near it on each side.
- **Y25 bogie** (photo-eanos-plzen3.jpg, 326 px/m over the 920 mm wheel): the frame's top chord
  0.82-0.94 m, the fish-belly to 0.46 m, the springs 0.34-0.58 m and about 0.22 m across, the
  axle box 0.34-0.70 m, its wings at 0.28-0.34 m about 1 m long, the frame about 3.1 m long.
- **End** (the RCG end view): two vertical stanchions at +-0.6 m, ribs at about 1.65 and 2.1 m,
  the top chord flared beyond the side.

The RCG drawing is schematic: it shows the doors symmetric at +-4.35 m, while both CD Cargo
photographs show the off-centre layout above; the photographs were followed.

## The model

- **Body**: side sheets 0.98-3.21 m, the box-section top chord flared out to 2.99 m, the sill,
  the floor line and a pressed rib at 1.62 m, hat-section stanchions to 2.93 m over their faces,
  the two-leaf doors with pressed panels, hinges, two locking bars and their handles, lashing
  rings, the yellow grab handle at each side's right-hand corner, the yellow hand brake wheel
  under the sill beside the first door, yellow lifting brackets near the bogies.
- **Ends**: plated walls with two stanchions, two ribs, corner posts with their flanges, the top
  chord across; the body-coloured headstock with rectangular category A buffers, the screw
  coupling and two brake hoses.
- **Underframe**: centre sill, body bolsters, four cross bearers, brake cylinder and distributor,
  the reservoir hanging near the side, the brake pipe and rods, and the hanging bow of the brake
  rigging under the second door.
- **Y25 bogies** at +-5.35 m (`m.bogie`): the side frame with its turned-down ends, the
  fish-bellied middle with two dark lightening holes, the spring caps, each axle box with its
  bearing cover on long wings carrying two coil springs, the slanted Lenoir link, brake blocks
  and beams, the transom with the pivot and side bearers.
- **Paint and markings**: CD Cargo red-brown (`#6b2b28`, the stanchions and chords a shade
  lighter), the number block "31 RIV / 54 CZ-CDC / 5377 100-0 / Eanos" in the left end bay with
  the load grid above it, the square mark left of the middle, the CD Cargo logo right of it (as
  repainted wagons carry it, from the 2023 photograph; the 1999 unit photographed in Plzen has
  none), the lighter "UIC St" patch, the bogie pitch "10.70m" and the revision box.
- **Loads** (hidden load parts on the floor at 1.24 m): a heap each of coal, iron ore, grain,
  stone and sand, level at the chord's foot along the walls and ridged up to about 0.4 m over the
  top; sixteen bundles of logs across the wagon, a bundle a step from the -x end (the pile's body
  hidden under the walls' top, two layers of logs showing over it).
- **Triangles**: about 9,700 at rest, 10,100 with a heap, 14,700 with the logs. The distant model
  (`cdCargoEanosLod`, the lod units kit): 94 triangles, the open box closed in the dark of its
  inside, bogies and underframe, a heap or the logs as hidden load parts.

## Game and table facts

`game`: 24 t, power 0, 100 km/h. Capacity 66 t of coal, iron ore, grain, stone, sand or wood;
OpenTTD: 66 t of coal, refits bulk and piece. Fact table: Czechia, Tatravagonka, 1999.
The model is a draft (not in `catalogModels.json`).

## What still differs

- The side layout is measured on oblique photographs (residuals 0.15 m); no works drawing with
  stanchion positions was found.
- Later Eanos batches (the Greenbrier 5380 of 2019 on, some 5377) have one door a side and more
  stanchions; this model is the two-door Tatravagonka 5377. A `variant` with that body would be
  the next step.
- The CD Cargo logo is drawn as a frame with the stroke-font letters, not the exact logotype;
  the load grid and data panels are outlines, not readable lettering.
- The bogie's frame is built from convex pieces; the real frame's curves are polygons here.

## Tests

`test/cdCargoEanos.test.ts`: registration (module, wagon group, country, references), 15.74 m
over the buffers, top 3.34 m, width within 3.1 m, no coplanar faces, the supports at +-5.35 m,
the running number's check digit, the loads it shows and the budget with the largest, and the
distant model. The family checks run in `test/worldTrainsSuite.ts` (length 15.74 m, gauge,
supports, bogie gaps, LOD) and the loads in `test/loads.test.ts`.
