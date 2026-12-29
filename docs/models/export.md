# The export folder

**Covers** - what `pnpm build:models` writes (no GLB files: a model ships as its JS
file), the `skyscrapers.meta.json`, `village.meta.json`, `vehicles.meta.json`,
`characters.meta.json` and `woods.meta.json` contracts the game imports, the site's `catalog.json`, the in-memory GLB the build
analyses, the offline thumbnail renderer and the contact sheet.
**Code** - `generator/generate.ts`, `generator/catalog.ts`, `generator/renderGlbThumb.ts`, `generator/contactSheet.ts`,
`generator/jsModel.ts`, `generator/buildCache.ts`, `generator/glbStats.ts`, `test/thumbnails.test.ts`, `test/contactSheet.test.ts`, `generator/coplanar.ts`, `generator/glbTriangles.ts`, `generator/glbParse.ts`, `test/export.test.ts`
**See also** - [skyscrapers.md](skyscrapers.md), [village.md](village.md), [vehicles.md](vehicles.md), [game-properties.md](game-properties.md), [characters.md](characters.md), [../site/catalog-site.md](../site/catalog-site.md),
[../guide/setup-and-build.md](../guide/setup-and-build.md)

## What is written

`pnpm build:models` (`generator/generate.ts`, also the first step of `pnpm build`)
writes the gitignored `export/`. `pnpm dev` neither writes nor reads it: it serves
the same JS models and trees on demand ([../site/catalog-site.md](../site/catalog-site.md), "Local dev").

| Path | What |
|---|---|
| `export/thumbs/<id>.png` | the thumbnail, transparent background: a road or rail vehicle's side view, everything else's 512 px square three-quarter view (see "Thumbnails" below) |
| `export/js/<id>.js` | the model: one standalone JS file, `build(THREE, params, lod)` ([js-format.md](js-format.md)); a vehicle's may have parts ([vehicles.md](vehicles.md)) and animation clips ([animation.md](animation.md)) |
| `export/tree/<id>.json` | the procedural source tree, for the site only ([source-tree.md](source-tree.md)) |
| `export/refs/<id>/...` | the design's source images, copied from `assets/<references>/`, for the site only |
| `export/skyscrapers.meta.json` | one game-catalog entry per building (skyscrapers, commercial families, landmarks, stations) - the import contract |
| `export/village.meta.json` | the same per village house, under `buildings` |
| `export/vehicles.meta.json` | the same per vehicle, under `vehicles` |
| `export/cabs/<id>.json` | one vehicle cab each: artwork, slots, colour schemes ([cabs.md](cabs.md)); `cabs/index.html` and `cabs/preview/` are the review page, not for the game |
| `export/props.meta.json` | the same per prop the game's structures place, under `props`, each with `prop: { far, bounds }` ([props.md](props.md)) |
| `export/characters.meta.json` | the same per character the game's walk mode moves (the avatar), under `characters`, each with `character: { height, bounds, clips, facing, seat }` ([characters.md](characters.md)) |
| `export/woods.js` | every woods type and every tree species in one standalone module, what the game plants its forests with ([woods.md](woods.md)) |
| `export/tree-cards.js` | every tree species' leaf cards and the twigs on them, in one standalone module ([leaf-cards.md](leaf-cards.md)) |
| `export/woods.meta.json` | every woods type and every tree species, for the game to import ([woods.md](woods.md)) |
| `export/sets/<set>.meta.json`, `export/sets/<set>.js`, `<set>.d.ts`, `pins.json` | every set's ids, order, default and aliases, a landed set's definitions in one standalone module with its declarations, and the landed sets' pins ([sets.md](sets.md)) |
| `export/text/<code>.json` | every exported text in each of the game's 15 languages ([text.md](text.md)) |
| `export/textures/*.jpg`, `export/surfaces.meta.json` | the texture library and every named surface, for the game to import ([surfaces.md](surfaces.md)) |
| `export/catalog.json` | what the site lists |
| `export/parade.json`, `export/parade/img/*.webp`, `export/parade/index.html`, `export/.parade-keys.json` | the train parade railisland.com drives across its landing page, its overview page (`/parade/`), and what each image was rendered for, written incrementally by `pnpm build:parade`, not `build:models` ([../site/train-parade.md](../site/train-parade.md)) |
| `export/.build-keys.json` | the build-cache key each JS model and tree file was written for ([../guide/build-cache.md](../guide/build-cache.md)) |

