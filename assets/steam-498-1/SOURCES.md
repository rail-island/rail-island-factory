# CSD 498.1 - sources

**Covers** - the provenance of `veh-csd-498-1`: the vlakosimdb files, the running number, dimensions, reference photographs.
**Code** - `generator/csd498.ts`, `generator/csd498Tender.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_498_1` | `db/train/loco/steam/csd_498_1` | the locomotive (its texture also paints a tender, not used) |
| `csd_498_1_t` | `db/train/loco/steam/csd_498_1#t` | the tender |

## Dimensions

The model follows the dimensioned drawing `photo-schnittzeichnung-br498-1.jpg`: 25,569 mm over the buffers of engine and tender; bogie axles 2,300 mm apart, 1,560 to the first driver, drivers 3 x 1,930, 2,900 to the trailing axle; tender axles 1,800, 1,580, 1,420 and 1,420; boiler axis 3,250 and chimney 4,490 above the rail. Class data (cs.wikipedia, Lokomotiva 498.1): 2'D1', drivers 1,830 mm, bogie wheels 880 mm, trailing 1,150 mm, cylinders 500 x 680 mm.

vlakosimdb disagrees with it: its engine is drawn 1.5 m too long (first driver at 6.0 m instead of 5.66, trailing axle at 14.8 instead of 14.35), its chimney reaches 5.0 m, its smoke deflectors are an upright box, and its tender has four axles instead of five. The drawing and the photographs win; the comparison's tolerances are widened for those boxes, with the reason in `landmarks.json`.

## Running number

`498.106`: kept by the National Technical Museum (cs.wikipedia, Lokomotiva 498.1); number, ultramarine paint, red lining, star and light grey cab roof are those of its photographs at Chomutov.

## Reference photographs

From Wikimedia Commons, scaled to 1,280 px.

| file | original | author | licence | use |
|---|---|---|---|---|
| `photo-schnittzeichnung-br498-1.jpg` | [Schnittzeichnung-BR498-1.png](https://commons.wikimedia.org/wiki/File:Schnittzeichnung-BR498-1.png) | DEWAG, drawn by W. Dietmann | Public domain | 498.106 with its tender, dimensioned side drawing, 46.7 px/m: **the measured source** of every length and height, axle spacing and the tender |
| `photo-baureihe498-1.jpg` | [Baureihe498.1.png](https://commons.wikimedia.org/wiki/File:Baureihe498.1.png) | DEWAG, scanned by the uploader | Public domain | 498.106, left side in the 1980s (lighter blue, white cab and tender band): pipes, pump, ladder, wheel weights, tender |
| `photo-csd-498106-ntmchomutov-2015.jpg` | [CSD 498106 NTMChomutov 2015.jpg](https://commons.wikimedia.org/wiki/File:CSD_498106_NTMChomutov_2015.jpg) | Matijak | CC BY 4.0 | **498.106 in the National Technical Museum depot at Chomutov (no star on the door): the livery followed**; cab number, lining, tender |
| `photo-lokomotiva-498-106-001.jpg` | [Lokomotiva 498.106 (001).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28001%29.jpg) | Art Jarka | CC BY-SA 3.0 | 498.106 in the museum depot, the livery followed with its star: deflector, ladder, cylinder casing, bands |
| `photo-lokomotiva-498-106-002.jpg` | [Lokomotiva 498.106 (002).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28002%29.jpg) | Art Jarka | CC BY-SA 3.0 | the same, front and left side |
| `photo-lokomotiva-498-106-003.jpg` | [Lokomotiva 498.106 (003).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28003%29.jpg) | Art Jarka | CC BY-SA 3.0 | the same, nearer the front |
| `photo-lokomotiva-498-106-004.jpg` | [Lokomotiva 498.106 (004).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28004%29.jpg) | Art Jarka | CC BY-SA 3.0 | the same, door, star and plate |
| `photo-lokomotiva-498-106-005.jpg` | [Lokomotiva 498.106 (005).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28005%29.jpg) | Art Jarka | CC BY-SA 3.0 | head-on, 338 px/m at the smokebox ring: door, deflector section, lamps, apron, hoop rails, round buffers |
| `photo-lokomotiva-498-106-006.jpg` | [Lokomotiva 498.106 (006).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28006%29.jpg) | Art Jarka | CC BY-SA 3.0 | cylinder casing with the red line and the maker's plate |
| `photo-lokomotiva-498-106-007.jpg` | [Lokomotiva 498.106 (007).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_%28007%29.jpg) | Art Jarka | CC BY-SA 3.0 | drivers, rods and motion |
| `photo-01-115a-498-106-triebwerk-rechts.jpg` | [01 115a 498 106, Triebwerk rechts.jpg](https://commons.wikimedia.org/wiki/File:01_115a_498_106,_Triebwerk_rechts.jpg) | Falk2 | CC BY-SA 3.0 | right-hand motion |
| `photo-498-106-praha-masarykovo-1995-01.jpg` | [498-106 Praha Masarykovo 1995 01.jpg](https://commons.wikimedia.org/wiki/File:498-106_Praha_Masarykovo_1995_01.jpg) | PetrS. | CC BY-SA 3.0 | 498.106 under steam in 1995, right side: sand pipes, lining, light grey cab roof, red rods |
| `photo-skoda-498104-01.jpg` | [Skoda 498104 01.jpg](https://commons.wikimedia.org/wiki/File:Skoda_498104_01.jpg) | Herbert Ortner, Vienna, Austria | CC BY 3.0 | sister 498.104, right three-quarter: cab and tender |
| `photo-skoda-498104-02.jpg` | [Skoda 498104 02.jpg](https://commons.wikimedia.org/wiki/File:Skoda_498104_02.jpg) | Herbert Ortner, Vienna, Austria | CC BY 3.0 | sister 498.104, front right: lamps, deflectors |
| `photo-498-104-rendez-2019.jpg` | [498.104 Rendez 2019.jpg](https://commons.wikimedia.org/wiki/File:498.104_Rendez_2019.jpg) | Bernhard324 | CC BY-SA 4.0 | sister 498.104, left three-quarter with a train |
| `photo-556-0506-praha-vrsovice-2019-05-02-10.jpg` | [556 0506 Praha Vrsovice 2019-05-02 10.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_10.jpg) | PetrS. | CC BY-SA 4.0 | class 556.0's tender 935.2532 (the same family): the rear lamps close up |
| `photo-498-104-dampflokfest-dresden-3.jpg` | [498 104 Dampflokfest Dresden 3.JPG](https://commons.wikimedia.org/wiki/File:498_104_Dampflokfest_Dresden_3.JPG) | Rainerhaufe | CC BY-SA 4.0 | sister 498.104 from above, left: cab roof, hood, domes, coal, tender shoulders |
| `photo-556-0506-praha-vrsovice-2019-05-02-08.jpg` | [556 0506 Praha Vrsovice 2019-05-02 08.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_08.jpg) | PetrS. | CC BY-SA 4.0 | class 556.0's tender 935.2532: the rear, no photograph of a 498.1's being free |
