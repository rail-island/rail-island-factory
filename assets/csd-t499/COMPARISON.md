# CSD T 499.0: native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors of `proc-vehicle-csd-t499` (the default build, vlakosimdb `csd_t499`).
**Code** - `generator/dieselComparison.ts`, `generator/dieselReport.ts`, `native/landmarks.json`.
**See also** - [source notes](SOURCES.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

Model geometry revision (SHA-256 of the comparison GLB): `53be4d24b662dba4c4ce2010273cbaedb8b95064f0314514553da0af01a6fbec`.

Regenerate with `pnpm exec tsx generator/dieselReport.ts`. The baseline is the first authored model (a new model: no earlier factory version existed), stored in `native/baseline.json` with the same annotations.

Canvases: side 180 x 50 px, front 30 x 50 px, 0.1 m a pixel, including empty space; origin top left, X right, Y down. Mapping: source x = Factory x + 8.75; the side canvas is 18 x 5 m, the front 3 x 5 m. The +X face plots (half width - z, height - y), the -X face (half width + z, height - y), both against the one shared `x_both` BMP; both sides plot the source x against the one shared `z_both` BMP, so the -Z elevation is mirrored relative to an outside observer.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Actual GLB vertices are selected by named scope triangle ranges; bounds include occluded vertices. Native BMPs, never the enhanced `_4x` textures, define the measurements.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| x_front | 10 | 1.099 | 0.460 |
| x_rear | 10 | 1.099 | 0.458 |
| z_right | 9 | 0.185 | 0.243 |
| All | 29 | 0.815 | 0.392 |

One pixel is 3.333 pp horizontally at the front, 0.556 pp horizontally at the sides and 2.000 pp vertically. Rows with a tolerance above about one pixel are deliberate departures, explained in their uncertainty column.

Annotated views (generated locally, not committed):

- x_front: [native](../../export/review/csd-t499/x_front-native.svg), [model](../../export/review/csd-t499/x_front-model.svg)
- x_rear: [native](../../export/review/csd-t499/x_rear-native.svg), [model](../../export/review/csd-t499/x_rear-model.svg)
- z_right: [native](../../export/review/csd-t499/z_right-native.svg), [model](../../export/review/csd-t499/z_right-model.svg)
- [Three-quarter thumbnail](../../export/thumbs/proc-vehicle-csd-t499.png)

| ID | Native pixel edges | Reference | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---:|---:|---|
| F01 | 1, 17, 14, 24 | photo 1.6, 14.2, 14.2, 21.9 | `front-cab/face/windscreen/left-pane` | 5.333, 28.400, 42.000, 15.400 | 4.886, 28.156, 42.908, 15.888 | -0.447, -0.244, 0.908, 0.488 | 0.982 | 0.522 | Native pixel edge estimate; +/- one pixel. Photo: the panes are 0.77 m deep, not 0.7, and end 0.2 m over the headlight. |
| B01 | 1, 17, 14, 24 | photo 1.6, 14.2, 14.2, 21.9 | `rear-cab/face/windscreen/left-pane` | 5.333, 28.400, 42.000, 15.400 | 4.886, 28.156, 42.908, 15.888 | -0.447, -0.244, 0.908, 0.488 | 0.982 | 0.522 | Native pixel edge estimate; +/- one pixel. Photo: the panes are 0.77 m deep, not 0.7, and end 0.2 m over the headlight. |
| F02 | 16, 17, 29, 24 | photo 15.8, 14.2, 28.4, 21.9 | `front-cab/face/windscreen/right-pane` | 52.667, 28.400, 42.000, 15.400 | 52.206, 28.156, 42.908, 15.888 | -0.461, -0.244, 0.908, 0.488 | 0.944 | 0.525 | Native pixel edge estimate; +/- one pixel. Photo: the panes are 0.77 m deep, not 0.7, and end 0.2 m over the headlight. |
| B02 | 16, 17, 29, 24 | photo 15.8, 14.2, 28.4, 21.9 | `rear-cab/face/windscreen/right-pane` | 52.667, 28.400, 42.000, 15.400 | 52.206, 28.156, 42.908, 15.888 | -0.461, -0.244, 0.908, 0.488 | 0.944 | 0.525 | Native pixel edge estimate; +/- one pixel. Photo: the panes are 0.77 m deep, not 0.7, and end 0.2 m over the headlight. |
| F03 | 12, 25, 18, 30 | photo 12.9, 24.2, 17.1, 28.2 | `front-cab/face/headlight/rim` | 43.000, 48.400, 14.000, 8.000 | 42.600, 48.027, 14.800, 8.745 | -0.400, -0.373, 0.800, 0.745 | 1.508 | 0.579 | Native pixel edge estimate; +/- one pixel. The central 'Kyklop' headlight. Photo: the headlight sits 0.1 m higher. |
| B03 | 12, 25, 18, 30 | photo 12.9, 24.2, 17.1, 28.2 | `rear-cab/face/headlight/rim` | 43.000, 48.400, 14.000, 8.000 | 42.600, 48.027, 14.800, 8.745 | -0.400, -0.373, 0.800, 0.745 | 1.508 | 0.579 | Native pixel edge estimate; +/- one pixel. The central 'Kyklop' headlight. Photo: the headlight sits 0.1 m higher. |
| F04 | 2, 25, 10, 26 | photo 2, 24, 11, 24.4 | `front-cab/face/grab-bars/left` | 6.667, 48.000, 30.000, 0.800 | 6.457, 48.002, 29.438, 1.134 | -0.210, 0.002, -0.562, 0.334 | 1.269 | 0.277 | Native pixel edge estimate; +/- one pixel. The grab bar under the left pane. Photo: the grab bar runs 0.1 m higher. |
| B04 | 2, 25, 10, 26 | photo 2, 24, 11, 24.4 | `rear-cab/face/grab-bars/left` | 6.667, 48.000, 30.000, 0.800 | 6.457, 48.002, 29.501, 1.129 | -0.210, 0.002, -0.499, 0.329 | 1.269 | 0.260 | Native pixel edge estimate; +/- one pixel. The grab bar under the left pane. Photo: the grab bar runs 0.1 m higher. |
| F05 | 0, 30, 30, 35 | photo 0, 28.8, 30, 34 | `body/shell/front/band-0` | 0.000, 57.600, 100.000, 10.400 | 0.000, 57.600, 100.000, 10.400 | 0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Livery band 1.5 .. 2.0 m (navy). Photo: the lower band lies 1.6 .. 2.12 m, on a frame 0.1 m higher. |
| B05 | 0, 30, 30, 35 | photo 0, 28.8, 30, 34 | `body/shell/rear/band-0` | 0.000, 57.600, 100.000, 10.400 | 0.000, 57.600, 100.000, 10.400 | 0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Livery band 1.5 .. 2.0 m (navy). Photo: the lower band lies 1.6 .. 2.12 m, on a frame 0.1 m higher. |
| F06 | 2, 32, 4, 34 | photo 2.2, 30.8, 4.6, 33.2 | `front-cab/face/lamps/tail-lamp` | 7.333, 61.600, 8.000, 4.800 | 7.045, 61.527, 8.243, 4.946 | -0.288, -0.073, 0.243, 0.146 | 1.100 | 0.187 | Native pixel edge estimate; +/- one pixel. Red lamp. Photo: the lamps stand 0.12 m higher. |
| B06 | 2, 32, 4, 34 | photo 2.2, 30.8, 4.6, 33.2 | `rear-cab/face/lamps/tail-lamp` | 7.333, 61.600, 8.000, 4.800 | 7.045, 61.527, 8.243, 4.946 | -0.288, -0.073, 0.243, 0.146 | 1.100 | 0.187 | Native pixel edge estimate; +/- one pixel. Red lamp. Photo: the lamps stand 0.12 m higher. |
| F07 | 5, 32, 7, 34 | photo 4.9, 30.8, 7.3, 33.2 | `front-cab/face/lamps/head-lamp` | 16.333, 61.600, 8.000, 4.800 | 15.879, 61.527, 8.243, 4.946 | -0.455, -0.073, 0.243, 0.146 | 1.055 | 0.229 | Native pixel edge estimate; +/- one pixel. White lamp. Photo: the lamps stand 0.12 m higher. |
| B07 | 5, 32, 7, 34 | photo 4.9, 30.8, 7.3, 33.2 | `rear-cab/face/lamps/head-lamp` | 16.333, 61.600, 8.000, 4.800 | 15.879, 61.527, 8.243, 4.946 | -0.455, -0.073, 0.243, 0.146 | 1.055 | 0.229 | Native pixel edge estimate; +/- one pixel. White lamp. Photo: the lamps stand 0.12 m higher. |
| F08 | 11, 35, 19, 38 | photo 11.3, 34.5, 18.7, 36.5 | `front-cab/face/number-plate` | 37.667, 69.000, 24.667, 4.000 | 37.167, 68.840, 25.667, 4.320 | -0.500, -0.160, 1.000, 0.320 | 0.925 | 0.495 | Native pixel edge estimate; +/- one pixel. Photo: the plate hangs 0.1 m higher. |
| B08 | 11, 35, 19, 38 | photo 11.3, 34.5, 18.7, 36.5 | `rear-cab/face/number-plate` | 37.667, 69.000, 24.667, 4.000 | 37.167, 68.840, 25.667, 4.320 | -0.500, -0.160, 1.000, 0.320 | 0.925 | 0.495 | Native pixel edge estimate; +/- one pixel. Photo: the plate hangs 0.1 m higher. |
| F09 | 3, 38, 9, 42 | native | `front-cab/lower-end/right-buffer/head` | 10.000, 76.000, 20.000, 8.000 | 12.000, 75.500, 17.667, 7.000 | 2.000, -0.500, -2.333, -1.000 | 0.958 | 1.458 | Native pixel edge estimate; +/- one pixel. Rectangular buffer head. |
| B09 | 3, 38, 9, 42 | native | `rear-cab/lower-end/right-buffer/head` | 10.000, 76.000, 20.000, 8.000 | 12.000, 75.500, 17.667, 7.000 | 2.000, -0.500, -2.333, -1.000 | 0.958 | 1.458 | Native pixel edge estimate; +/- one pixel. Rectangular buffer head. |
| F10 | 0, 43, 30, 47 | photo 0, 42, 30, 48.2 | `front-cab/lower-end/plough` | 0.000, 84.000, 100.000, 12.400 | 0.167, 83.600, 99.667, 12.800 | 0.167, -0.400, -0.333, 0.400 | 2.250 | 0.325 | Native pixel edge estimate; +/- one pixel. Photo: the plough reaches from 0.18 m up under the end box. |
| B10 | 0, 43, 30, 47 | photo 0, 42, 30, 48.2 | `rear-cab/lower-end/plough` | 0.000, 84.000, 100.000, 12.400 | 0.167, 83.600, 99.667, 12.800 | 0.167, -0.400, -0.333, 0.400 | 2.250 | 0.325 | Native pixel edge estimate; +/- one pixel. Photo: the plough reaches from 0.18 m up under the end box. |
| R01 | 9, 17, 14, 22 | photo 6.3, 15.3, 12.5, 21.7 | `sides/right-side/left-cab/cab-window` | 3.500, 30.600, 3.444, 12.800 | 3.472, 30.600, 3.444, 12.800 | -0.028, -0.000, -0.000, 0.000 | 0.000 | 0.007 | Native pixel edge estimate; +/- one pixel. Photo: the pane is about 0.6 m deep and wider, not 0.5 m. |
| R02 | 17, 17, 21, 22 | photo 15.3, 15.6, 20, 21.1 | `sides/right-side/left-cab/door/window` | 8.500, 31.200, 2.611, 11.000 | 8.583, 31.200, 2.500, 11.000 | 0.083, -0.000, -0.111, -0.000 | 0.083 | 0.049 | Native pixel edge estimate; +/- one pixel. The door's window. Photo: the pane is about 0.6 m deep and wider, not 0.5 m. |
| R03 | 25, 16, 51, 30 | photo 23.7, 15.8, 46.2, 27.3 | `sides/right-side/left-cab/yellow-bay/door`, `sides/right-side/left-cab/yellow-bay/door-2` | 13.167, 31.600, 12.500, 23.000 | 13.278, 31.200, 12.444, 24.600 | 0.111, -0.400, -0.056, 1.600 | 1.478 | 0.542 | Native pixel edge estimate; +/- one pixel. The louvred bay behind the cab. Photo: the louvres are 2.25 m long and end 0.3 m short of the belt. |
| R04 | 58, 17, 63, 22 | photo 53.9, 16.2, 59.5, 21 | `sides/right-side/windows/window-1` | 29.944, 32.400, 3.111, 9.600 | 29.917, 32.200, 3.139, 9.800 | -0.028, -0.200, 0.028, 0.200 | 0.000 | 0.114 | Native pixel edge estimate; +/- one pixel. Machine-room window. Photo: the four windows stand up to 0.65 m from their drawn places. |
| R05 | 78, 17, 83, 22 | photo 75.6, 16.2, 81.4, 21 | `sides/right-side/windows/window-2` | 42.000, 32.400, 3.222, 9.600 | 42.000, 32.200, 3.139, 9.800 | -0.000, -0.200, -0.083, 0.200 | 0.000 | 0.121 | Native pixel edge estimate; +/- one pixel. Machine-room window. Photo: the four windows stand up to 0.65 m from their drawn places. |
| R06 | 85, 17, 90, 22 | photo 86.8, 16.2, 92.5, 21 | `sides/right-side/windows/window-3` | 48.222, 32.400, 3.167, 9.600 | 48.222, 32.200, 3.139, 9.800 | -0.000, -0.200, -0.028, 0.200 | 0.000 | 0.107 | Native pixel edge estimate; +/- one pixel. Machine-room window. Photo: the four windows stand up to 0.65 m from their drawn places. |
| R07 | 102, 17, 107, 22 | photo 108.6, 16.2, 114.3, 21 | `sides/right-side/windows/window-4` | 60.333, 32.400, 3.167, 9.600 | 60.333, 32.200, 3.139, 9.800 | -0.000, -0.200, -0.028, 0.200 | 0.000 | 0.107 | Native pixel edge estimate; +/- one pixel. Machine-room window. Photo: the four windows stand up to 0.65 m from their drawn places. |
| R08 | 5, 30, 170, 35 | photo 2.2, 28.8, 172.8, 34 | `body/shell/side-right/band-0`, `body/shell/cab-right/band-0`, `body/shell/front/band-0`, `body/shell/rear/band-0` | 1.222, 57.600, 94.778, 10.400 | 1.222, 57.600, 94.778, 10.400 | 0.000, 0.000, -0.000, -0.000 | 0.000 | 0.000 | Livery band 1.5 .. 2.0 m (navy). Photo: the band lies 1.6 .. 2.12 m and the face stands forward at the belt. |
| R09 | 63, 40, 112, 47 | photo 61.5, 40.3, 114.7, 47.6 | `underframe/fuel-tank`, `underframe/air-drum`, `underframe/equipment-box` | 34.167, 80.600, 29.556, 14.600 | 34.444, 78.600, 29.278, 16.600 | 0.278, -2.000, -0.278, 2.000 | 0.100 | 1.139 | XML 'box' clip 6.3 .. 11.2, 0.3 .. 1.0 m. Photo: a tank, an air drum and a box, 5.3 m together. |
