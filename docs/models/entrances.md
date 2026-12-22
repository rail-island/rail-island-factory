# Entrances

**Covers** - the street doors the export states for buildings whose door the game cannot read off the model (glazed shopfronts, a glass or plank house door): the rule table, how a door is measured on the source tree, the parameters that move it, and the `entrances` field of the buildings' meta.
**Code** - `generator/entrances.ts` (`ENTRANCE_RULES`, `entrancesOf`, `entranceSet`), `generator/generate.ts` (`withLodFacts`), `generator/catalog.ts` (`MetaEntry.entrances`), `test/entrances.test.ts`
**See also** - [commercial.md](commercial.md), [commercial-streets.md](commercial-streets.md), [village.md](village.md), [hospital.md](hospital.md), [boarding-door.md](boarding-door.md) (an aeroplane's door), [export.md](export.md), the game's `docs/gameplay/buildings.md` ("Door steps")

## What it is for

The game leads steps from the ground up to the doors of a building that stands on a
foundation wall. It finds a door drawn in the `door` material on the model itself. A
glass shop door is drawn in the same `glass` as the shop windows beside it, so nothing
on the finished model tells the two apart; those designs' doors are stated here.

## The rules

`ENTRANCE_RULES` names, per design, the scope, the material and the primitive its door
is drawn with:

| Designs | Door |
|---|---|
| `comm-corner-shop`, `comm-balcony-house`, `comm-market-block`, `comm-terrace-house`, `comm-office-house` | the `glazed entrance` scope's pane: the first bay |
| `commercial-modern`, `commercial-balcony`, `commercial-annex`, `commercial-shop` | every bay is a full-height glass panel, so the middle one is the door (`pick: "middle"`), the bay the family's houses with a wooden door have theirs in |
| `village-modern-house` | the glass front door |
| `village-alpine-hut` | the plank door, painted in the accent colour |
| `hospital` | the treatment wing's main entrance |

A new building draws its street door in the `door` material and needs no rule; one that
glazes it gets a rule here. Monuments, towers, skyscrapers, industry and stations have
none.

## How it is measured

`entrancesOf` builds the design and walks its source tree: the rule's leaves that lie
across the front (+Z) count, so a corner shop's second door in its side does not. A door is
`{ x0, x1, sill, z }` in metres in the model's own frame: its span along X, the height
of its lower edge and the plane of its face. The build fails when a rule finds none.

`entranceSet` measures the defaults and works out which parameters move the door (a
width, a storey count that adds an entrance block; never a colour). The export lists every
other combination of just those whose doors differ from the defaults'.

## Export

`withLodFacts` writes `entrances` into the building's entry of `skyscrapers.meta.json`
or `village.meta.json`: `default`, the doors of the defaults, and `variants`, each with
its `params` (those that differ from the defaults) and its `doors`. A combination that no
variant names by its moving parameters has the default's doors. An entry without the
field has its doors, if any, in the `door` material.

It is measured while the meta files are written and is no part of a model: the JS
modules, the thumbnails and the build cache's keys do not depend on it.
