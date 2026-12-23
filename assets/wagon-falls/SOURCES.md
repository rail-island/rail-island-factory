# Falls hopper wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/freightWagons.ts`, `generator/fallsHopper.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison (cd)](COMPARISON.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_falls/` | `n_falls` | N_Falls, 37 t, 90 km/h, author Borek Hudak | `livery=cd` (default) |
| `native/sd_falls/` | `sd_falls` | SD_Falls, the same geometry, green and grey | `livery=sd` |
| `native/viamont_falls/` | `viamont_falls` | Viamont_Falls, the same geometry, grey and black; its z_dec paints -z and z_inc +z | `livery=viamont` |

`veh-falls-hopper-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Kept from the XML: centre 6.75 m, buffer heads 0 and 13.5 m, bogies at 2.45 and 10.55 m with a 2.0 m wheelbase (axles 1.45, 3.45, 9.55, 11.55 m), the platform at the +x end.
- Everything else follows the photographs (camera fits recorded in `generator/fallsHopper.ts`): the folded hopper is 3.93 m high, not 4.3 m, on a hinge rail; the flaps are 5.25 m each with a fold; the end walls stand open under the hopper.
- The wagon is painted 7.20 m between pivots; the XML's 8.10 m are kept, as the game's axle positions.

## Running numbers and liveries

- `cd`: `31 54 6687 815-6`, the wagon of falls-ostrava-01/02.jpg, with its "CD Cargo" logo.
- `sd`: the fleet number `279` with the SD emblem, legible on photo-184-503-sdkd-t3-t2.jpg; its UIC number is not legible there, so none is painted. The wagon's far half is not in the photograph.
- `viamont`: `33 56 6681 271-4` SK-ZXBSK, read from the maker's picture of the Tillig TT model 01079 (tillig.com, copyrighted: cited, not stored), as are the light grey hopper, the dark grey flaps and the yellow "viamont a.s."; no free photograph of a real one was found.

## Photographs

Prototype: the CD Falls self-discharging coal hopper (ex CSD Wap, group 11), with the brake platform at one end; the SD livery is Severoceske doly's, the Viamont one the private carrier's. Confidence: high. See [PHOTOS.md](PHOTOS.md) for the first three files; fetched later:

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-falls2011plzen3.jpg` | Falls2011plzen3.jpg | https://commons.wikimedia.org/wiki/File:Falls2011plzen3.jpg | PetrS. | CC BY-SA 3.0 | platform end three-quarter: hopper folds, flaps, end wall, bogie, lettering |
| `photo-railway-car-at-brno-kralovo-pole.jpg` | Railway car at Brno-Královo Pole.jpg | https://commons.wikimedia.org/wiki/File:Railway_car_at_Brno-Kr%C3%A1lovo_Pole.jpg | Matej Grochal | CC BY-SA 4.0 | side view: flap seams, CD Cargo logo, data panels, bogie |
| `photo-w6682353-3156-stat-kolin2012.jpg` | W6682353-3156 stat Kolin2012.jpg | https://commons.wikimedia.org/wiki/File:W6682353-3156_stat_Kolin2012.jpg | Statistik | CC BY-SA 3.0 | the other side with the ladder end, a ZSSK Cargo wagon |
| `photo-hostivice-3.jpg` | Hostivice (3).jpg | https://commons.wikimedia.org/wiki/File:Hostivice_(3).jpg | Dezidor | CC BY 3.0 | the end without a platform |
| `photo-184-503-sdkd-t3-t2.jpg` | 184 503 SDKD T3 - T2.jpg | https://commons.wikimedia.org/wiki/File:184_503_SDKD_T3_-_T2.jpg | Petr Štefek | CC BY-SA 3.0 cz | SD livery: wagon 279 behind the locomotive, its colours and emblem |

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The baseline is the first geometry, laid out from the XML and the BMP columns; the final one follows the photographs, so its residuals are the differences listed above. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
