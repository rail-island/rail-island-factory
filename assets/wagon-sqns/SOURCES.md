# Sqns container wagon source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/sqnsWagon.ts`, `generator/freightWagons.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `native/*/landmarks.json`.
**See also** - [photos](PHOTOS.md), [comparison (empty)](COMPARISON-empty.md), [comparison (maersk)](COMPARISON-maersk.md), [freight wagons](../../docs/models/freight-wagons.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/truck/`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's metadata, Windows-1250), the model `index.xml` (the `simplemodel`), its BMPs and any inline sub-model folder. No `_4x` texture was used or copied.

| native folder | vlakosimdb folder | metadata | parameter |
|---|---|---|---|
| `native/n_sqns/` | `n_sqns` | N_Sqns, "Sqns", 25 t, 120 km/h, author Vojtech Vohlidka | `cargo=empty` |
| `native/n_sqns-full_1/` | `n_sqns-full#1` | N_Sqns-full#1, "Sqns + Maersk", 50 t; a `container` clip shape 3.9..15.8 m up to 3.8 m | `cargo=maersk` |

`veh-sqns-container-wagon` uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)` in metres; the BMP painted by the sixth colorize direction (z_dec, or z_both) is the right (+Z) side, the fifth the left; the side canvas starts at source x = 0, 0.1 m a pixel. See [freight-wagons.md](../../docs/models/freight-wagons.md) for the shared builder and deviations.

- Centre 9.9 m (buffer heads 0 and 19.8 m, XML `frame`); bogies at 2.75 and 17.05 m with a 1.8 m wheelbase (axles at the XML wheel contacts 1.85, 3.65, 16.15, 17.95 m).
- Side beams 0.7..19.1 m at 0.9..1.2 m, |z| 1.3..1.5 (XML `base`/`base2`); the fishbelly 4.7..15.1 m down to 0.5 m; end beams 0.5..0.7 and 19.1..19.3 m; cross members and the centre sill from the XML `alongy` plan.
- Container pins 0.2 m wide at 0.5, 3.6, 6.7, 9.8, 12.9, 16.0 and 19.1 m, 1.2..1.3 m (XML `base2`, native row 27).
- The Maersk load is an ISO 40 ft box (12.192 x 2.438 x 2.591 m) centred on the wagon on the pins, not the XML clip (11.9 x 2.6 x 2.6 m): a deliberate correction to the published container size. Its star square (1.45 m) and MAERSK (0.97 m capitals) follow the native z_dec / z_inc columns: the square at the -x end of the +z side and the +x end of the -z side, the word beside it.

## Redrawn from photographs

Where the photographs of the type contradict the 0.1 m drawing, they win: the belly hangs 0.84 m under the frame top (drawing 0.7 m),
the handwheel is red and stands at 7.15 m (yellow, 6.25 m), MAERSK is in wide bold capitals. Length, axles, pins, beams and the box stay.
The wagon's real class letters are Sgnss; "Sqns" is vlakosimdb's title and the model's.

## Running number

`31 54 4575 254-8`, CD Cargo Sgnss, read from the photograph at St. Poelten. The box is MRKU 467274 8, type 42G1.
Guessed: "21 T" in the small tare box and the free middle bays' fittings on the side that no photograph shows sharply.

## Photographs

The two older files are described in [PHOTOS.md](PHOTOS.md). `sqns-maersk-container-wagon.jpg` shows a two-axle Lgs-type wagon
(21 80 4427): it is the source of the box alone, not of the wagon under it.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-31-54-4575-483-3-1-fechenheim-frankfurt-am-main.jpg` | 31 54 4575 483-3, 1, Fechenheim, Frankfurt am Main.jpg | https://commons.wikimedia.org/wiki/File:31_54_4575_483-3,_1,_Fechenheim,_Frankfurt_am_Main.jpg | GeorgDerReisende | CC BY-SA 4.0 | CD Cargo Sgnss seen from its -z side: stiffeners, spigot housings in pairs, dirty middle bays between fresh plates, the red handwheel, CD Cargo's emblem at the reader's right, the belly's length and depth (105 px/m enlarged) |
| `photo-2017-09-29-136-31-54-4575-254-8-at-st-polten-hauptbahnhof.jpg` | 2017-09-29 (136) 31 54 4575 254-8 at St. Pölten Hauptbahnhof.jpg | https://commons.wikimedia.org/wiki/File:2017-09-29_(136)_31_54_4575_254-8_at_St._P%C3%B6lten_Hauptbahnhof.jpg | GT1976 | CC BY-SA 4.0 | the running number and lettering `31 54 4575 254-8 / RIV CZ-CDC Sgnss`, load table, handwheel beside the number (+z side), yellow tow hook and warning strip, brown paint |
| `photo-2017-09-29-137-31-54-4575-114-4-at-bahnhof-st-polten.jpg` | 2017-09-29 (137) 31 54 4575 114-4 at Bahnhof St. Pölten.jpg | https://commons.wikimedia.org/wiki/File:2017-09-29_(137)_31_54_4575_114-4_at_Bahnhof_St._P%C3%B6lten.jpg | GT1976 | CC BY-SA 4.0 | the sister wagon 114-4: the same lettering, handwheel and brown |
| `photo-zeleznice-u-zdirce-nad-doubravou.jpg` | Železnice u Ždírce nad Doubravou.jpg | https://commons.wikimedia.org/wiki/File:%C5%BDeleznice_u_%C5%BDd%C3%ADrce_nad_Doubravou.jpg | Dezidor | CC BY 3.0 | a CD Cargo Sgnss close to the bogie: Y25 side frame, coil nests, axle boxes, tow hook, curve plates, table and emblem |
| `photo-31-80-4552-533-0-1-eichenberg-neu-eichenberg-werra-meiner-kr.jpg` | 31 80 4552 533-0, 1, Eichenberg, Neu-Eichenberg, Werra-Meißner-Kreis.jpg | https://commons.wikimedia.org/wiki/File:31_80_4552_533-0,_1,_Eichenberg,_Neu-Eichenberg,_Werra-Mei%C3%9Fner-Kreis.jpg | GeorgDerReisende | CC BY-SA 4.0 | a DB Sgnss side-on at 67 px/m: pivots 14.2 m apart, belly, ladder in the middle bay, spigot housings; paint not used |
| `photo-aae-containerwagen-sgns.jpg` | AAE Containerwagen Sgns.jpg | https://commons.wikimedia.org/wiki/File:AAE_Containerwagen_Sgns.jpg | Gerd Fahrenhorst | CC BY 4.0 | an empty Sgns: raised yellow spigots, hinged brown housings, open frame, solebar's lower edge, curve plates, Y25 bogie; paint not used |
| `photo-wagon-serii-sgns.jpg` | Wagon serii Sgns.JPG | https://commons.wikimedia.org/wiki/File:Wagon_serii_Sgns.JPG | Flyz1 | CC BY-SA 4.0 | a brown Sgns under a 40 ft and a 20 ft box: frame, bogie, buffers, how far a 40 ft box reaches along the wagon |

## Measurement record

Each compared `native/<key>/landmarks.json` holds the native pixel-edge boxes with their model scopes, tolerances and uncertainty; `baseline.json` is the measurement of the geometry the boxes were first checked against. The annotations were measured after the geometry had been laid out from the XML and the BMP columns, so baseline and final coincide. The `COMPARISON*.md` files list the normalized errors and the signed residual of every box with the model revision. Liveries that share the default's geometry are not measured apart.
