# SNCF CC 7100 source references

**Covers** - provenance of the SNCF CC 7100 model (`proc-vehicle-sncf-cc7100`): photographs of CC 7102, 7107, 7118 and 7121 and the published figures.
**Code** - `generator/frCc7100.ts`, `generator/frCc7100Body.ts`, `generator/frCc7100Gear.ts`
**See also** - [the reference](../../docs/models/france-trains.md), the Dutch sister [NS 1300](../ns-1300/SOURCES.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The running number photographed is in the `use` column.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-sncf-cc-7102-pk42-le-mee-sur-seine.jpg` | SNCF CC 7102 Pk42 Le Mee sur Seine.jpg | https://commons.wikimedia.org/wiki/File:SNCF_CC_7102_Pk42_Le_Mee_sur_Seine.jpg | Romain Martin | CC BY 2.5 | CC 7102 in service (2006, the later two-tone): the cab-end three-quarter view, the roof equipment, the lamps and the band over them |
| `photo-cdt-cc-7107.jpg` | CdT - CC 7107.jpg | https://commons.wikimedia.org/wiki/File:CdT_-_CC_7107.jpg | A1AA1A | CC BY-SA 4.0 | CC 7107 at the Cite du Train, Mulhouse: the `blue` livery, the face's band with its blue inserts, roundel and plate, the big lamps and marker pods, the handrail round the cab, the side lettering, the portholes, the hatch vent |
| `photo-cc-7121-miramas.jpg` | CC 7121 Miramas.jpg | https://commons.wikimedia.org/wiki/File:CC_7121_Miramas.jpg | Lucsaretto | CC BY-SA 3.0 | CC 7121, near side-on: the side layout (projective fit over the end faces, doors and portholes, 98 px/m at the near cab), the heights of the band, ledge, cab window and cheeks, the face's lean, the roof hatch and box, "S N C F" and the number |
| `photo-sncf-cc-7107.jpg` | SNCF CC 7107.jpg | https://commons.wikimedia.org/wiki/File:SNCF_CC_7107.jpg | Jean-Pierre Vergez-Larrouy | CC BY-SA 3.0 | CC 7107 head-on in daylight: the `blue` livery's colour, the face |
| `photo-cc-7107.jpg` | CC 7107.JPG | https://commons.wikimedia.org/wiki/File:CC_7107.JPG | bukk | CC BY-SA 3.0 | CC 7107 head-on: the face measured across its width (2.97 m, 174 px/m): windscreens, handrail, roundel, band, lamps, ledge, horns |
| `photo-la-cc-7102-de-chambery.jpg` | La CC 7102 de Chambéry.jpg | https://commons.wikimedia.org/wiki/File:La_CC_7102_de_Chamb%C3%A9ry.jpg | Dragonfruit2 | CC BY-SA 4.0 | CC 7102 restored at Chambery: the `green` livery and its number, the nose's profile, the cheeks over the buffers, the marker pods |
| `photo-evitement-de-pontamafrey-cc-7118.jpg` | Évitement de Pontamafrey - CC 7118.jpg | https://commons.wikimedia.org/wiki/File:%C3%89vitement_de_Pontamafrey_-_CC_7118.jpg | Bernard Pépellin | CC BY-SA 3.0 | CC 7118 in service: the rear pantograph raised, the roof from the side |

## Published figures

- **Figures** - Wikipedia, [SNCF Class CC 7100](https://en.wikipedia.org/wiki/SNCF_Class_CC_7100): 18.922 m over the buffers, 2.968 m wide, 107 t, 3,490 kW, 150 km/h as delivered (140 km/h later), CC 7101 - 7158 built 1952 - 1955 (`generator/frCc7100.ts`, `generator/frLocos.ts`, `generator/openttdTable.ts`).
- The bogies are the NS 1300's, the same Alsthom design, with 1,250 mm wheels; their axles are measured on CC 7121 and CC 7102: 7.06, 4.81 and 2.25 m from the middle.
- Every other measurement comes from one camera solution over six of the photographs (corners of windows, doors, portholes, band, lamps and buffers; 1.5 - 2 px rms), scaled by the published length and width.
