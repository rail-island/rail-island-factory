# Wap hopper wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/freightWagons.ts`, `generator/wapHopper.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison](COMPARISON.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_wap-full_2/` | `n_wap-full#2` | N_Wap-full#2, "Wap - full#2", 60 t, 90 km/h, author Vojtech Vohlidka; `load` clip shapes up to 4.5 m and y2_dec (gravel) | fixed (loaded) |

`veh-wap-hopper-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Kept from the XML: centre 6.75 m (buffer heads 0 and 13.5 m), the brake platform at the -x end, bogies at 3.55 and 10.65 m with a 2.0 m wheelbase (axles 2.55, 4.55, 9.65, 11.65 m; the wagon is painted 7.20 m between pivots, the XML has 7.10 m).
- Everything else follows the photographs (measurements in `generator/wapHopper.ts`): the folded hopper 3.93 m high on a hinge rail, two flaps a side with a fold, seam, hinges and locks, the post between them, open end walls, 26-2.8 bogies.
- Only n_wap-full#2 is transferred: n_wap, n_wap-full#1, n_wap-full#3 and n-wap are archived in the game. The loaded wagon is the design's single look, without a `cargo` parameter.
- The Wap and the Falls are one prototype, modelled twice by vlakosimdb; the Factory keeps this one in its CSD grey-green.

## Running number

`31 54 6650 213-7` CSD: illustrative: the native lettering is not legible; UIC format of a CSD Falls (ex Wap). The photographed wagon is 81 54 6683 095-8.

## Photographs

Prototype: the CSD Wap self-discharging hopper (later UIC Falls group 11), in the older grey-green paint of the vlakosimdb wagon. The photographs give the shape and the layout of the markings; they show later brown wagons, and no free photograph of the grey-green was found. See [PHOTOS.md](PHOTOS.md) for the first file; the others also stand in `assets/wagon-falls/`:

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-falls2011plzen3.jpg` | Falls2011plzen3.jpg | https://commons.wikimedia.org/wiki/File:Falls2011plzen3.jpg | PetrS. | CC BY-SA 3.0 | platform end three-quarter: hopper folds, end wall, handbrake, steps, bogie |
| `photo-w6682353-3156-stat-kolin2012.jpg` | W6682353-3156 stat Kolin2012.jpg | https://commons.wikimedia.org/wiki/File:W6682353-3156_stat_Kolin2012.jpg | Statistik | CC BY-SA 3.0 | the ladder's side of the platform end (a ZSSK Cargo wagon on other bogies) |
| `photo-hostivice-3.jpg` | Hostivice (3).jpg | https://commons.wikimedia.org/wiki/File:Hostivice_(3).jpg | Dezidor | CC BY 3.0 | the end without a platform, gussets on the hinge rail |
| `falls-ostrava-02.jpg` | Falls Ostrava hl n 2018 02.jpg | https://commons.wikimedia.org/wiki/File:Falls_Ostrava_hl_n_2018_02.jpg | PetrS. | CC BY-SA 4.0 | from above: the rim, the inside, the welds |

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The baseline is the first geometry, laid out from the XML and the BMP columns; the final one follows the photographs, so its residuals are the differences listed above. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