`export/` is also Vite's `publicDir`, so `vite build` copies it into `dist/` as
it stands and the deployed site serves the very files the game imports, at
`/js/...`, `/thumbs/...`, `/skyscrapers.meta.json`, `/village.meta.json`, `/vehicles.meta.json` and `/catalog.json` (and the
site-only `/tree/...` and `/refs/...`, which the game ignores).

**No GLB files.** The export holds no `glb/` folder (an old export's is deleted).
The build still serialises every design to GLB bytes **in memory**
(`MeshBuilder.toGlb`): that is the one form the thumbnail renderer, the catalog's
counts, the z-fighting guard, the legacy table's sizes, the native comparisons
and the tests read (`glbParse.ts`, `glbTriangles.ts`, `glbStats.ts`). Nothing of
it reaches the export or the site.

**Incremental.** A design whose inputs are unchanged is not built at all: the
committed `build-cache/` keeps its facts (counts, bounds, rig, side frame, rider
seat, the bundle's switches, measured extents) and a confirmed model's thumbnail
under a key over its source files and data, and `export/.build-keys.json` the key
each JS model and tree file was written for
([../guide/build-cache.md](../guide/build-cache.md)). `export/thumbs/` is a copy of
`build-cache/thumbs/`. `THUMB_VERSION` (`generate.ts`) is part of every key, which is
how a change of framing or lighting reaches every design. A JS file is rewritten only when its text changed. A file of a design that no longer exists is deleted, so a
dropped id cannot linger. A tree file is rewritten only when its text changed.
**Source images.** A design names its folder under `assets/` with
`references` (`generator/design.ts`; the vehicles set it), or a list of folders
when it merges models with their own material (the DB 628 and its n-Wagen
coaches). `generateReferences` copies every `.bmp`, `.gif`, `.jpg`/`.jpeg`,
`.png`, `.svg` and `.webp` in the folders, at any depth, to
`export/refs/<id>/<path>` (a second or later folder's files to
`export/refs/<id>/<folder>/<path>`) - other files (`SOURCES.md`,
reference GLBs, XML, JSON) stay behind. A file is rewritten only when its bytes
changed, and anything else under `export/refs/` is deleted.
The JSON documents are rewritten every run and
carry no timestamp, so they are deterministic too.

**Max detail.** The catalog carries `maxDetail: true` for the vehicles whose max level has a
file of its own, `js-max/<id>.js` ([max-detail.md](max-detail.md)). A design may instead
supply `buildMax`, exported from its own JS module and checked against a 10,000-triangle cap
and the flicker guard; none does today. Default thumbnails, source trees,
metadata triangle counts and exports continue to describe full detail.

**Guarded.** Before anything is written, every design is checked for z-fighting
faces; one that would flicker fails the build with a `ZFightingError` naming the
design, the two materials and the plane, and the export is left as it was. See
[skyscrapers.md](skyscrapers.md) ("Flicker").

## `skyscrapers.meta.json` (the import contract)

The same top-level shape as the webapp's `db/buildings/buildings.meta.json`:

```json
{
  "note": "Generated by rail-island-factory ...",
  "count": 10,
  "buildings": [
    {
      "id": "sky-glass-office",
      "title": "Glass Office Tower",
      "category": "Skyscrapers",
      "group": "skyscraper_c",
      "js": "sky-glass-office.js",
      "thumb": "sky-glass-office.png",
      "defaultScale": 1,
      "license": "CC0",
      "author": "Rail Island",
      "source": "Rail Island"
    }
  ]
}
```

`js` and `thumb` are file names within the export's `js/` and `thumbs/`. A
building with plaza or block rules also carries `game`
([game-properties.md](game-properties.md)). The
entry is built by `metaEntry()` in `generator/catalog.ts` from a design and its
family's catalog fields: `SKYSCRAPER_CATALOG` for the skyscrapers, the design's own
`catalog` for the churches, cathedrals, landmarks and stations (category
`Historical` / `Station`, their game pool and the `defaultScale` of the webapp model
they reproduce - [reproductions.md](reproductions.md)). The file keeps its name
from when it held only skyscrapers; `BUILDINGS` in `generator/generate.ts` lists
what goes into it. The webapp's `pnpm import:factory` mirrors `js/`, `thumbs/`
and the meta files into its `db/procedural/`; changing a field here is a contract
change for that importer. **A draft or an inbox model** - a model not yet confirmed into the catalog
(`generator/catalogModels.json`) - is in no meta file, only in `catalog.json` with
`draft: true` (an inbox model also `inbox: true`), and gets no thumbnail: the site renders it in the browser
([../site/workshop.md](../site/workshop.md)).

The five parametric commercial families ([commercial.md](commercial.md)) are
also in `BUILDINGS` and this file, using `COMMERCIAL_CATALOG`: category
`Commercial`, group `comm_classic`, scale 1 and their declared parameters.
One default thumbnail represents each family; the JS model builds the 600 variants
per family on demand. These are original models rather than replacements of
the webapp's `comm-building-a` through `-n` ids.

The six old-town houses ([old-town-houses.md](old-town-houses.md)) are in `BUILDINGS` too, with
`OLDTOWN_CATALOG`: category `Old town`, group `oldtown`, scale 1; `OLDTOWN_GRAND_CATALOG` the
same in group `oldtown_grand` (the tower house and the palace).

The two panel houses ([panel-houses.md](panel-houses.md)) are in `BUILDINGS` too, with
`PANEL_CATALOG`: category `Panel houses`, group `panel`, scale 1.

## `village.meta.json`

The village houses ([village.md](village.md)) are buildings of their own
family: `exportMeta(VILLAGE_HOUSES)` writes them in exactly the
`skyscrapers.meta.json` shape, under `buildings`, each entry with the fields of
`VILLAGE_CATALOG` (category `Village`, group `village`, `defaultScale` 1) and
its `params`. In `generate.ts` they are the one family whose `meta` is
`village`, so they are not among `BUILDINGS`. A separate file lets the game
import the houses into its village pool without touching the other buildings.
## `vehicles.meta.json`

The vehicles ([vehicles.md](vehicles.md)) are not buildings, so they get their
own file, built by `exportVehicleMeta()`: the same `note` and `count`, and the
same entry shape under **`vehicles`** instead of `buildings`, with the fields of
`VEHICLE_CATALOG` (category `Road vehicles`, group `truck`, `defaultScale` 1) or a
design's own `catalog`: `Rail vehicles`, and for the reproductions of the webapp's
models `Aircraft`, `Ships` and `Cable car` ([reproductions.md](reproductions.md)).
`ALL_VEHICLES` in `generator/generate.ts` lists what goes into it. A
building import reading `skyscrapers.meta.json` therefore never sees a truck.
Every vehicle entry carries `game`: its weight, power, top speed and
acceleration, and where they apply its size factor, draft, rope and sill heights,
airport class and per-variant figures ([game-properties.md](game-properties.md)).
A vehicle design without them fails the build. Every vehicle entry also carries `tokenPrice`, its
rail-token price, and so do the landmarks' entries in `skyscrapers.meta.json`
([token-prices.md](token-prices.md)). A vehicle whose fact table names a country
carries **`country`**, its lower-case ISO 3166-1 code (or `su` / `dd`,
`generator/factTable.ts`): the game's vehicle pickers filter by it and name it in the
player's language (the two historical codes through the `country.<code>` text,
[text.md](text.md)). A generic model carries none.

A **locomotive** (group `loco`) or a **unit** (group `unit`: powered and carrying
passengers - the electric and diesel multiple units, the railcars, the ICE 1 and
TGV sets) also carries `traction`: `electric`, `diesel` or `steam`. Its catalog
fields set it (`ELECTRIC_LOCO_CATALOG`, `DIESEL_LOCO_CATALOG`, `STEAM_CATALOG`,
`EMU_CATALOG`, `DMU_CATALOG`, `STEAM_RAILCAR_CATALOG`). A **tram** carries one
too: `electric` (`TRAM_CATALOG`), `steam` (the steam tram) or `cable` (the San
Francisco and Dunedin cable cars). Every **metro** train (group `metro`) carries
`electric`: its fields state none, being fed by a third rail, and the export adds it
(`tractionOf`); the site draws no wire over it (`sceneryOf`). Every **animal-drawn** vehicle - a horsecar, a
horse railway's coach or wagon, a road coach - carries `animal`
([animal-drawn-vehicles.md](animal-drawn-vehicles.md)); the game and the site file
them under an Animal pill and chip by it. No other entry has the key.

A **parametric** model's entry also carries `params`: its enum parameters as
`{ name, title, values: [{ value, title }], default }`. Its thumbnail and
source tree are the default build; the JS model builds the other combinations
([parameters.md](parameters.md)). A fixed model's entry has no `params` key.

Every entry of the buildings', village, vehicles' and props' meta files carries
`lodParams`: the parameters its LOD depends on, in `params` order (`[]` for a
fixed model); the game builds the LOD with every other parameter at its default.
Every building's entry also carries `superlod`, the stand-in the game draws before
its LOD is built. Both are described in [lod.md](lod.md) ("Shared LODs",
"Superlod").

A building whose street door is glazed also carries `entrances`, where its doors are for
each facade variant ([entrances.md](entrances.md)).

A **road or rail vehicle** (category `Road vehicles` or `Rail vehicles`,
`SIDE_VIEW_CATEGORIES` in `catalog.ts`) also carries `thumbSide`: its thumbnail
is a side view, and this is what it spans - `widthM` (the length and both
margins), `heightM` and `bottomM` (the bottom edge's height, the rail at 0), in
metres, to 0.1 mm. The game uses it to show the image in place of rendering the
default variant itself, to scale beside the cars it renders (see "Thumbnails" below).
Every other entry has no `thumbSide` key and a square thumbnail.

A **rigged** vehicle - every road and rail vehicle - also carries
`rig`: the node names (of the JS model's group) of its steered front wheels (road vehicles), a rail
vehicle's supports (where it rides on the track, its turning bogies' nodes) and,
for an articulated vehicle, of its sections and joints, with the pivots, limits and
joint shapes the game needs to move them ([vehicle-rig.md](vehicle-rig.md)). The same
object is the built group's `userData.rig`.

Every vehicle also carries `rider`: where the game's avatar sits riding it, a point
on its roof in the model's frame, measured by the build ([rider-seat.md](rider-seat.md)).
An aeroplane with a drawn door carries `door` too: the middle of its forward left
main-deck door's sill, where the game's jet bridge docks, measured the same way
([boarding-door.md](boarding-door.md)).
The buses take `BUS_CATALOG` (category `Road vehicles`, group `bus`), the trams
`TRAM_CATALOG` (`Rail vehicles`, group `tram`) and the metro car `METRO_CATALOG`
(`Rail vehicles`, group `metro`) ([trams.md](trams.md)).

## `characters.meta.json`

The characters (`CHARACTER_DESIGNS`, [characters.md](characters.md)) are neither buildings,
vehicles nor props, so `exportCharacterMeta()` writes them a file of their own: the same `note`
and `count`, the same entry shape under **`characters`** (category `Characters`, group
`character`, no `defaultScale`: metres, as a vehicle), each with `character` - `height` and
`bounds` of the default build at rest in metres, the `clips` by name in the model's order,
`facing` (`"+x"`) and `seat` (the hips' height seated). No other meta lists a character.

## `catalog.json` (the site's data)

`{ version: 1, records: CatalogRecord[] }`, one record per design - the
skyscrapers, then the vehicles. A record is its meta entry plus what
only the build knows: `thumbUrl` (site-relative), `thumbBytes`, `jsUrl`, `jsBytes`, `jsGzipBytes` (the standalone JS model, [js-format.md](js-format.md); gzip sizes are gzip -9), `jsHash` (the first 16 hex digits of the JS model's SHA-256, which keys the site's cached variant thumbnails), `triangles`, `vertices`, `primitives` (draw calls), `materials`, and
the bounding-box extents `sizeX`/`sizeY`/`sizeZ` in metres (before
`defaultScale`), rounded to the millimetre, and `references`: the source images
as `{ name, url, bytes }` in name order (`name` is the path within the assets
folder, `url` is `refs/<id>/<name>`), empty for a design without any. A road or
rail vehicle also carries `scenery` (`sceneryOf`): the way the site's viewer draws
under it (`rail`, `road` or `tram`) and, over an electric one or a tram, `wireTop`,
the wire's underside; a cable car cabin carries `ropeway` scenery, the line preview it
is shown on and the stations and counts it offers ([../site/catalog-site.md](../site/catalog-site.md)). A vehicle
an OpenTTD GRF can hold also carries its OpenTTD figures, resolved, as `openttd`,
for the site's GRF export and OpenTTD view only; the game's meta files do not
([../site/openttd-export.md](../site/openttd-export.md)).

The counts come from `generator/glbStats.ts` over the in-memory GLB: vertices and
primitives from the JSON chunk, triangles and the box from the decoded triangle
soup (`glbTriangles.ts`), so a node transform is honoured. There is no GLB size:
the export has no GLB.

## Thumbnails

`generator/renderGlbThumb.ts` is an offline software rasterizer (pngjs, no WebGL,
no browser) with 3x supersampling and coverage kept as alpha. Only
`baseColorFactor` is read; the mesh builder writes no textures. It has two views,
chosen by the design's catalog category (`isSideViewCategory`, `catalog.ts`):

- **The side view** - every road and rail vehicle. The game's own side
  thumbnail, framed exactly as the webapp's `src/models/modelThumbRender.ts`
  frames it, so the webapp can ship this image for the default variant instead of
  rendering it: orthographic, seen from the flank the game shows (the factory's
  -Z side, as the game turns the vehicle round to nose-at-min-X), **nose on the
  left**, at a fixed **32 px per metre** (`SIDE_PX_PER_M`; twice the game's 16, which
  the webapp's import scales down to), over a fixed height window from 0.3 m below
  the rail to 6.0 m above it - clear of a raised collector at 5.88 m (`SIDE_BOTTOM_M`, `SIDE_TOP_M`) and the vehicle's length
  plus 0.3 m each side (`SIDE_MARGIN_M`). Every side image is therefore 202 px tall
  and its width is to scale; one longer than 128 m is drawn smaller so it stays
  within 4096 px (`SIDE_MAX_PX`). The light is the game's: ambient 1.2 and a
  directional 1.5 from the front, above (three.js units, diffuse colour / pi). The
  window, the margins and the light are the webapp's numbers - change them only
  together with it.
- **The three-quarter view** - everything else (buildings, ships, aircraft,
  cable car cabins): a 512 px square from `(0.8, 0.7, 0.9)`, auto-framed so the
  bounding box fills 90 % of the frame, lit by an ambient term plus a key and a
  fill light - the same setup as the game's in-app building thumbnails.

The renderer reads GLB bytes - the build hands it the in-memory GLB, never a
file. What a side image spans is the meta entry's `thumbSide` (above);
`glbSideFrame` works it out without rendering, for a design whose thumbnail was
not re-rendered. Standalone, by design id (built in memory) or a `.glb` file:

```bash
pnpm exec tsx generator/renderGlbThumb.ts proc-building-sky-pagoda /tmp/pagoda.png 256
pnpm exec tsx generator/renderGlbThumb.ts proc-vehicle-cd-150 /tmp/cd150.png side
```

A vehicle's interior is hidden at rest, so the thumbnails, `glbStats` and the
catalog's `triangles` leave it out (`collectTriangles` skips the nodes marked
`extras.interior` unless asked; [interiors.md](interiors.md)). For a headless look
inside, `renderGlbThumb(glb, size, opts)` takes `ThumbOptions`: `interiors` to draw
them (pose the door clips open with `poseGlb` first), `cutAbove` to cut the model
away above a height, `xRange` to frame one car of a set, `view` for another viewing
direction, `cull` to leave out back faces but a double-sided material's, as the game
draws them (`Tri.doubleSided`).

`test/thumbnails.test.ts` pins the side framing (scale, height window, nose on
the left); `test/export.test.ts` checks every exported thumbnail against its
entry's `thumbSide`.

### Contact sheet

`generator/contactSheet.ts` puts many thumbnails on one labelled PNG, on an opaque
background, so a model's variants or a set of models can be sent to the user in
the chat as a single image (AGENTS.md, "Show the user the model"). It is a review
tool only; the build does not call it. A source is a design id, a prefix of ids
ending in `*`, a design with parameters (`id?name=value&...`, checked against its
`params`), or a `.glb` or `.png` file (a before render, a reference photo):

```bash
# every variant the tests build (coverageCombinations) - can be many
pnpm exec tsx generator/contactSheet.ts /tmp/shop.png --variants proc-building-commercial-shop
# only the named parameters combined, the others at their defaults
pnpm exec tsx generator/contactSheet.ts /tmp/shop.png --vary finish,awning proc-building-commercial-shop
# a family side by side, and one design with parameters
pnpm exec tsx generator/contactSheet.ts /tmp/cd1.png 'proc-vehicle-cd-1*' 'proc-building-commercial-shop?storeys=2'
```

`--view auto` (the default) picks the build's view per design (side for road and
rail vehicles); `--view 3q` or `side` forces one. Side views on a sheet share one
scale, shrunk so the longest fits a cell, so lengths compare; three-quarter views
are rendered at the cell size. `--cols` and `--cell` (px, default 384, or 800 with
side views) set the grid. Each label is the id and the parameters that differ from
the defaults, in a built-in 5x7 pixel font (upper case); `--no-labels` leaves them
out (the README's showcase images, `docs/images/`, are made so). Above 24 images it warns
that the sheet is too dense to read; narrow it with `--vary` or split it.

The README's two images do not follow model changes by themselves; render them again with:

```bash
pnpm exec tsx generator/contactSheet.ts docs/images/showcase-buildings.png --no-labels --cols 4 --cell 220 \
  proc-building-prague-castle-st-vitus proc-building-tower-eiffel proc-building-village-alpine-hut \
  proc-building-sky-twisted proc-building-st-basils-cathedral proc-building-comm-corner-shop \
  proc-building-industry-wind-turbine proc-vehicle-boeing-747
pnpm exec tsx generator/contactSheet.ts docs/images/showcase-vehicles.png --no-labels --cols 2 --cell 440 \
  proc-vehicle-cd-150 proc-vehicle-tatra-t3 proc-vehicle-csd-475-1 \
  proc-vehicle-karosa-renault-citybus-18m proc-vehicle-jr-kiha40 proc-vehicle-tatra-815-tipper
```

## Industry migration manifest

`industry-migration.json` lists the 35 audited Industry source IDs and their
suggested procedural family and parameters. It is exported for a separate,
explicit game import; it does not change saved maps. See [industry.md](industry.md)
for scale, emitter, collision and animation migration requirements.

The additional [Commercial street families](commercial-streets.md) also use this
buildings export. Their legacy inventory is not an active game migration.

## Procedural export contract

All current export IDs use `proc-building-` or `proc-vehicle-`; source/reference
names in older tables identify the original models. See [legacy-mapping.md](legacy-mapping.md)
for the authoritative ID, scale and runtime conversion contract. Ground vehicles
have no exported `defaultScale`; buildings, aircraft and ships use 1 except the
Eiffel Tower (0.55) and National Stadium (0.5) placement exceptions.
