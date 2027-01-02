# Agent Instructions

**Rail Island Factory** generates procedural models for Rail Island and hosts their
catalog at `factory.railisland.com`. The game repository, `rail-island-webapp`,
imports the generated JS models, thumbnails and metadata from the export folder.
The factory owns the models and their game properties (docs/models/game-properties.md);
the game consumes them. **No GLB file is written**: GLB bytes are generated only
in memory for thumbnails, stats, checks and tests (docs/models/export.md).

## Documentation (`docs/`)

All documentation lives in **`docs/`**, indexed by hand in `docs/README.md`; the
root `README.md` is a landing page only. **When you change behaviour, update the
document that owns it in the same change.** Conventions:

- One file, one subsystem, about 600 lines at most.
- Every file opens with `# Title` and three lines - **Covers**, **Code** (the
  source paths it documents) and **See also**.
- A new file gets a row in `docs/README.md` in the same change.
- Cross-references are relative paths between documents. English only.
- `docs/specs/` and `docs/impl/` are planning records, not reference.

## Stack

- **TypeScript (strict)**. `generator/` is Node-only, run with `tsx`.
- The site is **Solid** (`solid-js`) + **Vite**, three.js for the 3D preview. Do
  not use React APIs; use signals, `createEffect`/`onMount`/`onCleanup`,
  `<Show>`/`<For>`/`<Switch>`, do not destructure props, `class` not `className`.
- Tests are **Vitest** under `test/`. Package manager is **pnpm**.
- Hosting is an assets-only **Cloudflare Worker** (`wrangler.jsonc`), deployed by
  `.github/workflows/deploy.yml` on every push to `master`.

## Rules

- **`src/` may import only types from `generator/`** (`generator/catalog.ts` has
  no `node:` imports). Generator code must never reach the browser bundle.
- **Model ids are stored in the game's saved maps** - never rename a shipped one.
- **Output stays deterministic**: no timestamps, no unordered iteration in what is
  written. A design's JS model and in-memory GLB bytes must not change unless the
  design changed.
- **Every design supplies its own low level of detail** (`buildLod`, exported from
  its source module; docs/models/lod.md): there is no generic fallback. Reuse the
  family's LOD adapter or the shared kit (`generator/lodKit.ts`).
- **Every vehicle an OpenTTD GRF can hold states its OpenTTD facts and presets**
  (introduction year, capacity, cargo, refits, climates, a train's rail type; the
  presets the one-click download exports) in `generator/openttdTable.ts`; the build
  fails without them (docs/site/openttd-export.md, docs/models/openttd-figures.md).
  A new vehicle adds its entry in the same change, and `pnpm openttd:ids` gives it
  (and any new preset or formation) its ids in `generator/openttdIds.json`, which
  is committed with it. **OpenTTD ids are stored in players' saved games**: never
  edit or reuse an id there; a renamed preset or formation keeps its ids through
  an alias.
- **Every building and vehicle states its passengers and cargo** (docs/models/traffic.md):
  a building's residents, jobs and cargo in `generator/trafficTable.ts`, a vehicle's seats
  and cargo in `generator/capacityTable.ts` (`generator/capacity/`), never on the design;
  the build fails without them (Station and Decor buildings, locomotives and cable car
  machinery excepted). A new design adds its entry in the same change. Cargo class ids
  are stored in players' saved games: never rename one.
- **Every vehicle states its game properties** (`game` on the design: weight,
  power, maxspeed, accel); the build fails without them.
- **`export/` and `dist/` are generated and gitignored.** Never commit them.
- **`build-cache/` is generated and committed** (docs/guide/build-cache.md): every
  design's build facts and the confirmed models' thumbnails, keyed on their inputs.
  After a model change run `pnpm build:models` and commit `build-cache/` with it;
  `pnpm test` fails while it is stale. Never edit it by hand. It holds a file per
  design, so merges of branches that changed different designs need nothing; when a
  merge does conflict in it, run `pnpm cache:resolve` (rebuilds only the stale
  designs) instead of regenerating it whole.
- The site UI is **English only**, but every text the game shows from the factory -
  model titles, parameter titles and values, set type names and descriptions,
  woods and species names, categories - is **exported in the game's 15 languages**
  (docs/models/text.md). A change that adds or rewords such text carries all 13
  translations in `text/<code>.json` (the `translate-text` skill); `pnpm test`
  fails on any gap. Proper-noun titles go to `text/verbatim.json`.
- **Set ids are stored in the game's saved maps** like model ids (structure types,
  rail and road types, block types; docs/models/sets.md): never rename a shipped
  one - retire it with an alias in the registry. A landed set module imports
  nothing and types every export; a change that redraws a shipped type moves its
  pins (`pnpm sets:pins`, test/setPins.test.ts) - make that change on purpose.
