# CD 770 / 771 source references

**Covers** - provenance of the T 669.1 / CD 771 "Cmelak": native files, photographs, dimensions, coordinate conversion and reconstruction choices.
**Code** - `generator/cd771.ts`, `generator/cd771Body.ts`, `generator/cd771Under.ts`, `generator/dieselComparison.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

## Original evidence

`janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/diesel/`, all by Borek Hudak:

| `livery` | vlakosimdb model | files here |
|---|---|---|
| `cd771No235` (default) | `cd_771.235` | `native/` (`vehicle.xml`, `index.xml`, BMPs) |
| `cd771` | `cd 771` | `native/liveries/cd_771/` (BMPs, `vehicle.xml`, its own `index.xml`) |
| `cd771No421` | `cd_771.421` | `native/liveries/cd_771.421/` (BMPs, `vehicle.xml`; its `index.xml` is `cd_771.235`'s but for the model name) |

The default is `cd_771.235`, the model whose proportions the design follows. `cd 771`
is drawn on its own 17.6 x 4.7 m canvas with the cab at the other end (the BMP's
right) and a lower walkway (1.4 m); the design paints its colours on the common
body. No `_4x` or other enhanced texture was used.

## Dimensions

17.24 m over the buffers, 3.15 m over the walkways (the model: 3.1 m), 4.637 m
high, 8.66 m between the pivots, 4.0 m bogie wheelbase (2 x 2.0), 1.05 m wheels
(de.wikipedia, CSD-Baureihe T 669.0, infobox; the T 669.1 / 771 shares them).

## Coordinates and profiles

The `cd_771.235` drawing is 17.6 m over the buffers (XML `n` clips 0 .. 0.4 and
17.2 .. 17.6) on an 18 x 6 m canvas (`z_both` 180 x 60 px, `x_both` 30 x 60):
0.1 m a pixel, row r spans 6 - (r + 1) / 10 to 6 - r / 10 m. The model scales it
along x by K = 0.98 to the published length and puts the short hood toward +X:
Factory X = (8.8 - source x) * 0.98.

- `alongx`: the hoods 2.0 m wide from the walkway (1.7 m) to 3.8 m, their roofs
  chamfered to +-0.6 m at 4.4 m; the cab 3.0 m wide to 3.9 m, its roof rolling
  to 4.6 m; the walkway and frame 1.2 .. 1.7 m, 3.0 m wide.
- `alongz`: the short hood source x 1.0 .. 3.1, the cab 3.1 .. 5.2 (its roof
  3.0 .. 5.3), the long hood 5.2 .. 16.6; the hoods' roofs run out over the ends
  to 0.7 and 16.9 m between 4.1 and 4.4 m; the fuel tank 7.7 .. 9.9 at
  0.3 .. 1.2 m; the end plates 0.4 .. 1.7 m; steps at the ends every 0.4 m; the
  walkway rails at 2.2 and 2.7 m.

## Running numbers

| livery | number | source |
|---|---|---|
| `cd771No235` | 771 172-4 | photographed from both sides in this paint (`photo-771-172-*.jpg`); no photograph of a 771 235 was found |
| `cd771` | 771 099-9 | a unit photographed in green (`photo-771-099-three-quarter.jpg`); the native plate does not resolve digits |
| `cd771No421` | 771 078-3 | photographed in this paint, with a yellow band the drawing lacks (`photo-771-078-red.jpg`); no photograph of a 771 421 was found |

## Deviations

- The scale K above (published length) and the published pivots and wheelbase
  (the XML draws the pivots 8.7 m apart).
- Standard 1.75 m buffer spacing and 1.04 m height.
- Where the photographs contradict the drawing (the hood ends' louvre, the cab
  roof, the deck's height, the windows) the model follows them; those landmarks
  carry a `photoBox` with its reason.

## Measured on photographs

Cameras solved for `photo-771-172-side.jpg`, `photo-771-099-three-quarter.jpg` and
`photo-771-172-short-hood.jpg` from the published length, pivots, wheels and
gauge; what two of them show agrees within about 5 cm. The bogie is scaled from
`photo-771-131-cab.jpg`. Metres above the rail and from the middle:

- Hoods 1.96 m wide, deck 1.78, eaves 3.85, crown 4.39; the end faces lean out from
  x 7.42 to 7.62, the visor reaches 7.90. End louvre 0.38 m wide, 2.09 .. 3.57;
  headlamp 4.10, 0.43 m across; low lamps 2.05 at +-0.72.
- Cream 2.95 .. 3.55, with extra lines 3.64 .. 3.83 and 2.68 .. 2.84 round the ends.
- Cab x 3.50 .. 5.52, eaves 3.72, crown 4.61, visors out to x 3.1 and 5.9.
- Sill 1.31 .. 1.78; end plate x 8.02, 0.85 .. 1.80, its wings down to 0.50.
- Raised roof over the radiators x -6.1 .. -3.74, crown 4.53; the tank 0.30 .. 1.30.
