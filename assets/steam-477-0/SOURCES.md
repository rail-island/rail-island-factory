# CSD 477.0 - sources

**Covers** - the provenance of `veh-csd-477-0`: the vlakosimdb files, the running number, dimensions, reference photographs.
**Code** - `generator/csd477.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_477_0` | `db/train/loco/steam/csd_477_0` | the locomotive (textures named steam1_*) |

## Dimensions

Class data (cs.wikipedia, Lokomotiva 477.0): 2'D2' tank, 17,490 mm over the buffers, wheelbase 14,000 mm (coupled 5,800 mm), 4,450 mm high, 3,050 mm wide, drivers 1,625 mm, carrying wheels 880 mm, cylinders 450 x 680 mm. de.wikipedia gives 17,300 mm; the longer figure fits the photographs. No free dimensioned drawing was found.

The rest is measured on photographs 9016, 9015, 9020 and 9013: their four cameras and 35 points of the engine were solved together (residuals mostly 1 - 3 px of 1,280, the worst 9.8 px on the leading wheel in 9015) and scaled to the published length and height. Axles come out at 1.67, 3.97, 5.47, 7.37, 9.27, 11.27, 13.37 and 15.67 m behind the front buffer heads, good to about 3 cm; heights to about 3 cm.

vlakosimdb disagrees: its engine is 16.9 m long with the first axle 0.75 m behind the front instead of 1.67, and its deflectors are upright. The photographs win; the comparison's tolerances are widened with the reason in `landmarks.json`.

## Running number

`477.043`: the operational unit of the CD museum at Luzna u Rakovnika, on all but one of the photographs below, in the one bright blue of 2012 - 2018 (depot Louny lettering). The model carried 477.013 before, whose pictures show a darker blue.

## Reference photographs

From Wikimedia Commons (`pnpm refs:fetch`):

| file | Commons file | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-locomotive-477-043-9016.jpg` | Locomotive 477 043 (9016).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9016).jpg | gampe | CC BY-SA 3.0 | side, camera A of the measurement: axles, tanks, cab, bunker, casing, paint |
| `photo-dresden-10-loktreffen-2018-cs-477-043-024.jpg` | Dresden, 10.Loktreffen 2018 CS 477.043, 024.jpg | https://commons.wikimedia.org/wiki/File:Dresden,_10.Loktreffen_2018_CS_477.043,_024.jpg | Bybbisch94, Christian Gebhardt | CC BY-SA 4.0 | whole left side in sun: paint |
| `photo-locomotive-477-043-9013.jpg` | Locomotive 477 043 (9013).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9013).jpg | gampe | CC BY-SA 3.0 | head-on, camera E: door, lamps, plates, deflector section, ladders, striped guard |
| `photo-parni-lokomotiva-v-luzne-u-rakovnika-20.jpg` | Parní lokomotiva v Lužné u Rakovníka (20).jpg | https://commons.wikimedia.org/wiki/File:Parn%C3%AD_lokomotiva_v_Lu%C5%BEn%C3%A9_u_Rakovn%C3%ADka_(20).jpg | Dezidor | CC BY 3.0 | rear wall: ladders, doors, plate, red lines, lamps |
| `photo-locomotive-477-043-9018.jpg` | Locomotive 477 043 (9018).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9018).jpg | gampe | CC BY-SA 3.0 | cylinder, steam pipe, air pump, motion bracket |
| `photo-locomotive-477-043-9023.jpg` | Locomotive 477 043 (9023).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9023).jpg | gampe | CC BY-SA 3.0 | front half from the side: deflector, roundel, pump, casing |
| `photo-locomotive-477-043-9019.jpg` | Locomotive 477 043 (9019).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9019).jpg | gampe | CC BY-SA 3.0 | cab, coat of arms, plate, steps, injector |
| `photo-dresden-10-loktreffen-2018-cs-477-043-029.jpg` | Dresden, 10.Loktreffen 2018 CS 477.043, 029.jpg | https://commons.wikimedia.org/wiki/File:Dresden,_10.Loktreffen_2018_CS_477.043,_029.jpg | Bybbisch94, Christian Gebhardt | CC BY-SA 4.0 | injector, cab steps, pipes |
| `photo-locomotive-477-043-9020.jpg` | Locomotive 477 043 (9020).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9020).jpg | gampe | CC BY-SA 3.0 | rear three-quarter, camera D: bunker, rear bogie, ladders |
| `photo-locomotive-477-043-9015.jpg` | Locomotive 477 043 (9015).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9015).jpg | gampe | CC BY-SA 3.0 | front three-quarter, camera C: deflectors, platform, cylinder casing, valve covers |
| `photo-locomotive-477-043-9026.jpg` | Locomotive 477 043 (9026).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9026).jpg | gampe | CC BY-SA 3.0 | cab windows, roof vents, lookout, handles |
| `photo-tenderlokomotive-csd-477-043.jpg` | Tenderlokomotive ČSD 477.043.jpg | https://commons.wikimedia.org/wiki/File:Tenderlokomotive_%C4%8CSD_477.043.jpg | Herbert Ortner | CC BY 4.0 | front in the grey-guard state of 2017: door, saddle |
| `photo-locomotive-477-043-9012.jpg` | Locomotive 477 043 (9012).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9012).jpg | gampe | CC BY-SA 3.0 | right-hand front: turbo generator, valve hand wheel |
| `photo-dresden-10-loktreffen-2018-cs-477-043-027.jpg` | Dresden, 10.Loktreffen 2018 CS 477.043, 027.jpg | https://commons.wikimedia.org/wiki/File:Dresden,_10.Loktreffen_2018_CS_477.043,_027.jpg | Bybbisch94, Christian Gebhardt | CC BY-SA 4.0 | motion and motion bracket |
| `photo-dresden-10-loktreffen-2018-cs-477-043-031.jpg` | Dresden, 10.Loktreffen 2018 CS 477.043, 031.jpg | https://commons.wikimedia.org/wiki/File:Dresden,_10.Loktreffen_2018_CS_477.043,_031.jpg | Bybbisch94, Christian Gebhardt | CC BY-SA 4.0 | number plate and state arms |
| `photo-luzna-museum-csd-477-043-1-2017-06-25.jpg` | Luzna museum CSD 477-043 1 2017-06-25.jpg | https://commons.wikimedia.org/wiki/File:Luzna_museum_CSD_477-043_1_2017-06-25.jpg | Herbert Ortner | CC BY 4.0 | right side: valve, lubricator, plates |
| `photo-01-113a-477-060-tenderseite.jpg` | 01 113a 477 060, Tenderseite.jpg | https://commons.wikimedia.org/wiki/File:01_113a_477_060,_Tenderseite.jpg | Falk2 | CC BY-SA 3.0 | sister 477.060: rear bogie, ladders, bunker shape (its paint is not used) |
| `photo-locomotive-477-043-9007.jpg` | Locomotive 477 043 (9007).jpg | https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9007).jpg | gampe | CC BY-SA 3.0 | rear with the train: bunker top, rail |
| `photo-477-farbe.jpg` | 477 Farbe.jpeg | https://commons.wikimedia.org/wiki/File:477_Farbe.jpeg | Rainerhaufe at German Wikipedia | CC BY-SA 3.0 | front three-quarter, earlier state with a black door: not followed |
