# CD 771 235, default livery: native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors of `proc-vehicle-cd-771` (the default build, vlakosimdb `cd_771.235`).
**Code** - `generator/dieselComparison.ts`, `generator/dieselReport.ts`, `native/landmarks.json`.
**See also** - [source notes](SOURCES.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

Model geometry revision (SHA-256 of the comparison GLB): `ee831752bf46e3879f15b865adf92f26255fb7247a58aef3d14f8eb19b27b612`.

Regenerate with `pnpm exec tsx generator/dieselReport.ts`. The baseline is the first authored model (a new model: no earlier factory version existed), stored in `native/baseline.json` with the same annotations.

Canvases: side 180 x 60 px, front 30 x 60 px, 0.1 m a pixel, including empty space; origin top left, X right, Y down. Mapping: source x = 8.8 - Factory x / 0.98 (the short hood toward +X; the drawing is scaled to the published 17.24 m over the buffers); the side canvas is 18 x 6 m, the front 3 x 6 m. The +X face plots (half width - z, height - y), the -X face (half width + z, height - y), both against the one shared `x_both` BMP; both sides plot the source x against the one shared `z_both` BMP, so the -Z elevation is mirrored relative to an outside observer.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Actual GLB vertices are selected by named scope triangle ranges; bounds include occluded vertices. Native BMPs, never the enhanced `_4x` textures, define the measurements.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| x_front | 6 | 3.024 | 1.414 |
| z_right | 8 | 0.398 | 0.236 |
| All | 14 | 1.524 | 0.741 |

One pixel is 3.333 pp horizontally at the front, 0.556 pp horizontally at the sides and 1.667 pp vertically. Rows with a tolerance above about one pixel are deliberate departures, explained in their uncertainty column.

Annotated views (generated locally, not committed):

- x_front: [native](../../export/review/cd-771/x_front-native.svg), [model](../../export/review/cd-771/x_front-model.svg)
- z_right: [native](../../export/review/cd-771/z_right-native.svg), [model](../../export/review/cd-771/z_right-model.svg)
- [Three-quarter thumbnail](../../export/thumbs/proc-vehicle-cd-771.png)

| ID | Native pixel edges | Reference | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---:|---:|---|
| F01 | 5, 22, 25, 32 | photo 13.1, 24.3, 16.9, 39.1 | `short-hood/end/grille` | 43.667, 40.500, 12.667, 24.667 | 44.333, 40.730, 11.333, 24.190 | 0.667, 0.230, -1.333, -0.477 | 7.917 | 0.677 | Native pixel edge estimate; +/- one pixel. The drawing's wide grille (cream in the BMP); superseded by the photographs. |
| F02 | 0, 22, 5, 31 | native | `cab/end-windows/front-left` | 0.000, 36.667, 16.667, 15.000 | 3.000, 37.643, 12.667, 13.357 | 3.000, 0.976, -4.000, -1.643 | 1.750 | 2.405 | Native pixel edge estimate; +/- one pixel. The cab window beside the hood, viewer's left. |
| F06 | 25, 22, 30, 31 | native | `cab/end-windows/front-right` | 83.333, 36.667, 16.667, 15.000 | 84.333, 37.643, 12.667, 13.357 | 1.000, 0.976, -4.000, -1.643 | 1.583 | 1.905 | Native pixel edge estimate; +/- one pixel. The cab window beside the hood, viewer's right. |
| F03 | 13, 17, 17, 21 | native | `short-hood/end/headlight` | 43.333, 28.333, 13.333, 6.667 | 42.833, 28.083, 14.333, 7.167 | -0.500, -0.250, 1.000, 0.500 | 2.667 | 0.563 | Native pixel edge estimate; +/- one pixel. The headlight on the hood's cap. |
| F04 | 2, 48, 8, 52 | native | `frame/short-hood-end/right-buffer/head` | 6.667, 80.000, 20.000, 6.667 | 10.500, 79.583, 20.667, 6.167 | 3.833, -0.417, 0.667, -0.500 | 3.604 | 1.354 | Native buffer frames; the model keeps the standard 1.75 m buffer spacing (deliberate mechanical constraint). |
| F05 | 0, 43, 30, 57 | native | `frame/short-hood-end/end-plate` | 0.000, 71.667, 100.000, 23.333 | 1.000, 70.000, 98.000, 21.667 | 1.000, -1.667, -2.000, -1.667 | 0.625 | 1.583 | Native pixel edge estimate; +/- one pixel. The end plate and buffer beam, 0.4 .. 1.7 m. |
| R01 | 34, 22, 49, 31 | photo 34, 23.3, 50.7, 31.3 | `cab/side-windows` | 18.889, 38.833, 9.278, 13.333 | 18.787, 38.667, 9.184, 13.667 | -0.102, -0.167, -0.094, 0.333 | 0.502 | 0.174 | Native pixel edge estimate; +/- one pixel. The cab's side windows, two panes. |
| R02 | 30, 14, 54, 21 | photo 27.8, 13.7, 56.4, 23 | `cab/roof` | 15.444, 22.833, 15.889, 15.500 | 15.385, 23.167, 15.873, 15.167 | -0.059, 0.333, -0.016, -0.333 | 0.139 | 0.185 | Native pixel edge estimate; +/- one pixel. The cab's roof (XML 3.0 .. 5.3, 3.9 .. 4.6 m). |
| R03 | 31, 21, 52, 43 | photo 31.7, 22.8, 52.3, 42.2 | `cab/body` | 17.611, 38.000, 11.444, 32.333 | 17.596, 38.000, 11.451, 32.333 | -0.015, -0.000, 0.007, 0.000 | 0.000 | 0.005 | Native pixel edge estimate; +/- one pixel. |
| R04 | 7, 15, 31, 43 | photo 7.4, 16.1, 31.7, 42.2 | `short-hood` | 4.111, 26.833, 13.500, 43.500 | 4.048, 26.717, 13.832, 43.617 | -0.063, -0.117, 0.332, 0.117 | 0.882 | 0.157 | Native pixel edge estimate; +/- one pixel. The short hood with its cap (XML 0.7 .. 3.1). |
| R05 | 52, 15, 170, 43 | photo 52.3, 16.1, 168.6, 42.2 | `long-hood` | 29.056, 26.833, 64.611, 43.500 | 28.878, 26.717, 64.853, 43.617 | -0.178, -0.117, 0.241, 0.117 | 0.910 | 0.163 | Native pixel edge estimate; +/- one pixel. The long hood with its cap (XML 5.2 .. 16.9). |
| R06 | 52, 24, 166, 30 | native | `long-hood/band-cream` | 28.889, 40.000, 63.333, 10.000 | 28.878, 40.917, 63.042, 10.000 | -0.011, 0.917, -0.292, 0.000 | 0.000 | 0.305 | Livery band 3.0 .. 3.6 m (cream) along the long hood. |
| R07 | 4, 43, 172, 48 | photo 6.4, 42.2, 169.6, 46.9 | `frame/deck` | 3.556, 70.333, 90.667, 7.833 | 3.594, 70.333, 90.590, 7.833 | 0.039, 0.000, -0.077, 0.000 | 0.417 | 0.029 | Native pixel edge estimate; +/- one pixel. The frame and walkway deck, 1.25 .. 1.7 m. |
| R08 | 77, 48, 99, 57 | native | `underframe/fuel-tank` | 42.778, 80.000, 12.222, 15.000 | 42.823, 78.333, 12.132, 16.667 | 0.045, -1.667, -0.091, 1.667 | 0.333 | 0.867 | XML 'box' clip 7.7 .. 9.9, 0.3 .. 1.2 m. |
