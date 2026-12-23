# CSD Balm source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/csdBalm.ts`, `generator/csdBalmEnd.ts`, `generator/csdCoachParts.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [CSD coaches](../../docs/models/csd-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/coach/csd_balm/`:

- `native/vehicle.xml`: unchanged metadata (`CSD_Balm`, "CSD Balm"): 29 t, 120 km/h, author Vojtech Vohlidka (the original spelling is kept in the Windows-1250 file).
- `native/index.xml`: the unchanged simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `native/x_both.bmp`, `native/y_dec.bmp`, `native/z_both.bmp`: the unchanged original BMPs (0.1 m a pixel). No 4x texture was used or shipped.

The model is the trailer of the M 240.0 railcar. It uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)`, metres, with `centre` the midpoint between the buffer heads; `z_dec` paints the right (+Z) side, `z_inc` the left. Side canvases keep increasing source x, so the left elevation is mirrored relative to an outside observer. See [csd-coaches.md](../../docs/models/csd-coaches.md) for the mapping, the builder and the choices every coach shares (1.75 m buffers, round lamps, wheel radii).

The raster gives the length over buffers, the section, the bogies' centres and the paint bands. The photographs decide the rest: the camera of each was solved from the windows and the moulding (0.8 to 4 px rms), and the end's surface is that of the M 240.0 ([its sources](../csd-m240/SOURCES.md)), the same body. Where they contradict the raster, the landmark's `uncertainty` says so and its tolerance is wider:

- four equal wide windows between the doors on both sides, and the toilet's frosted window outside the door on the +Z side only (the raster has a narrow frosted window between the doors);
- ends rounded over 0.97 m with a domed roof and one curved pane in each corner (the raster's plan has flat facets and a 1.9 m high tip);
- door leaves ending at 1.16 m over a riser and an open step well; lamps at 1.49 m; buffers at 1.04 m;
- a 2.30 m bogie wheelbase, as lettered on the bogie (the XML has 2.10 m).

The pivots are lettered 12.63 m on the car, 12.70 m in the model. The railcar's body is 18.50 m over the buffers; the model keeps its 19.10 m, so the ends beyond the doors are spread by 5 %. Guessed: the underfloor between the skirts, the lettering too small to read, the colour of the lenses.

## Running number

`70 54 28-05 676-0`, "ČSD" above it: legible on `photo-praha-hostivar-vuz-balm-oznaceni.jpg` and `photo-balm-020-original-livery-side-2016.jpg`, a Balm in the original cream and red livery; the check digit is valid. (`photo-balm-28-05179-side-1991.jpg` shows the same type as Bix 70 54 28-05 179-5.)

## Photo check

28-05 676-0 in the first cream and red is the car drawn. `photo-balm-front-three-quarter-beroun-2014.jpg` shows Balm 5-0365 (a grey moulding, red and white end signals), which confirms the end's shape. The end doors are drawn shut, as in every photograph.

## Photographs

The four older photographs are in [PHOTOS.md](PHOTOS.md). All five below but the one of Benesov show 28-05 676-0.

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-praha-hostivar-vuz-balm-a-jednotka-471.jpg` | Praha-Hostivař, vůz Balm a jednotka 471.jpg | https://commons.wikimedia.org/wiki/File:Praha-Hostiva%C5%99,_v%C5%AFz_Balm_a_jednotka_471.jpg | PatrikPaprika | CC BY-SA 4.0 | the end straight on: panes, end door, lamps, buffers, hoses |
| `photo-praha-hostivar-vuz-balm.jpg` | Praha-Hostivař, vůz Balm.jpg | https://commons.wikimedia.org/wiki/File:Praha-Hostiva%C5%99,_v%C5%AFz_Balm.jpg | PatrikPaprika | CC BY-SA 4.0 | the end from close by: the doors standing off the skin, lamp housings, sockets, the skirt's edge |
| `photo-praha-hostivar-vuz-balm-01.jpg` | Praha-Hostivař, vůz Balm (01).jpg | https://commons.wikimedia.org/wiki/File:Praha-Hostiva%C5%99,_v%C5%AFz_Balm_(01).jpg | PatrikPaprika | CC BY-SA 4.0 | side B and an end: the window and door measurements |
| `photo-benesov-nadrazi-2021-04.jpg` | Benešov, nádraží, 2021 (04).jpg | https://commons.wikimedia.org/wiki/File:Bene%C5%A1ov,_n%C3%A1dra%C5%BE%C3%AD,_2021_(04).jpg | Draceane | CC BY-SA 4.0 | the roof from above: ten vents, no gutter |
| `photo-praha-hostivar-vuz-balm-oznaceni.jpg` | Praha-Hostivař, vůz Balm, označení.jpg | https://commons.wikimedia.org/wiki/File:Praha-Hostiva%C5%99,_v%C5%AFz_Balm,_ozna%C4%8Den%C3%AD.jpg | PatrikPaprika | CC BY-SA 4.0 | the lettering |

## Measurement record

`native/landmarks.json` holds 44 native pixel-edge boxes with their model scopes, tolerances and uncertainty; `native/baseline.json` is the first authored geometry's measurement. [COMPARISON.md](COMPARISON.md) lists the normalized errors, the signed residual of every box and the model revision.
