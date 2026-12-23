# CSD 433.0 - sources

**Covers** - the provenance of `veh-csd-433-0`: the vlakosimdb files, the running numbers, dimensions, reference photographs.
**Code** - `generator/csd433.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_433_0` | `db/train/loco/steam/csd_433_0` | the black livery (default) |
| `csd_433_0_2` | `db/train/loco/steam/csd_433_0#2` | the red-edged livery (`redLining`) |
| `csd_433` | `db/train/loco/steam/csd_433` | the same locomotive and texture with a simpler XML body; kept for reference, not a separate design |

## Dimensions

Class data (cs.wikipedia, Lokomotiva 433.0): 1'D1' tank, 12,120 mm over buffers, drivers 1,150 mm, carrying wheels 880 mm, cylinders 480 x 570 mm (crank 285 mm). No free dimensioned drawing was found on Commons.

The rest is measured on five photographs (cameras A to E below) solved together and scaled to the published length and wheels. The residuals are mostly under 5 px of 1,920, the worst about 13 px. Assumed: an equal coupled pitch, which came out at 1.40 m, and a tank half width of 1.53 m. Axles come out at 1.61, 3.92, 5.32, 6.72, 8.12 and 10.59 m behind the front buffer heads. The cameras show three engines of the class, taken to be alike but for chimney, lamps and paint.

vlakosimdb disagrees: its cab ends about 0.5 m and its trailing axle 0.35 m further forward. The photographs win; the comparison's tolerances are widened with the reason in `landmarks.json`.

## Running numbers

`433.049` (livery `black`, the default): the engine of the CD museum at Luzna u Rakovnika. `433.001` (livery `redLining`): the engine kept at Brno, with the red running board edge.

## Reference photographs

From Wikimedia Commons, reduced to 1,280 px:

| file | Commons file | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-mouchnice-vlak-5.jpg` | Mouchnice - vlak 5.jpg | https://commons.wikimedia.org/wiki/File:Mouchnice_-_vlak_5.jpg | P.matel | CC BY-SA 3.0 | 433.002: the whole right side nearly square on, camera A of the measurement |
| `photo-zeleznicni-muzeum-luzna-u-rakovnika-49.jpg` | Železniční muzeum Lužná u Rakovníka (49).jpg | https://commons.wikimedia.org/wiki/File:%C5%BDelezni%C4%8Dn%C3%AD_muzeum_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_(49).jpg | Dezidor | CC BY 3.0 | 433.049, the default, camera D: front half of the right side, wheels, motion, lining, flared chimney |
| `photo-zeleznicni-muzeum-luzna-u-rakovnika-52.jpg` | Železniční muzeum Lužná u Rakovníka (52).jpg | https://commons.wikimedia.org/wiki/File:%C5%BDelezni%C4%8Dn%C3%AD_muzeum_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_(52).jpg | Dezidor | CC BY 3.0 | 433.049: front from the left: door, star, plate, lamps, apron, air pump, cylinder covers |
| `photo-zeleznicni-muzeum-luzna-u-rakovnika-51.jpg` | Železniční muzeum Lužná u Rakovníka (51).jpg | https://commons.wikimedia.org/wiki/File:%C5%BDelezni%C4%8Dn%C3%AD_muzeum_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_(51).jpg | Dezidor | CC BY 3.0 | 433.049: front from the right: hand wheel, lubricator, apron edge, buffers, steps |
| `photo-433001-brno-2013-2.jpg` | 433001 Brno 2013 2.JPG | https://commons.wikimedia.org/wiki/File:433001_Brno_2013_2.JPG | PetrS. | CC BY-SA 3.0 | 433.001 from above, camera B: roof, boiler top, tank lids |
| `photo-433001-brno-2013-5.jpg` | 433001 Brno 2013 5.JPG | https://commons.wikimedia.org/wiki/File:433001_Brno_2013_5.JPG | PetrS. | CC BY-SA 3.0 | 433.001: cab front, visor, windows, wash-out covers, oil distributor, tank top |
| `photo-433001-brno-2013-8.jpg` | 433001 Brno 2013 8.JPG | https://commons.wikimedia.org/wiki/File:433001_Brno_2013_8.JPG | PetrS. | CC BY-SA 3.0 | 433.001: rear wall of the bunker, hoods, plate, beam |
| `photo-locomotive-433-001-in-brno.jpg` | Locomotive 433 001 in Brno.jpg | https://commons.wikimedia.org/wiki/File:Locomotive_433_001_in_Brno.jpg | JanSuchy | public domain | 433.001, the red-lined livery, camera E: front and left side, red board edge, round chimney |
| `photo-parni-lokomotiva-v-malomericich-2.jpg` | Parní lokomotiva v Maloměřicích (2).jpg | https://commons.wikimedia.org/wiki/File:Parn%C3%AD_lokomotiva_v_Malom%C4%9B%C5%99ic%C3%ADch_(2).jpg | Dezidor | CC BY 3.0 | 433.001, camera C: rear three-quarter, stepped bunker, coal boards, door hood |
| `photo-olomouc-hlavni-nadrazi-433-002-1.jpg` | Olomouc, hlavní nádraží, 433.002 (1).jpg | https://commons.wikimedia.org/wiki/File:Olomouc,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_433.002_(1).jpg | Harold | CC BY 3.0 | 433.002: front three-quarter in service; its star and plate places are not followed |
