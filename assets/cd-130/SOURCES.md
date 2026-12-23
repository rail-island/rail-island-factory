# CD 123 / 130 source references

**Covers** - provenance of the Skoda 57E / 79E native files, dimensions, the coordinate conversion and reconstruction choices.
**Code** - `generator/cd130.ts`, `generator/cd130Body.ts`, `generator/cd130Under.ts`, `generator/czElectricKit.ts`, `generator/czElectricComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/cz-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/`, unchanged
(`vehicle.xml` is the top-level `index.xml`, `index.xml` the `model/index.xml`):

| Folder | vlakosimdb model | Author (index.xml) | Livery value |
|---|---|---|---|
| `native/cd_130/` | `cd_130` | Vojtech Vohlidka | `cd130` (default) |
| `native/cd_123/` | `cd_123` | Vojtech Vohlidka | `cd123` |
| `native/cd_123-019-2/` | `cd_123-019-2` | Borek Hudak | `cd123No019` |

`csd_131` (the two-section 131) is archived in the game and was left out on
request. No `_4x` or other enhanced texture was used or shipped.

## Dimensions

From atlaslokomotiv.net (Lokomotiva 123, 130) and cs.wikipedia:

- 17.21 m over the buffers, a 15.97 m body, 2.94 m wide (2.95 m on the 123);
- 8.17 m between the bogie pivots; bogie wheelbase 3.20 m (130) and 3.33 m
  (123: total wheelbase 11.50 m); 1.25 m wheels;
- 4.64 / 4.65 m high with the collectors down;
- the 123 with diamond pantographs (vlakosimdb `pantdbl`), the 130 with
  single-arm ones (`pant`).

## Coordinates and profiles

The model now follows the photographs, measured with cameras fitted to the known
length, wheelbase and wheel size; the figures stand in the comments of
`cd130Body.ts` and `cd130Under.ts`. The notes below describe the 0.1 m native
drawings, which the photographs correct: no raised roof, three windows and a hatch
on the 123; the grilles of the 130 cut into the wall on one side only; the yellow
nose band at 1.39 to 1.69 m; buffers 0.67 x 0.36 m.

The side BMPs are 0.1 m a pixel: column px -> x = (79.5 - px) / 10 (the source's
x flipped, so its raised `zadni` pantograph is at -X), row r -> y = 6.0 - r / 10
(`cd_130`, `cd_123`; 5.0 - r / 10 on `cd_123-019-2`'s 5 m canvas).

- **Section** (`cd_130` alongx, `cd_123-019-2` box clip): 2.94 m wide to 3.5 m,
  the roof curving through (1.38, 3.7), (1.22, 3.85), (0.95, 3.98) to a 1.0 m
  flat crown at 4.1 m.
- **Elevation**: the end vertical to 2.5 m, the windscreen raked 0.15 m back
  by 3.5 m, the roof rolling over 1.05 m back by the crown.
- **Plan**: nearly flat ends whose corners round off 0.45 m back (the XML's
  0.5 m and 0.45 m).
- **Roof**: the raised middle (XML roof clip 5.6..10.3 m), 4.8 m long with
  louvred slopes up to a flat top at 4.4 m; pantographs at +-4.75 m.
- **Paint**: the 130's cream over green with the yellow nose band; the 123's
  pale and dark green with yellow lines; the 123 019's two greens with a salmon
  line.

## Running numbers

- 130 036-7: photographed in this livery (`photo-130-036-front-three-quarter.jpg`).
- 123 008-5: photographed in Praha-Smichov in 1992, in black and white and with a pale
  band round the lamps; the green and yellow paint is the native model's.
- 123 019-2: the vlakosimdb model's name; photographed only in CD Cargo blue, so the
  greens and the edged white stripe are those of 123 026-7 and 123 023-4.

## Photographs

The first three are described in [PHOTOS.md](PHOTOS.md); these were added for the redraw.

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-123008smichov1992a.jpg` | 123008smichov1992a.jpg | https://commons.wikimedia.org/wiki/File:123008smichov1992a.jpg | PetrS. | CC BY-SA 3.0 | 123 008-5 head on: lamp moulding, screens and frames, headlamp hood, horns, buffers, plate, heights and widths of the end |
| `photo-123008smichov1993b.jpg` | 123008smichov1993b.jpg | https://commons.wikimedia.org/wiki/File:123008smichov1993b.jpg | PetrS. | CC BY-SA 3.0 | 123 008 close up: axle boxes, leaf and coil springs, body support, steps, cab door |
| `photo-007-of-class-123.jpg` | 007 of Class 123.jpg | https://commons.wikimedia.org/wiki/File:007_of_Class_123.jpg | Rainerhaufe | CC BY-SA 3.0 | 123 007-7 from the side: windows and hatch, door rails, seams, plough, roof without the grille housing |
| `photo-123-decin.jpg` | 123 Decin.jpg | https://commons.wikimedia.org/wiki/File:123_Decin.jpg | Rainerhaufe | CC BY-SA 3.0 | 123 026-7: the two greens with the edged white stripe, black and yellow plough, coloured sockets, emblem, diamond pantographs |
| `photo-123-023-4-new-connection-prague.jpg` | 123 023-4 New Connection Prague.jpg | https://commons.wikimedia.org/wiki/File:123_023-4_New_Connection_Prague.jpg | JanSuchy | Public domain | 123 023-4 from above: roof decks and plank cover, whistles, headlamp hood, hatch, same livery as 123 026-7 |
| `photo-130-027-cdc.jpg` | 130 027 CDC.jpg | https://commons.wikimedia.org/wiki/File:130_027_CDC.jpg | Petr Stefek | CC BY 3.0 | 130 027 in cream, green and yellow: nose band, apron, the grilles cut low into this side |
| `photo-20230321-cd-cargo-130035.jpg` | 20230321 CD Cargo 130035.jpg | https://commons.wikimedia.org/wiki/File:20230321_%C4%8CD_Cargo_130035.jpg | Alex Noble | CC0 | 130 035-6: side with the four equal windows, grille housing, single-arm pantographs, plate |
