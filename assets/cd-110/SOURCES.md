# CD 110 / 111 / 210 source references

**Covers** - provenance of the centre-cab shunters' native files, dimensions, the coordinate conversion and reconstruction choices.
**Code** - `generator/cd110.ts`, `generator/cd110Body.ts`, `generator/cd110Under.ts`, `generator/cd110Roof.ts`, `generator/czElectricKit.ts`, `generator/czElectricComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/cz-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/`, unchanged
(`vehicle.xml` is each model's top-level `index.xml`, `index.xml` its
`model/index.xml` with the clip profiles, baked polygons and texture mappings):

| Folder | vlakosimdb model | Author (index.xml) | Livery value compared |
|---|---|---|---|
| `native/cd_110_046/` | `cd_110 046-0` | Borek Hudak | `cd110` (default) |
| `native/cd_111/` | `cd_111` | Vojtech Vohlidka | `cd111` |
| `native/cd_210/` | `cd_210` (with its `pant1` component) | Vojtech Vohlidka | `cd210` |

`cd_110` (the plain 110 by Jan Prochazka) is archived in the game and was left
out on request. No `_4x` or other enhanced texture was used or shipped.

## Dimensions

From atlaslokomotiv.net (Lokomotiva 110, 111, 210) and cs.wikipedia:

- 14.40 m over the buffers, 6.30 m between the bogie pivots, 2.80 m bogie
  wheelbase, 1.05 m wheels; 4.65 m (110, 111) and 4.625 m (210) high with the
  collector down;
- one single-arm half pantograph on the cab roof (the first Czechoslovak series
  locomotives with one), the 210 with its AC breaker before it (photographs).

## Measured on the photographs

The model is drawn from the photographs, not from the native files. The cameras
of `photo-110-017-side.jpg`, `photo-110-038-three-quarter.jpg`,
`photo-111-033-three-quarter.jpg`, `photo-111-011-three-quarter.jpg` and
`photo-110-019-side.jpg` were solved together from the published length, axles
and the evenly spaced ribs of the sill (1 to 2 px of error); `photo-111-006-cd-blue.jpg`
and `photo-210-021-three-quarter.jpg` were fitted to the result (3 px). Points
were then read back on the planes they lie in. The values stand as comments and
constants in the generator's modules: sill 0.915 to 1.482 m, hoods 1.90 m wide
and 2.94 m high, the cabinets' tops at 2.41 m falling to 1.88 m, the cab's waist
at 2.90 m and its roof at 4.02 m. The bogie was read at 249 px/m on
`photo-111-010-bogie-side.jpg`. The arrangement of the 110's and 111's roof is
that of 111 035-2; the positions on it are estimated to about 0.1 m.

## The native drawings

`cd_110 046-0` (14.4 x 6 m canvas, 0.1 m a pixel) is kept for comparison: source
column `px` is Factory x = (px - 72) / 10 on the +Z side seen from outside. It
draws the hoods 2.2 m wide and the cab and its windows 0.25 to 0.4 m higher than
the photographs show; [COMPARISON.md](COMPARISON.md) states each difference.

## Liveries and running numbers

- `cd110`: 110 038-7 (`photo-110-038-three-quarter.jpg`), red with a cream band
  and bars on the hoods only. No photograph of 110 046-0, the native model's
  number, was found.
- `cd111`: 111 011-3 (`photo-111-011-three-quarter.jpg`), all green, its red
  plates carrying the first number E 458.1011 and its sill 111 011-3. The native
  model's green with orange ends was not found on a photograph.
- `cd210`: 210 021-2 (`photo-210-021-three-quarter.jpg`).
- `cd111Blue`: 111 006-3 (`photo-111-006-cd-blue.jpg`), CD's blue from 2008:
  white to 1.89 m, light blue to 2.64 m, white to 2.78 m, navy above.

## Photographs

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-110-038-three-quarter.jpg` | Lok Bügeleisen.jpg | https://commons.wikimedia.org/wiki/File:Lok_B%C3%BCgeleisen.jpg | Rainerhaufe at German Wikipedia | CC BY-SA 3.0 | the red 110 038-7: the cd110 livery, the hood's end, lamps, bars, plate, buffers |
| `photo-111-011-three-quarter.jpg` | Praha, hlavní nádraží, elektrická lokomotiva E458.1011.jpg | https://commons.wikimedia.org/wiki/File:Praha,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_elektrick%C3%A1_lokomotiva_E458.1011.jpg | Jan_Polák | CC BY-SA 3.0 | 111 011-3 as E 458.1011: the cd111 livery, end and headstock |
| `photo-110-017-side.jpg` | Depo dolní nádraží, lokomotivy 12.jpg | https://commons.wikimedia.org/wiki/File:Depo_doln%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_lokomotivy_12.jpg | Michal Gregor | CC BY-SA 4.0 | 110 017-1 from the side: louvres, ramp, sill, bogies, roof |
| `photo-111-033-three-quarter.jpg` | Cd111-033-7b.jpg | https://commons.wikimedia.org/wiki/File:Cd111-033-7b.jpg | Radouch | CC BY 2.5 | 111 033-7: the hood's end with paired lamps, the rear end of the roof |
| `photo-110-019-side.jpg` | 18.05.13 Hradec Králové hl.n. 110.019 (9021015444).jpg | https://commons.wikimedia.org/wiki/File:18.05.13_Hradec_Kr%C3%A1lov%C3%A9_hl.n._110.019_(9021015444).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 110 019-7 square to the side: lengths, doors, bogies |
| `photo-111-010-bogie-side.jpg` | 111010 bogie2.jpg | https://commons.wikimedia.org/wiki/File:111010_bogie2.jpg | PetrS. | CC BY-SA 3.0 | 111 010-5: the bogie, the louvred doors and the ramp square on |
| `photo-111-035-roof.jpg` | 111 035 Praha Vrsovice 2.jpg | https://commons.wikimedia.org/wiki/File:111_035_Praha_Vrsovice_2.jpg | PetrS. | CC BY-SA 3.0 | 111 035-2 from above: the DC roof equipment |
| `photo-110-039-three-quarter.jpg`, `photo-111-006-three-quarter.jpg`, `photo-111-006-bogie.jpg`, `photo-210-021-three-quarter.jpg`, `photo-111-006-cd-blue.jpg` | see [PHOTOS.md](PHOTOS.md) | see PHOTOS.md | see PHOTOS.md | see PHOTOS.md | 110 039 for colour, 111 006 for details, 210 021 for the cd210 livery, 111 006 for the cd111Blue livery |
