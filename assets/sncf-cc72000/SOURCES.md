# SNCF CC 72000 source references

**Covers** - provenance of the SNCF CC 72000 model (`proc-vehicle-sncf-cc72000`): the photographs it is measured on and the published figures.
**Code** - `generator/frCc72000.ts`, `generator/frCc72000Nose.ts`, `generator/frCc72000Car.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). Five of them (both 2013/2021 views and the Montlucon view of 72084, 72064, 72163) were fitted as cameras over the axles, the buffers and the 2.952 m body: about 2 px rms in the near ones. The results are in the modules' header comments.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-longueau-ftdurail2013-cc-72084.jpg` | Longueau-ftdurail2013-cc 72084.JPG | https://commons.wikimedia.org/wiki/File:Longueau-ftdurail2013-cc_72084.JPG | BB 22385 | CC BY-SA 4.0 | 72084 in the restored blue livery (2013): the face (191 px/m across it), lamps, red number plate, SNCF disc, roof headlight box, horns, the grille end's paint (`blueWhite`) |
| `photo-cc-72064.jpg` | CC-72064.jpg | https://commons.wikimedia.org/wiki/File:CC-72064.jpg | Bouboul51 | CC BY-SA 4.0 | 72064, blue livery, front three-quarter: the windscreens, the white stripe and flash on the cab side, the bonnet's paint |
| `photo-04-06-91-epinal-cc72030-5928170914.jpg` | 04.06.91 Épinal CC72030 (5928170914).jpg | https://commons.wikimedia.org/wiki/File:04.06.91_%C3%89pinal_CC72030_(5928170914).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 72030 in service (1991), side three-quarter: the blue livery's band heights (about 106 px/m upright at the near cab), the dark field and both ends' stripes |
| `photo-sncf-cc-72163-img-7295.jpg` | SNCF CC 72163 IMG 7295.jpg | https://commons.wikimedia.org/wiki/File:SNCF_CC_72163_IMG_7295.jpg | Roehrensee | CC BY-SA 4.0 | 72163 (a CC 72100, same body) side-on: every position along the side and the nose and cab roof profile (62 px/m at the left nose to 58.5 px/m at the right one, linear fit over the noses), the L-shaped grille, porthole door, panel seams, roof louvres, tank and boxes; not its livery |
| `photo-cc72029-a-mulhouse.jpg` | CC72029 a Mulhouse.jpg | https://commons.wikimedia.org/wiki/File:CC72029_a_Mulhouse.jpg | BB 22385 | CC BY-SA 4.0 | 72029 (Fret livery) seen from the other side: the same layout mirrored, the grille's rib pitch, roof louvres, fuel tank; not its livery |
| `photo-sncf-cc-72175-paris-est-1.jpg` | SNCF CC 72175 Paris Est (1).jpg | https://commons.wikimedia.org/wiki/File:SNCF_CC_72175_Paris_Est_(1).jpg | Romain D C | CC BY-SA 3.0 | 72175 (CC 72100) head-on: windscreens, wipers, lamps, marker lamps, buffers |
| `photo-bb-22387-a-amiens-5-mai-2014.jpg` | BB 22387 à Amiens - 5 mai 2014.jpg | https://commons.wikimedia.org/wiki/File:BB_22387_%C3%A0_Amiens_-_5_mai_2014.jpg | BB 22385 | CC BY-SA 4.0 | another class (BB 22200), kept only for the paint of `multiservice`, never for shapes (grey, dark band and white line, red line framing the grille, red lamp band). No photograph of a CC 72000 in it is on Commons; 72030, 72038, 72040, 72068 and 72078 wore it ("Multi-services rouge" / Corail+, French Wikipedia) |
| `photo-cc-72084-noyelles-2021.jpg` | CC 72084 Noyelles 2021.jpg | https://commons.wikimedia.org/wiki/File:CC_72084_Noyelles_2021.jpg | Didier Duforest | CC BY-SA 4.0 | 72084 broadside from above its eye level: the side's fields, the roof's silver sides with louvres and hatches, the tank |
| `photo-locomotive-cc-72084-b.jpg` | Locomotive CC-72084-b.jpg | https://commons.wikimedia.org/wiki/File:Locomotive_CC-72084-b.jpg | Didier Duforest | CC BY-SA 4.0 | 72084 three-quarter from the other side: the faceted nose, the white stripe and flash, the blues, bogies and tank |

## Published figures

- **Figures** - French Wikipedia, [CC 72000](https://fr.wikipedia.org/wiki/CC_72000) (after Defrance 1978 and Redoutey 2007): 20.19 m long, 2.952 m wide, 4.29 m high, bogie centres 11.99 m, bogie wheelbase 3.216 m, 1.14 m wheels, Y 218 bogies, 114 t, 2,650 kW, 140 km/h (72001 - 72020 but 72017) or 160 km/h; which units wore the Corail+ / Multiservices scheme.
