# CD 460 motor car native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/emu460.ts`, `generator/emuClassicKit.ts`, `generator/emuComparison.ts`, `generator/emuReport.ts`.
**See also** - [source notes](SOURCES.md), [older Czech electric units](../../docs/models/czech-emus-classic.md).

Model geometry revision (SHA-256 of comparison GLB): `ca564c2cf08c2e6c3d13345016f0ab7b0e08b5a4c6bd93f662d688040f3ae837`.

Regenerate with `pnpm exec tsx generator/emuReport.ts cd_460`. The baseline is the first authored geometry (`native/cd_460/baseline.json`); baseline and final use the same annotations. Built with `unit=motorCar`, `livery=cd` of `proc-vehicle-cd-460`.

Canvases: sides 25 x 5 m (250 x 50 px), ends 3 x 5 m (30 x 50 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * (24.300 - (Factory X + 12.050)): the BMP has the cab at column 0, the model at +X; both sides use the same mapping, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (5 - y), physical heights: no scale is undone.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_inc, right | 13 | 0.114 | 1.857 |
| x_dec, front | 8 | 1.245 | 1.535 |
| x_inc, rear | 2 | 1.000 | 1.000 |
| All | 23 | 0.585 | 1.671 |

With the documented scales undone (side lengths / 1.0000, model heights / 1.0000, end-view widths / 1.0000: the published dimensions against the XML's), the final MAE is 1.671 pp over the same 23 boxes; the residual left is the transfer itself.

One pixel is 0.400 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.000 pp vertically.

Annotated views (generated locally, not committed):

- z_inc, right: [native](../../export/review/cd_460/z_inc-right-native.svg), [model](../../export/review/cd_460/z_inc-right-model.svg)
- x_dec, front: [native](../../export/review/cd_460/x_dec-front-native.svg), [model](../../export/review/cd_460/x_dec-front-model.svg)
- x_inc, rear: [native](../../export/review/cd_460/x_inc-rear-native.svg), [model](../../export/review/cd_460/x_inc-rear-model.svg)
- [Three-quarter view](../../export/review/cd_460/three-quarter-front.png), [thumbnail](../../export/thumbs/proc-vehicle-cd-460.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| S01 | z_inc, right | cab side window | 3, 19, 11, 26 | `cab/side-windows/facets-1` | 1.200, 38.000, 3.200, 14.000 | 3.438, 39.600, 3.917, 13.400 | 2.238, 1.600, 0.717, -0.600 | 0.010 | 1.289 | The photographs show the side window behind the face from 0.9 to 1.84 m; the drawing's lies on the raked front. The tolerance is that difference. |
| S02 | z_inc, right | cab door outline | 18, 18, 26, 39 | `body/right-side/cab-door/outline` | 7.200, 36.000, 3.200, 42.000 | 8.000, 38.600, 2.400, 36.600 | 0.800, 2.600, -0.800, -5.400 | 0.010 | 2.400 | The photographs (460 075, 071, 084) show the door's head at 3.06 m, under the eave at 3.09 m, and its foot at 1.2 m; the drawing's door is taller. The tolerance is that difference. |
| S03 | z_inc, right | window 1 frame | 42, 19, 55, 30 | `body/right-side/windows/window-1/frame` | 16.800, 38.000, 5.200, 22.000 | 17.240, 40.000, 4.840, 20.000 | 0.440, 2.000, -0.360, -2.000 | 0.000 | 1.200 | The photographs show the windows from 2.0 to 3.0 m, 1.26 m wide and 1.72 m apart; the drawing's stand 0.1 m higher and are wider. The tolerance is that difference. |
| S04 | z_inc, right | luggage door outline | 64, 18, 79, 41 | `body/right-side/luggage-door/outline` | 25.600, 36.000, 6.000, 46.000 | 27.120, 38.600, 4.640, 37.800 | 1.520, 2.600, -1.360, -8.200 | 0.025 | 3.420 | The photographs (460 075, 071, 084) show the door's head at 3.06 m, under the eave at 3.09 m, and its foot at 1.2 m; the drawing's door is taller and 0.3 m wider. The tolerance is that difference. |
| S05 | z_inc, right | door 1 outline | 92, 18, 103, 39 | `body/right-side/doors/door-1/outline` | 36.800, 36.000, 4.400, 42.000 | 38.800, 38.800, 3.160, 37.200 | 2.000, 2.800, -1.240, -4.800 | 0.000 | 2.710 | The photographs (460 075, 071, 084) show the door's head at 3.06 m, under the eave at 3.09 m, and its foot at 1.2 m; the drawing's door is taller, 0.3 m wider and 0.45 m further forward. The tolerance is that difference. |
| S06 | z_inc, right | grille | 105, 18, 114, 38 | `body/right-side/grille/panel` | 42.000, 36.000, 3.600, 40.000 | 43.520, 38.800, 2.440, 32.400 | 1.520, 2.800, -1.160, -7.600 | 0.000 | 3.270 | The photographs show the grille from 10.88 to 11.49 m, 1.44 to 3.06 m high; the drawing's is wider and longer. The tolerance is that difference. |
| S07 | z_inc, right | window 2 frame | 117, 19, 130, 30 | `body/right-side/windows/window-2/frame` | 46.800, 38.000, 5.200, 22.000 | 47.080, 40.000, 5.000, 20.000 | 0.280, 2.000, -0.200, -2.000 | 0.000 | 1.120 | Native pixel edge estimate; +/- one pixel. |
| S08 | z_inc, right | window 4 frame | 151, 19, 164, 30 | `body/right-side/windows/window-4/frame` | 60.400, 38.000, 5.200, 22.000 | 60.920, 40.000, 5.040, 20.000 | 0.520, 2.000, -0.160, -2.000 | 0.000 | 1.170 | The photographs show the windows from 2.0 to 3.0 m, 1.26 m wide and 1.72 m apart; the drawing's stand 0.1 m higher and are wider. The tolerance is that difference. |
| S09 | z_inc, right | window 7 frame | 202, 19, 215, 30 | `body/right-side/windows/window-7/frame` | 80.800, 38.000, 5.200, 22.000 | 81.600, 40.000, 5.000, 20.000 | 0.800, 2.000, -0.200, -2.000 | 0.000 | 1.250 | The photographs show the windows from 2.0 to 3.0 m, 1.26 m wide and 1.72 m apart; the drawing's stand 0.1 m higher and are wider. The tolerance is that difference. |
| S10 | z_inc, right | window 8 (narrow) frame | 219, 19, 226, 30 | `body/right-side/windows/window-8/frame` | 87.600, 38.000, 2.800, 22.000 | 87.800, 40.000, 2.280, 20.000 | 0.200, 2.000, -0.520, -2.000 | 0.000 | 1.180 | The photographs show the windows from 2.0 to 3.0 m, 1.26 m wide and 1.72 m apart; the drawing's stand 0.1 m higher and are wider. The tolerance is that difference. |
| S11 | z_inc, right | door 2 outline | 230, 18, 240, 39 | `body/right-side/doors/door-2/outline` | 92.000, 36.000, 4.000, 42.000 | 92.400, 38.800, 3.200, 37.200 | 0.400, 2.800, -0.800, -4.800 | 0.000 | 2.200 | The photographs (460 075, 071, 084) show the door's head at 3.06 m, under the eave at 3.09 m, and its foot at 1.2 m; the drawing's door is taller. The tolerance is that difference. |
| S12 | z_inc, right | sign beside the cab (CD emblem in the BMP) | 44, 33, 50, 36 | `body/right-side/suburban-sign` | 17.600, 66.000, 2.400, 6.000 | 14.160, 66.905, 1.680, 8.189 | -3.440, 0.905, -0.720, 2.189 | 0.939 | 1.814 | On the photographs of 460 071 and 084 the round S of the Ostrava system stands here, 0.42 m across; the drawing has the CD emblem. The tolerance is that difference. |
| S13 | z_inc, right | equipment skirt | 59, 41, 189, 47 | `underframe/equipment-skirt` | 23.600, 82.000, 52.000, 12.000 | 23.000, 81.160, 52.800, 14.240 | -0.600, -0.840, 0.800, 2.240 | 0.500 | 1.120 | The photographs show the casing from 5.75 to 18.95 m, down to 0.23 m. The tolerance is that difference. |
| F01 | x_dec, front | windscreen pane (left in the BMP) | 5, 19, 14, 27 | `cab/windscreen/pane-1/rubber` | 16.667, 38.000, 30.000, 16.000 | 17.167, 39.600, 31.333, 13.600 | 0.500, 1.600, 1.333, -2.400 | 3.301 | 1.458 | The BMP paints the pane onto the chamfered corner; the model holds it on the flat face, 0.88 m from the centre line. |
| F02 | x_dec, front | windscreen pane (right in the BMP) | 16, 19, 25, 27 | `cab/windscreen/pane-2/rubber` | 53.333, 38.000, 30.000, 16.000 | 51.500, 39.600, 31.333, 13.600 | -1.833, 1.600, 1.333, -2.400 | 2.301 | 1.792 | The BMP paints the pane onto the chamfered corner; the model holds it on the flat face, 0.88 m from the centre line. |
| F03 | x_dec, front | top lamp | 13, 10, 17, 14 | `cab/top-lamp` | 43.333, 20.000, 13.333, 8.000 | 42.691, 22.515, 14.618, 8.771 | -0.642, 2.515, 1.284, 0.771 | 0.000 | 1.303 | The photographs show a round lamp 0.42 m across in the dome. The tolerance is that difference. |
| F04 | x_dec, front | grille box under the windscreen | 9, 28, 21, 32 | `cab/hatch` | 30.000, 56.000, 40.000, 8.000 | 30.000, 59.560, 40.000, 7.240 | -0.000, 3.560, 0.000, -0.760 | 0.000 | 1.080 | The photographs show the hatch from 1.66 to 2.02 m. The tolerance is that difference. |
| F05 | x_dec, front | lower grille | 9, 32, 21, 36 | `cab/lower-grille` | 30.000, 64.000, 40.000, 8.000 | 31.000, 67.100, 38.000, 6.200 | 1.000, 3.100, -2.000, -1.800 | 0.400 | 1.975 | The photographs show the grille from 1.335 to 1.645 m. The tolerance is that difference. |
| F06 | x_dec, front | red lamp (left in the BMP) | 3, 33, 5, 35 | `cab/lamps/right/tail` | 10.000, 66.000, 6.667, 4.000 | 12.271, 67.700, 8.124, 5.000 | 2.271, 1.700, 1.458, 1.000 | 1.133 | 1.607 | A 2 x 2 pixel lamp. |
| F07 | x_dec, front | head lamp (left in the BMP) | 6, 33, 8, 35 | `cab/lamps/right/head` | 20.000, 66.000, 6.667, 4.000 | 21.104, 67.700, 8.124, 5.000 | 1.104, 1.700, 1.458, 1.000 | 0.200 | 1.316 | A 2 x 2 pixel lamp. |
| F08 | x_dec, front | buffer (left in the BMP) | 3, 39, 8, 42 | `cab/buffers/buffers/right/head` | 10.000, 78.000, 16.667, 6.000 | 11.000, 75.800, 19.667, 6.800 | 1.000, -2.200, 3.000, 0.800 | 2.625 | 1.750 | Dark buffer on the dark beam. |
| R01 | x_inc, rear | end door leaves | 9, 19, 21, 34 | `rear-end/end-door/outline` | 30.000, 38.000, 40.000, 30.000 | 30.000, 38.000, 40.000, 30.000 | -0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Native pixel edge estimate; +/- one pixel. |
| R02 | x_inc, rear | marker lamp (left in the BMP) | 4, 35, 6, 37 | `rear-end/marker-lamps/sweep-1` | 13.333, 70.000, 6.667, 4.000 | 15.000, 71.000, 3.333, 2.000 | 1.667, 1.000, -3.333, -2.000 | 2.000 | 2.000 | A 2 x 2 pixel lamp. |
