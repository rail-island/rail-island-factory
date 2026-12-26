# Leaf cards of trees

**Covers** - the foliage of a full tree: textured cards on its own wood, where the designs and
the standalone module keep them, how each kind of foliage is hung with cards, the twig
pictures, how a consumer draws them, pictures and the site, adding a species and the tests.
**Code** - `generator/cardFoliage.ts`, `generator/treeCards.ts`, `generator/treeTwigs.ts`,
`generator/treeVec.ts`, `generator/treeCardsExport.ts`, `generator/leafyPicture.ts`,
`src/leafCardTree.ts`, `test/treeCards.test.ts`
**See also** - [trees.md](trees.md), [export.md](export.md),
[../site/catalog-site.md](../site/catalog-site.md), the game's `docs/rendering/leaf-cards.md`

A tree at full detail (`high`) is its trunk, branches and twigs under **leaf cards**:
alpha-tested quads with a picture of a leafy twig on them, leafy close up in 400 to 1,200
triangles. The dead tree has no leaves and no cards. The low and coarse levels are solid and
untextured ([trees.md](trees.md)).

## Where it lives

A design's own model, and `woods.js`, hold the cards of a full tree **bare**: its `foliage`
material is the quads, with flat normals and no texture coordinates. Drawn as it is, a tree
wears plain rectangles. What turns them into leaves is **`export/tree-cards.js`**, one
standalone module for every species with no three.js in it. It stands apart, so whoever shows
only low and coarse trees loads none of it. The catalog record of a tree that has cards says
`leafCards: true`.

| Export | What |
|---|---|
| `CARD_SPECIES` | the species that have cards: every one but the dead tree |
| `treeCards(species, values?)` | one full tree's cards for its design's parameter values, or null |
| `speciesOf(id, values?)` | the species a tree design draws (the larch design draws two) |
| `TWIG_NAMES`, `twigPicture(name)` | the eight twigs, as triangles in the XY plane from -1 to 1 |

`treeCards` returns `twig`, the picture on every card, and `foliage`: `position`, `normal`,
`uv` and `color` per corner. The positions are those of the design's bare foliage, in its
order; swap the geometry, or add its normals and uv. The colours multiply the material's.
The orchard tree's apples are in the design's `trunk` material: a card's can draw nothing but
its picture.

## The cards

They hang on the layout the low level is drawn from, so a seed, a season or the oak's canopy
means the same tree at every level. A species' style hands them over (`BroadleafStyle.cards`):
the twig, for a crown of clumps the cards that close one, and `filled`, how much of a card
its leaves fill. Low is fitted to that part of the crown, not to the empty corners. Each kind of foliage has its own arrangement:

| Foliage | Species | Cards |
|---|---|---|
| leaf clumps | oak, birch, aspen, willow, hazel, bush, orchard, Scots pine | 18-22 twigs growing out of each clump |
| boughs | spruce | two folded layers on each, crossed cards at the leader |
| needle tufts | pine | two crossed sprays each, and smaller crossed tufts back along every bough: seven on the two lowest whorls, four above |
| feathers | larches | one folded card each |
| hanging strands | willow, birch | cards side by side down the falling curve |
| fronds | palm | one card folded down the midrib |

Normals point out of the crown, not out of the card, so the crown shades as one mass.

## Drawing them

1. Render `twigPicture(twig)` once, seen from +Z, into a texture with an alpha channel.
   Its colours are multipliers that may pass 1, so store them halved and double them back.
   `v` 0 is the root of the twig. Keep the empty texels from darkening the small mips:
   premultiply by coverage, or fill them with the mean colour as the site does.
2. Draw `foliage` double-sided with an alpha test, using the given normal on **both** faces.

The game adds wind, light through the leaves, coverage kept at the small mips and
impostors baked from the card trees.

## Pictures

The build's thumbnail renderer knows no textures, so `leafyGlb` (`leafyPicture.ts`) replaces
every card by the triangles of its twig, laid on the card's four corners: the same leaves as
geometry, in memory, for a picture only. `pictureGlb` (`generate.ts`) picks it for the
thumbnails and the contact sheet. `renderGlbThumb.ts` run on a tree's id draws the bare
cards; use the contact sheet for trees.

## On the site

A tree's page, its thumbnails of variants and its GLB download all build through
`loadModel`, which hands a full tree to `leafCardTree`: it puts the cards of
`tree-cards.js` in place of the bare foliage, with the twig rasterised on the CPU
(`rasterTwig`).

## Adding a species

Give its style a `cards` row: `drawCards`, its twig, `filled`, and for a crown of clumps
`perClump` and `shade`. A species needs a new twig in `treeTwigs.ts` only when none of the
eight suits it. The test asks every species but the dead tree to have cards.

## Tests

`test/treeCards.test.ts`: which species have cards; for all five seeds the height of the low
tree within 15%, nothing under the ground, the same cards every time and the very triangles
of the design's foliage; the designs' parameters; the apples' winding; every twig inside its
frame; the standalone module equal to the generator; the site's swap and its rasterised
picture; the thumbnail's leaves inside their cards.
