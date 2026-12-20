# Old-town houses

**Covers** - the burgher houses of a historic town square (Telc, Wroclaw's Rynek, the houses
round Prague's Old Town Hall): the nine designs, their gables, arcades and roofs, colours, party
walls, city use, the `old_town` (Historic centre) block type, the low level of detail, budgets
and tests.
**Code** - `generator/oldTownHouses.ts`, `generator/previews/blocksOldTown.ts`,
`generator/cityVariants.ts` (`oldtown`, `oldtown_grand`), `generator/sets/blockType.ts` (`old_town`),
`generator/trafficTable.ts`, `test/oldTownHouses.test.ts`, `assets/old-town-houses/`
**See also** - [commercial-streets.md](commercial-streets.md), [plaza-landmarks.md](plaza-landmarks.md),
[game-properties.md](game-properties.md), [sets.md](sets.md), [previews.md](previews.md),
[lod.md](lod.md), [text.md](text.md)

## References

The user's two photographs - a row of strongly coloured gabled houses on Wroclaw's Rynek and
Telc's arcaded square - and two Commons photographs of the same squares
(`assets/old-town-houses/`, listed in its `SOURCES.md`). They set the proportions, the gable
kinds and the palette; nothing of them is copied. The houses are types, not replicas of any one
house: the street's landmarks (the Old Town Hall, the churches) are the plaza landmarks. The
tower house follows the House at the Stone Bell and the palace the Golz-Kinsky Palace, both on
Prague's Old Town Square.

## Designs

All nine are category **Old town**, `defaultScale` 1 (metres), CC0, and confirmed into the
catalog (`generator/catalogModels.json`, [../site/workshop.md](../site/workshop.md)), and so is
the block's preview. Six are group `oldtown` (`OLDTOWN_CATALOG`); the tower house and the palace,
the rare picks of a square, are group `oldtown_grand` (`OLDTOWN_GRAND_CATALOG`); the oriel house,
the corner house, is group `oldtown_corner` (`OLDTOWN_CORNER_CATALOG`).

| id | what | shape parameters (default first) |
|---|---|---|
| `oldtown-gothic` | Gothic Arcaded House: a narrow house under a steep street gable, pointed arches and pointed windows | `storeys` 3/2/4; `width` 3/2; `ground` arcade/shops; `gable` plain/stepped/halfhip |
| `oldtown-renaissance` | Renaissance Gable House: a wide house under a tiered gable on volute shoulders with pinnacles, sgraffito lozenges (the white house of Telc) | `storeys` 2/3; `width` 4/3; `ground` arcade/shops; `tiers` 3/2; `top` round/triangle; `sgraffito` yes/no |
| `oldtown-baroque` | Baroque Gable House: S-curved volutes up to two pilasters, an oculus, a segmental or round top, or one low segmental gable | `storeys` 2/3/4; `width` 3/4; `ground` arcade/shops; `gable` volute/bell/segment |
| `oldtown-attic` | Renaissance Attic House: a storey-high attic with blind arches hides a flat roof; swallowtail or round merlons (House at the Minute, Krakow) | `storeys` 3/2/4; `width` 3/4; `ground` arcade/shops; `crest` swallowtail/round; `sgraffito` yes/no |
| `oldtown-mannerist` | Mannerist Gable House: tall and narrow under a three-tier gable (Wroclaw) | `storeys` 4/3/5; `width` 3/2; `ground` shops/arcade; `tiers` 3/2/4; `top` triangle/round |
| `oldtown-oriel` | Oriel House (`oldtown_corner`): eaves to the street, dormers, a hexagonal oriel on a corbel at the right of the front - the corner, where a block stands it - crowned by an onion dome or a spire | `storeys` 3/2/4; `width` 4/3; `ground` shops/arcade; `turret` onion/spire |
| `oldtown-mansard` | Mansard House: eaves to the street under a mansard with a dormer to every bay, or a plain pitched roof with dormers | `storeys` 3/2/4; `width` 4/3; `ground` arcade/shops; `form` mansard/pitched |
| `oldtown-tower` | Gothic Tower House (`oldtown_grand`): a stone-dressed cube with quoins, pointed windows with a tracery ring, blind pointed niches between them and a gilded bell on a bracket at its left corner, crowned by a plain parapet round a steep hipped roof (the House at the Stone Bell), by battlements over a flat roof, or by a hipped roof over the walls | `storeys` 3/2/4; `width` 3/4; `ground` shops/arcade; `crown` parapet/battlement/hipped |
| `oldtown-palace` | Baroque Town Palace (`oldtown_grand`): five to nine bays, a rusticated ground floor with two portals under balustraded balconies, giant pilasters framing the three middle bays under a triangular or segmental pediment with urns, stucco cartouches under the upper windows and garlands over the ground floor's, a mansard with round-windowed dormers (Golz-Kinsky Palace) | `storeys` 2/3; `width` 7/5/9 bays; `pediment` triangle/segment |

Every design also has `partyLeft` and `partyRight` (below) and the two colour parameters
(`finishParams`, no geometry): `walls` - white, cream, ochre, yellow, rose, red, orange, green,
blue, grey - and `roof` - red, brown, slate. Defaults: gothic ochre, Renaissance white, baroque
yellow, attic cream under slate, mannerist orange, oriel green, mansard blue, tower grey under
brown, palace rose under slate. The palace has no `ground` parameter: its ground floor is always
its own.

## Geometry

Metres, base at y = 0, street front +z, right +x. A **bay** is 2.7 m (a window to every bay),
the ground floor 4.4 m (the arcade's height), an upper storey 3.3 m, the house 12 m deep. The
upper storeys' windows differ by kind (pointed, hooded, segmental, plain, pedimented); the back
has plain windows, an open flank two to a storey.

- **Arcade** (`ground: arcade`): the ground floor's street wall stands 3 m back under the upper
  storeys; a 0.5 m plate in the facade plane carries the piers and the arches (round, pointed on
  the gothic house) with stone pier bases and an impost band, its ceiling is shaded. The arches
  are a bay apart with a half pier at each flank, so two neighbours' arcades join into one
  passage; an open flank closes with an arched side wall. Shop windows and the door stand at the
  back of the arcade, or in the facade itself with `ground: shops`.
- **Gables** are plates in the facade plane drawn from their outline (`profilePlate`: a band
  between a bottom and a top line, each a function of x, vertical steps where x repeats), with
  their windows, ledges, pilasters, pinnacles, an oculus and a gilded finial. The tiered gable
  narrows by its tier count from the full width to about 2.3 m on quadratic volute shoulders; the
  baroque volute is a cubic S-curve.
- **Roofs.** Behind a street gable the roof's ridge runs front to back; `hiddenRise` pitches it
  as steep as it can be while its cross-section stays under the gable's outline (6 % under, so
  the two never share a plane), at most 1.7 x the half width; a gable wall closes the back, a
  chimney stands on the left slope. The half-hipped gothic gable is cut at 62 % of its height and
  the roof hips over it. The attic house's roof is flat behind its attic and low parapets. The
  oriel house's ridge runs along the street with eaves front and back and gables on the flanks.
  The **mansard** (the mansard house and the palace) also has its eaves to the street: a steep
  lower slope 1.3 m deep rising 2.7 m, a low upper slope rising 1.4 m to the ridge, the section
  closed by a wall on each flank; dormers (a box with a window and a trim cap) stand on the
  lower slope. The tower house's **hipped roof** pitches all four slopes at 0.9 x the half width
  over a short ridge front to back; its battlements are a plate of square merlons over a flat
  roof with low parapets; the parapet crown is a plain 1.4 m plate on a string course, low walls
  on the flanks and the back, and a hipped roof (pitch 1.15 x its half width) 0.45 m inside them
  and 0.6 m over the wall top.
- **Party walls** (`partyLeft`, `partyRight`; [game-properties.md](game-properties.md)): a blank
  flank has no windows, and a slab out to the windowed variant's extent (its side windows and
  eaves) covers it, kept clear of the arcade's passage. Every band, cornice and pilaster stops
  1 cm inside the flanks, so nothing lies in a neighbour's plane.