- **Sounds** (docs/models/sounds.md): a model's horn, engine or bell is exported as
  `game.sounds`, a rail-island-music design id per slot with its character values pinned.
  A vehicle's slots are derived from its traction and weight; anything else is stated in
  `generator/soundTable.ts`, never on the design (that would rewrite its module's models).
  `sounds/` is the imported copy of the designs (`pnpm import:sounds`): never edit it.
- **Cabs** (docs/models/cabs.md): every vehicle's meta entry names the driver's cab and
  passenger interior the game shows round its cameras, by the rule in
  `generator/cabMapping.ts`; an exception goes in `generator/cabTable.ts`, never on the
  design. The build fails for a vehicle with a driving place no rule covers. The artwork
  (`generator/cabs/`) holds no text: the game writes every word and number itself.
- **Props** (docs/models/props.md) are the fixed models the game's structures place
  (`proc-prop-*`: a shed, a crane, a tower): drawn in studs from the game's box
  vocabulary, materials named `<kind>#<rrggbb>`, listed in props.meta.json only.
- **Inbox, drafts and the catalog** (docs/site/workshop.md): a model whose id is in
  `generator/catalogModels.json` is confirmed; one in `generator/draftModels.json` is a
  draft (site section Drafts); one on neither list is in the Inbox. Only confirmed models
  reach the game's meta files. A new model starts in the Inbox: add it to no list. Move an
  id to drafts or to the catalog only when the user says so; a draft id may be removed
  freely, a confirmed id never. No id is on both lists, and draftModels.json names only
  existing models (the build fails otherwise). A model's web links
  (sources beside its images) go in `generator/linkTable.ts`.
- **Every change of a model is recorded** (docs/site/model-history.md): append an entry to
  the model's history in `generator/historyTable.ts` in the same change - the date, whether
  it was created, rebuilt or changed, the AI model that did it with its version
  ("Claude Opus 5.6"; the model really used, not assumed), the user's request reworded in
  one short sentence, and the triangle `budget` it was made to (required for created and rebuilt). The site shows it publicly: no personal details. Never edit an old
  entry and never backfill one. `pnpm models:older-than 5.6` lists models by the version
  that last made them.
- Every bug fix ships with a regression test in the suite that owns the behaviour.
- Use ASCII in code and comments; no emoji.
- **Source inspiration is stored in git.** Every reference a model is built
  from - a user-supplied GLB or photo, a downloaded photo or drawing - lives in
  `assets/<name>/` (one folder per model, named after it), is listed in
  `assets/<name>/SOURCES.md` (file, origin or URL, author, licence, use) and is
  committed with the model; the design points at it with `references: "<name>"`.
  `assets/_tmp/` is only an inbox for user uploads: when you build a model from a
  file there, `git mv` it into the model's folder in the same change, and never
  leave downloaded references only in a scratch directory. `pnpm refs:fetch`
  downloads Commons photographs with their licences (docs/models/world-fleet.md).

## Git

- **Publishing to the game is a separate, standalone step** (the webapp's
  import of the export folder). Never do it as part of a factory change unless
  asked to.

## Skills

- **`translate-text`** (`.agents/skills/translate-text/`) - use in every change that adds
  or rewords exported text, and whenever `test/text.test.ts` reports gaps: fills the 13
  phrasebooks in `text/`.

- **`tree`** (`.agents/skills/tree/`) - use whenever a procedural tree is added or
  changed: five numbered seeds, full/low/coarse triangle budgets, leaf-card
  foliage, matching LOD silhouettes and headless previews.

- **`building`** (`.agents/skills/building/`) - use whenever a building is added or changed: row houses up to 10,000 triangles, large landmarks 20,000-30,000, references, structural detail and headless checks.

- **`station`** (`.agents/skills/station/`) - use it whenever a railway station type, the
  station kit or its site preview is added or changed: the 30,000-triangle budget for 4 tracks
  of 120 studs, the shapes beyond the box, the passenger detail, the gauge and glass rules,
  pins and headless passenger views.

- **`bridge`** (`.agents/skills/bridge/`) - use it whenever a bridge type, the bridge kit or
  its site preview is added or changed: per-length triangle budget tiers, the deck and pier
  kit, structural spans and shared cable towers, overhead members, pins and checks.
- **`airport`** (`.agents/skills/airport/`) - use it whenever an airport type, its terminal,
  its fittings or its site preview is added or changed: the per-size triangle budgets
  (30,000 for a medium airport), the one-deck rule and its fillets, paint that never lies
  on paint, the station shapes, the fence, the service area, the far level, pins and checks.
- **`road-vehicle`** (`.agents/skills/road-vehicle/`) - use it whenever a road
  vehicle model is added or changed: triangle budget by length, steered front wheels, the
  truck/trailer split, an articulated bus's sections and joints, checks.
- **`railroad-vehicle`** (`.agents/skills/railroad-vehicle/`) - use it whenever a
  railway vehicle is added or changed: a face, sides and rear that name the real type, rail dimensions, running gear, one raised
  pantograph on two-pantograph electric locomotives, and headless checks.
- **`aircraft`** (`.agents/skills/aircraft/`) - use it whenever an aircraft or an
  airline livery is added or changed: the 10,000-triangle budget, bodies and decals,
  the airframe/gear parts, liveries and headless checks.
- **`ship`** (`.agents/skills/ship/`) - use it whenever a ship is added or changed: the
  25,000/15,000-triangle budgets (4,000 for small craft), the hull kit, the house, fittings
  and cargo gear every ship carries, the waterline, OpenTTD, references and headless checks.
- **`detailed-vehicle`** (`.agents/skills/detailed-vehicle/`) - use it whenever a vehicle is built or
  reshaped from references, with the family's skill: at least three photos fetched one at a time,
  measured in px/m, a characteristic nose and cab, and a render-and-compare check loop (side at true
  scale, front, plan, windows and doors on every car, paint, roof, running gear) before reporting. When
  several vehicles are requested, one subagent per vehicle, each reviewed by the master against the photos,
  then merged with a byte-hash check and built and tested once.
- **`animal`** (`.agents/skills/animal/`) - use it whenever a draft animal (horse, donkey,
  mule, cow, camel, elephant: the animals of the animal-drawn vehicles and the Animals catalog)
  or its team drawing is added or changed: the 5,000-triangle budget (a team's animals 10,000
  together), a knee or hock and a fetlock on every leg, visible eyes and a recognizable face,
  the gait and headless checks. Not for the walk mode's character animals.
- **`model-quality`** (`.agents/skills/model-quality/`) - use it when the user asks which models are weak
  or what to improve next, or to check that a redrawn vehicle got better: scores confirmed vehicles from
  0 to 100 against their photographs (`quality/scores.json`, docs/models/quality-score.md). Quality only,
  never popularity.
- **`vlakosimdb-transfer`** (`.agents/skills/vlakosimdb-transfer/`) - use it when
  reconstructing or correcting a vehicle from vlakosimdb: XML shapes, original
  BMP measurements, comparison-table optimization and presentation to the user.

## Verify changes

`pnpm typecheck`, `pnpm test` and `pnpm build`. `pnpm test` is the **quick
suite**: every test file but the heavy ones `FULL_ONLY_TESTS` in `vite.config.ts`
lists (the whole-catalog sweeps and the largest family suites). `pnpm test:full`
runs every file, checking each design's defaults and a fixed sample of its other
parameter combinations (docs/guide/setup-and-build.md, "Quick and full").

- **`pnpm test` must finish in under 2 minutes.** A new suite that takes more than
  about ten seconds of a worker's time goes on the `FULL_ONLY_TESTS` list; a change
  that slows the quick suite past that makes it faster in the same change.
- **Run `pnpm test:full` only when the user asks for it** (it takes over eight
  minutes). Run the suites a change touches by name instead - `pnpm test
  test/buses.test.ts` (or `pnpm test buses`) runs a named suite even when it is
  full-only. A bug fix's regression test belongs in the suite that owns the
  behaviour, quick or full.
- **Do not run `TEST_ALL_VARIANTS=1 pnpm test`** (every parameter
  combination of every suite; it takes far longer) unless the user asks for it.
  To check more of a changed design's combinations, run a scratch test on that
  design alone.

For a model change, also look at `export/thumbs/<id>.png` after
`pnpm build:models`, and commit the `build-cache/` it updated.

**Headless verification only**: do not drive a real browser (no dev server +
browser automation) unless the task is about browser tooling and the user agreed
first. The user runs the browser checks.

## Show the user the model

Whenever you create a model, change one or add variants (liveries, shapes,
parameter presets), **send the user images of the result in the chat** before
you finish. The user often works from the web or mobile chat with no
development environment, so the images you send are the only way they see the
model and decide what to improve; a path to `export/thumbs/` is not enough.

- Render headlessly (`pnpm build:models` for `export/thumbs/<id>.png`, plus
  `pnpm exec tsx generator/renderGlbThumb.ts <id> <out.png> 512|side` and
  scratch copies of it with another `VIEW_DIR` for front, rear, top or
  close-up views). Write the PNGs to your scratchpad or another directory the
  user can open, never into the repository.
- Send them as files with the chat's file-sending tool (in Claude Code:
  `SendUserFile`, `display: "render"`), not only as paths in the text.
- Send at least the three-quarter view and, for a vehicle, the side view; for
  a change, a before/after pair; for variants, every variant (one image each,
  or one labelled sheet from `generator/contactSheet.ts` when there are many:
  `--vary <param,...>` or `--variants`; docs/models/export.md). Add views the change is about
  (a steered or articulated pose, a raised pantograph, a detail close-up).
- Caption each image with the model id and the view, and say in the reply what
  you would improve next, so the user can pick from it.
