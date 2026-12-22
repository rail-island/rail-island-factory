# DB 628 source references

**Covers** - provenance, coordinate conversion, dimensions and reconstruction choices of `veh-db-628`.
**Code** - `generator/db628.ts`, `generator/db628Face.ts`, `generator/unitParts.ts`, `generator/csdCoachParts.ts`, `generator/unitComparison.ts`, `native/db_628/landmarks.json`.
**See also** - [comparison (mint motor car)](COMPARISON.md), [photos](PHOTOS.md), [foreign multiple units](../../docs/models/foreign-units.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/dmu/`, both by Karola Meyer:

| folder | vlakosimdb | title (index.xml) | model |
|---|---|---|---|
| `native/db_628/` | db_628 | "DB 628", 423 kW, 100 km/h | `livery` mint (the default) |
| `native/db_628vr/` | db_628vr | "DB 628 VR" | `livery` red |

Each holds `vehicle.xml` (the unchanged Windows-1250 metadata), `index.xml` (the unchanged simplemodel, named "843" after the model it was derived from), `image.bmp` and the original BMPs: `843_z_both.bmp` (250 x 50, both sides, 0.1 m a pixel), `843_x_both.bmp` (the cab front), `843_x_a.bmp` (the inner end with the gangway; both 30 x 60 pixels mapped onto 3 x 5 m, so a row is 1/12 m) and `843_y_dec.bmp` (the roof). `db_628vr` repeats the motor car's layout in the red paint; it is not the 928 driving trailer.

## Photographs of the redraw

The three photographs of the first version are in [PHOTOS.md](PHOTOS.md). Fetched with `pnpm refs:fetch`:

| file | title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-baureihe-628-318-steuerwagen-928-bad-sackingen.jpg` | Baureihe 628 318 Steuerwagen (928) - Bad Säckingen.jpg | https://commons.wikimedia.org/wiki/File:Baureihe_628_318_Steuerwagen_(928)_-_Bad_S%C3%A4ckingen.jpg | UnFUG-Fabi | CC0 | 928 318 side-on: the nose's rake, cab window, door, window pitch and top lights, first-class line (measured) |
| `photo-682-254-at-neustadt-weinstrasse-hbf-5947051404.jpg` | 682 254 at Neustadt - Weinstrasse Hbf (5947051404).jpg | https://commons.wikimedia.org/wiki/File:682_254_at_Neustadt_-_Weinstrasse_Hbf_(5947051404).jpg | Hugh Llewelyn | CC BY-SA 2.0 | 628 254, right side: window rhythm, exhaust, grey face mask, red corners |
| `photo-628-928-in-schwabisch-hall-9313250710.jpg` | 628 928 in Schwäbisch Hall (9313250710).jpg | https://commons.wikimedia.org/wiki/File:628_928_in_Schw%C3%A4bisch_Hall_(9313250710).jpg | Torsten Maue from Magdeburg, Deutschland | CC BY-SA 2.0 | the roof from above: smooth cab dome, corrugation, ventilators, exhaust |
| `photo-31-07-87-kiel-hbf-628306.jpg` | 31.07.87 Kiel Hbf 628306.jpg | https://commons.wikimedia.org/wiki/File:31.07.87_Kiel_Hbf_628306.jpg | Phil Richards | CC BY-SA 4.0 | 628 306-3, mint front: white field round the screen, stripe, lamps, plate, buffers (measured) |
| `photo-17-05-00-bad-bergzabern-628-288-32965210900.jpg` | 17.05.00 Bad Bergzabern 628.288 (32965210900).jpg | https://commons.wikimedia.org/wiki/File:17.05.00_Bad_Bergzabern_628.288_(32965210900).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 928 288-0, mint driving trailer, left side |
| `photo-vt628-201-in-eckernforde.jpg` | VT628 201 in Eckernförde.jpg | https://commons.wikimedia.org/wiki/File:VT628_201_in_Eckernf%C3%B6rde.jpg | Mef.ellingen | CC BY-SA 4.0 | 628 201: the inner door on the left side only, the bellows between the cars |

Consulted and measured but not stored, both by axpde, 2012-02-20 (`refs:fetch` refused the first as GFDL only; the
second's licence was not checked):
the front of 628 305 (https://commons.wikimedia.org/wiki/File:DBAG_628_305_(1)_in_Andernach.jpg) and its
partner 629 305 (https://commons.wikimedia.org/wiki/File:DBAG_629_305_(2)_in_Andernach.jpg).

## Dimensions

- Length: 45.40 m over the buffers of the 628.2 / 928.2 set (de.wikipedia "DB-Baureihe 628"): the model is 22.70 m from the cab's buffer faces to the middle of the short coupling.
- Wheels 770 mm (628.2 and later, de.wikipedia); floor 1.21 m.
- Width 2.85 m and body length 21.94 m (de.wikipedia "DB-Baureihe 628"); the roof at 3.95 m and its ventilators at 4.02 m from the photographs (4.154 m over all is published for the 628.1). The XML has 3.0 and 3.8 m.
- Bogies: the BMP's wheel columns (31 / 50 and 182 / 201): centres 15.1 m apart, 1.9 m wheelbase. The inner bogie is powered (the 628's engine drives the bogie at the short-coupled end).
- Running numbers: 628 289-1 (photographed in mint, 1993) with 928 289-8, and 628 305-5 with 629 305-4 (both photographed in red, 2012), with the DB/UIC check digit; the scheme is checked against the CFL's 628 505-0 / 928 505-7 and 628 207-3, legible on a photograph.

## Coordinates and reconstruction

- Source x runs from the BMP's left edge (the cab) to the inner end wall at 22.1 m and the gangway at 22.4 m. Body metres `b = 22.45 - x`, so the cab faces +X; Factory `X = b - 11.35`.
- The bogies, the window pitch (1.7 m), the inner wall and the gangway are the XML's and the BMPs'. The section, the cab end, the heights of windows, doors and paint, and the roof are measured on the photographs, which show the texture's windows 0.1 to 0.2 m too low and its front too upright: `native/db_628/landmarks.json` states the reason on each row that departs (`constraint`).
- Sides: the photographs show the inner door on the left side only (628 201, 628 289), a narrow frosted window in its place on the right (628 254, 928 318); vlakosimdb paints one side twice.

## Deliberate choices

- Each front lamp shows a white upper part and a red lower segment under one glass: the game lights head and tail lamps as separate parts; the real lamp is one round glass.
- Small tail lamps on the inner end, which the real one has not: for a single car running in the game.
- The mint pair's destination (NEUSTADT HBF) shortens the display of 628 289 (Neustadt(Weinstr)Hbf); the red one is 628 305's.
- Guessed: the number and place of the roof ventilators beyond the front half, the equipment under the floor (outlines only are visible), the inner end's door.

## Measurement record

`native/db_628/landmarks.json` holds 20 native pixel-edge boxes (15 side, 3 cab front, 2 inner end; the inner door and the filler hatch on the left side) with their model scopes, tolerances and uncertainty; `baseline.json` is the geometry's measurement when the annotations were fixed. [COMPARISON.md](COMPARISON.md) lists the normalized errors at the model revision.
