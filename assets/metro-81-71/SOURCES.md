# Metro 81-71 source references

**Covers** - provenance, coordinate mapping, dimensions and reconstruction choices of `veh-metro-81-71`.
**Code** - `generator/metro.ts` (`metro8171`, `METRO_MAP`), `generator/metro8171Face.ts`, `generator/metro8171Car.ts`, `generator/metro8171Under.ts`, `generator/tramKit.ts`, `native/m_mmz_81-71l/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams and metro](../../docs/models/trams.md).

## Original evidence

From `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, unchanged:

| folder | vlakosimdb | title | author | model value |
|---|---|---|---|---|
| `native/m_mmz_81-71l/` | `db/train/metro/mmz/m_mmz_81-71l` | MMZ_81-71 pred. | Borek Hudak | `unit` headCar (default) |
| `native/m_mmz_81-71v/` | `db/train/metro/mmz/m_mmz_81-71v` | MMZ_81-71 stred | Borek Hudak | `unit` middleCar |

Each holds `vehicle.xml`, the simplemodel `index.xml`, the native BMPs (`x_inc`, `x_dec`, `y_dec`, `z_both`) and `image.bmp`. No `_4x` texture was used.

## Coordinates and mapping

`z_both` maps 200 x 60 px to x 0..20 m, y 0..6 m and paints both sides alike; `x_inc` / `x_dec` 30 x 60 px to z -1.5..1.5 m, y 0..6 m. `x_inc` (the cab) is the x = 0 end, the model's front.

X = (c - x) * 19.21 / 20, Y = y * 3.65 / 3.7, Z = -z * 2.7 / 3.0

c is the couplers' midpoint (10.0 m for the head car, 9.9 m for the middle car). The drawing's cars are 20 m over the couplers and 3.0 m wide; the published 81-71 (Metrovagonmash; cs.wikipedia "81-71") is 19.21 m over the couplers, 2.7 m wide and 3.65 m high, with 780 mm wheels, a 2.1 m bogie wheelbase and 12.6 m between the bogie pivots. Prague ran it on standard gauge (1.435 m); the bogie pivots are placed the published 12.6 m apart about the drawing's own bogie midpoint.

## Reconstruction

- Two sub-types, not mixed: `prague` is the 81-717.1 / 714.1, `budapest` the 81-717.2 / 714.2. Every photograph's camera was solved from known points of the car, and the model drawn at the same camera beside it.
- Body: straight sides of 2.7 m between two curved ends, the roof rounding to a 3.65 m crown from a gutter at 3.17 m; the cab front upright with rounded corners, sloping back over the mask into the roof.
- Drawing: the places of the four doors, the saloon windows and the end window are the BMP's, to the pixel. The cab door is the photographs': on the left side only (343), a drop window on the right (2504), 0.35 m further forward than drawn.
- Prague front: black mask with beaded fields, three panes, sign, two lamps a side in a recess, white M in a triangle, red number on the skirt, mirrors. Budapest front: brown mask, one lamp a side, cast winged M, grab wires, flat mirrors, cast numerals on the sides.
- Paint: `prague` a silver body, grey roof, red doors with a yellow band; `budapest` blue all over, dark mouldings and window frames. The Budapest colours are taken from two photographs that differ (a faded one, 343, and the depot's).
- Underframe and bogies: the deep box behind the front bogie, resistor bank, sheet-metal boxes and air tanks as photograph 343 shows them, its far side taken as the same; third-rail shoes on both bogies, each side (`photo-81-71-third-rail-shoe.jpg`). No pantograph.
- The middle car carries the head car's boxes in the same order, as photograph 3080 shows. Guessed: the roof's exact scoops and what stands between the two rows of underfloor boxes.

## Fleet numbers

Prague head car 2504, Budapest head car 343 and middle car 3080, each photographed. No photograph found shows a legible number of a Prague middle car, so it carries none.

## Measurement record

`native/m_mmz_81-71l/landmarks.json` holds 15 native boxes (z_both, x_inc) of the head car; `baseline.json` the first authored geometry's (before the published bogie pivot distance was adopted). See [COMPARISON.md](COMPARISON.md).

## Photographs

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-81-717-budapest-metro.jpg` | 81-717, Budapest metro.JPG | https://commons.wikimedia.org/wiki/File:81-717,_Budapest_metro.JPG | Christo | CC BY-SA 4.0 | Budapest fronts: brown mask, single lamps, winged M, mirrors, boxes, paint |
| `photo-metro-81-71-wagon-2504-at-open-days-of-depo-hostivar-in-depo.jpg` | Metro 81-71 (wagon 2504) at Open days of Depo Hostivař in Depo Hostivař in Strašnice, Prague.jpg | https://commons.wikimedia.org/wiki/File:Metro_81-71_(wagon_2504)_at_Open_days_of_Depo_Hostiva%C5%99_in_Depo_Hostiva%C5%99_in_Stra%C5%A1nice,_Prague.jpg | Jiří Sedláček | CC BY-SA 3.0 | Prague front and right side: mask, paired lamps, M emblem, number 2504, mirrors; camera solved |
| `photo-souprava-81-71-depo-kacerov-odstavena.jpg` | Souprava 81-71, depo Kačerov, odstavená.jpg | https://commons.wikimedia.org/wiki/File:Souprava_81-71,_depo_Ka%C4%8Derov,_odstaven%C3%A1.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | Prague inner end: windows, door, ribs, dome, coupler; camera solved |
| `photo-81-717-2-343-mytishchi.jpg` | 81-717-2-343-Mytishchi.jpg | https://commons.wikimedia.org/wiki/File:81-717-2-343-Mytishchi.jpg | Белов А.В. | CC BY-SA 4.0 | Budapest head car 343 from the left: cab door, doors, windows, ribs, skirt steps, bogies, underframe; camera solved |
| `photo-81-714-2-3080-mytishchi.jpg` | 81-714-2-3080-Mytishchi.jpg | https://commons.wikimedia.org/wiki/File:81-714-2-3080-Mytishchi.jpg | Белов А.В. | CC BY-SA 4.0 | Budapest middle car 3080: side and number |
