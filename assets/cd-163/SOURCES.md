# CD 163 references

Inspiration for `veh-cd-163` (generator/cd163.ts). Not shipped with any model.

- `cd-163.glb`, `cd-163-side.png` - the vlakosimdb model `db/train/loco/electric/cd_163`
  (by Vojtech Vohladka), as the webapp imports it (`train-loco-electric-cd-163`).
- `native/x_both.bmp`, `native/z_dec.bmp`, `native/z_inc.bmp` - unchanged original
  low-resolution BMPs from `janproch/vlakosimdb` commit
  `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, under
  `db/train/loco/electric/cd_163/model/`. The XML's `colorize` mapping gives
  10 pixels per metre in both axes. `native/landmarks.json` contains the
  manually reviewed pixel-edge annotations used for regression checks.
- `elevation-front.png`, `elevation-side.png` - legacy copies of the 4x textures.
  They are not used to calibrate the current geometry: the upscaled details
  differ from the native BMPs.
- `cd-emblem.svg` - "Ceske_drahy-logo.svg", Wikimedia Commons: the modern official CD logo.
  generator/cdLogo.ts holds its outlines (the wordmark is not used). The model
  de-skews and narrows them to approximate the upright period badge visible
  in the two photographs; this is not an exact historic logo tracing.
- `photo-163-244-front.jpg` - "Praha hlavni nadrazi, lokomotiva 163.jpg" by PatrikPaprika,
  Wikimedia Commons, CC BY-SA 4.0. The green livery with the yellow band, the front.
- `photo-163-048-three-quarter.jpg` - "CzechLocomotive163a.jpg" by Radouch, Wikimedia Commons,
  CC BY 2.5. Ribbed sides, portholes, cant louvres, single-arm pantographs, track clearers.
- `photo-bogie-dimensions.jpg` - "163 wozek.jpg" by Flyz1, Wikimedia Commons, CC BY-SA 4.0.
  The bogie, and the dimensions painted on the frame: 16.80 m over the buffers,
  8.30 m between the bogie pivots, 3.20 m bogie wheelbase.
- Also used, not stored: "Locomotive type 163 (8511484998).jpg" and
  "Locomotive type 163 (8511473442).jpg" (163 016 at Ostrava), Wikimedia Commons - the side view.

## Proportion corrections

Use the original BMPs above, not the legacy 4x images. `x_both.bmp` is shared
by both ends; there are no separate `x_dec`, `x_inc` or `z_both` files for this
model. `z_dec.bmp` has portholes, `z_inc.bmp` has intake shutters.

The original `index.xml`, `alongz/clip/polygon[@apply="base"]`, also establishes
the double rake: (x, y) = (0.6, 1.2), (0.5, 2.3), (0.7, 3.7) at one end.
The factory keeps the 0.10 m lower and 0.20 m upper horizontal setbacks, with
the current colour boundary at 2.30 m and structural eave at 3.70 m. Fittings follow the
sloped faces; the buffer heads remain upright.

See `../../docs/models/vehicles.md` for the native-pixel coordinate convention,
calibrated dimensions and treatment of ambiguous outlines. Round marker lenses,
standard buffer spacing and the emblem's continuous outline are retained rather
than reproducing low-resolution raster artifacts.

### Photographed corrections

Where the photographs and the native BMPs disagree by more than a pixel or two,
the photographs win. `photo-162-114-regiojet-side.jpg` is a near-orthogonal side
(the body's 15.8 m at the nose kink spans 1276 px of the 1600 px copy, 80.8 px a
metre); measured at both ends:

- the cab is 2.2 m long (its seam at 5.52 m; the BMP: 1.7 m);
- the door stands 0.97 - 1.65 m behind the nose, 0.68 m wide (the BMP: 0.7 - 1.2 m);
- the side window is 0.42 m wide, its front edge raked with the face (the BMP: 0.6 m);
- the shutter band ends 2.33 m behind the noses (+-5.38 m; the BMP: -5.8 .. 5.7 m);
- the roof over the cab rises as a ramp, reaching the roof 1.8 m behind the nose
  (the BMP's front elevation: a 0.42 m roll-over);
- the skirt reaches down to 0.85 m; dark grey on RegioJet's engines, painted with the body
  on the others (`photo-163-048-three-quarter.jpg`, `photo-162-039-cd-blue.jpg`);
- the cooler box is 3.87 m long and the roof starts at a gutter at 3.48 m.

The nose profile itself agrees with the BMP (lower rake 0.12 m, the kink at
2.27 m, upper rake 0.17 m), and so do the heights: the yellow side reads 1.22 to
3.50 m with the buffer centre at 1.03 m as the reference. The cooler's grille
sides lean in from the eave (`photo-163-048-three-quarter.jpg`).
`native/landmarks.json` marks the 19 contradicted boxes `superseded`.

## Liveries (`livery` parameter)

The other liveries of this design are read from their vlakosimdb side BMPs,
kept unchanged under `native/liveries/<model>/` (`x_both.bmp`, `z_dec.bmp`,
`z_inc.bmp`, from `janproch/vlakosimdb` commit
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`).
See docs/models/loco-liveries.md for the reading and the deviations.