Every shape stays under 3,000 triangles (budget 10,000).

## City use and the Historic centre block

The `oldtown` pool varies `storeys`, `width`, and each design's gable and roof parameters
(`gable`, `tiers`, `top`, `crest`, `turret`, `form`); the `oldtown_grand` pool `storeys`, `width`,
`crown` and `pediment`; never `ground` or `sgraffito`, so a house keeps its arcade or shop
fronts; the `oldtown_corner` pool `storeys`, `width` and `turret`. The storeys band their height: 2 low, 3 and 4 mid, 5 tall.

The block type `old_town` ("Historic centre", [sets.md](sets.md#block-types)) lines its
frontages from the `oldtown` pool (weight 6) and the `oldtown_grand` pool (weight 1: about one
house in eight is a tower house or a palace, one in eight an oriel house) on a paved block. Its
`corners` field stands the oriel house at the start of a frontage, the block's corner, with chance
0.7; the oriel, at the house's right, then turns the corner. Its `extraPalettes` add the **vivid**
palette (weight 3 against the six's 1): the strong wall colours - yellow, red, orange, green,
blue - and red roofs, the colours of Wroclaw's Rynek. Spacing and heights: spacing `touching` (4) or `tight` (1), height
mixed (3), low (1) or mid (2); it grows in the centre ring of towns (weight 4, at most 3 blocks)
and cities (weight 3, at most 6), district and overlay `historic`, with the historic profile
factor 2. Its site preview is `proc-preview-block-old-town` ([previews.md](previews.md)).

Passengers and cargo ([traffic.md](traffic.md)): a shop or workshop to every bay of the ground
floor (1.5 jobs a bay) and flats above (0.85 people a bay and storey), varied by storeys; the
tower house a gallery or shop below and fewer flats; the palace offices (about 40 jobs at seven
bays) and a few flats.

## Low level of detail

`buildLod` (under 100 triangles): the mass with its arcade cut in and the arcade's shaded
ceiling, the roof, the gable's outline as one convex plate (its hull, at most nine points), and
the oriel as a block under its dome or spire, the mansard's four slopes and its flank walls, the
tower's hipped roof; no windows.

## Tests

`test/oldTownHouses.test.ts`: the catalog fields and references, every sampled shape finite,
grounded, within 10,000 triangles and its distant level within 100; every shape value changes
the geometry and the colours only recolour; blank flanks keep the extent and drop windows; the
width by bays (the palace's five to nine) and the height by storeys, the mansard's ridge; nothing stands in the arcade's passage; `hiddenRise`
keeps the roof under the outline; the plate outline; the city shapes and height bands; the
block's data. `test/partyWalls.test.ts` and `test/cityVariants.test.ts` include the nine.
