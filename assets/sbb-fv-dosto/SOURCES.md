# SBB FV-Dosto source references

**Covers** - provenance of the SBB FV-Dosto model (`proc-vehicle-sbb-fv-dosto`): its photographs and the published figures.
**Code** - `generator/sbbFvDosto.ts`, `generator/sbbFvDostoNose.ts`, `generator/sbbFvDostoCar.ts`
**See also** - [the reference](../../docs/models/switzerland-trains.md)

## Photographs

Downloaded from Wikimedia Commons, 1280 px wide or as published. Three were measured together: one
camera fitted to each (least squares over the body's edges, wheels, windows and doors), the model
then drawn through the same cameras; the white's point on the cab agrees within 3 cm over the three.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-sbb-rabde-502-009.jpg` | SBB RABDe 502 009.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABDe_502_009.jpg | Heitersberg | CC BY-SA 4.0 | the front from the right: the silver rim, the lamp units' clear wedges, the dome's lamp window and antenna; a check of the face |
| `photo-sbb-rabe-502-203-ossingen.jpg` | SBB RABe 502 203 Ossingen.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABe_502_203_Ossingen.jpg | Kabelleger / David Gubler | CC BY-SA 4.0 | measured (camera solved, 2.6 px rms): the nose, the left side of the end car and of the intermediate car, the bogie with its yaw damper; the red strip down the chin of this unit is not drawn |
| `photo-sbb-rabe-502-405.jpg` | SBB RABe 502 405.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABe_502_405.jpg | Heitersberg | CC BY-SA 4.0 | measured (camera solved, 3.9 px rms): the drawn unit - the nose, its paint and arms, the end car's left side, the numbers, the bogie, the pantograph's insulator |
| `photo-sbb-rabe-502-at-94-85-1-502-201-0-velim.jpg` | SBB RABe 502 At 94 85 1 502 201-0 Velim.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABe_502_At_94_85_1_502_201-0_Velim.jpg | Plutowiki | CC0 | a near side view of the cab end: the black sweep's two edges, the red over the roof's edge, the pantograph's place |
| `photo-rabe-502-208-serviceanlage-herdern.jpg` | RABe 502 208 Serviceanlage Herdern.jpg | https://commons.wikimedia.org/wiki/File:RABe_502_208_Serviceanlage_Herdern.jpg | Sinsa92 | CC BY-SA 4.0 | a close-up of the cab side window: a flat sill, the raked pillar and front edge |
| `photo-sbb-rabe-502-400-velim.jpg` | SBB RABe 502 400 Velim.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABe_502_400_Velim.jpg | Plutowiki | CC0 | measured (camera solved, 1.3 px rms; unit 502 403): the side view - the nose's rake, the right sides of the end car and the intermediate car, doors, windows, lockers, bogies; its yellow first class strips are not drawn |
| `photo-20240701-sbb-502214-tecknau.jpg` | 20240701 SBB 502214 Tecknau.jpg | https://commons.wikimedia.org/wiki/File:20240701_SBB_502214_Tecknau.jpg | Alex Noble | CC0 | an eight-car train from the right: the windows and doors car by car, the roof |
| `photo-sbb-rabde-502-0.jpg` | SBB RABDe 502.0.jpg | https://commons.wikimedia.org/wiki/File:SBB_RABDe_502.0.jpg | Joachim Lutz | CC BY-SA 4.0 | the left side of a train from ahead: the white louvred door, the display, the red's slanted end over the roof |

The running number on the sides, 502 405, is the unit in `photo-sbb-rabe-502-405.jpg`.

## Published figures

- **Figures** - Wikipedia, [SBB RABe 502](https://de.wikipedia.org/wiki/SBB_RABe_502): length, power, top speed and first year as the design states them (`generator/sbbFvDosto.ts`, `generator/openttdTable.ts`, [switzerland-trains.md](../../docs/models/switzerland-trains.md)).
- **Dimensions** - EPFL, [Fiche 0322](https://documents.epfl.ch/groups/t/tr/traction/www/documents/Fich0322.pdf): the dimensioned type sketch
  (2.80 m wide, 4.59 m high, 920 mm wheels, 2.5 m wheelbase, 17.0 m between the end car's bogies). Measured on it, not stored.
