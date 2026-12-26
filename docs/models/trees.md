# Trees

**Covers** - the fourteen tree species the game plants: one design per species (the
two larches one design with a season), three levels of detail (full, low,
coarse), the tree kit every species is drawn with, seeds, the stylised look,
budgets and tests.
**Code** - `generator/trees.ts`, `generator/treeKit.ts`, `generator/oak.ts`,
`generator/leafyTrees.ts`, `generator/conifers.ts`, `generator/palm.ts`,
`generator/deadTree.ts`, `generator/cardFoliage.ts`, `generator/treeGeo.ts`, `generator/meshCore.ts`
(`triShaded`), `test/trees.test.ts`, `test/treeSpecies.test.ts`, `test/spruce.test.ts`, `test/oak.test.ts`,
`test/fixtures/tree-baseline.json`, `assets/trees/SOURCES.md`, `assets/oak/SOURCES.md`
**See also** - [leaf-cards.md](leaf-cards.md), [woods.md](woods.md), [lod.md](lod.md), [js-format.md](js-format.md),
[export.md](export.md), the game's `docs/rendering/woods.md`

## What they are

The game draws every forest from fourteen species: `pine`, `spruce`, `oak`, `birch`,
`aspen`, `willow`, `palm`, `bush`, `deadtree`, `scotspine`, `larch`, `autumnlarch`,
`hazel` and `orchard`. Each is a design, `proc-tree-<species>`, in the **Trees**
category of the catalog -- except the two larches, one design `proc-tree-larch` with a
`season` parameter: `summer` (default) draws `larch`, `autumn` draws `autumnlarch`
(`treeModelOf` names a species' design and values; `woods.meta.json` lists them). The
species keys are what the woods types name ([woods.md](woods.md)), so a shipped key
is never renamed; `test/trees.test.ts` pins the list.

The trees were first ported from the game (`render/TreeGeometry.ts`); their
per-species triangle counts at that time are kept as the budgets of low and coarse
(`test/fixtures/tree-baseline.json`). Every species has since been redrawn on the
tree kit (below) inside those budgets.

A tree is **base-anchored at y = 0** and has exactly **two materials**, `trunk` and
`foliage`: the game merges a species into one geometry with two groups and draws a
whole forest of it as one InstancedMesh per tile. Units are the game's studs,
numerically (a pine is 9.2 tall); the game scales each tree to the height its woods
type asks for, so only proportions matter. The game adds the rest per instance: the
woods type's `width`, `lean`, `shade` and `hue` per tree, and the woods type's `seed`
picks which of the species' five shapes each tree is ([woods.md](woods.md)).

## Three levels

| Level | Built by | Exported as | Triangles |
|---|---|---|---|
| `high`, full detail | the design's `build` | `build(THREE, params)` | 232-1,208 |
| `low` | `buildLod` | `build(THREE, params, true)` | 52-268 |
| `coarse` | `buildCoarse` | `buildCoarse(THREE, params)` | 10-20 |

Full detail is the tree's wood under **leaf cards** ([leaf-cards.md](leaf-cards.md)): its
foliage needs the twig pictures of `tree-cards.js` to look like leaves. Low and coarse are
solid, opaque and untextured, and stand on their own.

`buildCoarse` is a `ProceduralDesign` field only the trees set; the build checks it like a
LOD (at most `COARSE_TRIANGLES`, 20, and no z-fighting) and `jsModel.ts` exports it. Two
rules keep a level change invisible:

- **A level may change how a tree is made, never how big it is.** Every level is built from
  the same layout. Low is fitted onto the full tree's outline about the trunk's foot (`fit`):
  its wood and the part of its cards that leaves fill (`fullTree`); coarse is fitted onto
  low's exact box. Tests hold every level grounded at y = 0, and a full tree's cards at most
  20% past low, by their empty corners.
- **Nothing floats.** Cards grow out of the clumps, boughs and strands of the layout; at low
  detail every limb runs into a mass and every mass is held by wood (or rests in a held mass).

The coarse level is **closed convex solids**, not a billboard. The game draws every
tree short of the full geometry as an octahedral impostor where it can (baked in the
browser from each species' first seed at full detail; the game's
`docs/rendering/tree-impostors.md`), so the seed-1 full tree of each species is
what its impostors look like. The low and coarse levels are what the game falls
back to without impostors, and the coarse solids also cast the impostors' shadows:
a closed solid needs no texture and no `discard`, which alpha-tested foliage costs
in early-Z on tiled mobile GPUs. Tests check every coarse part is closed and wound
outward.

## The tree kit

`treeGeo.ts` is a non-indexed triangle list (`Geo`) with the few three.js primitives
the trees need (icosahedron, transforms, `setFromUnitVectors`) re-implemented on plain
arrays, so a tree's JS model needs no three.js geometry classes. `treeMesh` (in
`trees.ts`) emits the lists into a MeshBuilder.

