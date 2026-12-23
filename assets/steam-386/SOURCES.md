# CSD 386 Streamlined - sources

**Covers** - the provenance of `veh-csd-386`: the vlakosimdb files, what the engine was, the dimensions, the running number, the livery, the sources consulted and the reference photographs.
**Code** - `generator/csd386.ts`, `generator/csd386Tender.ts`, `generator/csd386Shell.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md), [recognisable-steam.md](../../docs/models/recognisable-steam.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_386` | `db/train/loco/steam/csd_386` | the locomotive |
| `csd_386tend` | `db/train/loco/steam/tender/csd_386tend` | the tender |

## What it was

A real engine, the only one of its class: CSD 386.001 "Fricek", a three-cylinder 2'C1' built by Skoda in Plzen in 1926-1927 (works number 386) as a lighter sister of class 387.0, with the tender 923.003. The CSD works at Moravska Ostrava cased it from autumn 1937 to February 1938; it ran from Bratislava. In 1939 the casing over the motion was cut away because the bearings ran hot. About 1942 it was silver with blue stripes, after the war green again. Withdrawn in 1948, scrapped in 1949. The model shows it from 1939 to about 1942: motion open, green livery.

## Dimensions

Published for the uncased engine with its tender: 23,260 mm over the buffers; drivers 1,850 mm, cylinders 3 x 525 x 680 mm. The rest is measured on the side drawing of 1939 below (40.9 px/m: the drawing of the uncased engine beside it gives 23.2 m at that scale and drivers of 1.85 m). The casing moved the buffers out: the cased pair measures 24.0 m on the drawing, the photographs put the front buffers 0.2 m nearer, so the model is 23.8 m long. Three photographs were measured with it, their cameras solved together. Engine axles 2.10, 4.60, 6.16, 8.14, 10.12 and 13.37 m behind the buffer heads; tender axles 0.60, 2.53, 4.76 and 6.71 m behind the joint. Good to about 5 cm. The real casing comes out 3.2 - 3.4 m wide and about 4.75 m high; the model is held to 3.1 m and 4.7 m.

vlakosimdb draws the shutters closed and agrees roughly in the axles (6.2, 8.2, 10.2, 13.15 m) and length; it lacks the plates beside the chimney, the slanting cab walls, the compressor's cover and the opened motion. The drawing and photographs win; the comparison's tolerances are widened with the reason in `landmarks.json`.

## Running number and livery

`386.001`: the plate on the cab side shows in the works photograph of 1938, its large 386 readable and the small 001 faint; the number is the only one of the class; `923.003` is documented in text only and not seen on a photograph.

No colour photograph is known. The colours come from text (green with orange stripes, red between them on the nose) and their shades from the vlakosimdb BMP; the course of the stripes comes from the photographs. The red wheels are those of the class 387.0 sisters.

## Consulted, not stored

No free photograph of 386.001 was found (Wikimedia Commons has none). These were looked at and measured, and are not copied here because their licences do not allow it:

| source | use |
|---|---|
| https://www.strojvedouciplzen.cz/index.php?page=galerie&id=6663 (also https://www.flickr.com/photos/124446949@N06/34462851364/) | Bratislava, right front, motion open: nose, stripes, lamps, covers, camera 1 |
| https://www.strojvedouciplzen.cz/ (gallery, Moravska Ostrava, February 1938) | right side with shutters closed: number plate, cab, tender; nose with its doors open |
| http://parniloko.wz.cz/web/loko/rady/300/3860/3860.html | left front with motion open; side drawings of 1938 and 1939 of engine and tender |
| https://de.wikipedia.org/wiki/%C4%8CSD_386.001 | history and dimensions |

No photograph found shows the tender's rear.

## Reference photographs

Sisters of class 387.0, from Wikimedia Commons (`pnpm refs:fetch`); they show the running gear, not the casing:

| file | Commons file | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-skoda-works-pilsen-csd-class-387-042-ans-05373-2866.jpg` | Skoda Works Pilsen, ČSD Class 387.042 (Ans 05373-2866).jpg | https://commons.wikimedia.org/wiki/File:Skoda_Works_Pilsen,_%C4%8CSD_Class_387.042_(Ans_05373-2866).jpg | ETH-Bibliothek Zürich, Bildarchiv / Fotograf: Unbekannt / Ans_05373-2866 / Public Domain Mark | CC0 | side of the sister 387.042 as built: wheel spokes, balance weights, outside valve gear, main rod to the second driver |
| `photo-387-043-praha-smichov-1995.jpg` | 387-043 Praha Smichov 1995.jpg | https://commons.wikimedia.org/wiki/File:387-043_Praha_Smichov_1995.jpg | PetrS. | CC BY-SA 3.0 | running gear of the sister 387.043 in colour: red wheels, grey tyres and rods |
| `photo-387043petrzalka1998.jpg` | 387043petrzalka1998.jpg | https://commons.wikimedia.org/wiki/File:387043petrzalka1998.jpg | PetrS. | CC BY-SA 3.0 | three-quarter front of the sister 387.043: red wheels, cab, tender position |
