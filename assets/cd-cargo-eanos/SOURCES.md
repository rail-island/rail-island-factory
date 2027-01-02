# cd-cargo-eanos references

**Covers** - provenance of the `cd-cargo-eanos` model's references: photographs and published figures.
**Code** - see the design that names `references: "cd-cargo-eanos"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-eanos-plzen1.jpg` | Eanos Plzen1.jpg | https://commons.wikimedia.org/wiki/File:Eanos_Plzen1.jpg | PetrS. | CC BY-SA 3.0 | CD Cargo Eanos 5377 of 1999 with two doors a side, the unit drawn before 2027: general form, hand brake wheel, reservoir |
| `photo-eanos-plzen2.jpg` | Eanos Plzen2.jpg | https://commons.wikimedia.org/wiki/File:Eanos_Plzen2.jpg | PetrS. | CC BY-SA 3.0 | the builder's plate (Tatravagonka Poprad, 1999): maker and year |
| `photo-eanos-plzen3.jpg` | Eanos Plzen3.jpg | https://commons.wikimedia.org/wiki/File:Eanos_Plzen3.jpg | PetrS. | CC BY-SA 3.0 | the Y25 bogie and the body's foot at 347 px/m over the 1.80 m wheelbase: frame heights, springs, axle box, Lenoir link, the painted 10.70m bogie pitch |
| `photo-eanos-plzen4.jpg` | Eanos Plzen4.jpg | https://commons.wikimedia.org/wiki/File:Eanos_Plzen4.jpg | PetrS. | CC BY-SA 3.0 | the bogie's spring, axle box cover and Lenoir link close up |
| `photo-2017-10-19-347-31-54-5377-850-8-at-bahnhof-tulln-an-der-dona.jpg` | 2017-10-19 (347) 31 54 5377 850-8 at Bahnhof Tulln an der Donau.jpg | https://commons.wikimedia.org/wiki/File:2017-10-19_(347)_31_54_5377_850-8_at_Bahnhof_Tulln_an_der_Donau.jpg | GT1976 | CC BY-SA 4.0 | 31 54 5377 850-8 in NACCO blue: the end wall's two stanchions, wedge-shaped rib and corner, one door a side |
| `photo-szatymaz-cz-cdc-eanos-31-54-5380-496-7-teherkocsi-2023-12-22.jpg` | Szatymaz CZ-ČDC Eanos 31 54 5380 496-7 teherkocsi 2023-12-22.JPG | https://commons.wikimedia.org/wiki/File:Szatymaz_CZ-%C4%8CDC_Eanos_31_54_5380_496-7_teherkocsi_2023-12-22.JPG | Beroesz | CC BY-SA 2.5 hu | the main reference, 31 54 5380 496-7 in wine red: camera solved on it; side layout, door, stanchions, rim, grab rails, lettering, logo, number, colours, coal showing over the rim |

## Figures and drawings

| source | URL | use |
|---|---|---|
| Rail Cargo Group fact sheet "Eanos I 5376, 5377, 5380" (2024) | https://www.railcargo.com/sl/dam/jcr:747382af-3b8d-4176-8b9e-7e337c8d3ac2/eanos-fs.pdf | 15.74 m over buffers, 10.70 m bogie pivots, 14.49 m by 2.72 m by 2.10 m inside, floor 1.24 m and top 3.34 m over the rail, tare 22.6-25.3 t, load limit up to 66.4 t (5377), 1.80 m by 1.80 m doors; its side and end drawing (schematic; not stored, as it is not freely licensed) for the end wall's stanchions and ribs and the rectangular buffer heads |
| DB Cargo freight wagon catalogue, Eanos-x 059 | https://gueterwagenkatalog.dbcargo.com/catalogue/by-wagon-category/e-open-wagons/Eanos-x-059-9120452 | the same loading figures (14.50 m, 2.72 m, 2.10 m, 39.4 m2, 82.5 m3), UIC 526-1 category A buffers with 450 by 340 mm heads |
| Zdopravy.cz, CD Cargo buys 700 wagons (2018) | https://zdopravy.cz/cd-cargo-koupi-700-vagonu-na-uhli-a-drevo-pujde-o-kombinaci-ojetych-a-novych-vozu-7736/ | CD Cargo's fleet: used Eas wagons for coal and new Eanos for timber |

## Running number

`31 54 5380 496-7` (CZ-CDC), read from the main photograph and its title; its check digit verifies
(`uicCheckDigitOk`, test/cdCargoEanos.test.ts). Until the 2027 redraw the model carried `31 54 5377 100-0`.
