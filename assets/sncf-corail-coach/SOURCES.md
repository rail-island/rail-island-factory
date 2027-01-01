# sncf-corail-coach references

**Covers** - provenance of the `sncf-corail-coach` model's references: photographs and published figures.
**Code** - see the design that names `references: "sncf-corail-coach"` (generator/frCorail.ts)
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-s3370-corail-groraumwagen.jpg` | S3370 Corail-Großraumwagen.JPG | https://commons.wikimedia.org/wiki/File:S3370_Corail-Gro%C3%9Fraumwagen.JPG | Falk2 | CC BY-SA 3.0 | the second-class car of the `corail` livery: B11tu 50 87 29-77 275-8 at Cerbere (its side with the grille and the roof intake); the ten windows (projective fit), top lights on windows 1, 5, 6 and 10, wordmark, emblem, number, skirt plates, underfloor cases; its end: the tubes, the roll, lamps, buffer heads, the paint round the corner |
| `photo-portes-de-voitures-corail.jpg` | Portes de voitures Corail.jpg | https://commons.wikimedia.org/wiki/File:Portes_de_voitures_Corail.jpg | André Marques (elandroid) | CC BY 2.0 | the middle car: a Vtu end bay in the original livery, almost square on (about 215 px/m): the door, its leaf and jambs, the frosted toilet window with its top light, the roof shoulder and ribs |
| `photo-corail-b11tu-gare-du-nord-18-decembre-2023.jpg` | Corail B11tu - Gare du Nord - 18 décembre 2023.jpg | https://commons.wikimedia.org/wiki/File:Corail_B11tu_-_Gare_du_Nord_-_18_d%C3%A9cembre_2023.jpg | Stratoswift | CC BY-SA 4.0 | B11tu (Corail+ paint with turquoise doors and no class line, not modelled): projective fit of the ten windows, the end bay, the step well and the skirt's cut |
| `photo-connecting-europe-express-in-copenhagen-sncf-a10tu-01.jpg` | Connecting Europe Express in Copenhagen - SNCF A10tu 01.jpg | https://commons.wikimedia.org/wiki/File:Connecting_Europe_Express_in_Copenhagen_-_SNCF_A10tu_01.jpg | Leif Jørgensen | CC BY-SA 4.0 | A10tu (special paint, not modelled): the same shell and window pitch as the B11tu; the end without a toilet window, the roof intake over it |
| `photo-corail-teoz-at-gare-de-lyon-02.jpg` | Corail Teoz at Gare de Lyon 02.jpg | https://commons.wikimedia.org/wiki/File:Corail_Teoz_at_Gare_de_Lyon_02.jpg | Matthew Black | CC BY-SA 2.0 | the second-class car of the `teoz` livery: the film's colours along the car, the large numeral 2 over the grey field, silver window frames, the ribbed silver roof and its intake |
| `photo-teoz.jpg` | Téoz.JPG | https://commons.wikimedia.org/wiki/File:T%C3%A9oz.JPG | Tibidibtibo | CC BY-SA 3.0 | the first-class car of the `teoz` livery (the second coach): dark red, ochre and yellow band, orange to yellow stripe, the large numeral 1 |
| `photo-corail-cite-du-train.jpg` | Corail cite du train.jpg | https://commons.wikimedia.org/wiki/File:Corail_cite_du_train.jpg | BB 22385 | CC BY-SA 4.0 | a first-class Vtu in the later "Corail Intercites" paint (not modelled): the end bay, the door, the end wall, the buffers |
| `photo-sncf-corail-coach-5696850270.jpg` | SNCF Corail coach (5696850270).jpg | https://commons.wikimedia.org/wiki/File:SNCF_Corail_coach_(5696850270).jpg | Hugh Llewelyn | CC BY-SA 2.0 | the first-class car of the corail livery: A10tu 50 87 10-97 513-9 (the number blurred, its check digit agrees) at Strasbourg in 2009; red doors, no class line, the tall dark skirt; a camera solved on it gave the side's heights; the skirt's plates, the roof ribs, the end at the left |
| `photo-l04-564-bf-paris-austerlitz-atmh.jpg` | L04 564 Bf Paris Austerlitz, Atmh.jpg | https://commons.wikimedia.org/wiki/File:L04_564_Bf_Paris_Austerlitz,_Atmh.jpg | Falk2 | CC BY-SA 4.0 | the end wall almost square on (378 px/m, Intercites paint, not modelled): the rubber tubes, the roll over them, the end door, tail lamps, plates, buffer heads, hoses |
| `photo-cite-du-train-bogie-de-voiture-corail-2.jpg` | Cité du train, bogie de voiture Corail (2).jpg | https://commons.wikimedia.org/wiki/File:Cit%C3%A9_du_train,_bogie_de_voiture_Corail_(2).jpg | TCY | CC BY-SA 4.0 | the Y 32 bogie square on (2.56 m wheelbase as the scale, 448 px/m at 2208 px wide), the skirt's cut over it, the step well and the folding step |

## Figures

- Length over buffers 26.40 m, width 2.825 m, height 4.050 m, Vtu bogie centres 18.306 m, Y 32 A bogies, 42 t,
  200 km/h; A10tu 58 seats, B11tu 88 seats (fr.wikipedia "Voiture Corail", infobox).
- Body 26.1 m, window pitch 1.96 m: projective fits over three of the photographs (generator/frCorail.ts).
- Liveries: 1975 light grey with the anthracite window band, orange doors and a class line under the roof
  (yellow first, green second); Teoz 2003 yellow for first class, blue for second (the same article).
  No free photograph of a first-class Vtu with the yellow line was found: the first-class car is the Strasbourg one.
- Running numbers: 29-77 275-8 read from the photograph; 10-97 513-9 read blurred; the Teoz cars' are not legible, so they
  carry the documented A10tu 50 87 10-97 512-1 and B11tu 50 87 21-97 195-2 (Commons file titles). Check digits verified.
