# The standalone JS model format

**Covers** - the model as the export ships it: `export/js/<id>.js`, one ES module with no imports whose
`build(THREE)` returns a `THREE.Group`; how it is bundled, what it contains, how it relates to the build's
in-memory GLB, and the measured sizes.
**Code** - `generator/jsModel.ts`, `generator/threeBuilder.ts`, `generator/meshCore.ts`, `generator/passengerHints.ts`,
`generator/generate.ts` (`generateJsModels`), `generator/buildCaches.ts`, `generator/facetMiss.ts`, `test/jsModel.test.ts`
**See also** - [loads.md](loads.md), [vehicle-rig.md](vehicle-rig.md), [parameters.md](parameters.md), [export.md](export.md), [skyscrapers.md](skyscrapers.md), [vehicles.md](vehicles.md),
[../site/catalog-site.md](../site/catalog-site.md)

## What it is

A model is a procedural program, so the compact file is the program: `export/js/<id>.js` is the design's own
code, bundled with only the geometry it uses and minified. It is the **only** form of the model the export holds:
the game and the site both build from it, and there is no GLB file. (The build still writes each design to GLB
bytes in memory, for its own analysis - [export.md](export.md).)

"Only the geometry it uses" depends on tree-shaking: the bundle imports the build function through the family's
source module, and esbuild keeps every module-level statement it cannot prove pure, with all it reaches. A
family registry built with spreads or calls (`vehicles.ts`'s `VEHICLES`, which spreads the coaches and wagons)
is therefore wrapped in a function marked `/* @__PURE__ */`, and a module-level table is written as literals
(`letters.ts`'s glyphs), so a coach's bundle carries no locomotive.

```js
import build from "./sky-pyramid.js";
import * as THREE from "three";
scene.add(build(THREE)); // a THREE.Group named after the model id
```

- **No imports.** The three.js namespace is passed in, so the file works with any three.js copy and bundler.
  It needs `Group`, `Mesh`, `BufferGeometry`, `BufferAttribute` and `MeshStandardMaterial`.
- **The Group.** Metres, +Y up, base at y = 0, like the in-memory GLB. One `Mesh` per material in material-name order
  (mesh and material carry the material's name), non-indexed triangle soup with flat per-face normals. Colours
  are the palette's sRGB hex, so three's colour management converts them to the linear value the GLB stores.
  A model with parts (the truck, the buses, [vehicles.md](vehicles.md)) has a `Group` per part, named after it and
  positioned at its pivot, its meshes relative to that pivot - the GLB's nodes, nested as they are (a steered
  wheel inside its body).
- **The rig.** A rigged vehicle's group carries `userData.rig`, and its module also exports `pose`,
  `renderJoint`, `steerAngles`, `steerLock` and `jointTriangles`: the code that turns its wheels, bends its
  sections and re-draws its joints ([vehicle-rig.md](vehicle-rig.md)).
- **Surfaces.** A material built with `surfaceMaterial` names a surface the game binds a photo to: its
  meshes carry a `uv` attribute (box projection in model units, `surfaceTile` per repeat) and the group
  carries `userData.surfaces`, material name -> surface id ([surfaces.md](surfaces.md)). Other meshes have
  no UVs.
- **Lamps.** A vehicle that draws a lamp material carries `userData.lamps`: each lamp material's role, lit
  colour and intensity, and `midX`, which splits its front lamps from its rear ([lamps.md](lamps.md)).
- **See-through.** A material made with `seeThrough(spec, opacity)` (`meshCore.ts`: a rotor's or a
  propeller's blur disc, [animation.md](animation.md#spin)) carries `opacity` - the GLB's material
  is `alphaMode` BLEND with it as the base colour's alpha - and `jsMaterial`, the options the JS
  model hands its MeshStandardMaterial as they are (`transparent`, `opacity`, `depthWrite: false`).
  The options are palette data rather than code in the builder because every model's JS bundles
  the builder (`test/catalogSweep.ts` keeps each JS under its GLB's size).
- **Glass.** A vehicle's window glass material - a palette entry with `glass: true` (a windscreen, a side
  window, a tinted visor, frosted toilet glass) - carries `userData.glass = true`, and the game draws it
  with a reflection of the sky. The GLB does not carry the flag. Every vehicle family marks its glass in its
  palette, and `test/glass.test.ts` fails on a vehicle that draws an unmarked material named like glass.
  A **building's** window glass carries the same flag, by which the game lights its windows at night
  (it draws no reflection on them). Glass that is no window - a canopy, a parked van's cab, a distant
  model's glazed wall - says so with `glass: false`; the same test fails on a building that draws a
  material named like glass, a window or a pane and states neither.
  An LOD's glass (`LOD_GLASS`, [lod.md](lod.md)) stays unmarked, and the game draws the low level
  plain whatever it carries (an LOD that reuses a full palette's entry, like a truck's `visorTint`).
- **Emitters.** A model that smokes, steams or flares carries `userData.emitters`, the mouths of its
  stacks for the parameters it was built with; a fountain carries `userData.fountain`, its pools and
  jets ([emitters.md](emitters.md)).
- **Passenger hints.** A structure preview that sets them (`setPassenger`, `generator/passengerHints.ts`)
  carries `userData.passenger`: the passenger's eye height above the walkable surface and, on a railway
  station page, its tracks - the site's passenger view reads them ([previews.md](previews.md)). Only
  such a design's bundle holds the code that copies them in; the GLB does not carry them.
- **Animations.** The group's `animations` holds the GLB's clips as `THREE.AnimationClip`s (a steam
  locomotive's `running`, the wind turbine's `wind`, the pumpjack's `pumping`, [animation.md](animation.md)),
  and `userData.clipDrives` says what plays each, by clip name: a `time` loop, the `distance` travelled
  at a reference speed, or a `state` the consumer scrubs to (a pantograph's `pantograph<n>`). An animated model's namespace also needs `AnimationClip`,
  `QuaternionKeyframeTrack` and `VectorKeyframeTrack`.
- **Interiors.** A passenger vehicle's group carries `userData.interiors`, each interior part's name
  and the `door` clips that reveal it; its interior Groups are built hidden (`visible = false`), for the
  consumer to show while one of those doors stands open ([interiors.md](interiors.md)).
- **Loads.** A freight vehicle's group carries `userData.loads`, `[{ part, commodities }]`: each load
  part (`load-<commodity>`, `load-<commodity>-<car>`) and the commodities it stands for. Its load Groups
  are built hidden, each pivoted on the bed it rests on, for the consumer to show the one whose
  commodities hold what the vehicle carries, `scale.y` its fill (0..1) ([loads.md](loads.md)).
- **Parameters.** The module also exports `params`, the design's enum parameters (`[]` for a fixed design),
  and `build(THREE, params)` builds any combination of their values; `build(THREE)` builds the defaults, the
  GLB's model, and an unknown name or value throws ([parameters.md](parameters.md)).
- **Vertex colours and double-sided materials.** A model drawn with `MeshCore.triShaded` (the trees' baked
  light and shade, [trees.md](trees.md)) carries a `color` attribute per mesh and its materials set
  `vertexColors` (the GLB's `COLOR_0`: linear multipliers of the material colour); a material spec with
  `doubleSided` (a palm's fronds) is `THREE.DoubleSide` (the GLB's `doubleSided`), so a namespace passed in
  must carry `DoubleSide`: without it the fronds draw one-sided, visible only from below. Other models are
  unchanged.
- **The coarse level.** A tree's module also exports `buildCoarse(THREE)`, its third and coarsest level
  ([lod.md](lod.md)). The game takes its trees from `woods.js` instead, every species and woods type in one module
  ([trees.md](trees.md)); the per-species files are the catalog's and the site's.
- **A full tree's leaves.** Its `foliage` material is bare leaf cards, plain quads until
  `tree-cards.js` puts leaves on them ([leaf-cards.md](leaf-cards.md)).
- **Max detail.** A design with `buildMax` exports `buildMax(THREE, params)` and
  `maxTriangleBudget` (10,000). No design sets it today; a vehicle's max level
  is in a module of its own ([max-detail.md](max-detail.md)). It is optional,
  does not change the default `build` or its boolean LOD argument, and sets
  `group.userData.lod` to `"max"`. The site advertises it with `maxDetail: true`.
- **Build caches.** A design whose code keeps caches between builds (a cab face's skins and scans,
  [shinkansen.md](shinkansen.md)) also exports `releaseCaches()`, which empties them; see "Build caches" below.
- **The same triangles.** The positions and normals equal the GLB's, not an approximation: it is the same
  algorithm running on the same geometry code.

## How it is built

`generator/meshCore.ts` holds the geometry: the ring helpers and the primitives (`tri`, `quad`, `cap`, `loft`,
`prism`, `spire`, `sweep`, `box`, `slab`, `facets`), `scope` and `part`. Two classes extend it:

| Class | File | Adds |
|---|---|---|
| `MeshBuilder` | `meshBuilder.ts` | the recorded source tree ([source-tree.md](source-tree.md)) and `toGlb` |
| `MeshBuilder` (lean) | `threeBuilder.ts` | `toGroup(THREE, name)` |

`jsModel.ts` bundles one design with esbuild: an entry imports the design's build function (each design is an
exported function of `skyscrapers.ts` or `vehicles.ts`) and exports `params` and `build(THREE, params)`; a plugin resolves the
design's `./meshBuilder.ts` import to `threeBuilder.ts`, so the recorder and the GLB writer never reach the
file. Two more plugins leave optional code out: the surface UVs of a design that names no surface, and the
interior code of a design that draws no interior (`noInteriors`, [interiors.md](interiors.md)), each swapped for
no-ops. Output is minified ES2022 with a one-line banner, deterministic, and rewritten only when its text changed.
`pnpm build:models` writes it after the thumbnails (`generateJsModels`) and deletes the file of a dropped design.

A design must therefore stay free of Node-only imports and of anything that differs between runs.

### Only the design, not its family

A source module holds a whole family, and beside each design's functions stand constants worked out by calls
(`const RAJ = wagonOf({...})`). esbuild keeps such a constant even when nothing reads it, and with it every function
it names, so one wagon's file used to carry every wagon (412 kB, now 66 kB; one steam engine's 875 kB, now 116 kB).
The plugin `lazyModules` (`generator/lazyModule.ts`, `test/lazyModule.test.ts`) wraps every module-level constant
whose value takes work in a call marked pure, which esbuild drops when the constant is unused. Two rules follow:

- A module-level constant's initialiser only works out its value. Code that has to run is a statement of its own.
- A kit draws an optional feature through a function the design hands over, not by a switch on its name: a kit that
  names every feature puts them all in every file (`treeKit.ts`: `sprays.volume`, `barkDashes.draw`).

### Build caches

A module-level cache that speeds up building many combinations of one design is made with
`buildCache()` (`generator/buildCaches.ts`), never a bare `new Map()`. Every bundle is bundled once with an
esbuild metafile; when `buildCaches.ts` reached its output, it is bundled again with
`export { releaseCaches } from "./buildCaches.ts"` (and a banner sentence saying so). Any other bundle is
unchanged. `releaseCaches()` empties every cache the module keeps; later builds work the entries out afresh,
to the same bytes. A host that imports design after design in one process - the game's asset build, which can
never unload a module - calls it when it is done with a design. Held to the end, the 84 bundles with cab faces
each kept up to 48 skins and scans, about 2 GB in all, and ran the game's CI build out of memory.

## Build time

The game builds these modules while the player waits, so a design keeps its build short. What made designs slow,
and the way out that keeps every byte:

- **A search per surface point** (a nose's depth found by bisection): work out what depends on the height alone
  once, before the search (`deIce2Nose.ts` `noseDepth`), and never nest one search in another.
- **Every facet tried for every point** of a decal laid on a nose: skip the facets whose bounding box misses it
  first (`generator/facetMiss.ts`, `test/facetMiss.test.ts`).
- **The same head drawn twice**: share its scan (`NoseScan`, `cabNose.ts`).
- **Pairs tried again after every join**: remember the ones that failed (`atWestbahnKissPaint.ts` `joined`).

## Sizes

`pnpm build:models` prints JS and gzipped JS per model, and `catalog.json` carries them (`jsUrl`, `jsBytes`,
`jsGzipBytes`); the site's table lists the JS size and the model page both. The GLB columns below were measured
when the export still wrote GLB files, for comparison:

| Model | GLB | GLB gzip | JS | JS gzip |
|---|---|---|---|---|
| veh-american-truck | 356 kB | 31 kB | 11.5 kB | 4.5 kB |
| sky-brick-residential | 214 kB | 17 kB | 5.9 kB | 2.6 kB |
| sky-bullet | 151 kB | 27 kB | 5.3 kB | 2.4 kB |
| sky-pyramid | 36 kB | 4.1 kB | 5.0 kB | 2.2 kB |

Those are early, simple designs; about 20 kB of every file is now the shared geometry code, and a detailed vehicle
with its kit comes to 50-130 kB. The saving is largest for the detailed models and smallest, against gzip, for the
simplest ones. The cost is that the file is code: loading it runs the design (milliseconds) and the consumer
trusts the factory's build.

## Tests

The catalog sweep (`test/catalogSweep.ts`) loads each design's bundle, builds it with the real three.js and compares every triangle
(world space, per material), the colours, the clips and the rig with the design's GLB, and checks the file has no import
and no Node API and is smaller than the equivalent full-detail and LOD GLBs together. `test/jsModel.test.ts` checks that a bundle
is deterministic, that the recorder and GLB writer are absent, that only a bundle with build caches exports
`releaseCaches`, and that `generateJsModels` writes, skips and prunes.

## Low level of detail

Every standalone JS model accepts `build(THREE, params, lod = false)`. Set the third
argument to `true` for its budgeted distant mesh. The factory detail view exposes
this through **Low level of detail** and reports the preview triangle count.
LOD rig posing is static; full-detail models and source trees are unchanged.
See [lod.md](lod.md) for budgets, geometry and verification.
