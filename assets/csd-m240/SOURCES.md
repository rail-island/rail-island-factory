# CSD M 240.0 source references

**Covers** - provenance, coordinate conversion, dimensions and reconstruction choices of `veh-csd-m240`.
**Code** - `generator/dmuM240.ts`, `generator/m240Cab.ts`, `generator/m240Under.ts`, `generator/dmuKit.ts`, `generator/dmuComparison.ts`, `native/csd_m240/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [Czech diesel railcars](../../docs/models/czech-dmus.md).

## Original evidence

`native/csd_m240/`: `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, db/train/dmu/csd_m240 ("CSD M 240", 37 t, 250 kW, 70 km/h), author Vojtech Vohlidka: `vehicle.xml`, `index.xml` (unchanged) and the original BMPs (0.1 m a pixel).

## Dimensions

CSD M 240.0 "Singrovka" (later 820; Vagonka Tatra Studenka, 1959-64, 122 built, 2' B'): 18,500 mm over the buffers (cs.wikipedia "Motorovy vuz 820").

Measured from the photographs (three cameras solved together from the buffers, wheels, doors and windows, about 1.5 px rms): gutter 3.03 m, crown 3.69 m, floor line 0.91 m, red up to 1.785 m, bogie pivots 12.7 m apart, wheelbase 2.3 m, doors and windows as listed at the head of `generator/dmuM240.ts`, the ends in `m240Cab.ts`.

## Photographs

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-m240-0113-fotojizda.jpg` | Fotojizda se Singrovkou M240.0113 09.jpg | see [PHOTOS.md](PHOTOS.md) | Michal Gregor | CC BY-SA 4.0 | the luggage end, the -Z side, paint and lettering |
| `photo-fotojizda-se-singrovkou-m240-0113-12.jpg` | Fotojizda se Singrovkou M240.0113 12.jpg | https://commons.wikimedia.org/wiki/File:Fotoj%C3%ADzda_se_Singrovkou_M240.0113_12.jpg | Michal Gregor | CC BY-SA 4.0 | the small compartment's end, its cab door |
| `photo-m-240-0100-2013-luzna.jpg` | M 240 0100 2013 Luzna.jpg | https://commons.wikimedia.org/wiki/File:M_240_0100_2013_Luzna.jpg | Rainerhaufe | CC BY-SA 3.0 | the +Z side: toilet window, exhaust cowl, steps, skirt grilles (its white line and later lettering are not drawn) |
| `photo-240-0-drazuvky.jpg` | 240.0 Drazuvky.JPG | https://commons.wikimedia.org/wiki/File:240.0_Drazuvky.JPG | Jan Pesula | CC BY-SA 2.5 | M 240.0113 in 2005 in the same paint; the small compartment's end and side |
| `photo-820-054-spisska.jpg` | 820 054-5 (M 240.0), Spisska Nova Ves | see [PHOTOS.md](PHOTOS.md) | Karel Furis | CC BY-SA 3.0 | the bogies; a later paint |

## Coordinates and reconstruction

- z_both 191 x 40 px on 19.1 x 4 m, x_both 30 x 40 px. Source x = column / 10, y = 4 - row / 10. The XML runs 0.05 to 19.05 m over the buffers: x is scaled by 18.5 / 19.0 = 0.97368 (`K240`) about 9.55 m.
- The drawing is a check, not the source: its rows S01, S02, S06, S07 and F03 to F05 agree with the photographs, and where a row does not ([COMPARISON.md](COMPARISON.md), the notes) the model follows the photographs.
- The car has two cab doors, one at each end at the left as seen from outside, and a window opposite each; the toilet's frosted window is on the +Z side, a full window on the -Z side.
- The driven bogie (B') is under the luggage room, at -X (cs.wikipedia); the earlier model had it at +X.
- Not visible on any photograph and assumed: the buffer beam behind the apron, the engine pan's underside, the bogies' inner frames.

## Running number

M 240.0113 (preserved in running order), in the pre-1988 Kryspin designation, as the photographs show it: the class large, the car's number small.
