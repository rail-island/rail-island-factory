# CSD Bi20 source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/csdBi20.ts`, `generator/csdCoachParts.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [CSD coaches](../../docs/models/csd-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/coach/csd_bi20/`:

- `native/vehicle.xml`: unchanged metadata (`CSD_Bi20`, "CSD Bi20"): 10 t, 80 km/h, author Jan Prochazka (the original spelling is kept in the Windows-1250 file).
- `native/index.xml`: the unchanged simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `native/x_both.bmp`, `native/y_dec.bmp`, `native/y_dec_2.bmp`, `native/z_both.bmp`: the unchanged original BMPs (0.1 m a pixel). No 4x texture was used or shipped.

The model is the two-axle compartment coach with open end platforms. It uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Which vehicle this is

**No photograph of a CSD Bi20 was found, and the raster most likely shows no compartment coach.** Its dark lines run on both
sides of every pane from the foot to the eaves, with a light mark over the pane, one numeral under each end pane and a stay across
each platform's side: exactly the cover strips, ventilators, numerals and stays of the open-saloon coaches Ci 3-9425,
Ci 4-2361 and Ci 3-9371 (one pane a bay, doors on the platforms only; Ci became Bi when the classes were renumbered). Those
strips were read as doors when the model was first made. The model keeps its six compartment doors, its identity in the
catalog, so it is a composite and stands for no single photographed car:

| Feature | From |
|---|---|
| length, axles, six bays at 1.7 m, roof strips, colours, place of the lettering | the raster |
| pane and ventilator heights, cover strips, roof, fascia, platforms, steps, truss, running gear, end gear | Ci 3-9425 |
| door furniture, the moulding under the panes, the drawn-in foot | the Ringhoffer body at Jaroměř |
| footboard, steps under the doors, grab irons beside them | Prussian C 1254 |

Left out: the narrow panes beside the doors of the Ringhoffer and Prussian coaches (the raster has none) and the ladder.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)`, metres, with `centre` the midpoint between the buffer heads; `z_dec` paints the right (+Z) side. See [csd-coaches.md](../../docs/models/csd-coaches.md). Where the photographs contradict the 0.1 m raster they win:

- the doors end at 3.06 m, under the ventilators, not at the eaves; the end door is 0.72 m wide, not 1.0 m;
- the roof keeps its full 3.0 m width to its ends (the XML tapers it to 2.4 m) and is a thin vault over the platforms;
- wheels of 0.96 m, not 0.9 m; the side ends at 1.12 m over an open frame, not at 0.8 m;
- the long footboard hangs at 0.55 m; the dark line at 1.0..1.1 m it was first read from is the solebar;
- the XML has no buffers; the model adds standard ones 0.3 m beyond the platforms (12.6 m over buffers).

## Running number

`Bi 3-1820`, "ČSD" above it, between the third and fourth doors. Illustrative: it follows the national format of the photographed `Ci 3-9425`; it is not a verified unit.

## Weight

Ci 3-9425 carries a plate "Váha vozu 15 400 kg, sedadel 61", Ci 4-2262 one of 15 850 kg and 62 seats, both longer coaches; vlakosimdb's 10 t is kept.

## Measurement record

`native/landmarks.json` holds 32 native pixel-edge boxes with their model scopes, tolerances and uncertainty; the door outlines' tolerances are widened for the reasons above. `native/baseline.json` is the first authored geometry's measurement. [COMPARISON.md](COMPARISON.md) lists the residuals and the model revision.

## Photographs

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-wagenkasten-abteilwagen-jaromer.jpg` | Wagenkasten Abteilwagen Jaromer.jpg | https://commons.wikimedia.org/wiki/File:Wagenkasten_Abteilwagen_Jaromer.jpg | Rainerhaufe | CC BY-SA 4.0 | body of a Ringhoffer compartment coach (lettered "Ci, vag. Ringhoffer, r. v. 1860"; the file's page says 1866-1873): flush doors, lever handle with a turn latch under it, hinge straps, the moulding at the foot of the panes, the side drawn in at the foot |
| `photo-ci-3-9425-csd-2018-vrsovice-01.jpg` | Ci 3-9425 CSD 2018 Vrsovice 01.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_01.jpg | PetrS. | CC BY-SA 4.0 | the whole side nearly square: pane heights, ventilators, cover strips, lettering, treads, truss, box, wheelbase (the scale) |
| `photo-ci-3-9425-csd-2018-vrsovice-07.jpg` | Ci 3-9425 CSD 2018 Vrsovice 07.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_07.jpg | PetrS. | CC BY-SA 4.0 | the end: arched fascia with deep shoulders, step board, rail, gate, bridge plate, brake pillar, hoses, treads |
| `photo-ci-3-9425-csd-2018-vrsovice-04.jpg` | Ci 3-9425 CSD 2018 Vrsovice 04.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_04.jpg | PetrS. | CC BY-SA 4.0 | running gear: wheel, long leaf spring in shackles, axle guard, box, brake blocks, treads, side stay, red weight plate |
| `photo-ci-3-9425-csd-2018-vrsovice-06.jpg` | Ci 3-9425 CSD 2018 Vrsovice 06.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_06.jpg | PetrS. | CC BY-SA 4.0 | the platform close up: rails, bowed corner handrail, hand brake crank, gate grips, bridge plate, draw hook, hoses |
| `photo-ci-3-9425-csd-2018-vrsovice-08.jpg` | Ci 3-9425 CSD 2018 Vrsovice 08.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_08.jpg | PetrS. | CC BY-SA 4.0 | the platform from the side: closing bar with its stay, planks, treads, roof rod, end door |
| `photo-ci-3-9425-csd-2018-vrsovice-03.jpg` | Ci 3-9425 CSD 2018 Vrsovice 03.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_03.jpg | PetrS. | CC BY-SA 4.0 | truss rod with its post, solebar, brake cylinder |
| `photo-ci-3-9425-csd-2018-vrsovice-19.jpg` | Ci 3-9425 CSD 2018 Vrsovice 19.jpg | https://commons.wikimedia.org/wiki/File:Ci_3-9425_CSD_2018_Vrsovice_19.jpg | PetrS. | CC BY-SA 4.0 | three-quarter from above: roof cover strips, walkway, step board, ventilators |
| `photo-type-prussian-c-1254-compartment-coach-2013.jpg` | Preußischer C Nr. 1254 in Heringsdorf (8723414150).jpg | https://commons.wikimedia.org/wiki/File:Preu%C3%9Fischer_C_Nr._1254_in_Heringsdorf_(8723414150).jpg | Torsten Maue | CC BY-SA 2.0 | not a CSD vehicle, a Prussian three-axle compartment coach: grab iron beside each door, a step under each door, the long footboard on hangers |
