# Leaf cards of trees

**Covers** - the trees' foliage as textured cards: what the module holds, how each kind of
foliage is hung with cards, the twig pictures, how a consumer draws them, the site's preview,
adding a species and the tests.
**Code** - `generator/treeCards.ts`, `generator/treeTwigs.ts`, `generator/treeVec.ts`,
`generator/treeCardsExport.ts`, `src/leafCardTree.ts`, `test/treeCards.test.ts`
**See also** - [trees.md](trees.md), [export.md](export.md),
[../site/catalog-site.md](../site/catalog-site.md), the game's `docs/rendering/leaf-cards.md`

An experiment beside the four solid levels, not one of them. A leaf-card tree keeps the
`high` tree's trunk and branches and draws its foliage as alpha-tested quads with a picture
of a twig on them: leafier close up, in fewer triangles. The game has it behind a debug
switch. The solid levels do not change, and neither does any design's JS model.

## Where it lives

`pnpm build:models` writes **`export/tree-cards.js`**, one standalone module for every
species with no three.js in it. It stands apart from `woods.js` and from the designs' JS
models, so whoever draws no cards loads none of it. The catalog record of a tree that has
cards says `leafCards: true`.

| Export | What |
|---|---|
| `CARD_SPECIES` | the species that have cards: every one but the dead tree, which has no leaves |
| `treeCards(species, values?)` | one tree's cards for its design's parameter values, or null |
| `speciesOf(id, values?)` | the species a tree design draws (the larch design draws two) |
| `TWIG_NAMES`, `twigPicture(name)` | the seven twigs, as triangles in the XY plane from -1 to 1 |

`treeCards` returns plain arrays:

- `foliage`: `position`, `normal`, `uv` and `color` per corner. It replaces the design's
  `foliage` material; the colours multiply that material's colour, as the solid tree's do.
- `solids`: triangles that join the `trunk` material. Only the orchard tree has any, its
  apples: a card's material can draw nothing but its picture.
- `twig`: the picture on every card.

## The cards

They hang on the layout the solid levels are drawn from (`oakPlan`, `leafyPlan`,
`coniferPlan`, `palmPlan`), so a seed, a season or the oak's canopy means the same tree
either way. Each kind of foliage has its own arrangement:

| Foliage | Species | Cards |
|---|---|---|
| leaf clumps | oak, birch, aspen, willow, hazel, bush, orchard, Scots pine | 18-22 twigs growing out of each clump |
| boughs | spruce | two folded layers on each, crossed cards at the leader |
| needle tufts | pine | three crossed fans each |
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

## On the site

A tree's page offers **Leaf cards (experiment)** as a level of detail. `leafCardTree`
swaps the foliage of the design's own full model for the cards; `rasterTwig` draws the
picture on the CPU.

## Adding a species

Give it a row in `LOOKS` (`treeCards.ts`): its twig, and for a crown of clumps the cards
that close one. A species needs a new twig in `treeTwigs.ts` only when none of the seven
suits it. The test asks every species but the dead tree to have cards.

## Tests

`test/treeCards.test.ts`: which species have cards; for all five seeds the same height as
the solid tree within 15%, fewer triangles, nothing under the ground, the same cards every
time; the designs' parameters; the apples' winding; every twig inside its frame; the
standalone module equal to the generator; the site's swap and its rasterised picture.
