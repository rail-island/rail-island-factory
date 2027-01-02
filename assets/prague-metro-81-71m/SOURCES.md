# prague-metro-81-71m references

**Covers** - provenance of the `prague-metro-81-71m` model's references: photographs and published figures.
**Code** - `generator/pragueMetro8171m.ts` (`references: "prague-metro-81-71m"`), `generator/pragueMetro8171mNose.ts`, `generator/pragueMetro8171mCar.ts` (the measurements)
**See also** - [docs/models/prague-metro-81-71m.md](../../docs/models/prague-metro-81-71m.md), [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.
All show the 81-71M in the white-grey livery with the red lines (no other livery is modelled).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-skoda-81-71m.jpg` | Škoda 81-71M.png | https://commons.wikimedia.org/wiki/File:%C5%A0koda_81-71M.png | Jakub Macek (JacubTheGamer13) | CC BY-SA 4.0 | front three-quarter of end car 3315: the face's colour fields (hood, black windscreen surround, lamp panel, grey chin, white bumper), the lamp units, the mirrors, the cab door, the door paint |
| `photo-praha-2mt-81-71m-3189.jpg` | Praha, 2Mt (81-71M) 3189.jpg | https://commons.wikimedia.org/wiki/File:Praha,_2Mt_(81-71M)_3189.jpg | Oleksandr Dede | CC BY-SA 4.0 | head-on from above (about 230 px/m across the face): windscreen width, lamp positions, the M emblem, the front number, the wiper; the roof's ventilator rows and ribs, the cab hood |
| `photo-metro-3349-souprava.jpg` | Metro 3349, souprava.jpg | https://commons.wikimedia.org/wiki/File:Metro_3349,_souprava.jpg | cs:ŠJů | CC BY-SA 3.0 | close-up of car 3349's side: the paint bands (white, red line, white rule, grey), the horizontal ribs kept from the 81-71 shell, the window's silver surround and bar, the red fleet number by the door head |
| `photo-2mt-81-71m-c-3101-stanice-hradcanska.jpg` | 2Mt (81-71M) č. 3101 - stanice Hradčanská.jpg | https://commons.wikimedia.org/wiki/File:2Mt_(81-71M)_%C4%8D._3101_-_stanice_Hrad%C4%8Dansk%C3%A1.jpg | Oleksandr Dede | CC BY-SA 4.0 | head-on of end car 3101 (the modelled number; 124 px/m across the 2.712 m body): the face's heights - bumper, chin, lamp panel, windscreen, display - and the coupler's round cover |
| `photo-spojka-do-depa-hostivar-most-manipulacni-trati.jpg` | Spojka do depa Hostivař, most manipulační trati.jpg | https://commons.wikimedia.org/wiki/File:Spojka_do_depa_Hostiva%C5%99,_most_manipula%C4%8Dn%C3%AD_trati.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | near-orthographic side of three cars (about 19 px/m): door and window layout of the end and middle cars, the paint band heights measured on pixel columns, the kink of the lower red line ahead of the first door |
| `photo-zkusebni-kolej-zlicin.jpg` | Zkušební kolej Zličín.jpg | https://commons.wikimedia.org/wiki/File:Zku%C5%A1ebn%C3%AD_kolej_Zli%C4%8D%C3%ADn.jpg | cs:User:ŠJů | CC BY-SA 3.0 | front three-quarter in daylight (about 190 px/m at the cab): the face's profile and rake, the kink's height and slope, the cab door and its light, the door lights |
| `photo-depo-hostivar-od-jihu-vlak.jpg` | Depo Hostivař, od jihu, vlak.jpg | https://commons.wikimedia.org/wiki/File:Depo_Hostiva%C5%99,_od_jihu,_vlak.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | side of an end car (about 80 px/m near the cab): positions of the cab door, the kink and the first door behind the front |

## Published figures

cs.wikipedia, [Souprava metra 81-71M](https://cs.wikipedia.org/wiki/Souprava_metra_81-71M): 465 cars in 93
five-car sets (2Mt-4Mt-3Mt-4Mt-2Mt), rebuilt 1996-2011 by Skoda Dopravni technika / Skoda Transportation,
lines A and B; length over couplers 19,398 mm (2Mt) and 19,210 mm (3Mt, 4Mt); width 2,712 mm; height
3,662 mm; service weight 32 t (2Mt) and 31 t; 38 + 216 places (2Mt) and 48 + 218 (3Mt, 4Mt); four 110 kW
motors a car; 750 V DC third rail; 80 km/h permitted (90 km/h design). The white-grey livery: white lower
body, grey above, the doors' upper part red, a red line under the roof and along the white.

The door and window layout and the bogies (780 mm wheels, 2.1 m wheelbase, 12.6 m pivots) are the 81-71's
(`generator/metro.ts`, `assets/metro-81-71/`), the shell the modernisation kept.

## Running numbers

End car **3101** (photographed, front and side) and middle car **3349** (photographed). In the train the
rear end car carries 3102 and the middle cars 3349 on: illustrative numbers in the fleet's format.

## Drawing (not stored)

A side drawing of the 81-71M cab end that the user supplied (no licence, so not kept here) gave the first version
its face profile, cab door, kink and mirror. The present model takes all of them from the photographs, which
place the cab door (0.60 - 1.19 m behind the emblem), the kink (0.24 m, ramp 1.48 - 1.76 m) and the dome differently.

## Cameras

The cameras of 3101, 3189, 3315 and the test track at Zlicin were adjusted together on 101 points seen in them
(1.3 px mean error), scaled by the published width and height; every dimension of the front and the end car's side
in the code is read through them. Bogies, ribs, windows and the fleet number's place also come from 3349.
