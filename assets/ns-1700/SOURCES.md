# NS 1600 / 1700 source references

**Covers** - provenance of the NS 1600 / 1700 model (`proc-vehicle-ns-1700`): photographs of the class in both modelled liveries and the published figures.
**Code** - `generator/nl1700.ts`, `ns1700Front.ts`, `ns1700Body.ts`, `ns1700Under.ts`, `ns1700Roof.ts` (the model), `generator/nlLocos.ts` (its registry row)
**See also** - [the reference](../../docs/models/netherlands-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (the class's German, Dutch and English
Wikipedia articles). The 1600 (1981) and the 1700 (1991) share the body; the photographs of
either class inform the shared shape.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-db-cargo-1616-with-the-nedmag-train-to-hermalle-sous-huy-327.jpg` | DB Cargo 1616 with the Nedmag train to Hermalle-sous-Huy (32722355786).jpg | https://commons.wikimedia.org/wiki/File:DB_Cargo_1616_with_the_Nedmag_train_to_Hermalle-sous-Huy_(32722355786).jpg | Nicky Boogaard from Hardinxveld-Giessendam, Netherlands | CC BY 2.0 | 1616, a true side-on view, 69 px/m (rail at y 578), the main measure of the left side: the nose's and the cab's profile, the lip, the sill's knee, doors, rails and steps, the grille, the bogies and what hangs between them, the roof and both pantographs; the `railion` paint, emblem, arms and numbers |
| `photo-ns-1752-27-12-22.jpg` | NS 1752 27-12-22.jpg | https://commons.wikimedia.org/wiki/File:NS_1752_27-12-22.jpg | Finn van Espen | CC BY-SA 4.0 | 1752, its right side from the front, 111 px/m at the front: the heights of the nose, lamps, plate and windscreens, the resistor hood's louvred right flank, the roof's two levels |
| `photo-ns-1723-1700-class.jpg` | NS 1723 (1700 Class).jpg | https://commons.wikimedia.org/wiki/File:NS_1723_(1700_Class).jpg | unknown | CC BY-SA 3.0 | 1723, the front close up from the left: the lip and the roof over the cab, the air conditioner's sides, the wipers' notches; an engine without the fan housing |
| `photo-spoorwegmuseum-loc-1768.jpg` | Spoorwegmuseum loc 1768.jpg | https://commons.wikimedia.org/wiki/File:Spoorwegmuseum_loc_1768.jpg | Eriksw | CC BY-SA 4.0 | 1768 (the modelled number), front and left side: the `yellowGrey` paint, the cab's dark field, the lamps and their clips, plate, board holders, footplate, air conditioner and fan housing, logos, numbers, the place of the arms (their text is not legible and left out) |
| `photo-bad-bentheim-nsi-1744-ic-144-amsterdam-centraal-.jpg` | Bad Bentheim NSI 1744 IC 144 Amsterdam Centraal (52912417034).jpg | https://commons.wikimedia.org/wiki/File:Bad_Bentheim_NSI_1744_IC_144_Amsterdam_Centraal_(52912417034).jpg | Rob Dammers | CC BY 2.0 | 1744, front three-quarter: both cabs' roof boxes, the raised pantograph's knee toward the middle, the hood's flank, logos at both ends |
| `photo-railion-1612-1600-class.jpg` | Railion 1612 (1600 Class).jpg | https://commons.wikimedia.org/wiki/File:Railion_1612_(1600_Class).jpg | unknown | CC BY-SA 3.0 | 1612, near side-on with its right side and bogies in the sun: the brackets, rubber stacks, springs, boxes and hoses; the line on insulators along the roof's right edge and the coils beside the hood. Yellow in the Railion years (the red came with DB Cargo in 2012) |
| `photo-ns-1746-und-db-1604-img-1580.jpg` | NS 1746 und DB 1604 IMG 1580.jpg | https://commons.wikimedia.org/wiki/File:NS_1746_und_DB_1604_IMG_1580.jpg | Roehrensee | CC BY-SA 4.0 | 1746 and DB 1604 head-on, side by side: the lamps, plates, panes, pillar box, wipers, handrail, footplate, buffers, hoses, cables and guard plates; 1604 gives the red engine's front |
| `photo-ns-1770-teuge-holthoevensestraat.jpg` | NS 1770 - Teuge, Holthoevensestraat.jpg | https://commons.wikimedia.org/wiki/File:NS_1770_-_Teuge,_Holthoevensestraat.jpg | Jan Derk Remmers | CC BY-SA 4.0 | 1770, its right side with cab 2 leading: the logo's strokes, the folded pantograph on its insulators, the coils, the fan housing's shape at cab 2, the bogies |

The cameras of the nine views (1746 and 1604 share a photograph) were solved together on points both sides of
the engine have in common, with 2 - 3 px left over, scaled by the length over the buffers, the buffers' 1.75 m and the
bogie centres. No free photograph shows the roof from above or a bogie close up; the far side of the roof boxes and
what lies between the coils and the hood are drawn from the oblique views.

## Published figures

- **German Wikipedia**, [NS-Baureihe 1700](https://de.wikipedia.org/wiki/NS-Baureihe_1700) and [NS-Baureihe 1600](https://de.wikipedia.org/wiki/NS-Baureihe_1600): 17,640 mm over the buffers (both classes), 3,047 mm wide, bogie centres 9,694 mm, wheelbase 2,800 mm, wheels 1,250 mm, B'B' with two monomotor bogies, 4,540 kW, 83 t (1600) / 86 t (1700), 180 km/h by design (in service 160 km/h, 140 for the 1600s in freight); the nine DB Cargo Nederland 1600s repainted traffic red with the DB emblem from 2012.
- **English Wikipedia**, [NS Class 1700](https://en.wikipedia.org/wiki/NS_Class_1700): power, top speed and first year as the design states them (`generator/nlLocos.ts`, `generator/openttdTable.ts`, [netherlands-trains.md](../../docs/models/netherlands-trains.md)).
- The model's body is 2.94 m wide, 0.1 m under the published width, so the handrails stay inside the 3.1 m loading gauge.
