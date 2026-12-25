# NS 2200 source references

**Covers** - provenance of the NS 2200 model (`proc-vehicle-ns-2200`): the photographs and the published figures.
**Code** - `generator/nl2200.ts`, `generator/ns2200Body.ts`, `generator/ns2200Under.ts`, `generator/nlLocos.ts`
**See also** - [the reference](../../docs/models/netherlands-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-hua-166560-afbeelding-van-de-diesel-electrische-locomotief-n.jpg` | HUA-166560-Afbeelding van de diesel electrische locomotief nr 2208 serie 2200 2300 bij de dieselloods te Utrecht.jpg | https://commons.wikimedia.org/wiki/File:HUA-166560-Afbeelding_van_de_diesel_electrische_locomotief_nr_2208_serie_2200_2300_bij_de_dieselloods_te_Utrecht.jpg | Nederlandse Spoorwegen, fotograaf | CC0 | 2208 as delivered, 1955: the side layout measured by a projective fit along the side (cab length 2.55 m, the cab door and windows, the hood's height, the louvre rows, the skirts, the bogie positions), the vee line on the cab end |
| `photo-ns-2225-iii.jpg` | NS 2225-III.JPG | https://commons.wikimedia.org/wiki/File:NS_2225-III.JPG | Spoorjan | CC BY-SA 3.0 | 2225, red brown: the hood front (width against the buffers, the three lamps, the emblem and number plate, the two cream vees, the headlights, the red beam), the silencer casing, the railings |
| `photo-ns-2299.jpg` | NS 2299.JPG | https://commons.wikimedia.org/wiki/File:NS_2299.JPG | Steven Lek | Public domain | 2299, red brown, the cab end head-on: its width, the roof's curve, the windows, marker lamps, emblem, vee line, headlights, the red apron; the narrower hood behind it |
| `photo-shd-2205-amersfoort-15585871532.jpg` | SHD 2205, Amersfoort (15585871532).jpg | https://commons.wikimedia.org/wiki/File:SHD_2205,_Amersfoort_(15585871532).jpg | Roel Hemkes from Amersfoort, Netherlands | CC BY 2.0 | 2205, yellow and grey, hood end three-quarter: the yellow hood front and sill, the grey hood, the NS logo, the louvre rows, the cab's rear-wall door and step box, the yellow railings, the beacon |
| `photo-wijlre-ex-ns-2205-shd-met-passagierstrein-naar-schin-op-geul.jpg` | Wijlre ex-NS 2205 (SHD) met passagierstrein naar Schin op Geul (27918075660).jpg | https://commons.wikimedia.org/wiki/File:Wijlre_ex-NS_2205_(SHD)_met_passagierstrein_naar_Schin_op_Geul_(27918075660).jpg | Rob Dammers | CC BY 2.0 | 2205, yellow and grey, cab end three-quarter: the yellow cab, the dark grey apron, the numbers on the end and the cab side |
| `photo-vsm-dieselloc-ns-2207.jpg` | VSM dieselloc NS 2207.jpg | https://commons.wikimedia.org/wiki/File:VSM_dieselloc_NS_2207.jpg | Eriksw | CC BY-SA 4.0 | 2207, yellow and grey, cab end: the hood about 0.5 m lower than the cab, the cab's lamps and beacon |
| `photo-star-loc-ns-2278.jpg` | STAR loc NS 2278.jpg | https://commons.wikimedia.org/wiki/File:STAR_loc_NS_2278.jpg | Michel roelvink | CC BY 3.0 | 2278, yellow and grey, hood end: the hood narrower than the cab, the walkways, the end platform's railings |
| `photo-vsm-dieselloc-ns-2299.jpg` | VSM dieselloc NS 2299.jpg | https://commons.wikimedia.org/wiki/File:VSM_dieselloc_NS_2299.jpg | Eriksw | CC BY-SA 4.0 | 2299, red brown, the +z side whole: the bogies with their coil pairs, the locker and steps behind the cab, the cab rear wall window, the upper cream line, the silencer, the curved skirts |
| `photo-ns-2326-iii.jpg` | NS 2326-III.JPG | https://commons.wikimedia.org/wiki/File:NS_2326-III.JPG | Spoorjan | CC BY-SA 3.0 | 2326, red brown, the cab end and the driver door side: the smooth curved cream wings on the cab, the red apron below the lower seam, the oval number plate, the locker behind the cab |

## Published figures

- **Figures** - Wikipedia, [NS 2200](https://nl.wikipedia.org/wiki/NS_2200): 14.01 m long, 72 t, 662 kW (887 hp), 106 (later 100) km/h, 950 mm wheels, Bo'Bo', 1955 - 1958 (`generator/nl2200.ts`, `generator/nlLocos.ts`, `generator/openttdTable.ts`, [netherlands-trains.md](../../docs/models/netherlands-trains.md)). Heights and widths not published there are measured on the photographs with cameras solved together (cab 2.9 m wide and 3.93 m high, hood 1.77 m wide and 3.64 m high, walkway 1.36 m; the lists are in `generator/ns2200Body.ts` and `ns2200Under.ts`).
