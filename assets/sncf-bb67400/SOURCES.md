# SNCF BB 67400 source references

**Covers** - provenance of the SNCF BB 67400 model (`proc-vehicle-sncf-bb67400`): five photographs and the published figures.
**Code** - `generator/frBb67400.ts`, `generator/frBb67400Body.ts`, `generator/frBb67400Gear.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). Running numbers photographed:
67611, 67587, 67579 (Fret, painted 467579), 67628, 67517. The model's `blueWhite` is 67587 as
photographed in 2014, `fret` is 467579 as photographed in 2011.

One camera was fitted to each photograph, all five to one set of body points (1.6 - 3.6 px left over at
1280 px), so every outline, pane, grille and bogie part was read as metres from two or more of them. The
radiator is at cab 2 (+x) on both sides. Not photographed, so drawn from the sister machines or by half-turn
symmetry: 67587's radiator end (from 67611 and 67517), its left side's number and logo, 467579's right side
and its other end.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-bb-67611-et-sa-livr-e-capitole-daours-80.jpg` | BB 67611 et sa livrée Capitole à Daours (80).jpg | https://commons.wikimedia.org/wiki/File:BB_67611_et_sa_livr%C3%A9e_Capitole_%C3%A0_Daours_(80).jpg | BB 22385 | CC BY-SA 4.0 | the radiator end: the grille with its cut front corner, the one band with its pointed end, the fan housing, the dome and the roof's edge over the panes |
| `photo-bb-67587-a-amiens-7-mars-2014.jpg` | BB 67587 à Amiens - 7 mars 2014.jpg | https://commons.wikimedia.org/wiki/File:BB_67587_%C3%A0_Amiens_-_7_mars_2014.jpg | BB 22385 | CC BY-SA 4.0 | `blueWhite`: paint, arrow, both bands, number and logo; the cab at -x, the skirt cut up over the bogies, ladder, axle boxes and rubber blocks |
| `photo-bb-67579-a-amiens-3-septembre-2011.jpg` | BB 67579 à Amiens - 3 septembre 2011.jpg | https://commons.wikimedia.org/wiki/File:BB_67579_%C3%A0_Amiens_-_3_septembre_2011.jpg | BB 22385 | CC BY-SA 4.0 | `fret`: paint fields, FRET lettering, the grille and its corner, snow plough, blade aerial, round roof caps, the left side's fittings |
| `photo-bb-67628.jpg` | BB 67628.JPG | https://commons.wikimedia.org/wiki/File:BB_67628.JPG | Florian Pépellin | Public domain | the face head-on: panes and pillar, the lamp box let into the dome, lamps, cast plate, buffers, hoses, drawgear |
| `photo-04-06-91-lauterbourg-bb-67517.jpg` | 04.06.91 Lauterbourg BB 67517.jpg | https://commons.wikimedia.org/wiki/File:04.06.91_Lauterbourg_BB_67517.jpg | Phil Richards | CC BY-SA 2.0 | the left side and radiator end of the blue scheme (the single band, the arrow), the roof's fan housing |

## Published figures

- **Figures** - French Wikipedia, [BB 67400](https://fr.wikipedia.org/wiki/BB_67400) (infobox after *Voies Ferrées* and *Rail Passion*): 17.090 m long, 2.940 m wide, 4.140 m high, bogie centres 9.800 m, Y 217 bogies of 2.500 m wheelbase, 1,260 mm wheels, 83.3 t, 1,765 kW, 140 km/h, built 1969 - 1975 (`generator/frBb67400.ts`, `generator/openttdTable.ts`, [france-trains.md](../../docs/models/france-trains.md)).
- **Measured** - the cameras put the bogie centres at 9.9 m and the lower walls 2.91 m apart (the grab rails stand outside them); the model follows the photographs there.
