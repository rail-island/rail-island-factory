# Site previews

**Covers** - the site's preview designs: one page per structure type, rail and road type, line
decoration, catenary style, city block type and texture, drawn from the set modules and the
props on a representative fixture; their categories, bound build functions, preview parameters,
surfaces, the passenger-view hints, the drawing kit, the block composer, and the checks they pass.
**Code** - `generator/previews/` (`index.ts`, `sketch.ts`, `wayKit.ts`, `bridges.ts`, `cityWalls.ts`, `stations.ts`, `platforms.ts`, `metroStations.ts`,
`structures.ts`, `cableCarLine.ts`, `ways.ts`, `props.ts`, `textures.ts`, `blockKit.ts`, `blocks*.ts`),
`generator/cableCarLine.ts`,
`generator/design.ts` (`bound`, `boundDesign`, `ParamSpec.preview`), `generator/jsModel.ts`,
`generator/passengerHints.ts`, `src/catalogQuery.ts`, `src/ModelDetail.tsx`,
`src/viewerPassenger.ts`, `src/viewerOverlays.ts`, `test/previews.test.ts`, `test/catalogSweep.ts`, `test/viewerPassenger.test.ts`
**See also** - [sets.md](sets.md), [props.md](props.md), [surfaces.md](surfaces.md),
[parameters.md](parameters.md), [../site/catalog-site.md](../site/catalog-site.md)

## What they are

The game builds its structures, ways and city blocks itself, over the world it solves: a
bridge over the path a player draws, a station over the tracks it generates, a block on the
lots of a street plan. The factory owns what a type *is* (the set modules, [sets.md](sets.md)),
and the site shows each type on a page of its own by running the type's module on a fixed
**fixture**: a straight crossing of flat ground, a station of a chosen track count and length,
a two-stand road station, a quay facing water, a terminal pad by its apron, a dam across a flat
valley, a short piece of track or road, a sample block. They are site-only designs
(`proc-preview-*`): no game meta lists them, the site offers no export of them, and they are
not translated. The `proc-preview-*` id only names a page's files and its URL and the site never
shows it: a page carries its type's id as `gameId` (`catalog.gameId`, copied into the record),
exactly as a saved game stores it - `platforms_shared`, not `platforms-shared` - and the site
shows that instead ([../site/catalog-site.md](../site/catalog-site.md)). Texture pages and the
cable-car pylon draw no set type and show no id.

| Category (first chip) | Second chip | Pages |
|---|---|---|
| Structures | the set: bridges, bus stops, railway stations, rail platforms (a `rails` parameter: one or two), metro stations (`rails`, and a `view`: cut open, whole or the entrance), bus and truck stations, cable car stations (a `platform` parameter: rectangular or curved), ports, airports, dams, tunnel portals, city walls (a `crossing` preview parameter: the road or railway its gate serves; [city-walls.md](city-walls.md)) | one per type of the set, and the **Cable Car Line** (`proc-preview-cablecar-line`, with the cable car stations, bound to no type) |
| Rails and roads | rail types, road types, road kinds (`road-kind-*`: street, boulevard, pedestrian zone, dirt track, with their width, surface and tram as parameters), line decorations | one per type or kind |
| City blocks | the block's district (residential, commercial, industrial, historic, high-rise) | one per block type |
| Props | - | the cable-car pylon and each catenary style's support, beside the fixed props |
| Textures | - | one per photo set of the library |

The `cityStyle` set has **no pages**: a city style draws nothing of its own - it only weights
the block types and buildings a city stands ([sets.md](sets.md)) - so `test/previews.test.ts`
lists it as a set without a page.

## One page per type

Each family is one source module, whose build functions take the type as a second argument:
`bridgePreview(values, type)`. A page is that function **bound** to its type (`boundDesign`,
`design.bound`): the generator calls the bound closure, and the design's JS model imports the
shared function and passes the bound type along, so a page has no "type" parameter and the site
lists every type as a model of its own. The titles are the registry's English names
(`index.ts`, kept apart from the build modules so the registry's text never rides in a bundle).

## Parameters and preview parameters

A preview's parameters split in two, shown in two blocks on the model page:

- **Parameters** - what the game passes as a player set it: a bridge type's own look (its
  `TYPE_PARAMS`: paint, concrete, masonry, piers, hangers, towers; `bridgeParams(type)` gives
  each page its own list), a station's track count and
  length, a road station's stand count, what a tunnel carries (one track, two, a wide road), a
  rail mast over one track or a portal over two.
- **Preview parameters** (`ParamSpec.preview`) - the fixture only, which the game takes from
  the world: a bridge's span, what its deck carries (one to three tracks, a narrow or wide
  road) and its wires (none, a tram's, a railway's), a port's berth, an airport's size (the
  page draws the whole airport on a layout the game's solver saved, [airfield.md](airfield.md)),
  a dam's valley, a way's length, a city block's size and sample.

## Drawing

`sketch.ts` draws the game's structure vocabulary - boxes (tilted about X or Z, turned about Y,
gable prisms, tapering tops), bars and spans between two points, round poles, pyramids,
sections swept along a mitred path, walls of varying height - into one MeshBuilder. A material
is a kind and a colour, and may name a surface: the bridges, roads, rail beds and footings,
stop dressing, airport pavements, dams, tunnel portals and the gallery carry the photos the game
binds ([surfaces.md](surfaces.md)), which the site's 3D preview shows; thumbnails stay flat.

The game's geometry places faces of two materials on one plane (a parapet on its deck, a glass
pane in its rib), which would flicker. Every material is drawn a hair bigger than the one
registered before it - a fixed odd step per material, a sweep's ends moved too - so two flush
faces always end apart and no part, however thin, turns inside out; a box standing on the
ground keeps its foot there. A sketch is lifted so its lowest point is the ground.

