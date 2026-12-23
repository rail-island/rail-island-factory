# CSD 475.1 - sources

**Covers** - the provenance of `veh-csd-475-1`: the vlakosimdb files, the dimensions, the running number, reference photographs.
**Code** - `generator/csd475.ts`, `generator/csd475Tender.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_475_179_l` | `db/train/loco/steam/csd_475_179#l` | the locomotive (unit locomotive) |
| `csd_475_179_t` | `db/train/loco/steam/csd_475_179#t` | the tender (unit tender) |

## Dimensions

Class data (cs. and de.wikipedia, Lokomotiva 475.1): 2'D1', engine 15,250 mm, engine and tender 24,800 mm over the buffers, wheelbase of the engine 12,300 mm (coupled 5,700 mm), of both 20,610 mm; drivers 1,750 mm, bogie wheels 880 mm, trailing 1,150 mm, cylinders 530 x 680 mm. No free dimensioned drawing was found.

The rest is measured on the photographs named as cameras below: the cameras and the engine's points were solved together (residuals mostly 1 - 5 px), scaled to the 24,800 mm, the wheels and the wheelbases, good to about 3 - 5 cm. Engine axles come out at 1.87, 4.07, 5.72, 7.62, 9.52, 11.42 and 14.17 m behind the front buffer heads, the tender's at 0.57, 2.42, 4.91 and 6.76 m behind the joint, their pitch from the cross ratio of the four axle boxes. The units part at 15.72 m; the published 15,250 mm ends at another point, and the cab roof really laps about 0.2 m over the tender. The chimney is hidden between the deflectors on every photograph: its place is read from the smoke.

vlakosimdb disagrees: its engine is 13.0 m over the buffers with 1.45 m drivers, its tender 7.4 m. The photographs win; the comparison's tolerances are widened with the reason in `landmarks.json`.

## Running number

`475.179` with the tender `932.394`: the preserved engine (depot Decin), the one vlakosimdb names and the one on all photographs but the two of the sisters. The model shows it as in 2007, with the red star on the door and white hoop rails; the pictures of spring 2014 and 2015 show it without the star.

## Reference photographs

From Wikimedia Commons (`pnpm refs:fetch`):

