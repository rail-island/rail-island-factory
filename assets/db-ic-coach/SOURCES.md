# DB Intercity coach source references

**Covers** - provenance of the DB Intercity coach model (`proc-vehicle-db-ic-coach`): photographs of the Avmz 111/109 and the Bpmz in the three liveries, and the published figures.
**Code** - `generator/deIcCoach.ts`, `generator/deIcCoachBody.ts` (registered in `generator/worldCoaches.ts`)
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The earlier lead image (an IC2 double-deck
train behind a class 146, which showed no IC coach) was removed. Each side was laid out with a 1-D projective fit
over its equal window pitch, the TEE coach and the Basel end with solved cameras (`generator/deIcCoachBody.ts` header,
whose figures replace the first ones in the older rows below).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ake-avmz-56-80-19-94-011-9-d-ake-domodossola-280316.jpg` | AKE Avmz 56 80 19-94 011-9 D-AKE Domodossola 280316.jpg | https://commons.wikimedia.org/wiki/File:AKE_Avmz_56_80_19-94_011-9_D-AKE_Domodossola_280316.jpg | NAC | CC BY-SA 4.0 | Avmz compartment side (nine 1.4 m windows, frosted toilet windows, door, class numeral), all heights (75 px/m), the TEE paint (beige to the eaves, purple red belly, beige line, black-grey skirt), the rounded roof ends |
| `photo-hkx-1804-avmz-harburg-16-07-13.jpg` | HKX 1804 - Avmz - Harburg 16-07-13.JPG | https://commons.wikimedia.org/wiki/File:HKX_1804_-_Avmz_-_Harburg_16-07-13.JPG | Steinfurth (Nordlicht8) | CC BY-SA 3.0 | Avmz corridor side (nine windows on a 2.2 m pitch, the 0.8 m vestibule windows, the top lights), the folding door with its window in the inner leaf |
| `photo-db-avmz109-5-61-80-19-91-508-0-berlinhbf-190313.jpg` | DB Avmz109-5 61 80 19-91 508-0 BerlinHbf 190313.jpg | https://commons.wikimedia.org/wiki/File:DB_Avmz109-5_61_80_19-91_508-0_BerlinHbf_190313.jpg | NAC | CC BY-SA 4.0 | Avmz in the Intercity livery: the red band and its DB logo gap under the class numeral, the end wall with the rubber gangway and tail lamps; the running number 61 80 19-91 508-0 |
| `photo-bpmz-stralsund-15062013.jpg` | Bpmz Stralsund 15062013.JPG | https://commons.wikimedia.org/wiki/File:Bpmz_Stralsund_15062013.JPG | Steinfurth (Nordlicht8) | CC BY-SA 3.0 | Bpmz layout (door, toilet window, numeral over the logo, a narrow window, nine 1.42 m windows on 1.81 m), the red band's height (1.55-1.77 m), the grey door foot and skirt |
| `photo-db-bpmz.jpg` | DB Bpmz.jpg | https://commons.wikimedia.org/wiki/File:DB_Bpmz.jpg | ArtVandelay13 | CC BY-SA 3.0 | Bpmz swing-plug door (open) and its window, the window count from the other end |
| `photo-intercity-ozeanblau-beige-jenbach-1979.jpg` | Intercity ozeanblau-beige Jenbach 1979.jpg | https://commons.wikimedia.org/wiki/File:Intercity_ozeanblau-beige_Jenbach_1979.jpg | Roger Wollstadt | CC BY-SA 2.0 | colours only, the coaches shown are compartment coaches of another type: the ocean blue and ivory split (ivory from the belt to the eaves, blue below), the grey roof |
| `photo-bpmz-basel-end.jpg` | 2013-09-15 13-00-14 BW Basel angehobener Wagenkasten Bpmz für Drehgestelltausch.jpg | https://commons.wikimedia.org/wiki/File:2013-09-15_13-00-14_BW_Basel_angehobener_Wagenkasten_Bpmz_f%C3%BCr_Drehgestelltausch.jpg | Manuel Schneider | CC BY-SA 3.0 | Bpmz in the Intercity livery from the front (camera solved over the buffers, the body's width and the crown): the dark grey end wall between white corners, the rubber tubes and roller, end doors, bridge plate, lamps, buffer plates, hoses; beside it 61 80 20-91 556-6 with the wide grille under a middle window |
| `photo-bpmz-basel-bogie.jpg` | 2013-09-15 13-05-37 BW Basel Bpmz Drehgestellwechsel.jpg | https://commons.wikimedia.org/wiki/File:2013-09-15_13-05-37_BW_Basel_Bpmz_Drehgestellwechsel.jpg | Manuel Schneider | CC BY-SA 3.0 | the MD 36 bogie: I-beam frame, two coils and an upright damper at each axle box, leaf blades to the end posts, their drums |
| `photo-bpmz-1987-side.jpg` | 1987 12 20 Neg 09A OG Badstr.jpg | https://commons.wikimedia.org/wiki/File:1987_12_20_Neg_09A_OG_Badstr.jpg | Peter Nath | CC BY 4.0 | Bpmz 291 as built, square to the side: heights, window pitch and width, the wide grille, a drop light in few windows |
| `photo-bpmz-amsterdam-zuid.jpg` | Amsterdam Zuid station Duitse IC II.JPG | https://commons.wikimedia.org/wiki/File:Amsterdam_Zuid_station_Duitse_IC_II.JPG | Smiley.toerist | CC BY-SA 4.0 | Bpmz: the reader's right end with the small framed grille under the class sign, the roof's ribs |

Numbers: `tee` Avmz 56 80 19-94 011-9 and `intercity` Avmz 61 80 19-91 508-0 and Bpmz 61 80 20-91 516-0 are photographed.
The Bpmz's 61 80 22-91 101-9 (`tee`, `oceanBlue`) is illustrative with a valid check digit, and so is the ocean blue
Avmz's (it borrows the Intercity number). No photograph of a Bpmz in TEE colours was found.

## Published figures

- de.wikipedia, "Avmz 111" and "TEE/IC-Wagen (DB)": 26.4 m over the buffers, 2.825 m wide, nine compartments 2.322 m wide with
  1.4 m windows, 0.8 m vestibule windows, Minden-Deutz MD 36 bogies, 200 km/h, the liveries (TEE purple red RAL 3004 and
  beige RAL 1001, the roof white aluminium; Intercity light grey RAL 7035 with traffic red RAL 3020 since 2001), the folding
  and swing-plug doors, the rubber-roll gangways.
- en.wikipedia, [Intercity (Deutsche Bahn)](https://en.wikipedia.org/wiki/Intercity_(Deutsche_Bahn)): top speed and first year
  (`generator/openttdTable.ts`).