| model | author (vlakosimdb) | running number |
|---|---|---|
| `cd_162` | Vojtech Vohlidka | 162 035 - illustrative |
| `cd_162.022` | Borek Hudak | 162 022 - the model's name |
| `cd_163.022` | Borek Hudak | 163 022 - the model's name; 169 x 57 px onto 16.9 x 6.1 m |
| `cd_163_021` | Vojtech Vohlidka | 163 021 - the model's name |
| `cd_362` | Vojtech Vohlidka | 362 024 - illustrative |
| `cd_362.054` | Borek Hudak | 362 054 - the model's name |
| `cd_363` | Vojtech Vohlidka | 363 060 - illustrative |
| `cd_363.044` | Borek Hudak | 363 044 - the model's name |
| `cd_363_037` | Vojtech Vohlidka | 363 037 - the model's name |
| `cd_363_009` | Vojtech Vohlidka | 363 009 - the model's name |

## Current operators' liveries (photographs)

The `regiojet` and `cdBlue` liveries of `veh-cd-163` are read from these
Wikimedia Commons photos (1600 px thumbnails, saved as JPEG quality 85); see
docs/models/loco-liveries.md, "The current operators' liveries".

| File | Commons page | Author | Licence | Used for |
|---|---|---|---|---|
| `photo-162-120-regiojet.jpg` | https://commons.wikimedia.org/wiki/File:162_120_RegioJet_Smichov.jpg | Rainerhaufe | CC BY-SA 4.0 | the RegioJet livery on 162 120-0 (CZ-RJ 91 54 7 162 120-0, Praha-Smichov, 16 December 2017): the yellow, the dark grey roof, the wordmark's size, colours and place |
| `photo-162-114-regiojet-side.jpg` | https://commons.wikimedia.org/wiki/File:RegioJet,_lokomotiva,_profil.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | the side of 162 114-3 (8 November 2011): the wordmark's length and height from the cab, the shutter side |
| `photo-162-120-regiojet-front.jpg` | https://commons.wikimedia.org/wiki/File:193_214_and_163_120_RegioJet_Smichov.jpg | JanSuchy | CC0 | the RegioJet nose (16 November 2014): the small wordmark right of the middle; the file's title says 163 120, the unit is RegioJet's 162 120 |
| `photo-162-039-cd-blue.jpg` | https://commons.wikimedia.org/wiki/File:20240207_%C4%8Cesk%C3%A9_dr%C3%A1hy_162039.jpg | Alex Noble | CC0 | CD's current blue on 162 039-2 (7 February 2024): the navy, white and light blue bands, the emblem and "Ceske drahy" lettering, the red plates, the light grey roof |

RegioJet's units are 162 112 - 120 (Commons category and photos; 162 120-0 on the
Pardubice photo of 9 May 2012).