## Passenger view hints

Every Structures page offers the site's **passenger view** - eye-height viewpoints and walking,
found from the drawn triangles ([../site/catalog-site.md](../site/catalog-site.md), "Passenger
view") - so a preview needs nothing to get it. A preview may state two things the viewer cannot
guess, with `setPassenger(builder, hints)` on the MeshBuilder it returns (`generator/passengerHints.ts`,
which also exports the `PassengerHints` type); the JS group carries them as `userData.passenger`,
the GLB and the thumbnails do not. The bundler adds that line only to the JS model of a design
whose build sets hints (`jsModel.ts`), so no other model's file grows:

```ts
interface PassengerHints {
  eye: number; // the eye above the walkable surface, model units (studs: 2.55 when absent)
  tracks?: Array<{ x: number; z0: number; z1: number; top: number }>;
}
```

`tracks` - a railway station page's tracks, in the model's own (lifted, `Sketch.build`)
coordinates: each centreline's x, its extent along z and its rail top - keeps the viewpoints off
the tracks and turns on the page's **Parked train** and **Catenary** overlays, which the viewer
lays along them (`src/viewerOverlays.ts`). The railway station pages state both, on the full and
the distant build (`stations.ts`: every rail row's centre, the rails' length and their railhead).
A station page lays its tracks in the game's own section (`wayKit.ts`, `trackAlongZ`: the bed
from 0.67, concrete sleepers, the rails; the railhead at `RAILHEAD_Y`, 1.526 studs, as the game's
1.528), so a parked train stands as in the game, its wheels just below the platform's edge.
The overlays are the viewer's, not the station's: the station's JS, thumbnails and pins stay as
they are.

## The cable car line

`proc-preview-cablecar-line` (`previews/cableCarLine.ts`) is a short line as the game builds
it, to check a cabin as it will look there. Its preview parameters: `cabin` (every cable car
cabin of the catalog, by its id less `proc-vehicle-` or `veh-`, in camelCase: `doppelmayrOmega`), `station` (the four station
types, `openGantry` ...) and `cabins` (one, two or six; a jig-back cabin runs at most two).

- **The scene** - flat ground a stud thick, two stations of the type facing each other with
  their rope heads 120 studs apart (two spans of the game's shortest), each on its levelled pad
  and drawn by `buildStation` for the cabin's own view (`cabinLine`, `cabinView`: its sill,
  width, length, depth and ropes measured as the game measures them), the pylon at mid-line for
  the cabin's ropes, and the ropes themselves: each rope of the cabin along both strands with
  the game's sag (2% of a span), a haul rope round both wheels, a track rope ending at the heads.
- **The cabins** - parts (`cabin0`, ...) moved by a `time` clip, `running`, sampled 8 times a
  second over one period from the game's kinematics: one cabin shuttles, two run a jig-back (a
  10 s dwell at each end, the speed ramped over a quarter of the leg), six circulate round the
  wheels; a big cabin stops ahead of the wheel (`cabinStop`); the speed is the cabin's
  `maxspeed`. Each hangs level from its rope datum, recentred and scaled as the game does it,
  its platform side turned away from the line's centre. The site's Start and Stop buttons play it.
- **The distant level** - the stations' and the pylon's low levels, each rope as two straight
  spans, a box per cabin where it rests; `lodTriangles` 3,000.

No counterweight hangs on a one-cabin line here, and the bull wheels stand still.

## City blocks

`blockKit.ts` fills a sample block with the game's own fill (`sets/blockType.ts`:
`rollBlockParams`, `fillRun`, `touchingSides`; [sets.md](sets.md)), so a preview is a block the
game could grow. The block is cut by the game's narrow streets (8 studs) at a city type's block
pitch (`size`: 64, 72 or 80 studs) in one of three outlines (`shape`): a lattice square, an
annular sector of a radial city (its ring frontages walked along the circle, its spokes straight)
or an irregular five-sided block. Its parameters are preview parameters - `spacing`, `colour`,
`height`, each `auto` (rolled from the sample) or pinned - and the setback, gaps, density and
paving (`ground`) are the spacing's and the type's. The candidates are the city variants the
game may stand ([game-properties.md](game-properties.md), "City variants"), each measured; a
building takes the block's colours and, where it stands against a neighbour, its party walls. A
single-building block stands its ring pool's largest fitting model in the middle; a towerblock its
tower first. Every building is drawn by its own design and baked in, its materials under its
design's id, over the block's ground and the streets. The distant level is each building's
massing, a box over its footprint in its commonest material. The pools' designs come from the
modules that hold them, so each family of block types (`blocksVillage.ts`,
`blocksCommercial.ts`, `blocksPanel.ts`, `blocksOldTown.ts`, ...) is its own source module and bundles only its pools' code; ids are
taken as the export settles them (`proceduralId`), so a design's city variants are found inside a
bundle too. A block's page has no Source tab: its designs set `sourceTree: false`, as their trees
are too big to deploy ([source-tree.md](source-tree.md)).

## Textures

A texture page is a slab and a block faced with the photo at four studs a repeat, untinted - the
`swatch-*` surfaces, which nothing in the game binds.

## Checks

The previews pass every design's checks (`test/catalogSweep.ts`): JS as in the generator, no
coplanar faces of two materials, the lowest point on the ground, a LOD within its budget (500
triangles; 3,000 for bridges and city walls, whose distant level is the set module's; 12,000 for
dams, decorations and blocks, whose distant level is still a drawing of several parts). A preview's JS, which carries its set module and is never exported to the game,
is held to 80 KB or its GLBs. `test/previews.test.ts` holds every set type, block type and photo
set to exactly one page, in its category and bound to it, and the preview parameters to the
fixtures.
