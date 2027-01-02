# obb-2016 references

**Covers** - provenance of the `obb-2016` model's references: photographs and published figures.
**Code** - see the design that names `references: "obb-2016"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-obb-2016-061-in-puchberg-am-schneeberg-bild-1.jpg` | ÖBB 2016-061 in Puchberg am Schneeberg (Bild 1).jpg | https://commons.wikimedia.org/wiki/File:%C3%96BB_2016-061_in_Puchberg_am_Schneeberg_(Bild_1).jpg | Steindy | CC BY-SA 3.0 | 2016 061-0, left side and three-quarter: the left side's grilles (two behind the front cab, a pair ahead of the rear one), the logo, the cab window's black field, the face |
| `photo-2017-06-03-at-wien-02-leopoldstadt-wien-03-landstrae-wien-11.jpg` | 2017-06-03 AT Wien 02 Leopoldstadt & Wien 03 Landstraße & Wien 11 Simmering, Ostbahnbrücke, ÖBB 2016 100 (50645001198).jpg | https://commons.wikimedia.org/wiki/File:2017-06-03_AT_Wien_02_Leopoldstadt_%26_Wien_03_Landstra%C3%9Fe_%26_Wien_11_Simmering,_Ostbahnbr%C3%BCcke,_%C3%96BB_2016_100_(50645001198).jpg | Paul Korecky | CC BY-SA 2.0 | 2016 100, front three-quarter: the right side's plain panels and the logo, the roof vents and the hatch, the face's layout |
| `photo-austria-2016-01.jpg` | Austria 2016 01.jpg | https://commons.wikimedia.org/wiki/File:Austria_2016_01.jpg | Herbert Ortner, Vienna, Austria | CC BY-SA 3.0 | 2016 038-8 (the modelled number), right side and face: the grille behind the front cab, the face's logo, number, lamp boxes, grab rails, top headlight |
| `photo-rts-2016-905-siemens-er20.jpg` | RTS 2016 905 (Siemens ER20).jpg | https://commons.wikimedia.org/wiki/File:RTS_2016_905_(Siemens_ER20).jpg | Steindy | CC BY-SA 2.0 de | sister ER20 (RTS livery): the left side in three-quarter, the cab corner, the creases; body shape only |
| `photo-gkb-2016-922-im-graz-koflacherbahnhof.jpg` | GKB 2016 922 im Graz Köflacherbahnhof.jpg | https://commons.wikimedia.org/wiki/File:GKB_2016_922_im_Graz_K%C3%B6flacherbahnhof.jpg | Armin Ademovic | CC BY-SA 4.0 | sister ER20 (GKB): the face, its corners; body shape only |
| `photo-beacon-rail-er-20-014.jpg` | Beacon Rail ER 20-014.jpg | https://commons.wikimedia.org/wiki/File:Beacon_Rail_ER_20-014.jpg | Armin Ademovic | CC BY-SA 4.0 | sister ER20, head-on at about 145 px/m: face width, windscreen, lamp boxes, top headlight, the roof's section; body shape only |
| `photo-er20-1.jpg` | ER20-1.jpg | https://commons.wikimedia.org/wiki/File:ER20-1.jpg | LVT771 at de.wikipedia | CC BY-SA 3.0 de | sister ER20 (ER 20-006), almost square side-on: the profile (1-D projective fit over both buffers and both bogie centres, about 46 px/m), every window, door, grille, vent and joint along the left side; body shape only |
| `photo-s03-714-drehgestell-2016-031.jpg` | S03 714 Drehgestell 2016 031.jpg | https://commons.wikimedia.org/wiki/File:S03_714_Drehgestell_2016_031.jpg | Falk2 | CC BY-SA 4.0 | 2016 031, the bogie under cab 2 square from the right at 268 px/m: frame, axle boxes, springs, dampers, guide, body brackets, step box, and the skirt's small lettering |
| `photo-zicht-vanaf-breitenfurten-strabe-brug-2016-1.jpg` | Zicht vanaf Breitenfurten Strabe brug 2016 1.jpg | https://commons.wikimedia.org/wiki/File:Zicht_vanaf_Breitenfurten_Strabe_brug_2016_1.jpg | Smiley.toerist | CC BY-SA 4.0 | 2016 018 from a bridge, cab 2 leading: the light grey roof deck, the dark hatch with its two round ducts, the vents, the front half's fans |
| `photo-s03-710-bf-wien-sud-2016-031.jpg` | S03 710 Bf Wien Süd, 2016 031.jpg | https://commons.wikimedia.org/wiki/File:S03_710_Bf_Wien_S%C3%BCd,_2016_031.jpg | Falk2 | CC BY-SA 4.0 | 2016 031, right side and face: both grilles behind the front cab, face, lamp boxes, buffers, steps, plough; the main camera of the measurements |

## Figures

de.wikipedia "OBB 2016" (infobox): 19,275 mm over the buffers, 2,870 mm wide, bogie centres
10,362 mm, wheelbase 2,700 mm, wheels 1,100 mm (new), 80 t, 2,000 kW (MTU 16V 4000 R41),
140 km/h, 100 built 2002 - 2004 (2016 001 - 100). These override the photo estimates. The
running number 2016 038-8 is legible on `photo-austria-2016-01.jpg` (its check digit verified).
The ER20 photographs (RTS, GKB, Beacon Rail, ER 20-006) inform the body only; the paint is
from the OBB photographs.

## Measurements

One camera each was fitted to 2016 031 (S03 710), RTS 2016 905, ER 20-014 and ER 20-006, over shared points of the
body and the published lengths (mean errors 1.1 - 2.9 px); the shape in `generator/atObb2016Body.ts` is read through them.
