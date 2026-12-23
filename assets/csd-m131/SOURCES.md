# CSD M 131.1 Hurvinek source references

**Covers** - provenance, coordinate conversion, the two cars, dimensions and reconstruction choices of `veh-csd-m131`.
**Code** - `generator/dmuM131.ts`, `generator/m131Shape.ts`, `generator/m131End.ts`, `generator/m131Under.ts`, `generator/dmuKit.ts`, `generator/dmuComparison.ts`, `native/csd_m131/landmarks.json`.
**See also** - [comparison (M 131.1)](COMPARISON.md), [photos](PHOTOS.md), [Czech diesel railcars](../../docs/models/czech-dmus.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`:

| folder | vlakosimdb (db/train/dmu/...) | author (index.xml) | `unit` |
|---|---|---|---|
| `native/csd_m131/` | m131/csd_m131 (M 131, 25 t, 155 kW, 80 km/h) | Borek Hudak | motorCar (default) |
| `native/csd_m031/` | m131/csd_m031 (M 031, 15 t, unpowered) | Borek Hudak | trailer |

Each holds `vehicle.xml`, `index.xml` (unchanged) and the original BMPs (0.1 m a pixel).

## Dimensions

CSD M 131.1 (Tatra, 1948-56, 549 built): 12,100 mm over the buffers, 16.6 t (cs.wikipedia "Motorovy vuz M 131.1"). The two-axle trailers that ran with them were the Blm / Clm coaches; vlakosimdb's "M 031" is the M 131 body without the engine, kept as its `unit`.

## Measured from the photographs

Five cameras solved together (M 131.1238, .1463, .1228 twice, .1116) on the 12.10 m over the buffers and the 0.9 m wheels, about 2 px rms; +-0.02 m along the car, +-0.01 m in height. Every figure is a constant or comment in `generator/m131Shape.ts`, `m131End.ts`, `m131Under.ts` and `dmuM131.ts`.

- The car is the same turned end for end: each side has a lone door at its left end and a door with a window beyond it at its right end.
- End walls flat, 2.25 m wide, at 5.553 m; the sides draw in straight from 3.0 m wide at 3.65 m. Gutter 2.905 m, crown 3.377 m.
- Axles 6.5 m apart and centred, each hung from a leaf spring whose ends rest on slanted coil springs.

## Where the photographs contradict the drawing

The BMPs (0.1 m a pixel, x scaled by 12.1 / 11.5 = 1.05217 about 5.85 m) are a check only; `landmarks.json` gives the reason row by row.

- **Roof**: the drawing's long strip (XML `str`, taken for a radiator) is a row of four flat ventilators on .1228; .1238, .1463 and .1116 show no box either. Only .132 in 1975 carried a raised hood, which is not drawn.
- **Axles**: the XML's 7.05 m, 0.35 m off centre, against 6.46 +-0.03 m centred.
- **Windows and doors** stand 0.2 to 0.6 m nearer the ends than drawn; the far side is turned, not mirrored.
- **Ends**: flat, with separate round lamps, not rounded in to 1.8 m.

## Guessed

- What hides between the axles (engine, gearbox, final drive) is plain blocks; the frame's cross members are not photographed.
- The trailer: no photograph was found. It is vlakosimdb's: the motor car's body without the engine, tank, cooling pipes and exhausts.
- The end notice is in capitals and the accents but the C of CSD are left out: the stroke font lacks the letters.

## Running numbers

M 131.1238 (preserved at Luzna u Rakovnika) as its own photograph letters it, in yellow with the red plate; the trailer shows vlakosimdb's label, M 031.001 (illustrative).

## Photographs

The three older ones (`photo-m131-*.jpg`) are in [PHOTOS.md](PHOTOS.md). `photo-m131-1238-luzna.jpg` gives the paint, the lettering and the end's foot.

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-zeleznicni-muzeum-rosice-06.jpg` | Zeleznicni muzeum Rosice 06.jpg | https://commons.wikimedia.org/wiki/File:Zeleznicni_muzeum_Rosice_06.jpg | Michal Louc | CC BY-SA 3.0 | straight at the end: face outline, windows, lamps, headlamp drum |
| `photo-m-131-1228-praha-smichov-2018-01.jpg` | M 131 1228 Praha-Smichov 2018 01.jpg | https://commons.wikimedia.org/wiki/File:M_131_1228_Praha-Smichov_2018_01.jpg | PetrS. | CC BY-SA 4.0 | from above: roof, ventilators, exhausts |
| `photo-m-131-1228-praha-smichov-2018-09.jpg` | M 131 1228 Praha-Smichov 2018 09.jpg | https://commons.wikimedia.org/wiki/File:M_131_1228_Praha-Smichov_2018_09.jpg | PetrS. | CC BY-SA 4.0 | the axle: spring, axle guard, step |
| `photo-m-131-1228-praha-smichov-2018-06.jpg` | M 131 1228 Praha-Smichov 2018 06.jpg | https://commons.wikimedia.org/wiki/File:M_131_1228_Praha-Smichov_2018_06.jpg | PetrS. | CC BY-SA 4.0 | the other axle, cooling pipes |
| `photo-m-131-1228-praha-smichov-2018-03.jpg` | M 131 1228 Praha-Smichov 2018 03.jpg | https://commons.wikimedia.org/wiki/File:M_131_1228_Praha-Smichov_2018_03.jpg | PetrS. | CC BY-SA 4.0 | the side straight on: window and door places, underframe |
| `photo-csd-m-131-1463-luzna.jpg` | CSD M 131 1463 Luzna.jpg | https://commons.wikimedia.org/wiki/File:CSD_M_131_1463_Luzna.jpg | Rainerhaufe | CC BY-SA 4.0 | a sister car, three-quarter front in colour: face, headlamp drum, lamps, horns, step |
