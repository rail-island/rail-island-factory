# SBB Roter Pfeil source references

**Covers** - provenance of the SBB Roter Pfeil model (`proc-vehicle-sbb-roter-pfeil`): the works drawing, the photographs and the published figures.
**Code** - `generator/roterPfeil.ts`, `generator/roterPfeilNose.ts`, `generator/roterPfeilCar.ts`
**See also** - [the reference](../../docs/models/switzerland-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide: the lead image of the class's Wikipedia article.
Used for: the body's proportions, the paint and the running gear.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-churchill-red-arrow.jpg` | Churchill-Red-Arrow.JPG | https://commons.wikimedia.org/wiki/File:Churchill-Red-Arrow.JPG | GabrielleMerk | CC BY-SA 4.0 | the paint and the grey roof only (the twin RAe 4/8 1021: a longer bonnet of its own, aluminium trim the single railcar never had) |
| `photo-sbb-rae-2-4.jpg` | SBB RAe 2 4.jpg | https://commons.wikimedia.org/wiki/File:SBB_RAe_2_4.jpg | Peter elektro | CC BY-SA 3.0 | the bonnet seen from ahead: its dome and crease, the lamps under the crease, the side grille, the long red buffer housings, the vee of four front panes, the roof's brow and top lamp (the lengthened RAe 2/4 1001: its second cab side window and 25.2 m are not modelled) |
| `photo-sbb-rae-2-4-rapperswil-hurden.jpg` | SBB RAe 2-4 Rapperswil - Hurden.jpg | https://commons.wikimedia.org/wiki/File:SBB_RAe_2-4_Rapperswil_-_Hurden.jpg | Kabelleger / David Gubler (http://www.bahnbilder.ch) | CC BY-SA 3.0 | the side: the red body, the grey roof, the aluminium doors and the diamond pantograph over cab I (the lengthened RAe 2/4 1001) |
| `photo-sbb-historic-pl-166-00003-cle-2-4-203-206-sbb.jpg` | SBB Historic - PL 166 00003 CLe-2-4-203-206-SBB.tif | https://commons.wikimedia.org/wiki/File:SBB_Historic_-_PL_166_00003_CLe-2-4-203-206-SBB.tif | Schweizerische Bundesbahnen | CC0 | the works drawing L 56926 of the CLe 2/4 203 - 206, the measurements (57.25 px/m on the 1920 px rendering): 21.5 m over the bonnets, 16.3 m bogie centres, 2.5 m wheelbase, 0.9 m wheels; the bonnet 2.0 m long, its crease at 1.56 m and dome 2.14 m high, the lamps at 1.35 m; the cab's vee front (centre panes 2.0 - 2.3 m behind the tip, the wide panes back to 3.05 m, 2.0 - 2.7 m high), the cab side window 3.2 - 4.1 m, the doors 4.5 - 5.3 m, seven windows 1.19 m wide at 1.5 m pitch, 1.64 - 2.62 m high; the roof at 3.31 m, its three resistor grids and the pantograph's fairings |
| `photo-oebb-rbe2-4.jpg` | OeBB-RBe2-4.jpg | https://commons.wikimedia.org/wiki/File:OeBB-RBe2-4.jpg | Bobo11 | CC BY-SA 3.0 | the short railcar with buffers (RBe 2/4 1007, OeBB 202): one cab side window, the buffers out of the bonnet, the side window row |
| `photo-sbb-historic-f-112-00049-040-rce-2-4-604-roter-pfeil-unfall-.jpg` | SBB Historic - F 112 00049 040 - Rce 2 4 604 (Roter Pfeil) Unfall in Cadenazzo.tif | https://commons.wikimedia.org/wiki/File:SBB_Historic_-_F_112_00049_040_-_Rce_2_4_604_(Roter_Pfeil)_Unfall_in_Cadenazzo.tif | unknown | CC BY-SA 4.0 | the modelled railcar itself, with its short body and buffers: the buffer's long housing and big head, the hook, the torpedo lamp, the two roof lamps (the lower one hooded), the brow over the four panes, the cab side window's round rear, the roof vents, the number's place and form, the pale skirt, the doorway with its step (28 November 1949) |
| `photo-sbb-rae24-1001-baden.jpg` | SBB RAe24 1001 Baden.jpg | https://commons.wikimedia.org/wiki/File:SBB_RAe24_1001_Baden.jpg | Chme82 | CC BY-SA 4.0 | the bonnet's shape and colours: the blunt face, the dome and its seams, the crease, the grille, the lamps and buffers, the brow, the grille panel and cover behind, the silver roof (the lengthened RAe 2/4 1001: its dark skirt, yellow rails and second cab side window are not modelled) |

The model is the RCe 2/4 of 1947 - 1956: the CLe 2/4 body of the drawing with the buffers and the hook added from 1944
(22.4 m over the buffers). Its running number, RCe 2/4 604 (the CLe 2/4 204), is the unit of the SBB Historic photograph
F 112 00049 040 above. Its red is taken from the colour photographs of 1001; the lettering "SBB - CFF" and the class numerals from the drawing.

## Published figures

- **Figures** - de.wikipedia, [SBB CLe 2/4](https://de.wikipedia.org/wiki/SBB_CLe_2/4): 21 500 mm over the bonnets (CLe), 22 400 mm over the buffers (RCe), 16 300 mm bogie centres, 900 mm wheels, 710 mm floor. Wikipedia, [Red Arrow (Swiss train)](https://en.wikipedia.org/wiki/Red_Arrow_(Swiss_train)): length, power, top speed and first year as the design states them (`generator/roterPfeil.ts`, `generator/openttdTable.ts`, [switzerland-trains.md](../../docs/models/switzerland-trains.md)).
