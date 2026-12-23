# CD 150 native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/cd150.ts`, `generator/cd150Body.ts`, `generator/cd150Comparison.ts`, `generator/cd150Report.ts`.
**See also** - [source notes](SOURCES.md), [vehicle reference](../../docs/models/vehicles.md).

Model geometry revision (SHA-256 of comparison GLB): `f903b4fcb06f2cc46ab78c1f96be4013ac65409662c1437302c974abdd552087`.

Regenerate with `pnpm build:models && pnpm exec tsx generator/cd150Report.ts`.
The first authored model (fitted to the raster) is the baseline.
Baseline and final use the same annotations. Buffer selectors were corrected before baseline capture; the number-plate selector was renamed to housing when its panel was split at the cab slope, without changing its baseline measurement.

Canvases: front 3 x 6 m (30 x 60 px), sides 17 x 6 m (170 x 60 px), including empty space. Origin is top left; X right, Y down. Source x maps to Factory x + 8.5; source z maps to -Factory z. Both side plots use source x increasing to the right, so the left elevation is mirrored relative to an outside observer. The front plot uses (1.5 - z, 6 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Actual GLB vertices are selected by named scope/material triangle ranges; bounds include occluded vertices. Frames and lenses are separate where annotated. Native BMPs, never enhanced 4x textures, define the measurements, except where a row's reference is `photo`: there a box measured on the photographs (blue in the views) supersedes the native estimate (red), which stays in the record. Baseline columns are against the native boxes.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| x_both | 13 | 0.812 | 0.471 |
| z_dec | 13 | 0.190 | 0.109 |
| z_inc | 13 | 0.717 | 0.106 |
| All | 39 | 0.573 | 0.229 |

One pixel is 3.333 pp horizontally at the front, 0.588 pp horizontally at the sides, and 1.667 pp vertically. Where a row is measured on photographs (SOURCES.md, "What the photographs decide") the native box stays as the record of the raster. The CD emblem is a shared outline approximation; full running gear replaces the source's painted low box.

Annotated views (generated locally, not committed):

- x_both: [native](../../export/review/cd-150/x_both-native.svg), [model](../../export/review/cd-150/x_both-model.svg)
- z_dec: [native](../../export/review/cd-150/z_dec-native.svg), [model](../../export/review/cd-150/z_dec-model.svg)
- z_inc: [native](../../export/review/cd-150/z_inc-native.svg), [model](../../export/review/cd-150/z_inc-model.svg)
- [Rear model](../../export/review/cd-150/rear-model.svg)
- [Three-quarter thumbnail](../../export/thumbs/veh-cd-150.png)

| ID | Native pixel edges | Reference | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---:|---:|---|
| F01 | 1, 24, 14, 32 | photo 1.9, 24.73, 14.45, 32.84 | `front-cab/windscreen/right-pane/frame` | 6.333, 41.217, 41.833, 13.517 | 6.333, 41.104, 41.833, 13.629 | 0.000, -0.113, -0.000, 0.113 | 0.333 | 0.056 | Native pixel edge estimate; +/- one pixel. |
| F02 | 2, 25, 14, 32 | photo 1.9, 24.73, 14.45, 32.84 | `front-cab/windscreen/right-pane/glass` | 6.333, 41.217, 41.833, 13.517 | 7.733, 41.697, 38.933, 12.292 | 1.400, 0.481, -2.900, -1.225 | 0.667 | 1.501 | Native pixel edge estimate; +/- one pixel. |
| F03 | 16, 24, 29, 32 | photo 15.55, 24.73, 28.1, 32.84 | `front-cab/windscreen/left-pane/frame` | 51.833, 41.217, 41.833, 13.517 | 51.833, 41.104, 41.833, 13.629 | -0.000, -0.113, -0.000, 0.113 | 0.167 | 0.056 | Native pixel edge estimate; +/- one pixel. |
| F04 | 17, 25, 29, 32 | photo 15.55, 24.73, 28.1, 32.84 | `front-cab/windscreen/left-pane/glass` | 51.833, 41.217, 41.833, 13.517 | 53.333, 41.697, 38.933, 12.292 | 1.500, 0.481, -2.900, -1.225 | 0.833 | 1.526 | Native pixel edge estimate; +/- one pixel. |
| F05 | 13, 22, 17, 24 | native | `front-cab/lamps/headlight/lenses` | 43.333, 36.667, 13.333, 3.333 | 42.433, 36.583, 15.133, 3.500 | -0.900, -0.083, 1.800, 0.167 | 0.000 | 0.738 | Native pixel edge estimate; +/- one pixel. The 4 x 2 px light patch is the twin lens pair of the dark roof-edge housing (photographs). |
| F06 | 10, 43, 20, 46 | photo 10.21, 42.53, 19.79, 44.64 | `front-cab/number-plate/housing` | 34.033, 70.883, 31.933, 3.517 | 34.000, 70.750, 32.000, 3.333 | -0.033, -0.133, 0.067, -0.183 | 0.833 | 0.104 | Native pixel edge estimate; +/- one pixel. |
| F07 | 12, 36, 18, 40 | native | `front-cab/emblem` | 40.000, 60.000, 20.000, 6.667 | 40.133, 61.751, 19.733, 6.162 | 0.133, 1.751, -0.267, -0.504 | 1.060 | 0.664 | Period badge approximated with the shared CD emblem; raster is six pixels wide. |
| F08 | 1, 45, 3, 47 | photo 3.09, 42.52, 5.39, 44.82 | `front-cab/lamps/right-marker-1` | 10.300, 70.867, 7.667, 3.833 | 10.000, 70.417, 8.000, 4.000 | -0.300, -0.450, 0.333, 0.167 | 0.979 | 0.313 | Circular lenses retained; native source paints yellow light patches without resolving lens colours. |
| F09 | 5, 45, 7, 47 | photo 5.68, 42.52, 7.98, 44.82 | `front-cab/lamps/right-marker-0` | 18.933, 70.867, 7.667, 3.833 | 18.667, 70.417, 8.000, 4.000 | -0.267, -0.450, 0.333, 0.167 | 0.896 | 0.304 | Circular lenses retained; native source paints yellow light patches without resolving lens colours. |
| F10 | 23, 45, 25, 47 | photo 22.02, 42.52, 24.32, 44.82 | `front-cab/lamps/left-marker-0` | 73.400, 70.867, 7.667, 3.833 | 73.333, 70.417, 8.000, 4.000 | -0.067, -0.450, 0.333, 0.167 | 0.979 | 0.254 | Circular lenses retained; native source paints yellow light patches without resolving lens colours. |
| F11 | 27, 45, 29, 47 | photo 24.61, 42.52, 26.91, 44.82 | `front-cab/lamps/left-marker-1` | 82.033, 70.867, 7.667, 3.833 | 82.000, 70.417, 8.000, 4.000 | -0.033, -0.450, 0.333, 0.167 | 0.896 | 0.246 | Circular lenses retained; native source paints yellow light patches without resolving lens colours. |
| F12 | 1, 48, 8, 52 | photo 2.17, 47.5, 9.22, 51.3 | `underframe/front-end/buffers/right/head` | 7.233, 79.167, 23.500, 6.333 | 7.267, 79.500, 23.467, 6.000 | 0.033, 0.333, -0.033, -0.333 | 1.458 | 0.183 | The raster paints the buffer and its beam as one patch. |
| F13 | 22, 48, 29, 52 | photo 20.78, 47.5, 27.83, 51.3 | `underframe/front-end/buffers/left/head` | 69.267, 79.167, 23.500, 6.333 | 69.267, 79.500, 23.467, 6.000 | 0.000, 0.333, -0.033, -0.333 | 1.458 | 0.175 | The raster paints the buffer and its beam as one patch. |
| D01 | 16, 25, 26, 44 | photo 15.4, 25.6, 22.7, 43.3 | `body/right-side/rear-cab/door` | 9.059, 42.667, 4.294, 29.500 | 9.029, 42.667, 4.324, 29.583 | -0.029, -0.000, 0.029, 0.083 | 0.368 | 0.036 | Native pixel edge estimate; +/- one pixel. |
| D02 | 18, 26, 24, 33 | photo 16.43, 26.59, 21.51, 33.84 | `body/right-side/rear-cab/door/glass` | 9.665, 44.317, 2.988, 12.083 | 9.812, 44.800, 2.671, 11.067 | 0.147, 0.483, -0.318, -1.017 | 0.397 | 0.491 | Native pixel edge estimate; +/- one pixel. |
| D03 | 144, 25, 154, 44 | photo 147.3, 25.6, 154.6, 43.3 | `body/right-side/front-cab/door` | 86.647, 42.667, 4.294, 29.500 | 86.647, 42.667, 4.324, 29.583 | 0.000, -0.000, 0.029, 0.083 | 0.074 | 0.028 | Native pixel edge estimate; +/- one pixel. |
| D04 | 146, 26, 152, 33 | photo 148.49, 26.59, 153.57, 33.84 | `body/right-side/front-cab/door/glass` | 87.347, 44.317, 2.988, 12.083 | 87.518, 44.800, 2.671, 11.067 | 0.171, 0.483, -0.318, -1.017 | 0.103 | 0.497 | Native pixel edge estimate; +/- one pixel. |
| D05 | 80, 37, 90, 40 | photo 80.6, 37.55, 89.4, 39.8 | `body/right-side/number-plate/housing` | 47.412, 62.583, 5.176, 3.750 | 47.412, 62.583, 5.176, 3.750 | 0.000, 0.000, -0.000, -0.000 | 0.000 | 0.000 | Native pixel edge estimate; +/- one pixel. |
| D06 | 30, 25, 59, 41 | photo 29.3, 25.3, 57.9, 36 | `body/right-side/machine-room-grilles/bank-1/housing` | 17.235, 42.167, 16.824, 17.833 | 17.235, 42.083, 16.824, 17.833 | -0.000, -0.083, 0.000, -0.000 | 0.147 | 0.021 | Native pixel edge estimate; +/- one pixel. |
| D07 | 111, 25, 140, 41 | photo 112.1, 25.3, 140.7, 36 | `body/right-side/machine-room-grilles/bank-2/housing` | 65.941, 42.167, 16.824, 17.833 | 65.941, 42.083, 16.824, 17.833 | 0.000, -0.083, 0.000, -0.000 | 0.147 | 0.021 | Native pixel edge estimate; +/- one pixel. |
| D08 | 63, 24, 70, 31 | photo 65.42, 24.9, 71.79, 32.53 | `body/cooler/shutters/left/panel-1` | 38.482, 41.500, 3.747, 12.717 | 38.500, 41.500, 3.745, 12.917 | 0.018, 0.000, -0.002, 0.200 | 0.206 | 0.055 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| D09 | 70, 24, 77, 31 | photo 71.79, 24.9, 78.17, 32.53 | `body/cooler/shutters/left/panel-2` | 42.229, 41.500, 3.753, 12.717 | 42.245, 41.500, 3.745, 12.917 | 0.016, 0.000, -0.008, 0.200 | 0.235 | 0.056 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| D10 | 77, 24, 84, 31 | photo 78.17, 24.9, 84.54, 32.53 | `body/cooler/shutters/left/panel-3` | 45.982, 41.500, 3.747, 12.717 | 45.990, 41.500, 3.745, 12.917 | 0.008, 0.000, -0.002, 0.200 | 0.265 | 0.052 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| D11 | 85, 24, 92, 31 | photo 85.46, 24.9, 91.83, 32.53 | `body/cooler/shutters/right/panel-1` | 50.271, 41.500, 3.747, 12.717 | 50.265, 41.500, 3.745, 12.917 | -0.006, 0.000, -0.002, 0.200 | 0.147 | 0.052 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| D12 | 92, 24, 99, 31 | photo 91.83, 24.9, 98.21, 32.53 | `body/cooler/shutters/right/panel-2` | 54.018, 41.500, 3.753, 12.717 | 54.010, 41.500, 3.745, 12.917 | -0.008, 0.000, -0.008, 0.200 | 0.176 | 0.054 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| D13 | 99, 24, 106, 31 | photo 98.21, 24.9, 104.58, 32.53 | `body/cooler/shutters/right/panel-3` | 57.771, 41.500, 3.747, 12.717 | 57.755, 41.500, 3.745, 12.917 | -0.016, 0.000, -0.002, 0.200 | 0.206 | 0.054 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| I01 | 16, 25, 26, 44 | photo 15.4, 25.6, 22.7, 43.3 | `body/left-side/rear-cab/door` | 9.059, 42.667, 4.294, 29.500 | 9.029, 42.667, 4.324, 29.583 | -0.029, -0.000, 0.029, 0.083 | 0.368 | 0.036 | Native pixel edge estimate; +/- one pixel. |
| I02 | 18, 26, 24, 33 | photo 16.43, 26.59, 21.51, 33.84 | `body/left-side/rear-cab/door/glass` | 9.665, 44.317, 2.988, 12.083 | 9.812, 44.800, 2.671, 11.067 | 0.147, 0.483, -0.318, -1.017 | 0.397 | 0.491 | Native pixel edge estimate; +/- one pixel. |
| I03 | 144, 25, 154, 44 | photo 147.3, 25.6, 154.6, 43.3 | `body/left-side/front-cab/door` | 86.647, 42.667, 4.294, 29.500 | 86.647, 42.667, 4.324, 29.583 | 0.000, -0.000, 0.029, 0.083 | 0.074 | 0.028 | Native pixel edge estimate; +/- one pixel. |
| I04 | 146, 26, 152, 33 | photo 148.49, 26.59, 153.57, 33.84 | `body/left-side/front-cab/door/glass` | 87.347, 44.317, 2.988, 12.083 | 87.518, 44.800, 2.671, 11.067 | 0.171, 0.483, -0.318, -1.017 | 0.103 | 0.497 | Native pixel edge estimate; +/- one pixel. |
| I05 | 80, 37, 90, 40 | photo 80.6, 37.55, 89.4, 39.8 | `body/left-side/number-plate/housing` | 47.412, 62.583, 5.176, 3.750 | 47.412, 62.583, 5.176, 3.750 | 0.000, 0.000, -0.000, -0.000 | 0.000 | 0.000 | Native pixel edge estimate; +/- one pixel. |
| I06 | 38, 27, 47, 33 | photo 37.65, 27.77, 46.21, 32.62 | `body/left-side/machine-room-windows/window-1` | 22.147, 46.283, 5.035, 8.083 | 22.147, 46.333, 5.029, 7.917 | -0.000, 0.050, -0.006, -0.167 | 0.074 | 0.056 | Native pixel edge estimate; +/- one pixel. |
| I07 | 68, 27, 77, 33 | photo 70.61, 27.77, 79.26, 32.62 | `body/left-side/machine-room-windows/window-2` | 41.535, 46.283, 5.088, 8.083 | 41.529, 46.333, 5.088, 7.917 | -0.006, 0.050, 0.000, -0.167 | 0.074 | 0.056 | Native pixel edge estimate; +/- one pixel. |
| I08 | 93, 27, 102, 33 | photo 90.36, 27.77, 98.78, 32.62 | `body/left-side/machine-room-windows/window-3` | 53.153, 46.283, 4.953, 8.083 | 53.147, 46.333, 4.971, 7.917 | -0.006, 0.050, 0.018, -0.167 | 0.074 | 0.060 | Native pixel edge estimate; +/- one pixel. |
| I09 | 123, 27, 132, 33 | photo 123.15, 27.77, 131.46, 32.62 | `body/left-side/machine-room-windows/window-4` | 72.441, 46.283, 4.888, 8.083 | 72.441, 46.333, 4.912, 7.917 | 0.000, 0.050, 0.024, -0.167 | 0.074 | 0.060 | Native pixel edge estimate; +/- one pixel. |
| I10 | 64, 14, 75, 23 | photo 66, 15.7, 74.3, 23.8 | `body/cooler/grilles/panel-1` | 38.824, 26.167, 4.882, 13.500 | 38.794, 26.168, 4.941, 13.498 | -0.029, 0.002, 0.059, -0.002 | 1.331 | 0.023 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| I11 | 74, 14, 85, 23 | photo 75.9, 15.7, 84.2, 23.8 | `body/cooler/grilles/panel-2` | 44.647, 26.167, 4.882, 13.500 | 44.618, 26.168, 4.941, 13.498 | -0.029, 0.002, 0.059, -0.002 | 1.743 | 0.023 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| I12 | 85, 14, 96, 23 | photo 85.8, 15.7, 94.1, 23.8 | `body/cooler/grilles/panel-3` | 50.471, 26.167, 4.882, 13.500 | 50.441, 26.168, 4.941, 13.498 | -0.029, 0.002, 0.059, -0.002 | 2.301 | 0.023 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
| I13 | 95, 14, 106, 23 | photo 95.7, 15.7, 104, 23.8 | `body/cooler/grilles/panel-4` | 56.294, 26.167, 4.882, 13.500 | 56.265, 26.168, 4.941, 13.498 | -0.029, 0.002, 0.059, -0.002 | 2.713 | 0.023 | Native gray grille frame edges; one pixel uncertainty; dark recess excluded. |