`treeKit.ts` draws a species from two things:

- **A layout** (`Layout`), drawn from the seed's structural random stream only: a
  lofted stem, limbs and twigs (continuous lofts, no caps at elbows), leaf
  **clumps** (centre, radius, outward direction, tone; optionally stretched and
  turned, as the Scots pine's flat pads), the **groups** of clumps each low-detail
  mass encloses, and optionally willow **strands**, palm **fronds**, conifer needle
  **sprays** and bark-coloured **knobs** (the palm's crown and coconuts).
- **A style** (`BroadleafStyle`): material colours, a leaf and a bark palette,
  optional bark dashes and an older, darker foot (`barkDashes`, `barkFoot`), fruit, roots,
  how the full tree wears its leaf cards (`cards`) and the coarse shape (dome, pyramid or
  bare wood).

From those every level is built the same way:

- **High**: all the wood, with bark dashes (two-triangle lenses wrapped round the stem's
  edges, a hair off the bark), fruit in the trunk's material, and the leaf cards. Cards use
  random streams of their own, so they never move a branch.
- **Low**: the stem (three stations), the limbs that serve a mass, each run into its
  mass's centre, and one closed mass per group: a 20- or 24-face rounded solid, or
  for a conifer one 12-face cone per tier of sprays, from the tier's lowest needles
  up into the tier above. A leader through the crown (birch, aspen,
  conifers) or a stool rising into the mound (bush) holds the masses instead.
- **Coarse**: a 16-face dome over the low foliage's box (a six-face pyramid for the
  conifers, bare spikes for the dead tree) and a tetrahedral trunk whose base lies
  flat on the ground. A tint of the trunk's foot is weakened at low and coarse, whose
  trunks have no station near the ground to end it at.

Per-corner colours (`MeshCore.triShaded`: the GLB's `COLOR_0`, the JS model's
`color` attribute) multiply the material colour: foliage is lit by height, by the
direction it faces and by how far its clump stands out of the crown -- dark
inside and underneath, lighter on the sides, the palette's light tone on top; bark
is lit on one flank and towards the top. Cards, curtains and fronds use a double-sided
foliage material (`ribbons: true`) without duplicated backfaces; low masses are closed.

## The species

| Species | Shape | Full | Low | Coarse |
|---|---|---:|---:|---:|
| oak | flared trunk forking into three limbs and two side boughs, a dome of 13 clumps | 898 | 204 | 20 |
| birch | white trunk with black dashes and a dark foot, an airy oval crown of 9 clumps, leafy twig tips hanging from the lower ones | 692 | 64 | 20 |
| aspen | long grey-green trunk with a few dark knots under a pointed spindle of 11 small clumps, widest low in the crown | 608 | 140 | 20 |
| willow | stout trunk, 4 arching limbs, dome of 9 clumps, 24 hanging curtains of slender leaves | 982 | 268 | 20 |
| bush | mound of 7 clumps on short stems from a low stool | 406 | 64 | 20 |
| hazel | a sheaf of ten slender stems from the ground: 4 main ones to the high clumps, 3 thinner to the low ones, 3 young shoots | 566 | 144 | 20 |
| orchard | short trunk forking into 4 spreading limbs under 9 round clumps; ripe apples, spring blossom or leaves only | 884 | 124-148 | 20 |
| pine | irregular open crown on a slim, slightly crooked trunk, flared and grey-brown at the foot: 6 whorls of rising branches with many small bluish tufts of short fine needles | 1,290 | 68 | 10 |
| spruce | 10 staggered tiers of three rising wooden boughs each, carrying overlapping pointed, drooping foliage fingers; exposed trunk, a small leader with a skirt | 992 | 80 | 10 |
| larch | airy cone: 27 thin boughs up a golden angle, dipping and lifting at the tip, each a soft drooping feather with two side feathers (summer green, autumn gold) | 1,046 | 68 | 10 |
| scotspine | tall crooked trunk, grey-brown at the foot and orange above, dead stubs, four boughs with rounded needle clumps: an open domed crown | 674 | 168 | 20 |
| palm | ringed trunk, crown knob and 3-4 golden coconuts, 13 fronds in three ranks (rising, arching, hanging); a growth habit per seed | 496-516 | 137 | 20 |
| deadtree | leaning broken-topped trunk, roots, four bare limbs forking into twigs | 232 | 52 | 16 |

Notes per family:

- **Leafy species** (`leafyTrees.ts`): each clump hangs on its own limb or twig;
  low merges a limb's clumps into one mass. The willow's curtains are three-segment ribbons
  at low (so its low level stays double-sided); the birch's hanging twig tips are left out
  there.
- **Conifers** (`conifers.ts`): pine, spruce and larch carry **needle sprays** (`Spray`: a
  line along a bough with a width and a depth) instead of leaf clumps, merged into a cone per
  tier at low. They follow the branch structure: the spruce is built branch-first from the
  [reference](../../assets/trees/spruce-reference.png), with three boughs per tier,
  staggered in height and rotated between tiers, each carrying drooping layers of needles
  that leave gaps between the tiers; its warm, tapered trunk and rising branches stay visible.
  Spruce regression tests check supporting wood up the crown, ground clearance and crown
  taper across all five seeds. The pine's visible branches rise and end in tufts, with
  two tufted side twigs and, at full detail, smaller tufts back along each,
  most on the two lowest whorls (the top two whorls' twigs are needles only); the larch's thin boughs climb the stem one by one (no whorls), each
  carrying a needle feather along it and two side feathers. Side shoots come from a random
  stream of their own. The two larch seasons share the shape and differ only in palette; the
  Scots pine keeps needle clumps, a little flattened, on four boughs.
- **Palm** (`palm.ts`): each seed is a habit (`HABITS`): 1 the classic curve, 2 tall and slim,
  3 leaning far out, 4 short and stout under hanging fronds, 5 bent like an S. Trunk height
  runs from 6.6 to 11 (the game scales each tree to its woods type's height, so it shows as
  proportion). Coconuts are knobs with a `tint` of their own. A frond is one card folded down its midrib; low draws
  each as a drooping ribbon.
- **Dead tree** (`deadTree.ts`): no leaves -- its limbs and twigs are the foliage
  group, in the bark colour, so the two-material layout holds.

## Seeds and parameters

Every design has `seed` (`Tree seed`, `1`-`5`, default `1`). It varies the lean,
bearings, spacing and size of limbs and clumps (or whorls and pads), and through each
clump's own stream the cards; the same values always give identical
geometry. Internal seeds: oak 7, 19, 83, 173, 431 (the old tokens `7` and `19` stay
accepted aliases of seeds 1 and 2); leafy species 11, 29, 97, 211, 563; conifers
13, 37, 101, 223, 577; palm 17, 41, 109, 239, 593; dead tree 19, 43, 113, 241, 599.
`treeOptions(species, values)` resolves a design's values; `treeParts(species,
detail, options)` also takes numeric `seed`, `height`, `width`, `spread` and
`density` overrides. The larch also has `season` (`summer`, `autumn`) and the orchard tree `crown` (`fruit`, the
default: red apples, four a clump; `blossom`; `leaves`), which changes
colour and fruit, never the shape. The oak has four more controls:

| Oak parameter | Values (default first) |
|---|---|
| `height` | `standard`, `tall` (1.15 times as high) |
| `canopy` | `broad`, `compact` (0.83 times as wide) |
| `branches` | `spreading`, `upright` (0.8 times the reach, with extra rise) |
| `foliage` | `full`, `airy` (16 cards a clump instead of 20) |

## The oak

The oak follows the user's references in `assets/oak/` (`reference-max.png`, a
stylised low-poly oak, for its second redesign). Its layout (`oak.ts`): a leaning,
flared trunk forking at about y = 3.2 into three rising limbs, two low side boughs
leaving the trunk below the fork, and thirteen clumps as a broad dome -- one top
clump and rings of four, six and two (the two lowest hang from the side boughs, left
and right, so the trunk and fork stay visible). Each limb serves the clumps nearest
its bearing through a bowed twig ending inside the clump. Full detail: 378
triangles of wood and 260 cards -- 898 (airy 794). Low: the trunk, five limbs and at most six
masses (204). It keeps its fixed coarse crown (`coarseCrown`).

## The game's module

The game takes its trees from **`woods.js`**, one standalone module with every
woods type and every species (`woodsExport.ts` `bundleGame`, [woods.md](woods.md)):
`buildTree(THREE, species, "high" | "low" | "coarse", values?)` returns the
same Group of `trunk` and `foliage` the catalog design builds for those values (the
default seed when absent; a planted tree passes `{ seed: String(slot.seed) }`), and
`SPECIES` lists the keys. Each catalog
`js/proc-tree-<species>.js` is built from that design's own builders, which call
only its species module and the kit, so it carries one species.

## On the site

A tree's catalog record carries `coarse: true` and, for a tree with leaves, `leafCards:
true`. The model page shows full detail with its leaves drawn, and offers *Low* and *Coarse
(distant forest)* ([../site/catalog-site.md](../site/catalog-site.md)).

## Budgets and tests

For new or reworked trees, follow the [tree authoring skill](../../.agents/skills/tree/SKILL.md):
five deterministic seeds labelled `1` through `5`, the same seed at every level, and at most
1,300 full-detail, 300 low-detail and 20 coarse triangles. Existing species keep their
fixture budgets below full detail: coarse not above the fixture, low at most 5% over it
within 300 (the oak's 218).

`test/trees.test.ts`: the species list; the budgets; light and shade baked at
every level, the crown's top lighter than its underside; coarse at most 20 and at
least three times cheaper than low, full at least one and a half times low; grounded, one
size at every level, coarse box equal to low; closed coarse solids; double-sided
foliage where leaves are single-layer; `woods.js` building every species at every
level with the designs' own triangle counts and a seed's own shape.

`test/treeSpecies.test.ts` checks every seed of every kit species but the oak at all
three levels (budgets, two materials, grounding, low and coarse bounds, determinism,
normals, no coplanar flicker), five distinct shapes, every low limb ending in a mass and
every low mass held, and the standalone JS; also the bark dashes, the palm's five habits and
the orchard tree's crowns. `test/oak.test.ts` checks
every oak seed at its defaults and the fixed sample of its 80 combinations the same way, each control taking effect and the old seed
aliases. `test/treeCards.test.ts` owns the leaf cards. The catalog sweep builds every tree in JS as in the generator.

References: `assets/trees/SOURCES.md` (written descriptions, photographs and OpenTTD's sprites)
and `assets/oak/SOURCES.md` (the user brief and the stylised oak image).
