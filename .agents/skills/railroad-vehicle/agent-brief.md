# Agent brief: make one rail vehicle recognisable

**Covers** - what the agent of one vehicle does in a recognition pass, from the first photograph to the report.
**Code** - `.agents/skills/detailed-vehicle/scripts/`, the vehicle's own module, `test/face-<name>.test.ts`
**See also** - [SKILL.md](SKILL.md), [detailed-vehicle](../detailed-vehicle/SKILL.md), [face surface](../../../docs/models/bus-faces.md)

**Goal**: the vehicle is named at a glance from the front, the side and the rear, without its livery.

## Set up

`git checkout -B <your branch> <base commit>` in your worktree, `pnpm install --frozen-lockfile`. Read `AGENTS.md`,
SKILL.md ("A rail vehicle must be recognisable" and your family's section), detailed-vehicle, `docs/models/bus-faces.md`,
the vehicle's document and module. Look at a finished example: `generator/ikarus200.ts`, `generator/tatraT3Face.ts`,
`generator/bristolLodekka.ts`.

## Work

1. Look at every photograph in `assets/<name>/`; drop or relabel one that shows another vehicle. Fetch what is missing
   (front, side, rear of the exact type and livery), one file at a time, `pnpm refs:fetch`; fill in `SOURCES.md`.
2. Write the feature list and the measurements (px/m) into your section of `docs/models/recognisable-trains.md`.
3. Model it, in its own module: the front first, then side, rear, roof, running gear.
4. The loop, three rounds at least: `check.mts`, then `sheet.cjs` with photo and render from the **same angle** (`ZOOM` in
   `views.mts` takes any direction), write down every discrepancy, fix. Open the images yourself every round.
5. Every value of every parameter must still build and look right: each livery, each `unit`, the train.

## Rules

- Model ids, parameter names and values stay. The other models stay byte-identical (`hash.mts` before and after);
  extend a shared kit only by an optional field, or keep the code in your module.
- 16,000 triangles a car at most (aim at 15,000), the distant model within its budget and following the new silhouette.
- `check.mts`: 0 overlaps and 0 holes in the body, for every unit and livery. Holes in the running gear: no more than before.
- The livery is a photographed one with that unit's number. Say what is guessed.
- Raised pantograph, bogie nodes, doorways, `supports`, lamps' roles and the loading gauge stay as SKILL.md says.
- Leave to the master: `generator/historyTable.ts`, `build-cache/`, `pnpm build:models`, `pnpm test` without a file name, pushing.

## Finish

Add `test/face-<name>.test.ts` for the features (not for incidental numbers), update the vehicle's document, `linkTable.ts` or
`fleetLinks.ts` when photographs changed, run `pnpm typecheck` and the vehicle's suites by name, plus `pantographs`,
`interiors`, `rolling` and `lod` suites where they apply. Commit on your branch.

Report: the features and where each shows; what changed, with measurements; paths of before/after and photo sheets (front,
three-quarter, side, rear, other cars, liveries, distant model); triangles; checks run and their results; what still
differs and what was guessed; the branch and commit.
