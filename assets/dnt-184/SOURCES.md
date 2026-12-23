# DNT 184.5 source references

**Covers** - provenance of the native vlakosimdb files, dimensions and their sources, the coordinate conversion and reconstruction choices.
**Code** - `generator/dnt184.ts`, `generator/dnt184Body.ts`, `generator/dnt184Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) | Livery value |
|---|---|---|---|
| `native/dnt_184.5/` | `dnt_184.5` | Borek Hudak | `dnt1845` (default) |
| `native/dnt_184_5_1/` | `dnt_184_5#1` | Borek Hudak | `dnt1845No1` |
| `native/dnt_184_5_2/` | `dnt_184_5#2` (160 km/h) | Borek Hudak | `dnt1845No2` |

Photographs: [PHOTOS.md](PHOTOS.md). They and the type drawing win where the native drawings differ; the native
boxes of the old lamps, cab door, number plate on the side and front roof cover are no longer compared for that reason.

## Looked at only

No licence allows a copy here, so these are named and not stored:

- the maker's dimensioned type drawing (side, plan, ends), http://www.atlaslokomotiv.net/loko-184.html - every length;
- 184 501-5 nearly head-on in 2007, Hans-Peter Waack, railpictures.net photo 280364 - the face, the 501's paint;
- 184 501-5 from the grille side, the operator's sheet https://www.sd-kd.cz/dokumenty/technika/Rada_184.pdf.

## Identification

"DNT" is Doly Nastup Tusimice, the lignite mine that ordered the class (it
became part of Severoceske doly in 1994; the locomotives belong to SD -
Kolejova doprava today). The 184.5 is the Skoda 93E, a 3 kV DC Bo'Bo'Bo'
(the middle bogie shiftable sideways) of 5,220 kW, four built in 1994-1999 for
the Kadan - Tusimice line; the first prototype was geared for 155 km/h for its
trials at Velim and later regeared to 95 km/h (cs.wikipedia).

## Dimensions

- 20.346 m over the buffers (cs.wikipedia and the type drawing), Bo'Bo'Bo'; pivots 2 x 5.5 m apart, wheelbase
  3.2 m (the native XML has 3.1 m), wheels 1.25 m, body 2.94 m wide, cab roof 4.0 m;
- the frame's foot at 0.81 m, measured on photo-184-503.jpg and photo-184-504-bogie.jpg (the drawing has 0.94 m);
- the face, the windows, grilles, hatches, hood and ribs: comments in `generator/dnt184Body.ts` and `dnt184.ts`.

## Coordinates

Every canvas 0.1 m a pixel; column px -> x = (101.5 - px) / 10, row r -> y =
6.0 - r / 10. The windows are on the right (+z) with cab 2 ahead, the five grille
banks on the left; each side has one cab door, at its left end as it is seen.

## Running numbers and paint

- 184 503-1: photo-184-503.jpg. 184 502-3: photo-184-502.jpg. 184 501-5: the two pictures looked at above.
- All three wear SD - Kolejova doprava's green with the white V. The older dark green with a cream band of the
  native drawings is on no photograph found, so it is no longer drawn. 501 and 502 were later rebuilt to match
  503 and 504 (cs.wikipedia), so one body serves all three.
- Guessed: the roof's cables and switches between the collectors, the inside of the bogies.
