# CD 180 / 181 / 182 source references

**Covers** - provenance of the native vlakosimdb files, dimensions and their sources, the coordinate conversion and reconstruction choices.
**Code** - `generator/cd181.ts`, `generator/cd181Body.ts`, `generator/cd181Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) | Livery value |
|---|---|---|---|
| `native/cd_180/` | `cd_180` | Vojtech Vohlidka | `cd180` |
| `native/cd_181/` | `cd_181` | Borek Hudak | `cd181` (default) |
| `native/cd_181-okd/` | `cd_181-okd` | Borek Hudak | `cd181Okd` |
| `native/cd_182/` | `cd_182` | Vojtech Vohlidka | `cd182` |

## Dimensions

- 18.80 m over the buffers (cs.wikipedia, Lokomotiva 181), Co'Co', 3 kV DC;
- from the `cd_181` XML: a 17.6 m body (0.6 .. 18.2 m), 3.0 m wide, the roof's
  crown at 4.1 m with the resistor cover to 4.3 m, bogie centres 8.2 m apart
  with axles 2.4 m apart, 1.25 m wheels; diamond pantographs (vlakosimdb
  `pantdbl`) at +-5.35 m.

## Coordinates and profiles

Every canvas is 0.1 m a pixel; the vehicle spans 0 .. 18.8 m of the 22 m
(`cd_181`) or 19 m (`cd_180`, `cd_182`) side canvas: column px -> x = (94 - px)
/ 10 (the source's x flipped, so its raised `predni` pantograph is at -X), row
r -> y = 6.0 - r / 10. Front: column u -> z = 1.5 - u / 10 seen from ahead.

- **Section** (alongx): 3.0 m wide to 3.5 m, the roof rolling through (1.4,
  3.7), (1.2, 3.9), (1.0, 4.0) to a 1.0 m crown at 4.1 m.
- **Elevation** (alongz): the end upright to 2.4 m, raked 0.2 m back by 3.5 m,
  rolling over to 1.2 m back at the crown.
- **Plan** (alongy box): rounded ends, 0.1 / 0.2 / 0.3 / 0.5 / 1.0 m back at
  z = 1.0 / 1.2 / 1.3 / 1.4 / 1.5 m.
- **Paint**: band rows read in column 100 (12 on the OKD's cab, 50 on the 180
  and 182); the comment above each livery lists them.
- `cd_180` and `cd_182` (Vohlidka) have a cruder body of their own; only their paint
  is used. The body, both faces, the windows and the running gear follow the photographs
  below; the native section, elevation and plan above are kept for the comparison.

## Photographs

The four older ones are described in [PHOTOS.md](PHOTOS.md). Fetched for the redrawing:

| file | title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-csd-182-168-5.jpg` | CSD 182 168-5.jpg | https://commons.wikimedia.org/wiki/File:CSD_182_168-5.jpg | Petr Dadák | CC BY-SA 2.0 | the 181/182 face and near side (camera fitted): screens, vent strips, lamp bar, roof lamp and vents, ledge, plough, buffers |
| `photo-180-chomutov.jpg` | 180 Chomutov.jpg | https://commons.wikimedia.org/wiki/File:180_Chomutov.jpg | Rainerhaufe | CC BY-SA 3.0 | the 180 face (camera fitted): panes, frame, bars, lamps, scoops, casing, plough, toe holes; 180 002, not our number |
| `photo-181-107-trsod-inowroclaw-20091008.jpg` | 181 107 TRSOD Inowroclaw 20091008.jpg | https://commons.wikimedia.org/wiki/File:181_107_TRSOD_Inowroclaw_20091008.jpg | Petr Štefek | CC BY-SA 3.0 cz | the 181 side, roof hatches and equipment, bogies; another livery, shape only |
| `photo-180-001-0-2.jpg` | Прототип 180 001-0 (ЧС2).jpg | https://commons.wikimedia.org/wiki/File:%D0%9F%D1%80%D0%BE%D1%82%D0%BE%D1%82%D0%B8%D0%BF_180_001-0_(%D0%A7%D0%A12).jpg | Виталий | CC BY-SA 3.0 | the 180 side with the louvre banks |
| `photo-lokomotiva-182-v-polsku.jpg` | Lokomotiva 182 v Polsku.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_182_v_Polsku.jpg | Pudelek | CC BY-SA 3.0 | 182 070: face, handrails, plough, ladders, leaf springs in their carriers; shape only |

## Measurements

Five cameras (180 001, 180 002, 181 105, 182 099, 182 168) were fitted together, held by the
18.80 m over the buffers and the wheelbase. Metres from the middle, across, and over the rail.

- **Body**: half width 1.465, foot 0.95, gutter 3.5, crown 4.1; cab door window 7.07-7.53
  by 2.63-3.37, handrails 6.94 and 7.81.
- **180 face**: tip 8.84; silver frame 2.50-3.44 back to 7.87 on the side, front panes to 1.17
  across, then the corner panes; bars 2.205-1.84, 1.03 to 0.54 across; lamps 0.87 across,
  1.82 up; number 1.53 up; roof lamp 0.33 wide, 3.72 up; scoops 1.02 across, 3.70 up.
- **181/182 face**: tip 8.86; frames 0.06-1.33 across, 2.58-3.40 up; lamp bar 1.92 up, lamps
  0.87 across; roof lamp 0.5 wide, 3.85 up, vents 0.32 either side, 3.64 up; ledge 1.32.
- **Windows**: 181/182 0.95 wide, 2.60-3.35, centres 5.8, 3.66, 1.23, -1.23, -3.66, -5.88 with
  the second and third divided (from the cab at the reader's left on either side); 180 1.04 wide,
  centres 5.19, 2.55, -0.07, -2.68, -5.28; its other side has louvre columns of 2, 4 and 2.
- **Below**: plough foot 0.19 at 9.06, cut corners 1.46 across; buffer plates 0.62 by 0.38 (180 001:
  0.47, cut corners); coil springs 0.36 either side of the outer axles, leaf spring 1.4 long.
- Guessed: the collectors' and roof insulators' small parts, the boxes between the bogies.

## Running numbers

- 180 001-0: the preserved prototype (photo-180-001.jpg).
- 181 105-8: photographed in this livery (photo-181-105-side.jpg; its title
  writes the check digit as -6, the scheme gives -8).
- 181 056-3: illustrative; OKD Doprava ran two ex-CD units from 1998.
- 182 168-5: photo-csd-182-168-5.jpg, whose face, two greens and red-edged stripes the model
  wears (photo-182-099.jpg shows a later blue livery and rebuilt lamps, not modelled).
