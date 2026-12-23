# CD 710 620-6 source references

**Covers** - provenance of the T 334.0 / CD 710 native files, its dimensions, the coordinate conversion and the reconstruction choices.
**Code** - `generator/cd710.ts`, `generator/cd710Body.ts`, `generator/cd710Under.ts`, `generator/smallDieselComparison.ts`, `native/landmarks.json`
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/small-diesels.md)

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/diesel/cd_710.620-6/`, "CD 710.620-6 (Rosnicka)" by Borek
Hudak, unchanged: `native/vehicle.xml` (28 t, 300 kW, 60 km/h),
`native/index.xml`, `x_both.bmp` (30 x 42), `y_dec.bmp`, `z_both.bmp`
(100 x 42) and `image.bmp`. No `_4x` or other enhanced texture was used.

## Dimensions

From atlaslokomotiv.net (Lokomotiva 710) and cs.wikipedia: 9.44 m over the
buffers, an 8.20 m frame, axles 2.0 + 2.2 m apart (C), 1.00 m
wheels, 39.6 t.

## Measurements

The shape is measured on the photographs, not on the native drawing. The cameras
of `photo-lokomotiva-710.jpg`, `photo-710-433-three-quarter.jpg` and
`photo-710-front.jpg` were solved together over 24 points (2.4 px rms at 1280 px)
with the published 8.20 m frame and 9.44 m length; every other point was then read
through them. The other views check it. Metres, x toward the short hood:

- **Frame**: sole plate 0.985..1.265 m, 2.95 m wide; buffer plate 3.03 m wide,
  0.20..1.24 m, its lower corners cut; step wells |x| 3.55..4.10 with three treads.
- **Hoods**: 2.00 m wide, to 2.69 m at the bead and 3.08 m at the crown; six louvres
  2.06..2.56 m on the long one, two of 1.64..2.57 m on the short one.
- **Cab**: x -0.58..1.70, 2.93 m wide to 3.08 m, then leaning in to 2.57 m at 3.80 m;
  the roof sheet to 4.06 m, 0.2 m beyond the walls; the exhaust casing 0.68 m wide.
- **Axle boxes** outside with leaf springs and hangers; no photograph shows rods or
  cranks, so the model has none.

## Native coordinates and profiles

`colorize` maps `z_both` to 10 x 4.2 m and `x_both` to 3 x 4.2 m: 0.1 m a
pixel. Side column px -> x = px / 10 - 4.5 (the source's x, centred on the
8.2 m frame, 0.4..8.6 m), row r -> y = 4.2 - r / 10; end column u -> z =
1.5 - u / 10 seen from ahead.

- **Frame** (base): 3.0 m wide, 0.9..1.2 m.
- **Hood** (box): 2.0 m wide over 0.6..8.4 m, 1.2..2.5 m, arched to 2.7 m;
  the ends lean back 0.1 m by 2.6 m and 0.2 m at the top; chamfered corners.
- **Cab** (cab): 3.0 m wide to 2.7 m, the walls leaning in, the roof arched
  to 3.6 m, over 3.9..6.2 m; the sun roof (umbrela) 0.1 m proud of it over
  3.8..6.3 m.
- **Paint**: red, the yellow band 1.9..2.3 m; the grey frame; the buffer beam
  in red and white stripes (x_both rows 33-38).

## Running number

710 620-6: the vlakosimdb model's name; the check digit by the 1988 scheme. No
photograph here shows this locomotive: the livery is that of `photo-lokomotiva-710a.jpg`
and `photo-lokomotiva-v-ceske-trebove.jpg`.

## Deviations

- The native buffers are 0.4 m long (9.0 m over them); the model uses the
  published 9.44 m.
- The native axles stand 2.5 + 1.95 m apart; the model uses the published
  2.2 + 2.0 m, the last two axles on the native ones.
- The native buffers stand 1.1 m off the middle; the model keeps the standard
  0.875 m.
- The drawing is 0.85 of the real height over the deck, wears the yellow band all the
  way round and a grey sun roof; the photographs show neither. Landmarks for the band,
  the hood side, the door window and the buffer beam were dropped.
- The beam's red and white bars follow the drawing and 710 896-2; the beam in
  `photo-lokomotiva-710a.jpg` is too dirty to tell its colours.
- Guessed: the gear on the right side behind the grass, the frame's middle, the hood tops'
  hatches.

## Photographs

The first three are described in [PHOTOS.md](PHOTOS.md); these were fetched for the redrawing:

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-lokomotiva-710a.jpg` | Lokomotiva 710a.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_710a.jpg | Vít Javůrek | Public domain | the livery: dark red, the yellow band on the hood end only, the white number under it, the emblem and number on the cab, the light frame; the number reads about 710 799-8 |
| `photo-lokomotiva-710.jpg` | Lokomotiva 710.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_710.jpg | Dezidor | CC BY 3.0 | the left side: all lengths, louvres, doors, windows, springs, tanks, ladder (camera fitted) |
| `photo-cd-class-710.jpg` | CD Class 710.jpg | https://commons.wikimedia.org/wiki/File:CD_Class_710.jpg | PetrS. | CC BY-SA 3.0 | 710 896-2: the short hood end, the beam's diagonal red and white bars, horns, side windows |
| `photo-lokomotiva-v-ceske-trebove.jpg` | Lokomotiva v České Třebové.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_v_%C4%8Cesk%C3%A9_T%C5%99ebov%C3%A9.jpg | Dezidor | CC BY 3.0 | the paint: yellow band wrapping to the first door seam, light sole plate, dark rails, the emblem beside the ledge |
| `photo-loc-at-zeleznicni-museum-pic06.jpg` | Loc at Zeleznicní museum pic06.JPG | https://commons.wikimedia.org/wiki/File:Loc_at_Zeleznicn%C3%AD_museum_pic06.JPG | Alf van Beem | CC0 | the short hood end |
| `photo-710-433-jaromer.jpg` | 710 433 Jaromer.jpg | https://commons.wikimedia.org/wiki/File:710_433_Jaromer.jpg | Rainerhaufe | CC BY-SA 4.0 | the long hood end and the right side: the door beside the long hood, no air tanks |
