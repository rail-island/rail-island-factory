# Pao flat wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/paoWagon.ts`, `generator/freightWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison (tubes)](COMPARISON-tubes.md), [comparison (karosaB951)](COMPARISON-karosaB951.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_pao-full_1/` | `n_pao-full#1` | N_Pao-full#1, "Pao + Tubes", 22 t, 120 km/h, author Vojtech Vohlidka; `load` clip shapes (two bolsters, the tube bundle) | `cargo=tubes` (default) |
| `native/n_pao-full_2/` | `n_pao-full#2` | N_Pao-full#2, "Pao + Karosa B951", 28 t; inline `bus` (its own simplemodel and BMPs in `bus/`) at tx 1.9, ty 1.2 | `cargo=karosaB951` |

`veh-pao-flat-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Centre 7.65 m (buffer heads 0 and 15.3 m, XML `bumper`); bogies at 2.6 and 12.7 m; their wheelbase is the 2.00 m painted on the photographed bogies, not the XML's 1.9 m.
- Frame 0.5..14.8 m, full 3.0 m width (XML `base`); the belly from the photographs: 0.88 m at the ends, 0.53 m from 4.65 to 10.5 m (XML 3.8..11.5 m down to 0.5 m); a deck of transverse planks.
- Tubes: two timber bolsters 3.8..4.8 and 10.5..11.5 m up to 1.4 m and a bundle of 21 tubes of 0.12 m (8, 7 and 6 in three layers) 2.8..12.5 m up to 1.72 m (XML `load` to 1.7 m).
- The bus: a low-poly Karosa B 951 from the inline's XML -- its section, the windscreen raked over 0.1..0.6 m, the rear at 11.7 m and the bumper to 11.8 m -- in the red and white livery: skirt 0.3..0.8 m and waist band 1.4..1.7 m red, six side windows 1.8..2.7 m, three doors on the -z side, 1 m wheels in open arches at 2.55 and 8.25 m (all bus heights over the deck at 1.2 m). The bus faces -x as the inline does. Chocks hold its wheels.
- The vlakosimdb empty Pao (n_pao, and the older n-pao) is archived in the game and not transferred; the default is the tube load.

## Running number

`84 54 4606 400-6`: the Smm (Paov) on the photograph smm-paov-flat-wagon.jpg, with that wagon's paint and lettering. The
Pao at Zdice is `31 54 4623 238-3` (valid check digit), but its photograph is black and white, so its colour is not known.

## Photographs

Prototype: the CSD Pao, later Smmp: a four-axle flat wagon with a fishbelly frame, 15.3 m over buffers; the Paov (Smm) is
the same frame with sideboards and end boards, which the model leaves out.

| File | Original | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `smm-paov-flat-wagon.jpg` | W4606400-8454 stat Decin2006-08.jpg | https://commons.wikimedia.org/wiki/File:W4606400-8454_stat_Decin2006-08.jpg | Statistik | CC BY-SA 3.0 | paint, number, lettering, the end: buffers, coupling, hose; round openings, hooks, handwheel, stakes |
| `photo-pao1991zdice.jpg` | Pao1991zdice.jpg | https://commons.wikimedia.org/wiki/File:Pao1991zdice.jpg | PetrS | CC BY-SA 3.0 | the modelled type, CSD Pao, later Smmp, 31 54 4623 238-3: bare deck, stakes and chains, belly, openings, bogies, all lengths along the side |
| `photo-humenne-railway-station-after-reconstruction-dgku-5-railway-.jpg` | Humenné railway station (after reconstruction) - DGKu-5 railway maintenance crane and Smmp special flatbed wagon with ESSEL hydraulic crane, on a side track at the eastern end of the station building (September 2026) 01.jpg | https://commons.wikimedia.org/wiki/File:Humenn%C3%A9_railway_station_(after_reconstruction)_-_DGKu-5_railway_maintenance_crane_and_Smmp_special_flatbed_wagon_with_ESSEL_hydraulic_crane,_on_a_side_track_at_the_eastern_end_of_the_station_building_(September_2026)_01.jpg | ZemplinTemplar | CC BY-SA 4.0 | a shorter Smmp (13.80 m, 83 56 4622 567-1), used only for the side frame of the same pressed bogie and its painted 2.00 m wheelbase |

Measured: the cameras of the first two photographs were solved together from 28 points of the sill, belly, openings, buffers
and wheels (residual mostly under 3 px, 6 at worst); the figures stand in the header of `generator/paoWagon.ts`. Guessed: the -z side repeats
the photographed one, the brake gear between the bogies, the smallest print (drawn as lines), the owner's name read as RYKO DECIN.

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The annotations were measured after the geometry had been laid out from the XML and the BMP columns, so baseline and final coincide. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
