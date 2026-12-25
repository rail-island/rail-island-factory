# prague-metro-m1 references

**Covers** - provenance of the `prague-metro-m1` model's references: photographs and published figures.
**Code** - see the design that names `references: "prague-metro-m1"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-depo-kacerov-dve-soupravy-m1.jpg` | Depo Kačerov, dvě soupravy M1.jpg | https://commons.wikimedia.org/wiki/File:Depo_Ka%C4%8Derov,_dv%C4%9B_soupravy_M1.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | end cars 4176 head-on and 4174 three-quarter: the face (about 151 px/m across its 2.71 m), windscreen, lamp units, emblem, number, mirrors, cab door, red pillar and stripe point, black panel; the running number 4176 |
| `photo-souprava-m1-ve-stanici-chodov.jpg` | Souprava M1 ve stanici Chodov.jpg | https://commons.wikimedia.org/wiki/File:Souprava_M1_ve_stanici_Chodov.jpg | Adamek89 | CC BY-SA 4.0 | front three-quarter at Chodov: the windscreen's rake and wrap, the single wiper, the stripe's point on the cab door |
| `photo-kacerov-vlak-metra-na-moste.jpg` | Kačerov, vlak metra na mostě.jpg | https://commons.wikimedia.org/wiki/File:Ka%C4%8Derov,_vlak_metra_na_most%C4%9B.jpg | ŠJů | CC BY 4.0 | the roof from above (flat, low covers), the window bays |
| `photo-metro-m1-on-test-track.jpg` | Metro M1 on test track.jpg | https://commons.wikimedia.org/wiki/File:Metro_M1_on_test_track.jpg | Zlobr 007 | CC BY-SA 4.0 | the whole unit three-quarter: roof, door and window rhythm along the cars, the cab end |
| `photo-strasnice-metro-na-zkusebni-trati.jpg` | Strašnice, metro na zkušební trati.jpg | https://commons.wikimedia.org/wiki/File:Stra%C5%A1nice,_metro_na_zku%C5%A1ebn%C3%AD_trati.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | the whole unit side-on (near orthographic, about 49 px/m on the end car over its 19.52 m): the doors along the end and middle cars |
| `photo-praha-m1-1-c-4195.jpg` | Praha, M1.1 č. 4195.jpg | https://commons.wikimedia.org/wiki/File:Praha,_M1.1_%C4%8D._4195.jpg | Oleksandr Dede | CC BY-SA 4.0 | end car 4195 at Hlavni nadrazi: the cab side (cab door, red pillar, black panel with number), the face's profile |
| `photo-letnany-stanice-metra-vlak-u-vystupni-hrany.jpg` | Letňany, stanice metra, vlak u výstupní hrany.jpg | https://commons.wikimedia.org/wiki/File:Let%C5%88any,_stanice_metra,_vlak_u_v%C3%BDstupn%C3%AD_hrany.jpg | ŠJů | CC BY 4.0 | middle car side-on at Letnany (about 181 px/m over the 1.95 m door): the stripe, the black band, door leaves and their windows, the red seals and grille panels, the end window |
| `photo-depo-kacerov-soupravy-m1.jpg` | Depo Kačerov, soupravy M1.jpg | https://commons.wikimedia.org/wiki/File:Depo_Ka%C4%8Derov,_soupravy_M1.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | the row of units at Kacerov, one of them nearly side-on: the cab door's black glazed field and its slanted foot, the red pillar, the slots behind the chin, the mirrors' arms, the coupler, the emblem and the lettering close up |

## Figures

From cs.wikipedia "Souprava metra M1" and metroweb.cz "Souprava M1": end car M1.1 19,521 mm and intermediate
cars M1.2 / M1.3 19,206 mm over the couplers (96.66 m the unit), 2,712 mm wide, 3,670 mm high, floor 1,150 mm,
doors 1,300 mm (four a side), bogie centres 12,600 mm, wheelbase 2,100 mm, wheels 850 mm, 27.9 / 25.9 / 25.6 t,
four 160 kW motors a car, 80 km/h, 1.2 m/s2, 750 V DC third rail; 40 seats + 242 standing (M1.1), 48 + 252
(M1.2, M1.3). The running number 4176 is the end car in the Kacerov depot photograph.
The intermediate car's number 4456 is the one in the Letnany photograph.

The model's measurements come from one adjustment of five cameras (both Kacerov photographs, the first of them for
two units, Hlavni nadrazi, the test track): 90 points, 1.3 px mean error, listed at the head of
`generator/pragueMetroM1Nose.ts` and `generator/pragueMetroM1Car.ts`.
