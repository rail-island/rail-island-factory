# World cable car cabins

**Covers** - the ten cable car cabins from around the world (detachable gondolas, a funitel, 3S and bicable cabins, aerial tramways among them a double-decker, a rotating one and an open-top one), the cabin kit they are built on (`CabinSpec`: shell stations, glazing, doors, roof, top deck, the four hanger kinds), their datums, the ropes the game draws for them and how their lines run (`game.ropes`, `game.ropeway`), their LOD, budgets, references and deviations.
**Code** - `generator/cabinKit.ts`, `generator/worldCabins.ts`, `generator/stanserhornCabrio.ts`, `generator/cableCabins.ts` (the shared `shell`, `roundRect`, `bar`, `disc`), `generator/lodAir.ts` (`cabinLod`), `generator/doppelmayrOmega.ts`, `generator/rooseveltTram.ts`, `generator/ngongPingCabin.ts`, `generator/peak2PeakCabin.ts`, `generator/pomaFunitel.ts`, `generator/sugarloafBondinho.ts`, `generator/medellinMetrocable.ts`, `generator/titlisRotair.ts`, `test/worldCabins.test.ts`, `test/face-stanserhorn-cabrio.test.ts`, `test/worldFleet.test.ts`, `test/face-poma-funitel.test.ts`, `test/face-sugarloaf-bondinho.test.ts`, `test/face-titlis-rotair.test.ts`
**See also** - [cable-cabins.md](cable-cabins.md) (the first three cabins), [world-fleet.md](world-fleet.md) (the fleet's references, data checks and sweep sample), [cable-car-stations.md](cable-car-stations.md), [game-properties.md](game-properties.md), [lod.md](lod.md)

## The designs

All but the Ngong Ping 360 are at their real size (no `scale`), modelled on the photographs in `assets/<references>/`,
whose `SOURCES.md` gives the published figures and marks the estimates. `WORLD_CABINS`
lists them with `CABLE_CABIN_CATALOG` (category `Cable car`, group `cabin`). **The ids are
stored in saved maps: never rename one.** All ten are confirmed into the catalog
(`generator/catalogModels.json`, [../site/workshop.md](../site/workshop.md)), so the game imports them. None has an OpenTTD entry (OpenTTD has no cable
cars).

| id | title | size x * y * z (m) | hanger | rope y / ropeFrac | sill y / boardFrac | triangles | LOD |
|---|---|---|---|---|---|---|---|
| `veh-doppelmayr-omega` | Doppelmayr Omega IV | 2.29 x 4.87 x 2.25 | grip (its own) | 4.45 / 0.9147 | 0.40 / 0.0822 | 4,982 | 98 |
| `veh-poma-funitel` | Funitel Cabin | 3.08 x 4.20 x 3.35 | funitel, own drawing | 3.55 / 0.8442 | 0.42 / 0.0999 | 4,376 | 98 |
| `veh-peak-2-peak` | Peak 2 Peak Cabin | 3.25 x 5.95 x 2.85 | carriage, own drawing | 5.40 / 0.9083 | 0.42 / 0.0706 | 7,968 | 98 |
| `veh-stanserhorn-cabrio` | Stanserhorn Cabrio | 8.45 x 5.10 x 4.98 | side (own module) | 3.45 / 0.6765 | 0.45 / 0.0882 | 7,965 | 88 |
| `veh-titlis-rotair` | Titlis Rotair | 4.32 x 7.74 x 4.42 | carriage, own drawing | 7.20 / 0.9296 | 0.45 / 0.0581 | 7,950 | 92 |
| `veh-vanoise-express` | Vanoise Express | 9.26 x 10.15 x 4.72 | carriage | 9.60 / 0.9463 | 0.50 / 0.0493 | 4,108 | 100 |
| `veh-roosevelt-island-tram` | Roosevelt Island Tramway | 6.86 x 7.95 x 3.92 | carriage, own drawing | 7.40 / 0.9314 | 0.48 / 0.0604 | 5,780 | 98 |
| `veh-sugarloaf-bondinho` | Sugarloaf Cable Car | 6.02 x 7.14 x 3.55 | carriage, own drawing | 6.60 / 0.9237 | 0.45 / 0.0630 | 7,506 | 100 |
| `veh-medellin-metrocable` | Medellin Metrocable | 1.60 x 4.74 x 1.95 | grip (its own) | 4.35 / 0.9177 | 0.40 / 0.0844 | 5,282 | 100 |
| `veh-ngong-ping-crystal` | Ngong Ping 360 Cabin | 1.93 x 5.45 x 1.95 | carriage (one track rope) | 4.90 / 0.8999 | 0.42 / 0.0771 | 6,136 | 93 |

Parameters (defaults first):

| design | parameter | values |
|---|---|---|
| Doppelmayr Omega IV | `color` (finish) | `red`, `orange` (La Paz), `silver`, `blue`, `green`, `black` |
| Peak 2 Peak Cabin | `variant` | `standard` (red), `glassFloor` (silver, a glass belly: two of the line's 28 cabins) |
| Ngong Ping 360 Cabin | `variant` | `standard` (navy, car 60), `crystal` (a glass floor, a lighter blue) |

The line speed is each design's `maxspeed` in km/h: 22, 25, 27, 29, 36, 43, 29, 36, 18, 25 in
the table's order. The aerial tramways - the Cabrio, the Rotair, the Vanoise Express, the
Roosevelt Island and Sugarloaf cabins - are `ropeway: "jigback"` (one or two to a line); the
others `"circulating"` (`WORLD_CABIN_SPECS[].ropeway`).

## Ropes

**A cabin draws no rope**: the game draws every rope of its line, so the model carries only
what runs on them - the grips' jaws and running wheels, the carriages' sheaves, the haul rope
clamp. `cabinRopes(spec)` (`cabinKit.ts`) says where they run, metres from the rope datum: `z`
across the rope on the cabin's +z side (its platform side, which the game turns away from the
line's centre on both strands) and `dy` up:

| hanger | ropes |
|---|---|
| `grip` | one haul rope at z 0 |
| `funitel` | two haul ropes at z +-`gap`/2 |
| `carriage` | two track ropes at z +-`track` (one at z 0 for a bicable), the haul rope `HAUL_GAP` (0.3) under them at z 0 |
| `side` | two track ropes at z +-`track` |

The design states them as `game.ropes` (`cabinRopeFracs`): `{ kind, zFrac, dyFrac }`, fractions
of the model's height like `ropeFrac`, so the game's scale and stud size apply to them as to
the rope datum ([game-properties.md](game-properties.md)). A haul rope goes round the
stations' bull wheels (a rim per haul rope, [cable-car-stations.md](cable-car-stations.md));
a track rope is fixed and ends at each station.

## Axes and datums

As the small gondola's: metres, the rope along **x** (the game's yaw 0), the platform side
**+z**, y up, the cabin's underside at **y 0**. `cabinDatums(spec)` computes the rope and the
sill and the model's top (the grip's running wheels or the carriage's sheave rims, or the top
deck's railing), and the design's `ropeFrac` and `boardFrac` are taken from it, so they cannot
drift from the geometry. `test/worldCabins.test.ts` checks the built model against them: the
underside at 0, the top within 1 cm, no rope drawn and the running gear at every rope it states,
the sill plates' top at the sill, the game's `ropes` and `ropeway`, the LOD over the same height
range, and every variant at the same datums.

## The cabin kit

`buildCabin(spec)` draws three scopes (no rope: see [Ropes](#ropes)):

- **body** - one lofted shell over rounded-rectangle plan rings (`roundRect`, `hx`, `hz`,
  `corner`; a corner of the full half width makes a round cabin). `stations` give, bottom
  first, the height, the inset from the outer line and the material of the band above; the
  designs build them with `stations()` in `worldCabins.ts`: a rounded belly to the outer line
  at 0.3 m, optional stripes (the rubber bumper, a belt), each glazed deck recessed 3 cm and
  leaning in by `lean`, the body between decks, the roof rounding in by `dome`. A glass
  `bottom` paints the belly glass. The window posts are bars laid on
  the glazing from `glass.y0` to `glass.y1`, following its lean; each door is two jambs, a
  header and the leaves' joint, as bars on the skin, and a steel sill plate whose top is the
  sill, on the platform side (+z) or, with `both`, on both sides.
- **roof** - equipment boxes standing on the roof, and the open top deck (`deck`): posts round
  the edge at `pitch`, a top and a mid rail on every side.
- **hanger** - one of four kinds:

| kind | what it is | ropes |
|---|---|---|
| `grip` | a detachable gondola's plate, arm and collar up to its grip: body, jaws, spring box, carriage, two running wheels | one haul rope at z 0 |
| `funitel` | a frame over the roof, two posts at each rope, two grips on each rope (`gripX` apart) | two haul ropes at z +-`gap`/2 |
| `carriage` | an aerial tramway's, 3S or bicable cabin's: an optional yoke on the roof, a plated arm tapering up to the head, the haul rope clamped under it, a carriage of `sheaves` sheaves on each track rope | two track ropes at z +-`track` (one at z 0 when `track` is 0), the haul rope 0.3 m under them |
| `side` | an open-top cabin's: a bracket on each side at `attach`, a post up beside the cabin to a carriage | one track rope each side, at z +-`track` |

Budget: the cabins' 8,000 triangles; the largest is the CabriO (7,965), then the Ngong Ping 360, the Roosevelt Island tram
and the Omega IV.

**The CabriO is not a kit cabin**: `generator/stanserhornCabrio.ts` draws it (its `cabrioSpec` states only
the datums and ropes): a two-deck body of dark, dotted glass with an open upper deck round a stairwell, the railing
rising to the uphill end (+x); white pillars; a white yoke at mid-height - a tapering beam each side, a cross beam ahead of
the uphill end, four and six sheaves a side. Its rope stands at 0.68 of the height (0.64 photographed): any lower and the
railing would meet the portal pylon's beam. The yoke is level because the game's rope is; the real one follows the slope.

### The Omega IV draws itself

`CabinSpec.own` hands a cabin's full and low level to its own module; the spec still states the datums
(`hanger.top` is the grip's highest point over the rope). `generator/doppelmayrOmega.ts` draws the barrel
shell (all four sides widest at mid-height), the corner posts with bumpers, one pane an end, the two-leaf
door, step, guide rail, bent arm and grip. Its extents are symmetric about the rope, as the game recentres
a cabin on them. The colours carry their photographed fittings: red Ylläs (emblem, ski racks), orange La
Paz (solar panels, black panels), green and blue the Skyliner. Test: `test/face-doppelmayr-omega.test.ts`.

### The Roosevelt Island tram

Also drawn through `CabinSpec.own`. The **Roosevelt Island tram** (`generator/rooseveltTram.ts`, `test/rooseveltTram.test.ts`) is the 2010 Poma
cabin: leaning ends, white lettering across the door leaves, grey ends with louvres, two A-frames with
ladders, and two curved arms joining a carriage split over track ropes 3.6 m apart.

### The Peak 2 Peak cabin

Also drawn through `CabinSpec.own` (`generator/peak2PeakCabin.ts`, `test/face-peak-2-peak.test.ts`): four barrel sides in red
rims, dark glass with black joints, vent flaps, horned corner bumpers, the logo and lettering on every face, doors on
+z only with the guide rail under them; two holed trusses on rubber mounts, and a beam across the roof that curves up into the
arm on the door side, hung from a pin outside the eight sheaves. Proportions come from six photographs' cameras solved together;
the game's rope and sill leave the cabin 2.2 m high and its hanger 5 % short. The `glassFloor` cabin is the photographed silver one.

### The Grand Fond funitel

Also drawn through `CabinSpec.own`: `generator/pomaFunitel.ts` (`test/face-poma-funitel.test.ts`), Poma's first funitel,
Val Thorens 2001. One pane an end over a slatted black band between blue corner bumpers, the lettering on a tall white
panel, doors on the platform side only, a window on the other; two pierced legs flaring into feet as long as the roof,
the beam across them, and on each rope two grips with levers leaning in to the wheels.

### The Sugarloaf cable car

Drawn through `CabinSpec.own` by `generator/sugarloafBondinho.ts` (`test/face-sugarloaf-bondinho.test.ts`): bulging
glazed ends with an open vent, separate panes between bowed posts, a white hull and roof rail, two black A-frames whose
four legs stand on the roof's edges, railed platforms, eight red wheels a track rope (the ropes 0.34 m apart) and six
guide wheels under the floor. The photographs hang those 0.3 m deeper than the 0.45 m sill leaves room for.

### The Titlis Rotair

Drawn through `CabinSpec.own` by `generator/titlisRotair.ts` (`test/face-titlis-rotair.test.ts`): the first generation's
cabin 8, 4.3 m across (two photographs' cameras solved together; the 6.2 m of before was a guess). Its paint is cut along the
round shell's facets: the snowy ridge, ROTAIR TITLIS on both ends, the ringed floor. Doors on both sides between bent guard
loops over a grating; on the roof a frame of two beams on four posts, the parallel mast bent beside the ropes with its ladder,
and a carriage of two hooded groups, four wheels a rope each. The floor is 0.1 m high, for the guide bars under it.

### The Medellin Metrocable

Also drawn through `CabinSpec.own` (`generator/medellinMetrocable.ts`, `test/face-medellin-metrocable.test.ts`): Line K's
cabin 18, 1.88 m across the rope and 1.49 m along it, widest at the waist and 0.7 of that at the open roof frame between
the corner posts' tops. One pane an end over the yellow and green lines and a ribbed panel, a rain lip, wedge bumpers, two door leaves with
upright rack bars, a solar panel, and the arm curving from the roof's middle to an upright on the door side.

## Ngong Ping 360

Drawn by its own module, `ngongPingCabin.ts` (the spec states only the datums): the barrel-sided cabin
between bowed corner posts, louvres, one pane an end, hooded vents, buffers, two door leaves over the bowed step, the
roof's spring suspension, the arm cranked to the door side, the sprung grip and the four-sheave carriage.
Proportions come from seven photographs' cameras solved together; the drain pipe's foot is the underside. **The photographs put
the track rope 2.15 and the haul rope 1.92 cabin heights over the cabin's bottom**, more than the 4.9 m rope and 0.3 m
`HAUL_GAP` allow: the cabin is drawn at 0.87 of its size and the hanger a tenth short. `test/worldCabins.test.ts`.

## LOD

`buildCabinLod(spec)` feeds `cabinLod` ([lod.md](lod.md)) from the same spec: the shell as plan
rings at the belly, the belly's top, the glazing's top and the roof (and every band edge),
painted in runs of one material with the glazing in the one LOD glass; the hanger and its
running gear as coarse blocks and bars up to the full model's top; the top deck's railing as an
optional part. It fits the 100-triangle budget by dropping optional parts, then ring detail.

## References and deviations

One folder per design (`assets/<references>/`), two or three Commons photographs each, fetched
with `pnpm refs:fetch` ([world-fleet.md](world-fleet.md)). No cabin's dimensions are published
in its sources, so plans and heights are read off the photographs against doors and passengers
and marked approx. in each `SOURCES.md`; the hanger heights in particular are estimates.

- The Vanoise Express photographs show the cabins only from far: its two-deck layout and size
  follow the published capacity.
- The Sugarloaf cabin follows the photographed current glass cabins (2008, approx.), not the
  1972 generation the list first named.
- The Rotair's turning floor is not a part: the game has no clip for it yet.
- Hangers are drawn straight and centred; several real ones are offset or curved; the redrawn
  cabins have their real arms.
- The glass is opaque tinted glass, as everywhere in the factory.

## Checking

`pnpm exec vitest run test/worldCabins.test.ts test/worldFleet.test.ts`, and the catalog sweep
for the sampled cabins (`pnpm exec vitest run catalog -t "omega|funitel|peak-2|cabrio|rotair|vanoise|ngong"`).
Render with `generator/contactSheet.ts` (`--variants` for the parameters).
