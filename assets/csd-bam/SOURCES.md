# CSD Bam source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/csdBam.ts`, `generator/csdBamEnd.ts`, `generator/csdCoachParts.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [CSD coaches](../../docs/models/csd-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/coach/csd_bam/`:

- `native/vehicle.xml`: unchanged metadata (`CSD_Bam`, "CSD Bam"): 30 t, 100 km/h, author Vojtech Vohlidka (the original spelling is kept in the Windows-1250 file).
- `native/index.xml`: the unchanged simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `native/x_both.bmp`, `native/y_dec.bmp`, `native/z_both.bmp`: the unchanged original BMPs (0.1 m a pixel). No 4x texture was used or shipped.

The model is the trailer coach, red with a cream window band. It uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)`, metres, with `centre` the midpoint between the buffer heads; `z_dec` paints the right (+Z) side, `z_inc` the left. Side canvases keep increasing source x, so the left elevation is mirrored relative to an outside observer. See [csd-coaches.md](../../docs/models/csd-coaches.md) for the mapping, the builder and the choices every coach shares (1.75 m buffers, round lamps, wheel radii).

The body, ends, roof, doors and running gear follow the photographs, not the raster (the measurements are at the head of `generator/csdBam.ts` and `generator/csdBamEnd.ts`); from the XML stay the length over the buffers, the full width and the axles, which the photographs bear out (the crown is 3.72 m, from the photographs):

- Buffer heads at source x 0.05 and 22.25 (22.20 m), half width 1.5 m, crown 3.8 m in the XML (the model has 3.72 m).
- Axles at source x 2.35, 5.15, 17.15, 19.95 m.

## Running number

`Bam 5159`, "ČSD" above it: legible on `photo-bam-5159-side-praha-2014.jpg` (a preserved coach of the type, in the older national numbering without a check digit).

## Photo check

One body and the cameras of all six photographs were solved together from the windows, doors, end panes and buffers (1 to 2 px rms at 1280 px). They show the sides drawn in over the doors, the broad rounded ends with flat windows and a blind recessed panel round each corner (no curved pane), the deep grey apron, and the roof rounded down on all sides. Bam 5159 is lettered with 88 seats, 30.9 t and 25 t braked weight.

## Photographs

The three older photographs are in [PHOTOS.md](PHOTOS.md); these three were added for the redrawing.

| File | Commons title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-i19-878-bf-eger-bam-5112.jpg` | I19 878 Bf Eger, Bam 5112.jpg | https://commons.wikimedia.org/wiki/File:I19_878_Bf_Eger,_Bam_5112.jpg | Falk2 | CC BY-SA 4.0 | the end nearly straight on: windows, gangway plates, buffers, coupling, the apron and a bogie from close by |
| `photo-vagony-v-havlickove-brode.jpg` | Vagóny v Havlíčkově Brodě.jpg | https://commons.wikimedia.org/wiki/File:Vag%C3%B3ny_v_Havl%C3%AD%C4%8Dkov%C4%9B_Brod%C4%9B.jpg | Dezidor | CC BY 3.0 | Bam 5110 from the front right in the older paint with a red apron: the whole side, the belly, the roof's rounding |
| `photo-calm-4-2013-luzna.jpg` | Calm 4 2013 Luzna.JPG | https://commons.wikimedia.org/wiki/File:Calm_4_2013_Luzna.JPG | Rainerhaufe (Diskussion) 18:11, 13. Okt. 2013 (CEST) | CC BY-SA 3.0 de | Bam 5159 itself, its other side and an end: tail lamps, apron, bogie, underframe boxes, lettering |

## Measurement record

`native/landmarks.json` holds 48 native pixel-edge boxes with their model scopes, tolerances and uncertainty; `native/baseline.json` is the first authored geometry's measurement. [COMPARISON.md](COMPARISON.md) lists the normalized errors, the signed residual of every box and the model revision.
