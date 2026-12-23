# Faccs hopper wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/freightWagons.ts`, `generator/faccsHopper.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison (cd)](COMPARISON.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_faccs/` | `n_faccs` | N_Faccs, 38 t, 90 km/h, author Borek Hudak | `livery=cd` (default) |
| `native/viamont_faccs/` | `viamont_faccs` | Viamont_Faccs, "Viamont Faccs", the same geometry in Viamont yellow; z_dec paints -z and z_inc +z | `livery=viamont` |

`veh-faccs-hopper-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Centre 6.4 m for the comparison only. The geometry is no longer the XML's: it is drawn from the photographs below (`generator/faccsHopper.ts`, whose header lists every measured figure).
- What the photographs correct: 12.54 m over buffers and 7.50 m between pivots (both painted on the wagon) for the XML's 12.8 m and 8.3 m; a 1.80 m bogie wheelbase for 2.0 m; the hopper's faceted section and flared ends; end plates with cut-outs, posts, open bays and the operating shaft, which the XML lacks; no end walls and no stiffeners, but weld seams at the middle and 1.85 m from it.
- Lettering is at the reader's left on both sides, the lever end at +x.

## Running numbers

- `cd`: `31 54 6990 999-0`, legible on faccs-suchdol.jpg.
- `viamont`: `83 54 6992 107-5` with the keeper mark CZ-VIA, legible on faccs-viamont.jpg, as is the navy board "viamont cargo".

## Photographs

Prototype: the CD Faccs (ex CSD Sas) self-discharging ballast hopper. Every file was checked to show this type; confidence: high. Suchdol, Praha and Viamont show the lever end, Smichov (compressor end), Cerhenice, Luzna and Nymburk the other. Pages, authors and licences: [PHOTOS.md](PHOTOS.md).

| file | use |
|---|---|
| `faccs-suchdol.jpg` | main reference: camera fit of all proportions, CD lettering, Y25 bogies, colours |
| `faccs-praha.jpg` | second camera fit, the platform from above, levers, chutes, the ballast heap |
| `faccs-viamont.jpg` | the Viamont livery: all yellow with its frame, black lettering, board, number |
| `faccs-smichov-side.jpg` | near side-on: 193 px/m, posts, shaft height, painted lengths |
| `faccs-smichov-compressor-end.jpg` | the compressor end and the empty interior from above |
| `faccs-nymburk.jpg`, `faccs-luzna.jpg`, `faccs-cerhenice.jpg` | the compressor end and its emblem, railings, cocks |
| `faccs-lever-end.jpg` | the lever end: ladder, railings, lever stands |

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The baseline is the first geometry, laid out from the XML and the BMP columns; the final one follows the photographs, so its residuals are the differences listed above. The end walls (R05, R06) and stiffeners (R07-R09, and their L rows) were dropped with the parts, which the wagon does not have. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
