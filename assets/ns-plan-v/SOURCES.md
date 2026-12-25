# NS Plan V source references

**Covers** - provenance of the NS Plan V model (`proc-vehicle-ns-plan-v`): photographs and the published figures.
**Code** - `generator/nlPlanV.ts`, `generator/nlPlanVFace.ts`, `generator/nlPlanVCar.ts`, `generator/nlUnits.ts`
**See also** - [the reference](../../docs/models/netherlands-trains.md)

## Photographs

Downloaded from Wikimedia Commons (at most 1280 px on the long side). `yellowGrey` is museum unit 876
(V9, ABk + BDk), `yellowBlue` unit 454 (V4, ABk + Bk) in its last years; other units serve only for what
they share. The cameras of all eight were solved together, so every one is a source of measurements.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-treinstel-type-mat-64-station-haarlem.jpg` | Treinstel type Mat'64 station Haarlem.jpg | https://commons.wikimedia.org/wiki/File:Treinstel_type_Mat%2764_station_Haarlem.jpg | Koplopermau | CC BY-SA 4.0 | unit 876 (`yellowGrey`), front and left side: the panes, quarter window, band, red coupler, first class dashes, the ABk's windows and frosted one, darker blue stripes, emblems, dark window lights |
| `photo-plan-v-454-te-deventer.jpg` | Plan V 454 te Deventer.JPG | https://commons.wikimedia.org/wiki/File:Plan_V_454_te_Deventer.JPG | Martijnvanvulpen | CC BY-SA 3.0 | unit 454 (`yellowBlue`), front and left side: the Bk's layout, bright window lights, light blue stripes, painted quarter window, jumper box, coils and boxes under the floor, the pantograph |
| `photo-planv-uitgeest.jpg` | PlanV-Uitgeest.JPG | https://commons.wikimedia.org/wiki/File:PlanV-Uitgeest.JPG | Combino at Dutch Wikipedia | CC BY-SA 3.0 | the Bk's right side: its layout, the stripes' place there, louvres, door steps, underfloor boxes, the hood's profile |
| `photo-441-in-vlissingen.jpg` | 441 in Vlissingen.jpg | https://commons.wikimedia.org/wiki/File:441_in_Vlissingen.jpg | Koffiekopje | CC BY-SA 3.0 | unit 441 head-on: widths and heights of the band, lamps, grille, bay, apron, housing, panes and wipers, the coupler |
| `photo-mat-64-plan-v-844-1.jpg` | Mat '64 Plan V 844 (1).jpg | https://commons.wikimedia.org/wiki/File:Mat_%2764_Plan_V_844_(1).jpg | Itsramon | CC BY 3.0 | unit 844 (Connexxion sticker, not modelled) close up: the quarter window, crew door, rails, ladder, lifting studs, the dome |
| `photo-dutch-railways-emu-mat64-plan-v-utrecht-centraal.jpg` | Dutch Railways EMU Mat64 - Plan V - Utrecht Centraal.jpg | https://commons.wikimedia.org/wiki/File:Dutch_Railways_EMU_Mat64_-_Plan_V_-_Utrecht_Centraal.jpg | G. Wirken | CC BY-SA 2.5 | the front from the left: the panes' facets, the jumper box, the apron |
| `photo-spoorwegmuseum-treinstel-ns-876.jpg` | Spoorwegmuseum treinstel NS 876.jpg | https://commons.wikimedia.org/wiki/File:Spoorwegmuseum_treinstel_NS_876.jpg | Eriksw | CC BY-SA 4.0 | unit 876's BDk, right side: the luggage door, five windows and a narrow one, the emblem, stripes, bogie and steps |
| `photo-mat-64-rotterdam-centraal-26-maart-2017.jpg` | Mat ’64 - Rotterdam Centraal - 26 Maart 2017.jpg | https://commons.wikimedia.org/wiki/File:Mat_%E2%80%9964_-_Rotterdam_Centraal_-_26_Maart_2017.jpg | Metrophil | CC BY 3.0 | the ABk's right side: its windows and stripes, the dashes to the first door, emblems, louvres, the raised pantograph and its gear |

## Published figures

- **Figures** - Wikipedia, [Mat '64](https://nl.wikipedia.org/wiki/Mat_%2764): 52.1 m over the couplers for the two cars (26.05 m a car), floor 1.23 m, 2'Bo'+Bo'2', doors 1300 mm, Scharfenberg couplers, 140 km/h; the 1968 house style "geel met grijs en schuine blauwe reclamebanen", the corner windows painted yellow in the last years; power and first year as the design states them (`generator/nlPlanV.ts`, `generator/openttdTable.ts`).
- **Estimated** - measured on the photographs with the length fixed by the 26.05 m car, not published: the width (2.9 m, taken as given), crown 4.04 m, gutter 3.44 m, yellow's foot 1.0 m, windows 2.075 - 3.02 m, the nose, the bogie centres (4.2 and 23.3 m behind the tip) and their 2.75 m wheelbase. The left side of the BDk and the right side of 454's ABk are not photographed: they follow the other units' cars. The rear of the underfloor and the inner end walls are plain.
