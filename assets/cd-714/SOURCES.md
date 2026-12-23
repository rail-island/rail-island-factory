# CD 714 source references

**Covers** - provenance of the CD 714 native files, its dimensions, the coordinate conversion and the reconstruction choices.
**Code** - `generator/cd714.ts`, `generator/cd714Under.ts`, `generator/smallDieselKit.ts`, `generator/smallDieselComparison.ts`, `native/landmarks.json`
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/small-diesels.md)

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/diesel/cd_714/`,
"CD 714" by Vojtech Vohlidka, unchanged: `native/vehicle.xml` (64 t,
1020 kW, 90 km/h), `native/index.xml`, `x_both.bmp` (30 x 50), `y_dec.bmp`,
`z_both.bmp` (140 x 50) and `image.bmp`. No `_4x` texture was used.

## Dimensions

From atlaslokomotiv.net (Lokomotiva 714) and cs.wikipedia: 14.24 m over the
buffers, 7.60 m between the pivots, 2.40 m bogie wheelbase, 1.00 m wheels.

## Coordinates and profiles of the native drawing

`colorize` maps `z_both` to 14 x 5 m and `x_both` to 3 x 5 m: 0.1 m a pixel.
Side column px -> x = px / 10 - 7.0, row r -> y = 5 - r / 10; end column u
-> z = 1.5 - u / 10 seen from ahead. The cab and the short hood are at +X.

- **Frame** (base): 3.0 m wide, 1.1..1.5 m, over 0.3..13.6 m with chamfered
  corners (the model's frame ends at +-6.65 m).
- **Hood** (base): 2.0 m wide, 1.5..3.2 m, over 0.7..13.2 m.
- **Cab** (cab): 3.0 m wide to 3.0 m, leaning to 2.6 m at 3.8 m, over
  7.7..9.8 m; the roof flares to 7.3..10.2 m at 4.2 m.
- **Paint**: the blue hood with lighter louvre columns, red hood ends with the
  white V, the red cab, the grey frame, the yellow plough edge.

## Measured on photographs

The model follows the photographs in [PHOTOS.md](PHOTOS.md). Lengths and heights
come from 714 006-4 seen square from the side, scaled on the 14.24 m over the
buffers; widths from cameras solved for the head-on views of 714 214-4 (long
hood) and 714 012-2 (short hood), and checked on 714 017-1, 714 028-8 and
714 220-1. Metres, x toward the short hood, z right:

- hoods to x = +-6.2, 1.76 m wide, 3.07 m high; platform at 1.5 m;
- cab x 0.87..2.90, about 3.0 m wide at 2.87 m, 2.64 m at 3.88 m; roof flat at
  4.18 m over x 0.35..3.32 and 2.1 m wide, sloping down on all four sides;
- cab windows: three on the side, 0.54 x 0.75 m; over the hood 2.2 m of glass
  from 3.10 to 3.86 m, down to 2.74 m on one side, the door on the other;
- the stack x 0.17..0.62, z 0.52..0.84, up to 4.5 m;
- the arrow: outer edges 2.06..2.70 m, its points at 1.75 and 2.40 m; the
  grille on the long hood z -0.22..+0.75, y 1.83..2.62 m;
- lamp boxes at z = +-0.885 on the platform's edge, lamps at 1.965 and 1.68 m;
- sills 1.12..1.5 m, bogie frames 0.36..0.86 m, battery box x -0.96..1.08.

## Where the photographs win

The model was first a transfer of the 0.1 m drawing. The photographs contradict
it, and it is no longer followed, in:

- **the hood**: 2.0 m wide and 3.2 m high in the drawing;
- **the cab windows**: one narrow window at the end; the side windows up to
  0.2 m further back;
- **the white arrow**: filled in its lower half, and without the grille;
- **the exhaust**: 0.3 m further back and under the roof's height;
- **the box between the bogies**: 2.6 m long in the drawing; a 2.04 m battery box
  between two air reservoirs on the photographs;
- **the plough and end box**: plain slabs, without steps or the open gap.

The raster comparison ([COMPARISON.md](COMPARISON.md)) keeps the eight boxes the
photographs agree with (roof, plate, hood, cab, two wheels, two lamps), six of
them with wider tolerances; the other eight were dropped.

## Running number

714 017-1, photographed in this paint near Praha-Malesice
(photo-714-017-side.jpg). Check digit by the 1988 scheme.

## Deviations

- The native bogies sit 0.09 m toward -X of the body's middle and 7.58 m
  apart; the model centres the published 7.60 m.
- The cab is drawn 3.01 m wide at its waist, not the measured 3.05 m, so that
  its plates stay in the loading gauge.
- Where the cooling fan's housing on the short hood sits across the hood is
  uncertain: the photographs disagree by up to 0.4 m.
- The small lettering on the frame is drawn as bars, not as text.
