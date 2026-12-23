# Hadgs covered hopper wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/freightWagons.ts`, `generator/hadgsWagon.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison](COMPARISON.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_hadgs/` | `n_hadgs` | N_Hadgs, "Hadgs", 25 t, 120 km/h, author Borek Hudak | fixed |

`veh-hadgs-hopper-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Centre 8.4 m, as in the XML (buffer heads 0 and 16.8 m there). Everything else follows the photographs (one camera each fitted to four of them, `generator/hadgsWagon.ts`): 16.52 m over buffers and 2.00 m bogie wheelbase are painted on the wagon, 10.50 m between the pivots too, so the axles stand at 2.15, 4.15, 12.65 and 14.65 m, not the XML's 2.0, 3.8, 12.9 and 14.7 m.
- The body is 15.19 m long and 3.99 m high, not 16.2 m and 4.3 m; the doors are 2.60 m wide each, with two stiffeners, not five, and one diagonal stands on each side of them where the BMP paints inverted-V braces.
- Width: 3.06 m over the doors' canopy, inside the 3.1 m rail envelope.

## Running number

`31 54 2604 769-4`: read from the photograph hadgs-praha-01.jpg (its Commons description misprints 796-4). The small print too small to read at the model's scale is drawn as strokes of the words' lengths.

## Photographs

Prototype: the CD Hadgs covered grain hopper wagon (Commons files it under transport of grain), 16.52 m over buffers, two sliding doors per side, a curved roof with hatches. Confidence: high. See [PHOTOS.md](PHOTOS.md) for the first two files; fetched later:

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-hadgs-praha-vrsovice-2018-03.jpg` | Hadgs Praha Vrsovice 2018 03.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_03.jpg | PetrS. | CC BY-SA 4.0 | 769-4: the bogie, the data column, the door's locking bar and the flaps, close up |
| `photo-hadgs-praha-vrsovice-2018-04.jpg` | Hadgs Praha Vrsovice 2018 04.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_04.jpg | PetrS. | CC BY-SA 4.0 | a discharge chute with its flap, the brake cylinder and the handwheels |
| `photo-hadgs-praha-vrsovice-2018-06.jpg` | Hadgs Praha Vrsovice 2018 06.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_06.jpg | PetrS. | CC BY-SA 4.0 | 769-4: the UIC end's corner, its steps and end notes |
| `photo-hadgs-praha-vrsovice-2018-07.jpg` | Hadgs Praha Vrsovice 2018 07.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_07.jpg | PetrS. | CC BY-SA 4.0 | 2603 653-1, three-quarter view of the ladder end |
| `photo-hadgs-praha-vrsovice-2018-08.jpg` | Hadgs Praha Vrsovice 2018 08.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_08.jpg | PetrS. | CC BY-SA 4.0 | 2603 653-1, three-quarter view of the number end |
| `photo-hadgs-praha-vrsovice-2018-09.jpg` | Hadgs Praha Vrsovice 2018 09.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_09.jpg | PetrS. | CC BY-SA 4.0 | 2603 653-1, the other side with the roof walkway |
| `photo-hadgs-praha-vrsovice-2018-10.jpg` | Hadgs Praha Vrsovice 2018 10.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_10.jpg | PetrS. | CC BY-SA 4.0 | 2603 653-1: the number end's corner, steps, end chute and bogie |
| `photo-hadgs-praha-vrsovice-2018-19.jpg` | Hadgs Praha Vrsovice 2018 19.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Praha_Vrsovice_2018_19.jpg | PetrS. | CC BY-SA 4.0 | the ladder end close up: ladder, footboard, handrails, step |
| `photo-hadgs-ostrava-hl-n-2018-03.jpg` | Hadgs Ostrava hl n 2018 03.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Ostrava_hl_n_2018_03.jpg | PetrS. | CC BY-SA 4.0 | the roof from the ladder end: hatches, walkway, ladder |
| `photo-hadgs-ostrava-hl-n-2018-04.jpg` | Hadgs Ostrava hl n 2018 04.jpg | https://commons.wikimedia.org/wiki/File:Hadgs_Ostrava_hl_n_2018_04.jpg | PetrS. | CC BY-SA 4.0 | the walkway and a hatch from above |

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The baseline is the first geometry, laid out from the XML and the BMP columns; the final one follows the photographs, so its residuals are the differences listed above. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
