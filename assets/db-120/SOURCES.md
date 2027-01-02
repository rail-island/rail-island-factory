# DB 120 source references

**Covers** - provenance of the DB 120 model (`proc-vehicle-db-120`): photographs and published figures.
**Code** - `generator/deBr120.ts`, `deBr120Skin.ts`, `deBr120Body.ts`, `deBr120Roof.ts`, `deBr120Under.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (one at a time, `pnpm refs:fetch`).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-120-207-6-k-ln-rhein-sieg-express-2013-07-23-01.jpg` | 120 207-6 Köln, Rhein-Sieg-Express 2013-07-23-01.jpg | https://commons.wikimedia.org/wiki/File:120_207-6_K%C3%B6ln,_Rhein-Sieg-Express_2013-07-23-01.jpg | Rolf Heinrich, Köln | CC BY 3.0 | traffic red front: band, emblem, lamps; roof line |
| `photo-blass-wrs-ex-db-120-154-in-karlsruhe-hbf-2025.jpg` | Blass - WRS (ex-DB) 120 154 in Karlsruhe Hbf (2025).jpg | https://commons.wikimedia.org/wiki/File:Blass_-_WRS_(ex-DB)_120_154_in_Karlsruhe_Hbf_(2025).jpg | JoachimKohler-HB | CC BY-SA 4.0 | front three-quarter: the face's rake, the chamfer, the cab door and window, the roof insulators |
| `photo-br-120-003-1985.jpg` | BR 120 003 1985.jpg | https://commons.wikimedia.org/wiki/File:BR_120_003_1985.jpg | Pancolar | CC BY-SA 4.0 | shape only (pre-series 120 003 in the IC livery, not modelled): the chamfered upper sides, the face's profile, the pantographs near the cabs |
| `photo-lokomotiven-der-db-baureihe-120-im-ausbesserungswerk-freiman.jpg` | Lokomotiven-der-db-baureihe-120-im-ausbesserungswerk-freimann--1988-07-27--picture-by-ulrich-steuber--pd.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiven-der-db-baureihe-120-im-ausbesserungswerk-freimann--1988-07-27--picture-by-ulrich-steuber--pd.jpg | Ulrich Steuber | Public domain | orient red (120 141, 120 145, 1988): the light grey bib and its dipping lower edge, the emblem, the red sides, the face head-on |
| `photo-db-120-134.jpg` | DB 120 134.JPG | https://commons.wikimedia.org/wiki/File:DB_120_134.JPG | Chris0693 | CC BY-SA 3.0 | traffic red left side, near side-on: the grey band, the chamfer's grilles, louvre and silver panel, cab window and door |
| `photo-120-102-9-oldenburg.jpg` | 120 102-9 Oldenburg.jpg | https://commons.wikimedia.org/wiki/File:120_102-9_Oldenburg.jpg | Jacek Rużyczka | CC BY-SA 4.0 | front: heights measured at 143 px/m (buffer centres 1.75 m apart): lamps, band, emblem, windscreen, kink, beam recess, number |
| `photo-120-149-frankfurt.jpg` | 120-149-Frankfurt.jpg | https://commons.wikimedia.org/wiki/File:120-149-Frankfurt.jpg | Munzimus Octavius | CC BY-SA 4.0 | traffic red right side, the engine modelled: positions along the body, bogie springs, damper and ladders, lettering, roof equipment |
| `photo-intercity-bartelsgrabentalbrucke.jpg` | InterCity Bartelsgrabentalbrücke.jpg | https://commons.wikimedia.org/wiki/File:InterCity_Bartelsgrabentalbr%C3%BCcke.jpg | Klaus Trencsik | CC BY-SA 3.0 | orient red side: red down to the walls' foot, no side band; pale filters round a dark middle panel, red roof and pantographs |

Running numbers: 120 141-7 (orient red, the engine of the Freimann photograph) and 120 149-0 (traffic red, the engine of the Frankfurt photograph).

The cameras of the photographs of 120 102, 120 149, 120 141, 120 154 and 120 134 were solved together on the published length, pivots, wheels and
height (residual about 1.4 px); the face, chamfer, doors, springs, brackets and roof equipment are read through them. Estimated: the cases on the
far sides of the underframe, the sand pipes, the fronts of the bogies hidden by the rail guards.

## Published figures

- **de.wikipedia "DB-Baureihe 120"** (infobox): 19,200 mm over the buffers, 2,820 mm wide, 3,930 mm high, bogie centres 10,200 mm, bogie wheelbase 2,800 mm, total wheelbase 13,000 mm, wheels 1,250 mm, 84 t, 5,600 kW, 200 km/h, SBS 65 single-arm pantographs.
