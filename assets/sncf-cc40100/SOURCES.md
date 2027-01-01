# SNCF CC 40100 source references

**Covers** - provenance of the SNCF CC 40100 model (`proc-vehicle-sncf-cc40100`): seven photographs of the class and the published figures.
**Code** - `generator/frCc40100.ts`, `generator/frCc40100Front.ts`, `generator/frCc40100Body.ts`, `generator/frCc40100Gear.ts`, `generator/frLocos.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The unit
modelled is 40110: both its sides, its nose, roof and bogie are photographed. 40101 and 40109 fill in and confirm.
One camera was fitted to each of the first five and the bogie's, on points they share (residuals mostly under 10 px).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-locomotive-cc-40110.jpg` | Locomotive CC-40110.jpg | https://commons.wikimedia.org/wiki/File:Locomotive_CC-40110.jpg | Didier Duforest | CC BY-SA 3.0 | 40110, right side, end A near: a 1-D projective fit over the six axles and the buffers (about 100 px/m at end A, 50 px/m at end B) for the bogie centres, the doors and the grille's ends; end B's short side; the bands' heights; the roof hood, the rheostat and the pantographs |
| `photo-locomotive-cc-40110-b.jpg` | Locomotive CC-40110-b.jpg | https://commons.wikimedia.org/wiki/File:Locomotive_CC-40110-b.jpg | Didier Duforest | CC BY-SA 4.0 | 40110, left side, end A: the nose, lamps, emblem and plate, the windscreens and visor, the roof lamp, the folded pantographs; end A's layout on the other side |
| `photo-sncf-cc-40101.jpg` | SNCF CC-40101.JPG | https://commons.wikimedia.org/wiki/File:SNCF_CC-40101.JPG | Alf van Beem | CC0 | 40101, front three-quarter (about 225 px/m at the face, from the buffers' 1.75 m centres): the face's heights (lamps 1.78 m, field top 2.4 m, windscreens), the red field and the wings, the headstock's red panel, the step plates |
| `photo-cite-du-train-mulhouse-2014-165-15951224900.jpg` | Cite du Train Mulhouse 2014 165 (15951224900).jpg | https://commons.wikimedia.org/wiki/File:Cite_du_Train_Mulhouse_2014_165_(15951224900).jpg | Klaus Nahr from Germany | CC BY-SA 2.0 | 40101, end A side-on (271 px/m from the 0.6 m door): the nose profile, the windscreen's lean, the door and its window, the red "D" and the stainless panel's end, the side number |
| `photo-40109-a-garges-sarcelles.jpg` | 40109 a Garges-Sarcelles.jpg | https://commons.wikimedia.org/wiki/File:40109_%C3%A0_Garges-Sarcelles.jpg | KARELEM | CC BY-SA 4.0 | 40109 in service (about 200 px/m at the face): the face head-on three-quarter, the lamps' positions, the grille's thirteen panels, the rear end's outer pantograph raised |
| `photo-etoile-du-nord.jpg` | Etoile du Nord.jpg | https://commons.wikimedia.org/wiki/File:%C3%89toile_du_Nord.jpg | Jean-Pierre Vergez-Larrouy | CC BY-SA 3.0 | the livery in service at the head of the Etoile du Nord (the era) |
| `photo-cc40110-bogie.jpg` | CC40110 Bogie.jpg | https://commons.wikimedia.org/wiki/File:CC40110_Bogie.jpg | Claude villetaneuse | CC BY-SA 3.0 | 40110, the left side's bogie (about 300 px/m), through a camera fitted to the same body: the axles' spacing, the coils, axle boxes, frame, battery box, bracket, steps and the equipment box's end |

## Published figures

- **Figures** - Wikipedia, [SNCF CC 40100](https://en.wikipedia.org/wiki/SNCF_CC_40100) and [CC 40100](https://fr.wikipedia.org/wiki/CC_40100) (fr): 22.03 m over the buffers, 107 t, 4,480 kW, 160 km/h in service, 1.10 m wheels, built 1964 - 1970 (`generator/frCc40100.ts`, `generator/openttdTable.ts`, [france-trains.md](../../docs/models/france-trains.md)). The bogie centres (14.16 m) and wheelbase (1.60 + 1.75 m) are measured on 40110.
