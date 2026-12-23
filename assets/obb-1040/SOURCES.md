# OBB 1040 source references

**Covers** - provenance of the native vlakosimdb files, dimensions and their sources, the photographs and what was measured on them.
**Code** - `generator/obb1040.ts`, `generator/obb1040Body.ts`, `generator/obb1040Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) |
|---|---|---|
| `native/` | `obb_1040` (title "OBB 1040 Rot") | Karola Meyer |

## Dimensions

From de.wikipedia (OBB 1040): 12.92 m over the buffers, Bo'Bo', 16 built by
Floridsdorf in 1950-1953, two pantographs. Pivots, wheelbase and wheels are not
published there; they are measured below: axles at +-1.42 and +-4.52 m (pivots
5.95 m apart, 3.10 m wheelbase). The wheels stay 1.30 m, as before.

## Coordinates

Every canvas 0.1 m a pixel; the vehicle spans 0.4 .. 12.7 m of the 17 m canvas,
12.3 m against the published 12.92 m, so x is scaled by 1.0504: column px ->
x = (px - 65.5) * 0.10504 (the raised `zadni` pantograph at -X), row r -> y =
6.0 - r / 10.

These are the native drawing's coordinates only (`native/landmarks.json`). Its side
agrees with the photographs in the heights and the louvres, but it sets the axles at
+-2.6 and +-5.0 m, fills the end with glass and draws small lamps: there the model
follows the photographs and the landmark tolerances say by how much and why.

## Running number

1040 013-3, photographed in this paint from the front and both sides.

## Photographs

All from Wikimedia Commons, the licence read on each file's page; the three older
ones are in [PHOTOS.md](PHOTOS.md). End 1 is the model's +X, end 2 its -X.

| File | Title | Page | Author | Licence | Use | Livery and period |
|---|---|---|---|---|---|---|
| `photo-1040-selzthal-2.jpg` | 1040 selzthal 2.jpg | https://commons.wikimedia.org/wiki/File:1040_selzthal_2.jpg | Herbert Ortner | CC BY 3.0 | the face: 1040 013 square from ahead at end 1 | blood orange, cream line; preserved, after 2003 |
| `photo-1040-selzthal-1.jpg` | 1040 selzthal 1.jpg | https://commons.wikimedia.org/wiki/File:1040_selzthal_1.jpg | Herbert Ortner | CC BY 3.0 | the +z side of 1040 013: louvres, windows, lettering, frame, springs, roof line | the same day, the same paint |
| `photo-1040-009-2001-05-14-hieflau-1.jpg` | 1040 009 2001-05-14 Hieflau 1.jpg | https://commons.wikimedia.org/wiki/File:1040_009_2001-05-14_Hieflau_1.jpg | Peter Rabijns | CC BY 2.0 | the +z side of 1040 009 square on: axles, boxes, every station along it | blood orange, cream line; in service, 14 May 2001 |
| `photo-obb-1040-009-in-leobersdorf.jpg` | ÖBB 1040.009 in Leobersdorf.jpg | https://commons.wikimedia.org/wiki/File:%C3%96BB_1040.009_in_Leobersdorf.jpg | Gerhard Epple | CC BY-SA 4.0 | the side of 1040.009 with the pantograph at end 2 raised | blood orange, cream line; in service, June 1988 |
| `photo-murzzuschlag-lokomotywa-1040-3.jpg` | Murzzuschlag lokomotywa 1040 3.jpg | https://commons.wikimedia.org/wiki/File:Murzzuschlag_lokomotywa_1040_3.jpg | Andrzej Otrębski | CC BY-SA 4.0 | 1040 010 close: roof equipment, axle boxes, springs | blood orange, cream line; in service or stored |
| `photo-oebb-1040-013-wien-erdbergerlande.jpg` | OeBB 1040 013 Wien Erdbergerlande.jpg | https://commons.wikimedia.org/wiki/File:OeBB_1040_013_Wien_Erdbergerlande.jpg | Stephan Rewitzer | CC BY-SA 3.0 | end 1 and the -z side of 1040 013, a little from above: roof, walkways, horns, air tanks | the same paint, museum train, 2012 |

No photograph from straight above was found: the plan of the roof (walkway boards,
hatch, breaker, line between the pantographs) is pieced together from the raised
three-quarter and side views, its inner parts by eye.

## Measurements

Four cameras (selzthal-1, selzthal-2, erdbergerlande, photo-1040-013) were fitted
together, held by the 12.92 m over the buffers. Metres from the middle and over the rail.

- **Face**: foot 1.62, crease in the middle at x 5.75, leaning back from the stripe up;
  corners rounded; cab 2.84 wide, machine room 2.97. Windscreens 2.86-3.55 up, outer
  edge 0.95 from the middle. Red ends at 3.70 under the dark dome (3.91).
- **Lamps**: drums 0.48 across at 0.77 from the middle and 2.03 up, standing out of the
  face; one roof lamp at 3.87 up; one tail lamp, over the reader's right headlamp (2.42).
- **Stripe** 2.573-2.68. Nose emblem 2.01-2.41, number 1.85-1.96.
- **Sides**: louvres at 0.08-0.76, 0.90-1.86, 2.80-3.46 each way from the middle, windows
  2.00-2.62, door windows 3.91-4.33, handrails 3.85 and 4.50.
- **Running gear**: sill 1.20-1.55, axle boxes 0.5 across, coil springs 0.585 either side
  of each axle, three holes in each bogie's plate, headstock plate 0.14-1.18 up at x 6.05.

Weight, hourly power and top speed (80.2 t, 2360 kW, 90 km/h): https://de.wikipedia.org/wiki/%C3%96BB_1040 (infobox).