| file | Commons file | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-branik-lokomotiva-475-03.jpg` | Braník, lokomotiva 475 (03).jpg | https://commons.wikimedia.org/wiki/File:Bran%C3%ADk,_lokomotiva_475_(03).jpg | PatrikPaprika | CC BY-SA 3.0 | whole right side, camera A: axles, deflector, board, cab, tender, bands and domes |
| `photo-branik-lokomotiva-475-01.jpg` | Braník, lokomotiva 475 (01).jpg | https://commons.wikimedia.org/wiki/File:Bran%C3%ADk,_lokomotiva_475_(01).jpg | PatrikPaprika | CC BY-SA 3.0 | head-on with smoke: chimney place across, deflector section, white ring, lamps |
| `photo-branik-lokomotiva-475-05.jpg` | Braník, lokomotiva 475 (05).jpg | https://commons.wikimedia.org/wiki/File:Bran%C3%ADk,_lokomotiva_475_(05).jpg | PatrikPaprika | CC BY-SA 3.0 | right side of the tender: tank, coal body, fins (camera T) |
| `photo-branik-lokomotiva-475-06.jpg` | Braník, lokomotiva 475 (06).jpg | https://commons.wikimedia.org/wiki/File:Bran%C3%ADk,_lokomotiva_475_(06).jpg | PatrikPaprika | CC BY-SA 3.0 | cab, tender front, plates, roof openings, steps, camera D |
| `photo-beroun-lokomotiva-475-04.jpg` | Beroun, lokomotiva 475 (04).jpg | https://commons.wikimedia.org/wiki/File:Beroun,_lokomotiva_475_(04).jpg | PatrikPaprika | CC BY-SA 4.0 | boiler and running gear from the side: bands, domes, sand pipes, rods |
| `photo-beroun-lokomotiva-475.jpg` | Beroun, lokomotiva 475.jpg | https://commons.wikimedia.org/wiki/File:Beroun,_lokomotiva_475.jpg | PatrikPaprika | CC BY-SA 3.0 | tender rear from its left: plates, ladder, lamps, beam, camera G |
| `photo-beroun-lokomotiva-475-oznaceni-na-boku.jpg` | Beroun, lokomotiva 475, označení na boku.jpg | https://commons.wikimedia.org/wiki/File:Beroun,_lokomotiva_475,_ozna%C4%8Den%C3%AD_na_boku.jpg | PatrikPaprika | CC BY-SA 4.0 | number plate, state arms, blue line, lettering and red lines on the cab side |
| `photo-beroun-krivoklat-expres-2014-12-13-tendrem-napred-02.jpg` | Beroun, Křivoklát expres (2014-12-13), tendrem napřed (02).jpg | https://commons.wikimedia.org/wiki/File:Beroun,_K%C5%99ivokl%C3%A1t_expres_(2014-12-13),_tendrem_nap%C5%99ed_(02).jpg | ŠJů | CC BY 4.0 | tender rear from its right: bulkhead, ladder, bogies, camera P |
| `photo-beroun-krivoklat-expres-prosinec-2013-lokomotiva.jpg` | Beroun, Křivoklát expres (prosinec 2013), lokomotiva.jpg | https://commons.wikimedia.org/wiki/File:Beroun,_K%C5%99ivokl%C3%A1t_expres_(prosinec_2013),_lokomotiva.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | front from the engine's left: ladder, hinge straps, steps |
| `photo-beroun-krivoklat-expres-prosinec-2013-celo-lokomotivy.jpg` | Beroun, Křivoklát expres (prosinec 2013), čelo lokomotivy.jpg | https://commons.wikimedia.org/wiki/File:Beroun,_K%C5%99ivokl%C3%A1t_expres_(prosinec_2013),_%C4%8Delo_lokomotivy.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | smokebox door, star, box with the depot's badge, bent rail |
| `photo-beroun-lokomotiva-475-03.jpg` | Beroun, lokomotiva 475 (03).jpg | https://commons.wikimedia.org/wiki/File:Beroun,_lokomotiva_475_(03).jpg | PatrikPaprika | CC BY-SA 4.0 | three-quarter from afar, camera C |
| `photo-475-179-czech-steam-locomotive-2007-05-12.jpg` | 475-179 czech steam locomotive 2007 05 12.jpg | https://commons.wikimedia.org/wiki/File:475-179_czech_steam_locomotive_2007_05_12.jpg | Henry Mühlpfordt | CC BY-SA 3.0 | three-quarter front in 2007 with star and white hoop rails, camera N: the state followed |
| `photo-475-111-by-hugh-llewelyn-10.jpg` | 475 111 by Hugh Llewelyn 10.jpg | https://commons.wikimedia.org/wiki/File:475_111_by_Hugh_Llewelyn_10.jpg | Hugh Llewelyn from Keynsham, UK | CC BY-SA 2.0 | head-on of the sister 475.111, camera E: widths, deflector fold, platform; its black wheels are not followed |
| `photo-class-935-tender-by-hugh-llewelyn-11.jpg` | Class 935 tender by Hugh Llewelyn 11.jpg | https://commons.wikimedia.org/wiki/File:Class_935_tender_by_Hugh_Llewelyn_11.jpg | Hugh Llewelyn from Keynsham, UK | CC BY-SA 2.0 | side of a sister's tender, camera H: axle spacing, fin curve |
| `photo-beroun-krivoklat-expres-2014-12-13-lokomotiva-02.jpg` | Beroun, Křivoklát expres (2014-12-13), lokomotiva (02).jpg | https://commons.wikimedia.org/wiki/File:Beroun,_K%C5%99ivokl%C3%A1t_expres_(2014-12-13),_lokomotiva_(02).jpg | ŠJů | CC BY 4.0 | right side, camera B: axles, white edge, gear, cab |
| `photo-kour-para-a-nostalgie-zeleznicni-stanice-havlickuv-brod-04.jpg` | Kouř, pára a nostalgie železniční stanice Havlíčkův Brod 04.JPG | https://commons.wikimedia.org/wiki/File:Kou%C5%99,_p%C3%A1ra_a_nostalgie_%C5%BEelezni%C4%8Dn%C3%AD_stanice_Havl%C3%AD%C4%8Dk%C5%AFv_Brod_04.JPG | Pohled 111 | CC BY-SA 4.0 | three-quarter front, camera K: deflector, box, cylinder |
| `photo-dampflok-475.jpg` | Dampflok 475.jpg | https://commons.wikimedia.org/wiki/File:Dampflok_475.jpg | Daniel Reitmann | CC BY-SA 3.0 | three-quarter front with star, camera M: door furniture, lamps |
| `photo-beroun-lokomotiva-475-02.jpg` | Beroun, lokomotiva 475 (02).jpg | https://commons.wikimedia.org/wiki/File:Beroun,_lokomotiva_475_(02).jpg | PatrikPaprika | CC BY-SA 4.0 | wheels, balance weights, rods: red wheels, grey tyres |
| `photo-kour-para-a-nostalgie-zeleznicni-stanice-havlickuv-brod-11.jpg` | Kouř, pára a nostalgie železniční stanice Havlíčkův Brod 11.JPG | https://commons.wikimedia.org/wiki/File:Kou%C5%99,_p%C3%A1ra_a_nostalgie_%C5%BEelezni%C4%8Dn%C3%AD_stanice_Havl%C3%AD%C4%8Dk%C5%AFv_Brod_11.JPG | Pohled 111 | CC BY-SA 4.0 | three-quarter front, camera J: roundel, cylinder, steam pipe, bogie wheel |
