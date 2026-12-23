# Tree references

The tree shapes were first authored procedurally in the game (`rail-island-webapp`,
`src/render/TreeGeometry.ts`) and moved here, and the stylised rework follows the same
written descriptions; the conifers' layered plates follow a user-supplied image. The
table lists what the shapes draw on.

| file | origin | author | licence | use |
|---|---|---|---|---|
| `spruce-reference.png` | User attachment in chat, 2026-10-20 | Not stated (appears to be a generated illustration) | Provided as visual reference; no redistribution licence stated | `proc-tree-spruce` (and the pine and larch Max detail): layered tiers of broad drooping faceted foliage plates on visible branches, light tops, dark undersides, trunk visible between tiers |
| (none) | https://www.rhs.org.uk/plants/13141/pinus-sylvestris/details | Royal Horticultural Society | web page, cited only | `proc-tree-scotspine`: long exposed trunk, crooked leader, broad flattened crown clusters |
| (none) | https://www.rhs.org.uk/plants/9835/larix-decidua/details | Royal Horticultural Society | web page, cited only | `proc-tree-larch`, `proc-tree-autumnlarch`: open whorls of fine branches, light green and golden autumn foliage |
| (none) | OpenTTD's temperate and sub-tropical tree sprites (https://www.openttd.org) | OpenTTD contributors | GPL-2.0, looked at only | the stylised look: per-clump light and shade, colour variation between trees, overlapping canopies |

`spruce-comparison.png` is a headless render of this repository, not an external
reference. Left to right: the `trees2` high model, the rebuilt high model, and
the rebuilt Max model, all in the same three-quarter view.

## Photographs

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-betula-pendula-finland.jpg` | Betula pendula Finland.jpg | https://commons.wikimedia.org/wiki/File:Betula_pendula_Finland.jpg | Percita at Flickr | CC BY-SA 2.0 | `proc-tree-birch`: white bark with wide dark patches, hanging twig tips |
| `photo-apfelbaum-winterrambour-hochstamm.jpg` | Apfelbaum Winterrambour Hochstamm.jpg | https://commons.wikimedia.org/wiki/File:Apfelbaum_Winterrambour_Hochstamm.jpg | Maseltov | CC BY-SA 2.0 de | `proc-tree-orchard`: broad low crown to near the ground, red apples all over it |
| `photo-larch-in-guarda-crop.jpg` | Larch in Guarda (crop).jpg | https://commons.wikimedia.org/wiki/File:Larch_in_Guarda_(crop).jpg | Original: Christoph Strässler; this edit: MPF | CC BY-SA 2.0 | `proc-tree-larch`: long boughs dipping and lifting at the tip, a crown one sees through |
| `photo-willow-salix-babylonica.jpg` | Willow Salix babylonica.jpg | https://commons.wikimedia.org/wiki/File:Willow_Salix_babylonica.jpg | Alvesgaspar | CC BY 2.5 | `proc-tree-willow`: curtains of slender leaves along thin hanging twigs |
| `photo-efate-east-very-old-coconut-plantations-panoramio.jpg` | Efate East - Very old coconut plantations - panoramio.jpg | https://commons.wikimedia.org/wiki/File:Efate_East_-_Very_old_coconut_plantations_-_panoramio.jpg | Jean Van Jean | CC BY 3.0 | `proc-tree-palm`: tall thin trunks of differing height and lean, round crowns with hanging lower fronds |
