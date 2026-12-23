# CSD M 296.1 / CD 853 / 854 source references

**Covers** - provenance, coordinate conversion, the three variants, dimensions and reconstruction choices of `veh-csd-m296`.
**Code** - `generator/dmuM296.ts`, `generator/m296Shape.ts`, `generator/m296End.ts`, `generator/m296Roof.ts`, `generator/m296Under.ts`, `generator/dmuKit.ts`, `generator/dmuComparison.ts`, `native/csd_m296/landmarks.json`.
**See also** - [comparison (M 296.1)](COMPARISON.md), [photos](PHOTOS.md), [Czech diesel railcars](../../docs/models/czech-dmus.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`; author of all three Vojtech Vohlidka:

| folder | vlakosimdb (db/train/dmu/...) | `variant` |
|---|---|---|
| `native/csd_m296/` | csd_m296 (CSD M 296, 57 t, 592 kW, 120 km/h) | m296 (default) |
| `native/csd_853/` | csd_853 (CSD 853) | cd853 |
| `native/cd_854/` | cd_854 (CD 854) | cd854 |

Each holds `vehicle.xml`, `index.xml` (unchanged) and the original BMPs (0.1 m a pixel). No 4x texture was used.

## Dimensions

M 296.1 / 853 (Vagonka Studenka, 1969-70, B' 2'): 24,790 mm over the buffers, bogie pivots 17,200 mm, wheelbase 2,400 mm, 920 mm wheels (cs.wikipedia "Motorove vozy 852 a 853"); the 854 (rebuilt from 1997): 24,790 mm, 2,883 mm wide, 4,200 mm high, 920 / 840 mm wheels (cs.wikipedia "Motorovy vuz 854").

## Coordinates and reconstruction

- z_both 250 x 50 px on 25 x 5 m, x_dec / x_inc 30 x 50 px. Source x = column / 10, y = 5 - row / 10. The M 296 XML runs 0.15 to 24.75 m over the buffers: x is scaled by 24.79 / 24.6 = 1.00772 (`K296`) about 12.45 m.
- The 853 and 854 BMPs place the body 0.6 m further left (their plain-box XML runs 0 to 23.7 m): the 853's side repeats the M 296's layout six columns to the left - the same car in nearly the same shades - and the 854's boxes are shifted six columns into the M 296's frame. All three take the M 296's XML section, plan and elevation.
- Bogies at the published 17.2 m pivots and 2.4 m wheelbase (the XML's are 17.9 m and 2.5 m); the powered bogie under the radiator end (-X), 920 mm wheels, 840 mm under the trailing bogie.
- Those drawings are now a check only: the shape is read from the photographs, eight of them solved as cameras together over the published 24.79 m, 17.2 m and 2.4 m. Each landmark that differs says why in `landmarks.json`.
- The ends differ: the engine end (-X) is closed, with a middle windscreen; the other one has the gangway, on the 854 as well (854 027 from behind). The 854's lamp box and air conditioning are on the engine end only.
- Guessed: the transmission, tanks and boxes between the bogies follow the side views only; the air duct along the 854's crown is drawn on 854 032 alone (854 023 shows none).

## Running numbers

M 296.1028 (photographed in 1985, PHOTOS.md) in the pre-1988 Kryspin designation; 853 029-7 and 854 032-0 (both photographed); the blue 854 023-9 (photographed, below).

## CD blue livery

The `variant` value `cd854Blue` (854 023-9 in CD's current blue, the Najbrt scheme, on the 854's body and layout) is read from a photograph from Wikimedia Commons, downscaled to 1600 px and saved as JPEG (quality 85):

| file | Commons page | author | licence | use |
|---|---|---|---|---|
| `photo-854-023-cd-blue.jpg` | https://commons.wikimedia.org/wiki/File:%C4%8CD_Class_854_diesel_railcar_854_029-9_at_Brno_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_Czech_Republic.jpg (2026-08-23) | Novoklimov | CC BY 4.0 | the running number (the front reads "023-9", a valid 854 023-9; the file name's 029 is not); the side (white to the deep navy line under the windows, light blue to the eave, a white line round the roof's edge, the navy roof and dome), the navy passenger doors, the emblem with "Ceske drahy" behind the -X cab door, the number in white on the navy line of the front and the emblem on its white |

Left out: the train names ("Jarca", "Enterprise"), the "S" and "Narodni dopravce" signs and the small technical lettering.

## Photographs

Fetched on 2026-12-23, beside the ones in [PHOTOS.md](PHOTOS.md):

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-854-027-originallackierung-ruckseite.jpg` | 854 027 Originallackierung-Rückseite.jpg | https://commons.wikimedia.org/wiki/File:854_027_Originallackierung-R%C3%BCckseite.jpg | Rainerhaufe | CC BY-SA 4.0 | the gangway end of 854 027, its three quarters: door leaves, bellows, rain roll, louvre |
| `photo-854032-2driving-bogie.jpg` | 854032-2driving bogie.jpg | https://commons.wikimedia.org/wiki/File:854032-2driving_bogie.jpg | PetrS. | CC BY-SA 3.0 | the driven bogie of 854 032 square to the side |
| `photo-854032-1trailing-bogie.jpg` | 854032-1trailing bogie.jpg | https://commons.wikimedia.org/wiki/File:854032-1trailing_bogie.jpg | PetrS. | CC BY-SA 3.0 | the trailing bogie of 854 032 square to the side, the steps |
| `photo-853025onj2001-06-25b.jpg` | 853025onj2001-06-25b.jpg | https://commons.wikimedia.org/wiki/File:853025onj2001-06-25b.jpg | PetrS. | CC BY-SA 3.0 | 853 025 from above: the gangway end's roof, louvre, ventilators |
| `photo-853025onj2001-06-25a.jpg` | 853025onj2001-06-25a.jpg | https://commons.wikimedia.org/wiki/File:853025onj2001-06-25a.jpg | PetrS. | CC BY-SA 3.0 | 853 025 from above: the engine end's roof, intakes, hump |
| `photo-m-296-2007-hradec-kralove-hlavni-nadrazi-8-7-1986-czechoslov.jpg` | M 296 2007, Hradec Králové hlavní nádraží 8.7. 1986 (Czechoslovakia).jpg | https://commons.wikimedia.org/wiki/File:M_296_2007,_Hradec_Kr%C3%A1lov%C3%A9_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD_8.7._1986_(Czechoslovakia).jpg | © Karel Furiš, author (Ostrava Poruba, Czech Republic). When reusing, please credit me as: Karel Furiš / Wikimedia Commons. I would appreciate being notified if you use my work outside Wikimedia. Do not copy this image illegally by ignoring the terms of the license below, as it is not in the public domain. | CC BY-SA 3.0 | M 296.1 in its CSD paint: bands, doors, numbers |
