# NS 1100 source references

**Covers** - provenance of the NS 1100 model (`proc-vehicle-ns-1100`): seven photographs and the published figures.
**Code** - `generator/nl1100.ts`, `generator/ns1100Body.ts`, `generator/ns1100Under.ts`
**See also** - [the reference](../../docs/models/netherlands-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The `blue` livery is matched to the
turquoise of 1950 (1110 for the shape only; the museum's 1125, restored without the nose and lettered 1122); the
`yellowGrey` livery to the 1980s locos with the collision nose (1153, the running number drawn; 1120, 1142, 1147).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ns-locomotive-1147-at-eindhoven-in-1985-hauling-.jpg` | NS locomotive 1147 at Eindhoven in 1985, hauling an InterCity train.jpg | https://commons.wikimedia.org/wiki/File:NS_locomotive_1147_at_Eindhoven_in_1985,_hauling_an_InterCity_train.jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 1147, yellow-grey: the nose's lamps and number, the diamond pantographs over the cabs |
| `photo-spoorwegmuseum-loc-ns-1125-2.jpg` | Spoorwegmuseum loc NS 1125 (2).jpg | https://commons.wikimedia.org/wiki/File:Spoorwegmuseum_loc_NS_1125_(2).jpg | Eriksw | CC BY-SA 4.0 | 1125, the flat front three-quarter: windscreens, roof-corner lamps, the lining round the headlights, the shield, the cab door, the portholes |
| `photo-ns-1122-at-150-jaar-spoorwegen-in-nederland-utrecht-2.jpg` | NS 1122 - at 150 jaar spoorwegen in Nederland - Utrecht (2).jpg | https://commons.wikimedia.org/wiki/File:NS_1122_-_at_150_jaar_spoorwegen_in_Nederland_-_Utrecht_(2).jpg | Janderk1968 | CC BY-SA 4.0 | 1125 as "1122" in turquoise (1989): the colours, the front's heights (windscreens 2.72 - 3.44 m, headlights 1.89 m, handrail 2.58 m), the red headstock carrying the buffers below the body |
| `photo-28-07-85-tilburg-1120-13177069844.jpg` | 28.07.85 Tilburg 1120 (13177069844).jpg | https://commons.wikimedia.org/wiki/File:28.07.85_Tilburg_1120_(13177069844).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 1120, almost head-on: the collision nose's width and heights (top 2.4 - 2.65 m), its three lamps and number, measured at 123 px/m |
| `photo-ns-1153-zwolle-13-8-1991.jpg` | NS 1153 Zwolle 13-8-1991.jpg | https://commons.wikimedia.org/wiki/File:NS_1153_Zwolle_13-8-1991.jpg | Frans van Rooden | CC BY-SA 4.0 | 1153 (the drawn number), yellow-grey three-quarter: the nose's side and sloping top, the cab door right behind the corner, the band with the NS logos, the white number |
| `photo-ns-1110.jpg` | NS 1110.jpg | https://commons.wikimedia.org/wiki/File:NS_1110.jpg | Schaik | CC0 | 1110 in black and white, a darker paint than the turquoise: the lining, the portholes, the roof louvres, the bogies close together |
| `photo-ns-1142-utrecht.jpg` | NS 1142 Utrecht.jpg | https://commons.wikimedia.org/wiki/File:NS_1142_Utrecht.jpg | Frans van Rooden | CC BY-SA 4.0 | 1142, nearly side-on: door, band (2.8 - 3.47 m), logos and portholes along the side (order and proportions of the NS mark; the porthole pitch, 1.375 m, is from the joint fit) |

1110, 1120, 1122, 1147 and 1153 were fitted together, one camera each, to within 3 - 7 px: headlamps 0.82 m
(flat front) and 0.68 m (nose) out from the middle, the nose's crease at 2.18 m and its foot at 1.34 m, 0.10 m
further back, the portholes 1.375 m apart, the roundel at the middle of the side.

## Published figures

- **Figures** - Dutch Wikipedia, [NS 1100 (elektrische locomotief)](https://nl.wikipedia.org/wiki/NS_1100_(elektrische_locomotief)):
  12,984 mm over the buffers (14,184 mm with the collision nose of 1978 - 1981), 2,988 mm wide, bogie pivots
  6,000 mm apart, 2,950 mm wheelbase, 1,250 mm wheels, the roof under the pantograph 3,750 mm, 83 t with the
  nose, 2,030 kW; English Wikipedia, [NS Class 1100](https://en.wikipedia.org/wiki/NS_Class_1100): 83 t,
  2,030 kW, 135 km/h; the buffers mounted on the bogies (`generator/nl1100.ts`, `generator/nlLocos.ts`).
