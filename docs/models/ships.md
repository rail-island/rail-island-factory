# Ships

**Covers** - the three procedural ships (a cruise ferry, a hydrofoil and a lake passenger ferry) that reproduce the webapp's hand-authored ship GLBs: their references, axes and datums, how they are drawn, budgets and deviations.
**Code** - `generator/ships.ts`, `generator/kometa.ts`, `generator/cruiseFerry.ts`, `generator/seegold.ts`, `test/kometa.test.ts`, `test/face-cruise-ferry.test.ts`, `test/face-passenger-ferry.test.ts`, `test/referenceModels.test.ts`, `test/models.test.ts`, `test/jsModel.test.ts`
**See also** - [reproductions.md](reproductions.md) (the reproduced reference models), [vehicles.md](vehicles.md) (the `sweep` primitive, parts), [skyscrapers.md](skyscrapers.md) (the mesh builder, "Flicker"), [source-tree.md](source-tree.md), [export.md](export.md)

## The designs

| id | title | reference GLB | photos | size (L x H x B) | triangles |
|---|---|---|---|---|---|
| `veh-cruise-ferry` | Cruise Ferry | `cruise-ferry.glb` | `assets/cruise-ferry/` | 155.0 x 46.2 x 24.9 m | about 14,000 |
| `veh-hydrofoil-ferry` | Hydrofoil Ferry | `hydrofoil-ferry.glb` | `assets/hydrofoil-ferry/` | 34.5 x 9.45 x 8.5 m | about 5,900 |
| `veh-passenger-ferry` | Passenger Ferry | `passenger-ferry.glb` | `assets/passenger-ferry/` | 35.97 x 13.78 x 8.95 m | about 9,400 |

The reference GLBs live in the webapp's `db/ships/glb/`; each procedural design
stands in for the one of the same name, so the webapp's `db/ships/ships.meta.json`
entry (`yaw`, `targetLength`, `draftFrac`) keeps working unchanged. All three are
inside 10 % of their reference's bounding box on every axis and well under the
40,000-triangle family budget (`test/referenceModels.test.ts`).
`SHIP_CATALOG` holds the catalog fields they share (category `Ships`, group
`ship`, `defaultScale` 1, CC0 by Rail Island). **The ids are stored in saved
maps** - never rename one.

## Axes and datums

The axes, bow direction and waterline are the references', because the webapp's
meta entry was measured off them:

| design | length axis | bow | yaw in ships.meta.json | draftFrac | waterline | what sits there |
|---|---|---|---|---|---|---|
| cruise ferry | +X | +X | 180 | 0.17 | y 7.8 | the white boot-top line, y 7.6 - 8.1 |
| hydrofoil | +X | +X | 180 | 0.28 | y 2.65 | 0.18 m under the top of the blue bottom paint; foils and struts below |
| passenger ferry | +Z | +Z | 270 | 0.15 | y 2.07 | the foot of the red line over the dark bottom |

Every model stands on y = 0 (the cruise ferry's flat keel, the hydrofoil's stern
foil, the passenger ferry's keel bar) and is centred on its beam. The bow
fittings the meta notes use to read the yaw are where the notes say: the cruise
ferry's bulbous bow, windlasses, foremast and anchor pockets forward (x 60 - 76),
its ensign staff aft (x -76); the hydrofoil's wheelhouse (x 5.7 - 10.9) and bow
foil (x 7.2 - 8.75) forward, the rudders (x -15.7) and propellers (x -14.7) aft;
the passenger
ferry's twin bollards (z 13.5), flag staff (z 17.5) and windscreen (z 7) forward,
its propellers and rudders (z -15.5) and ensign (z -16) aft.

## How they are drawn

Each ship has its own module: outlines of the hull (plans at a few heights, stern to
stem) joined strip by strip, so every paint line is a real edge and no two materials
share a face; decks and houses on the same outlines; panes a few centimetres proud of
their wall. Triangles are gathered per paint and turned outward before they are drawn
as `facets`. `ships.ts` holds only the family's list and catalog fields.

## Cruise ferry

M/S Amorella of 1988 (`generator/cruiseFerry.ts`, measurements in its header; `test/face-cruise-ferry.test.ts`), at 0.915 of her
size so that the box, the keel and the waterline (on the white line, y 7.6 - 8.1) stay the reference's; the beam is 7 % narrow
because the bridge wings, not the hull, fill the box. One raked, bowed front with four rows of windows from the foredeck to the
full-width bridge; a white block that keeps its height to the stern; saloon windows in groups of six panes, single cabin windows;
the glazed lounge over the promenade; six lifeboats and two rescue boats; the raked funnel; the tent-roofed bar; two stern doors.
"VIKING LINE" on both red sides and "AMORELLA" by the bow stand where the photographs show them: the line's capitals
are traced from the photograph in the module, the ship's name is in `letters.ts` with slab feet; the lozenges are plain gold, not the line's emblem.

## Hydrofoil ferry

A Soviet Kometa, drawn in `generator/kometa.ts` from eight photographs of the class (measurements in its header):
one low cabin with leaning walls and an arched roof running from the rounded, glazed bow saloon to the glazed after
bulkhead, the faceted wheelhouse growing out of the roof, the raked mast, the engine casing and long fin, landing
platforms with liferafts, and three foils (four splayed struts under the bow). White, red roof and sides, blue bottom.
Tested by `test/kometa.test.ts`. Deviations: `draftFrac` 0.28 and the old bounding box cap the height at 9.45 m
(the real mast ends near 10.5 m) and the span over the platforms at 8.5 m (really about 11 m).

## Passenger ferry

MS Seegold of 2015 (Lux-Werft; 32 x 7.8 m), the Lake Constance boat, in `generator/seegold.ts` at 1.12 of her size
(measurements in its header; `test/face-passenger-ferry.test.ts`): a low white hull with a green strake and a stepped sill,
the glazed saloon with a faceted front and sliding doors, the overhanging solid bulwark with her name, the forward-raked
windscreen under a rounded roof, the raked white pillars and the covered open deck behind them, benches, mast and green ball.
Deviations: the game's draught is 0.75 m more than the real one, taken up by the box keel; the propellers, rudders and
after bulkhead are not on any photograph. The exhaust is in the raked casing behind the mast.

## Checking a change

Run `pnpm exec vitest run test/referenceModels.test.ts -t ferry` (size, budget)
and `pnpm exec vitest run catalog -t ferry` (z-fighting, the JS model; the catalog sweep),
then compare the thumbnail with the reference after `pnpm build:models`. A hull
change must keep each `draftFrac` waterline on its paint line (table above).
