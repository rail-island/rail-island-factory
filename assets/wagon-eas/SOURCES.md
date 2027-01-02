# Eas open wagon source references

**Covers** - provenance, photographs, coordinate conversion and reconstruction choices.
**Code** - `generator/easWagon.ts`, `generator/openWagonKit.ts`, `generator/wagonTransfers.ts`, `native/*/landmarks.json`.
**See also** - [comparison (empty)](COMPARISON-empty.md), [comparison (wood)](COMPARISON-wood.md), [comparison (coal)](COMPARISON-coal.md), [freight wagons](../../docs/models/wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | `cargo` |
|---|---|---|---|
| `native/n_eas/` | `n_eas` | N_Eas, "Eas", 23.5 t, 90 km/h, author Bozek Hudak | `empty` |
| `native/n_eas-drevo/` | `n_eas-drevo` | "Eas-drevo" (wood), 65.5 t | `wood` |
| `native/n_eas-uhlo/` | `n_eas-uhlo` | "Eas-uhli" (coal), 65.5 t | `coal` |

`veh-eas-open-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; `z_dec` (or `z_both`) paints the right (+Z) side, `x_both` both ends; the side canvas starts at source x = 0, 0.1 m a pixel. See [wagons.md](../../docs/models/wagons.md) for the shared builder and deviations.

- The model is drawn after the photographs (`generator/easWagon.ts`); the native files are kept for the comparison, whose
  conversion has its centre at 6.95 m (buffer heads 0 and 13.9 m). Where the photographs contradict them the photographs
  win: the boxes of those elements in `landmarks.json` have wider tolerances with the reason in `uncertainty`, and the
  native white label, which the real wagon does not have, is no longer compared.
- What differs: 14.04 m over the buffers (native 13.9), pivots 9.00 m and wheelbase 1.80 m (9.1 and 2.0), ten
  stanchions and door posts a side less evenly spread (13), a round lock bar between the leaves, body-coloured doors over
  an ochre sill, lettering in place of the black panel, folding end walls.
- Wood: fifteen bundles of five logs, as in the native load. Coal: mounds to 3.5 m.

## Running number

`31 54 5954 664-6`: read from `photo-2018-02-22-135-31-54-5954-664-6-at-bahnhof-herzogenburg-aust.jpg` (the file's title
agrees); its check digit verifies. The first model carried the native drawing's `21 54 5927 504-0`.

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-2018-02-22-135-31-54-5954-664-6-at-bahnhof-herzogenburg-aust.jpg` | 2018-02-22 (135) 31 54 5954 664-6 at Bahnhof Herzogenburg, Austria.jpg | https://commons.wikimedia.org/wiki/File:2018-02-22_(135)_31_54_5954_664-6_at_Bahnhof_Herzogenburg,_Austria.jpg | GT1976 | CC BY-SA 4.0 | the main reference, 31 54 5954 664-6: camera solved on it; stanchions, doors, rim, folding end, lettering, number, colours, rope hook, handbrake |
| `photo-2018-02-22-136-bahnhof-herzogenburg.jpg` | 2018-02-22 (136) Bahnhof Herzogenburg.jpg | https://commons.wikimedia.org/wiki/File:2018-02-22_(136)_Bahnhof_Herzogenburg.jpg | GT1976 | CC BY-SA 4.0 | 31 54 5953 550-8 from the other end: the far side's layout, the handbrake wheel at the same place across the wagon |
| `photo-2018-01-16-804-31-54-5956-587-7-at-bahnhof-ybbs-an-der-donau.jpg` | 2018-01-16 (804) 31 54 5956 587-7 at Bahnhof Ybbs an der Donau.jpg | https://commons.wikimedia.org/wiki/File:2018-01-16_(804)_31_54_5956_587-7_at_Bahnhof_Ybbs_an_der_Donau.jpg | GT1976 | CC BY-SA 4.0 | 31 54 5956 587-7: thin stanchions with doubling plates, the door's hinges, lever and lock bar, the tray under the door, the Y25 bogie's frame, springs and Lenoir link, "UIC" in the right-hand bay |
| `photo-2017-10-12-242-31-54-5969-050-1-am-bahnhof-wr-neustadt.jpg` | 2017-10-12 (242) 31 54 5969 050-1 am Bahnhof Wr. Neustadt.jpg | https://commons.wikimedia.org/wiki/File:2017-10-12_(242)_31_54_5969_050-1_am_Bahnhof_Wr._Neustadt.jpg | GT1976 | CC BY-SA 4.0 | 31 54 5969 050-1 square from the side: pitch of the stanchions and doors, height of the logo, number and tables (white lettering here) |
| `photo-tapiogyorgye-vasutallomas-kepek3.jpg` | Tápiógyörgye vasútállomás képek3.jpg | https://commons.wikimedia.org/wiki/File:T%C3%A1pi%C3%B3gy%C3%B6rgye_vas%C3%BAt%C3%A1llom%C3%A1s_k%C3%A9pek3.jpg | 12akd | CC0 | 31 54 5961 995-5 (CD Cargo Slovakia) in three-quarter view: folding end wall, bogies, handbrake, logo |
| `photo-tapiogyorgye-vasutallomas-kepek1.jpg` | Tápiógyörgye vasútállomás képek1.jpg | https://commons.wikimedia.org/wiki/File:T%C3%A1pi%C3%B3gy%C3%B6rgye_vas%C3%BAt%C3%A1llom%C3%A1s_k%C3%A9pek1.jpg | 12akd | CC0 | the same wagon's other end and side: end wall's ribs, lock tube, buffer and hoses, reservoir |

## Figures

| source | URL | use |
|---|---|---|
| the lettering on 31 54 5954 664-6 | the main photograph | 14.04 m over the buffers, 9.00 m pivots, 12.8 m inside, 35.5 m2, 72.0 m3, tare 22,300 kg, load table A 41.5, B1 47.5, B2 49.5, C 57.1 |
| Srbija Kargo, "Eas 595-596" (2024) | https://www.srbcargo.rs/wp-content/uploads/2024/Teretni%20kolski%20park/ENG%20prevod/ENG_08%20Eas%20595-596.pdf | a sister Eas: 14.04 m, pivots 9 m, floor 1.19-1.23 m, sides 2.00 m, doors 1.80 m |

## Measurement record

Each `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the first authored geometry's measurement. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision.
