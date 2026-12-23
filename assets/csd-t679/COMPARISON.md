# CSD T 679.0: native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors of `proc-vehicle-csd-t679-0` (the default build, vlakosimdb `csd_t_679`).
**Code** - `generator/dieselComparison.ts`, `generator/dieselReport.ts`, `native/landmarks.json`.
**See also** - [source notes](SOURCES.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

Model geometry revision (SHA-256 of the comparison GLB): `5b7369e87504be2557006acb9cfe09d6d1057532a1919bc9b19eecd28d25c0dc`.

Regenerate with `pnpm exec tsx generator/dieselReport.ts`. The baseline is the first authored model (a new model: no earlier factory version existed), stored in `native/baseline.json` with the same annotations.

Canvases: side 190 x 44 px, front 30 x 44 px, 0.1 m a pixel, including empty space; origin top left, X right, Y down. Mapping: source x = Factory x / 0.95 + 9.45 (the drawing is scaled to the published 18.0 m over the buffers); the side canvas is 19 x 4.4 m, the front 3 x 4.4 m. The +X face plots (half width - z, height - y), the -X face (half width + z, height - y), both against the one shared `x_both` BMP; both sides plot the source x against the one shared `z_both` BMP, so the -Z elevation is mirrored relative to an outside observer.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Actual GLB vertices are selected by named scope triangle ranges; bounds include occluded vertices. Native BMPs, never the enhanced `_4x` textures, define the measurements.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| x_front | 9 | 0.819 | 0.311 |
| x_rear | 9 | 0.819 | 0.311 |
| z_right | 9 | 0.600 | 0.160 |
| All | 27 | 0.746 | 0.261 |

One pixel is 3.333 pp horizontally at the front, 0.526 pp horizontally at the sides and 2.273 pp vertically. Rows with a tolerance above about one pixel are deliberate departures, explained in their uncertainty column.

Annotated views (generated locally, not committed):

- x_front: [native](../../export/review/csd-t679/x_front-native.svg), [model](../../export/review/csd-t679/x_front-model.svg)
- x_rear: [native](../../export/review/csd-t679/x_rear-native.svg), [model](../../export/review/csd-t679/x_rear-model.svg)
- z_right: [native](../../export/review/csd-t679/z_right-native.svg), [model](../../export/review/csd-t679/z_right-model.svg)
- [Three-quarter thumbnail](../../export/thumbs/proc-vehicle-csd-t679-0.png)

| ID | Native pixel edges | Reference | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---:|---:|---|
| F01 | 0, 6, 30, 15 | photo 3.7, 11, 26.3, 17.9 | `body/front-cab/nose/skin/left-seal`, `body/front-cab/nose/skin/right-seal` | 12.333, 25.000, 75.333, 15.682 | 12.154, 25.409, 75.692, 15.318 | -0.179, 0.409, 0.358, -0.364 | 0.492 | 0.328 | Photograph, about 5 cm; the native box is kept for the record. |
| B01 | 0, 6, 30, 15 | photo 3.7, 11, 26.3, 17.9 | `body/rear-cab/nose/skin/left-seal`, `body/rear-cab/nose/skin/right-seal` | 12.333, 25.000, 75.333, 15.682 | 12.154, 25.409, 75.692, 15.318 | -0.179, 0.409, 0.358, -0.364 | 0.492 | 0.328 | Photograph, about 5 cm; the native box is kept for the record. |
| F02 | 0, 7, 14, 14 | photo 3.9, 11.2, 14.5, 17.7 | `body/front-cab/nose/skin/left-pane` | 13.000, 25.455, 35.333, 14.773 | 12.845, 25.864, 35.463, 14.409 | -0.155, 0.409, 0.130, -0.364 | 1.177 | 0.264 | Photograph, about 5 cm; the native box is kept for the record. |
| B02 | 0, 7, 14, 14 | photo 3.9, 11.2, 14.5, 17.7 | `body/rear-cab/nose/skin/left-pane` | 13.000, 25.455, 35.333, 14.773 | 12.845, 25.864, 35.463, 14.409 | -0.155, 0.409, 0.130, -0.364 | 1.177 | 0.264 | Photograph, about 5 cm; the native box is kept for the record. |
| F03 | 16, 7, 30, 14 | photo 15.5, 11.2, 26.1, 17.7 | `body/front-cab/nose/skin/right-pane` | 51.667, 25.455, 35.333, 14.773 | 51.693, 25.864, 35.463, 14.409 | 0.026, 0.409, 0.130, -0.364 | 0.672 | 0.232 | Photograph, about 5 cm; the native box is kept for the record. |
| B03 | 16, 7, 30, 14 | photo 15.5, 11.2, 26.1, 17.7 | `body/rear-cab/nose/skin/right-pane` | 51.667, 25.455, 35.333, 14.773 | 51.693, 25.864, 35.463, 14.409 | 0.026, 0.409, 0.130, -0.364 | 0.672 | 0.232 | Photograph, about 5 cm; the native box is kept for the record. |
| F04 | 14, 1, 16, 3 | photo 13.1, 4.7, 16.9, 8.5 | `body/front-cab/headlight/lens`, `body/front-cab/headlight/barrel` | 43.667, 10.682, 12.667, 8.636 | 43.467, 10.659, 13.067, 8.909 | -0.200, -0.023, 0.400, 0.273 | 1.267 | 0.224 | Photograph, about 5 cm; the native box is kept for the record. |
| B04 | 14, 1, 16, 3 | photo 13.1, 4.7, 16.9, 8.5 | `body/rear-cab/headlight/lens`, `body/rear-cab/headlight/barrel` | 43.667, 10.682, 12.667, 8.636 | 43.467, 10.659, 13.067, 8.909 | -0.200, -0.023, 0.400, 0.273 | 1.267 | 0.224 | Photograph, about 5 cm; the native box is kept for the record. |
| F05 | 0, 19, 30, 25 | photo 0.2, 4.5, 29.8, 21.6 | `body/front-cab/nose/skin/cream` | 0.667, 10.227, 98.667, 38.864 | 0.707, 10.568, 98.586, 38.523 | 0.040, 0.341, -0.081, -0.341 | 0.000 | 0.201 | Photograph, about 5 cm; the native box is kept for the record. |
| B05 | 0, 19, 30, 25 | photo 0.2, 4.5, 29.8, 21.6 | `body/rear-cab/nose/skin/cream` | 0.667, 10.227, 98.667, 38.864 | 0.707, 10.568, 98.586, 38.523 | 0.040, 0.341, -0.081, -0.341 | 0.000 | 0.201 | Photograph, about 5 cm; the native box is kept for the record. |
| F06 | 0, 25, 30, 31 | photo 0, 21.6, 30, 27.5 | `body/front-cab/nose/skin/orange` | 0.000, 49.091, 100.000, 13.409 | 0.000, 49.091, 100.000, 14.318 | 0.000, -0.000, 0.000, 0.909 | 0.000 | 0.227 | Photograph, about 5 cm; the native box is kept for the record. |
| B06 | 0, 25, 30, 31 | photo 0, 21.6, 30, 27.5 | `body/rear-cab/nose/skin/orange` | 0.000, 49.091, 100.000, 13.409 | 0.000, 49.091, 100.000, 14.318 | 0.000, -0.000, 0.000, 0.909 | 0.000 | 0.227 | Photograph, about 5 cm; the native box is kept for the record. |
| F07 | 0, 32, 30, 34 | photo 0, 27.5, 30, 32 | `body/front-cab/nose/fittings/brown-band` | 0.000, 62.500, 100.000, 10.227 | 0.000, 63.409, 100.000, 9.545 | 0.000, 0.909, 0.000, -0.682 | 0.000 | 0.398 | Photograph, about 5 cm; the native box is kept for the record. |
| B07 | 0, 32, 30, 34 | photo 0, 27.5, 30, 32 | `body/rear-cab/nose/fittings/brown-band` | 0.000, 62.500, 100.000, 10.227 | 0.000, 63.409, 100.000, 9.545 | 0.000, 0.909, 0.000, -0.682 | 0.000 | 0.398 | Photograph, about 5 cm; the native box is kept for the record. |
| F08 | 5, 32, 7, 34 | photo 5.1, 28.8, 7.3, 31 | `body/front-cab/nose/fittings/lamps/left-lamp` | 17.000, 65.455, 7.333, 5.000 | 16.600, 64.977, 8.267, 5.636 | -0.400, -0.477, 0.933, 0.636 | 3.079 | 0.612 | Photograph, about 5 cm; the native box is kept for the record. |
| B08 | 5, 32, 7, 34 | photo 5.1, 28.8, 7.3, 31 | `body/rear-cab/nose/fittings/lamps/left-lamp` | 17.000, 65.455, 7.333, 5.000 | 16.600, 64.977, 8.267, 5.636 | -0.400, -0.477, 0.933, 0.636 | 3.079 | 0.612 | Photograph, about 5 cm; the native box is kept for the record. |
| F09 | 0, 35, 30, 44 | photo 0.3, 32.1, 29.7, 40.2 | `front-end-gear/apron` | 1.000, 72.955, 98.000, 18.409 | 0.733, 72.955, 98.533, 18.864 | -0.267, -0.000, 0.533, 0.455 | 0.682 | 0.314 | Photograph, about 5 cm; the native box is kept for the record. |
| B09 | 0, 35, 30, 44 | photo 0.3, 32.1, 29.7, 40.2 | `rear-end-gear/apron` | 1.000, 72.955, 98.000, 18.409 | 0.733, 72.955, 98.533, 18.864 | -0.267, -0.000, 0.533, 0.455 | 0.682 | 0.314 | Photograph, about 5 cm; the native box is kept for the record. |
| R01 | 7, 7, 11, 14 | photo 7.3, 11.2, 10.4, 17.7 | `body/rear-cab/nose/skin/right-quarter-pane` | 3.842, 25.455, 1.632, 14.773 | 3.919, 25.866, 1.710, 14.407 | 0.077, 0.411, 0.078, -0.366 | 1.050 | 0.233 | Photograph, about 5 cm; the native box is kept for the record. |
| R09 | 12, 7, 17, 14 | photo 11.5, 11.3, 17.6, 18 | `body/rear-cab/nose/fittings/right-cab-window/glass` | 6.053, 25.682, 3.211, 15.227 | 6.014, 25.636, 3.263, 15.250 | -0.038, -0.045, 0.052, 0.023 | 0.852 | 0.040 | Photograph, about 5 cm; the native box is kept for the record. |
| R02 | 20, 7, 26, 14 | photo 19.9, 11.5, 24.4, 17.9 | `body/sides/right-side/rear-end/door/window` | 10.474, 26.136, 2.368, 14.545 | 10.474, 26.545, 2.393, 14.091 | 0.000, 0.409, 0.025, -0.455 | 0.629 | 0.222 | Photograph, about 5 cm; the native box is kept for the record. |
| R03 | 30, 8, 51, 25 | photo 28.4, 12.6, 52.1, 24.9 | `body/sides/right-side/shutters` | 14.947, 28.636, 12.474, 27.955 | 14.956, 28.659, 12.476, 27.932 | 0.008, 0.023, 0.003, -0.023 | 0.132 | 0.014 | Photograph, about 5 cm; the native box is kept for the record. |
| R04 | 58, 6, 131, 19 | photo 59.7, 11.5, 135.7, 20.5 | `body/sides/right-side/filter-window/frame` | 31.421, 26.136, 40.000, 20.455 | 31.438, 26.182, 39.983, 20.386 | 0.017, 0.045, -0.017, -0.068 | 0.284 | 0.037 | Photograph, about 5 cm; the native box is kept for the record. |
| R05 | 155, 5, 161, 31 | photo 155, 6.5, 161, 27 | `body/sides/ladder` | 81.579, 14.773, 3.158, 46.591 | 81.720, 13.993, 2.903, 47.612 | 0.141, -0.780, -0.255, 1.021 | 0.831 | 0.549 | Photograph, about 5 cm; the native box is kept for the record. |
| R06 | 91, 24, 99, 27 | photo 90.4, 22.9, 98.1, 25.6 | `body/sides/right-side/number-plate` | 47.579, 52.045, 4.053, 6.136 | 47.715, 51.932, 4.044, 6.250 | 0.136, -0.114, -0.008, 0.114 | 1.373 | 0.093 | Photograph, about 5 cm; the native box is kept for the record. |
| R07 | 6, 32, 184, 34 | photo 3.4, 27.5, 185.6, 32 | `body/shell/right-wall/brown-band`, `body/front-cab/nose/fittings/brown-band`, `body/rear-cab/nose/fittings/brown-band` | 1.789, 62.500, 95.895, 10.227 | 1.814, 62.386, 95.845, 10.568 | 0.025, -0.114, -0.050, 0.341 | 0.132 | 0.132 | Photograph, about 5 cm; the native box is kept for the record. |
| R08 | 74, 35, 115, 42 | photo 77.5, 33, 111.1, 41.1 | `underframe/fuel-tank` | 40.789, 75.000, 17.684, 18.409 | 40.806, 75.000, 17.690, 18.864 | 0.017, -0.000, 0.006, 0.455 | 0.114 | 0.119 | Photograph, about 5 cm; the native box is kept for the record. |
