# DB V 200 source references

**Covers** - provenance of the DB V 200 model (`proc-vehicle-db-v200`): photographs and published figures.
**Code** - `generator/deV200.ts`, `deV200Skin.ts`, `deV200Body.ts`, `deV200Under.ts` (registered in `generator/deLocos.ts`)
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide.
Used for: the body, the paint and the running gear (each row's last column). The modelled units are V 200 007 (DB red) and V 200 002 (orient red).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-db-v-200-007.jpg` | DB V 200 007.jpg | https://commons.wikimedia.org/wiki/File:DB_V_200_007.jpg | Veningar | CC BY-SA 4.0 | DB red (V 200 007, the modelled unit): the two windscreens and their post, the V, the emblem over the number, the dark grilled ovals over the lamp pairs, the raised DEUTSCHE BUNDESBAHN; solved camera |
| `photo-hamburg-german-railways-db-class-v-200-red-black.jpg` | Hamburg, German Railways DB Class V 200 red-black and blue-white (SIK 03-018387).jpg | https://commons.wikimedia.org/wiki/File:Hamburg,_German_Railways_DB_Class_V_200_red-black_and_blue-white_(SIK_03-018387).jpg | ETH-Bibliothek Zürich, Bildarchiv / Fotograf: Bärtschi, Hans-Peter / SIK_03-0183 | CC BY-SA 4.0 | roof from above: the fans, exhaust cowls, ventilators, lifting bows and the roof's edge; the leaning upper wall (220 012 is in another paint, not modelled) |
| `photo-v-200-017.jpg` | V 200 017.jpg | https://commons.wikimedia.org/wiki/File:V_200_017.jpg | Manfred Kopka | CC BY-SA 4.0 | solved camera: the hood's profile, the skirt with its cut-outs, recesses and row of openings, the bogie, steps, cab windows (a private owner's emblem and name, not modelled) |
| `photo-v-200-technikmuseum-berlin.jpg` | V 200 Technikmuseum Berlin.jpg | https://commons.wikimedia.org/wiki/File:V_200_Technikmuseum_Berlin.jpg | Matthew Black | CC BY-SA 2.0 | V 200 018, solved camera: the nose in three-quarter view, lamps, handles, nose door, buffers, the wall's grilles, lettering and handrails |
| `photo-v200-010.jpg` | V200 010.jpg | https://commons.wikimedia.org/wiki/File:V200_010.jpg | Yellowute at English Wikipedia | CC BY-SA 3.0 | front three-quarter of the class in service: nose door, lamps, horn slots |
| `photo-v-200-002-14-09-1985.jpg` | V 200 002 (14.09.1985).jpg | https://commons.wikimedia.org/wiki/File:V_200_002_(14.09.1985).jpg | Manfred Kopka | CC BY-SA 4.0 | orient red (V 200 002, the modelled unit): orange red with white trims, white lettering, the number high on the nose door, no ovals over the lamps, no emblem (whether the slide's colour is true is not known) |
| `photo-220-026-at-stade.jpg` | 220 026 at Stade.jpg | https://commons.wikimedia.org/wiki/File:220_026_at_Stade.jpg | Steve22Barnett | CC BY-SA 4.0 | solved camera: the most nearly side-on view: doors, windows and grilles along the side, the tank and the bogies between the skirt's cut-outs |
| `photo-umladebahnhof-brohl-img-2401.jpg` | Umladebahnhof Brohl IMG 2401.jpg | https://commons.wikimedia.org/wiki/File:Umladebahnhof_Brohl_IMG_2401.jpg | Roehrensee | CC BY-SA 4.0 | cropped to the engine: head-on from far away: the nose's width at each height, windscreens, lamps, nose door, roof line (a private engine out of use; shape only) |

## Published figures

- **German Wikipedia (DB-Baureihe V 200.0)** - length over buffers 18,530 mm, height 4,160 mm, bogie centres 11,500 mm, wheels 950 mm, 1,618 kW, 140 km/h, about 80 t. The body is drawn 3.0 m wide (the cab doors' handrails within the 3.1 m gauge); the bogie wheelbase (3.2 m) is estimated.
- **Measured on the photographs** - the cameras of five pictures (026, 018, 017, 007, Brohl) were solved together from 60 shared points and the published length, pivots and wheels: 1.4 to 2.6 px rms. In metres: skirt foot 0.88, under the nose 0.46, tank 0.27; lower trim 1.39-1.48, upper trim 3.15-3.22, the V's point 2.41; windscreens from 3.43 (outside) and 3.56 (inside) to 3.95; upper wall leaning in 0.43 per metre; roof crown 4.2; cab door x 5.28-5.87, slatted window 3.78-4.52, pane 0.68-2.67, grilles 3.79-4.54 and 0.77-2.62, cab windows 5.26-7.40.
- **Figures** - the class's Wikipedia article and the table in [germany-trains.md](../../docs/models/germany-trains.md): length, power, top speed and first year as the design states them (`generator/deLocos.ts`, `generator/openttdTable.ts`).
