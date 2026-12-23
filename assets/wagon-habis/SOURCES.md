# Habis sliding-wall wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/habisWagon.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison (tw1)](COMPARISON.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_habis_tw1/` | `n_habis_tw1` | N_Habis_TW1, "Habis Transwaggon 1", 50 t, 160 km/h, author Vojtech Vohlidka | `livery=tw1` (default) |
| `native/n_habis_tw2/` | `n_habis_tw2` | N_Habis_TW2, "Habis Transwaggon 2", the same geometry with weathered brown BMPs | `livery=tw2` |

`veh-habis-sliding-wall-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Centre 11.6 m (buffer heads 0 and 23.2 m); bogies at 2.85 and 20.45 m with a 1.8 m wheelbase (the XML wheel contacts 1.95, 3.75, 19.55, 21.35 m).
- The XML and its BMPs gave the length, the bogies, the liveries and the first outline. The body, ends, sill, bogies and boards are measured from the photographs with a camera fitted to habis-kecskemet.jpg; the figures stand at the head of `generator/habisWagon.ts`.
- The photographs show three sliding walls a side with joints 3.74 m from the middle, where the XML has two with one centre post; the model follows the photographs. The bogies stay at the XML centres (17.6 m apart; photographed 17.76 m).
- The TRANSWAGGON plate, label board and white number board follow the photograph; `landmarks.json` allows for the difference from the BMPs.
- The brown livery `tw2` is the photographed one. No photograph shows the grey `tw1`: its colours are the BMPs', on the same wagon.
- The x_both (rear) and 2x_both (front) end BMPs differ only in paint; the ends are modelled alike.

## Running number

`31 55 2763 185-9`: the Transwaggon Habis on the photograph habis-kecskemet.jpg (keeper painted H-MAVC, with an accent).

## Photographs

Prototype: a Transwaggon Habis four-axle sliding-wall wagon, 23.2 m over buffers, three sliding walls per side. Confidence: high. See [PHOTOS.md](PHOTOS.md).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `habis-kecskemet.jpg` | Kecskemet Habis teherkocsi 2010-08-25.JPG | https://commons.wikimedia.org/wiki/File%3AKecskem%C3%A9t_Habis_teherkocsi_2010-08-25.JPG | Beroesz | CC BY-SA 3.0 | every measurement: walls, roof, end, sill, bogies, boards, brown paint |
| `photo-convoi-de-marchandises-transwaggon.jpg` | Convoi de marchandises - Transwaggon.jpg | https://commons.wikimedia.org/wiki/File:Convoi_de_marchandises_-_Transwaggon.jpg | Jean-Pierre from Cosne-Cours-sur-Loire (Nièvre, Burgundy region), France | CC BY-SA 2.0 | three walls and their joints, the right end, the end frame between two wagons, sill and bogies in sunlight |

Commons holds no third photograph of this type. Its Transwaggon wagons with two walls a side (Habbiins, Habins; Cosne, Trollhattan, Orbe, Sankt Poelten) are another type and were not used.

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The annotations were measured after the geometry had been laid out from the XML and the BMP columns, so baseline and final coincide. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
