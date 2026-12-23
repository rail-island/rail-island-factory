# CD 470 source references

**Covers** - provenance, coordinate conversion, the two cars, dimensions and reconstruction choices.
**Code** - `generator/emu470.ts`, `generator/cd470Face.ts`, `generator/cd470Body.ts`, `generator/emuClassicKit.ts`, `generator/emuParts.ts` (`pantograph`), `generator/czElectricKit.ts` (`buffers`), `generator/csdCoachParts.ts`, `generator/emuComparison.ts`, `native/cd_470/landmarks.json`.
**See also** - [comparison (470 motor car)](COMPARISON.md), [photos](PHOTOS.md), [older Czech electric units](../../docs/models/czech-emus-classic.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/emu/cd 470/`, one folder each under `native/`:

| folder | vlakosimdb | author (index.xml) | model `unit` |
|---|---|---|---|
| `native/cd_470/` | cd 470/cd_470 (CD 470, 70 t, 1000 kW, 120 km/h), its `pant1` inline as `pant1_*` | Vojtech Vohlidka | motorCar (the default) |
| `native/cd_070/` | cd 470/cd_070 (CD 070, 55 t) | Vojtech Vohlidka | trailer |

Each holds `vehicle.xml` (the unchanged Windows-1250 metadata), `index.xml` (the unchanged simplemodel) and the original BMPs (0.1 m a pixel). `downx_inc.bmp` is the motor car's lower front under the condition `+d`; no 4x texture exists or was used.

## Coordinates and reconstruction

- Both cars have the cab (or the first end) at low source x; `x_inc` paints the cab front. Body metres `b = K_X * (24.3 - x)`.
- Length: the published 132 m of the five-car set over the buffers (cs.wikipedia) against the XML's five cars of 24.5 m (buffers at x 0 and 24.5, walls at 0.2 and 24.3): `K_X = 132 / 122.5 = 1.0776`, so every car is 26.4 m. Heights and widths are the XML's: 3.0 m wide, the motor car's roof at 4.1 m, the double-deck trailer's at 4.7 m (the repository's fixed-equipment limit).
- Motor car section (`alongx`): walls 0.5 .. 3.3 m and the 4.1 m crown are the XML's, the cant leaning in to a gutter at 3.78 m and the flat arch over it the photographs'; trailer: the upper wall leaning in from 3.8 m to the 4.7 m roof, 1.2 m wide at the top. Both floors drop to 0.3 m between the bogies (motor car 6.44 .. 18.2 m, trailer 5.6 .. 18.9 m), the strip below 0.9 m painted the BMPs' grey.
- The cab end is measured on photographs, not on `x_inc`: the cameras of the 1991, 2009 and 2010 views were solved together from 40 points of the face and 35 along the side (about 2 px rms), and the two views of the car's right side fitted to the result. The figures stand at the head of `cd470Face.ts`: a face folded at 1.83 m, a windscreen 1.94 m wide (the BMP 2.4 m), lamps at 1.15 m from the centre line (the BMP 1.2 m), the buffer plates, the plough.
- The sides follow the photographs where the BMP disagrees (head of `cd470Body.ts`): both sides show the first passenger door 0.85 m further back than `z_both`, the saloon windows evenly between the two doors, and different machine-room doors and lockers on the two sides.
- State: 470 001-9 as photographed in July 1991 - the CSD emblem, a white windscreen frame, a single door and no window ahead of it at the cab, white mirrors. Its own passenger doors are grey tones there; their red is from the colour photograph of 2010 and the BMP. The two lamps at a corner look alike when unlit; the lower is drawn with a red bulb behind clear glass (an assumption).
- The raised roof at the motor car's inner end, where the car meets the double-deck trailer: the trailer's roof profile to 4.7 m from source x 21.4 m as `z_both` draws it (the XML clips it from 22.6 m).
- Pantographs: single-arm, the `pant1` inline, two per motor car, placed where `z_both` draws them (centres 2.8 and 20.4 m; the XML inlines stand at their ends): the cab one folded, the inner one raised (the XML's sy 0.3 and 1.3), the knee toward the cab.
- Bogies at the XML's centres (motor car 3.55 and 20.95 m, trailer 3.05 and 21.45 m, scaled), 2.4 m wheelbase, 1000 mm wheels and traction motors under the motor car, 900 mm under the trailer. Rectangular buffers and a gangway at every inner end, as the XML `frame` clips have them.
- The trailer's windows and doors are native pixel boxes from its `z_both.bmp`, checked on the photographs; the upper deck's nine windows sit on the leaning upper wall.

## Running numbers

`NUMBERS_470`: the motor car carries 470 001-9, the green set's first car, legible on `photo-470-001-ostrava-svinov-1991.jpg`; the trailer the illustrative 070 001-3. Both check digits are valid (`tractionCheckDigit`).

## Measurement record

`native/cd_470/landmarks.json` holds 21 native pixel-edge boxes (13 side, 7 cab front, 1 inner end) with their model scopes, tolerances and uncertainty; `baseline.json` is the geometry's measurement when the annotations were fixed. [COMPARISON.md](COMPARISON.md) lists the normalized errors and the signed residual of every box at the model revision; where the photographs overrule the drawing the box keeps its native value and its note says so.

## Photographs

The first three are described in [PHOTOS.md](PHOTOS.md) with their licences.

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-470-001-left-ostrava-svinov-1991.jpg` | 470 001-9, Ostrava-Svinov, 7. 1991 (Czechoslovakia) a.jpg | https://commons.wikimedia.org/wiki/File:470_001-9,_Ostrava-Svinov,_7._1991_(Czechoslovakia)_a.jpg | Karel Furis | CC BY-SA 3.0 | the green set from its other side: machine room doors, emblem, mirror, roof louvres, trailers |
| `photo-470-003-cd-opocinek.jpg` | 470 003 CD Opocinek.jpg | https://commons.wikimedia.org/wiki/File:470_003_CD_Opocinek.jpg | Petr Stefek | CC BY-SA 3.0 cz | the whole set in service, side |
| `photo-470-green-ceska-trebova-2010.jpg` | Jednotka 470 v Ceske Trebove (15).jpg | https://commons.wikimedia.org/wiki/File:Jednotka_470_v_%C4%8Cesk%C3%A9_T%C5%99ebov%C3%A9_(15).jpg | Dezidor | CC BY 3.0 | the green set in colour: paint, right side of the motor car, trailer |
