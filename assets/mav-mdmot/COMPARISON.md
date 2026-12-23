# MAV MDmot motor car native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/mavMdmot.ts`, `generator/unitComparison.ts`, `generator/unitReport.ts`.
**See also** - [source notes](SOURCES.md), [foreign multiple units](../../docs/models/foreign-units.md).

Model geometry revision (SHA-256 of comparison GLB): `75678f515dd099edbf095f5134225748226f0239e2c07d9efadf9cca820fed21`.

Regenerate with `pnpm exec tsx generator/unitReport.ts mav_mdmot`. The baseline is the geometry when the annotations were fixed (`native/mav_mdmot/baseline.json`); baseline and final use the same annotations. Built with `unit=motorCar` of `proc-vehicle-mav-mdmot`.

Canvases: sides 15 x 4 m (150 x 40 px), ends 3 x 4 m, including empty space, 0.1 m a pixel (an annotation with a metresPerRow field gives its canvas's row height). Origin top left; x right, y down. Side u = 10 * (Factory X + 7.500): the BMP's left end, the radiator hump's, at the model's -X; both sides use the same mapping, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + W / 20), front u = 10 * (W / 20 - z), W the end canvas's width in pixels. v = 10 * (H - y), physical heights: no scale is undone.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_both, right | 12 | 1.663 | 1.853 |
| x_both, front | 4 | 2.503 | 4.380 |
| All | 16 | 1.873 | 2.485 |

With the documented scales undone (side lengths / 1.0000, model heights / 1.0700, end-view widths / 1.0179: the published dimensions against the XML's), the final MAE is 1.728 pp over the same 16 boxes; the residual left is the transfer itself.

One pixel is 0.667 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.500 pp vertically.

Annotated views (generated locally, not committed):

- z_both, right: [native](../../export/review/mav_mdmot/z_both-right-native.svg), [model](../../export/review/mav_mdmot/z_both-right-model.svg)
- x_both, front: [native](../../export/review/mav_mdmot/x_both-front-native.svg), [model](../../export/review/mav_mdmot/x_both-front-model.svg)
- [Three-quarter view](../../export/review/mav_mdmot/three-quarter-front.png), [thumbnail](../../export/thumbs/proc-vehicle-mav-mdmot.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| P01 | z_both, right | cab side window at the hump end (frame) | 12, 12, 17, 19 | `body/right-side/windows/window-5/frame` | 8.000, 30.000, 3.333, 17.500 | 6.100, 23.625, 5.133, 19.525 | -1.900, -6.375, 1.800, 2.025 | 1.548 | 3.025 | Native pixel edge estimate; +/- one pixel. |
| P02 | z_both, right | double door at the hump end (outline) | 23, 11, 28, 29 | `body/right-side/doors/door-2/outline` | 15.333, 27.500, 3.333, 45.000 | 14.800, 23.500, 7.933, 47.500 | -0.533, -4.000, 4.600, 2.500 | 2.056 | 2.908 | The door's edges are inferred from its window and the handrail; +/- two pixels. |
| P03 | z_both, right | double door, window by the cab (frame) | 24, 12, 27, 19 | `body/right-side/doors/door-2/window-2/frame` | 16.000, 30.000, 2.000, 17.500 | 16.000, 26.500, 1.933, 16.650 | 0.000, -3.500, -0.067, -0.850 | 1.531 | 1.104 | Native pixel edge estimate; +/- one pixel. |
| P04 | z_both, right | double door, second window (frame) | 30, 12, 33, 19 | `body/right-side/doors/door-2/window/frame` | 20.000, 30.000, 2.000, 17.500 | 19.800, 26.500, 2.000, 16.650 | -0.200, -3.500, 0.000, -0.850 | 1.531 | 1.138 | Native pixel edge estimate; +/- one pixel. |
| P05 | z_both, right | machine room window 1 | 48, 12, 55, 19 | `body/right-side/windows/window-4/frame` | 32.000, 30.000, 4.667, 17.500 | 32.333, 26.825, 4.067, 16.400 | 0.333, -3.175, -0.600, -1.100 | 1.531 | 1.302 | Native pixel edge estimate; +/- one pixel. |
| P06 | z_both, right | wide blind window 1 | 58, 12, 69, 19 | `body/right-side/grilles/grille-2` | 38.667, 30.000, 7.333, 17.500 | 38.533, 26.825, 7.333, 16.400 | -0.133, -3.175, 0.000, -1.100 | 1.531 | 1.102 | Native pixel edge estimate; +/- one pixel. |
| P07 | z_both, right | machine room window 2 | 72, 12, 78, 19 | `body/right-side/windows/window-3/frame` | 48.000, 30.000, 4.000, 17.500 | 48.000, 26.825, 4.067, 16.400 | -0.000, -3.175, 0.067, -1.100 | 1.531 | 1.085 | Native pixel edge estimate; +/- one pixel. |
| P08 | z_both, right | wide blind window 2 | 81, 12, 92, 19 | `body/right-side/grilles/grille-1` | 54.000, 30.000, 7.333, 17.500 | 54.000, 26.825, 7.400, 16.400 | 0.000, -3.175, 0.067, -1.100 | 1.531 | 1.085 | Native pixel edge estimate; +/- one pixel. |
| P09 | z_both, right | machine room window 3 | 95, 12, 102, 19 | `body/right-side/windows/window-2/frame` | 63.333, 30.000, 4.667, 17.500 | 63.533, 26.825, 4.067, 16.400 | 0.200, -3.175, -0.600, -1.100 | 1.531 | 1.269 | Native pixel edge estimate; +/- one pixel. |
| P10 | z_both, right | leading cab's side window | 133, 12, 138, 19 | `body/right-side/windows/window-1/frame` | 88.667, 30.000, 3.333, 17.500 | 88.767, 23.625, 5.133, 19.525 | 0.100, -6.375, 1.800, 2.025 | 1.540 | 2.575 | Native pixel edge estimate; +/- one pixel. |
| P11 | z_both, right | radiator louvre on the hump | 46, 5, 54, 10 | `body/right-side/roof-louvres/louvre-1` | 30.667, 12.500, 5.333, 12.500 | 29.867, 7.250, 5.600, 14.000 | -0.800, -5.250, 0.267, 1.500 | 1.349 | 1.954 | Native pixel edge estimate; +/- one pixel. |
| P12 | z_both, right | red body band | 12, 11, 138, 29 | `body/red-band` | 8.000, 27.500, 84.000, 45.000 | 6.033, 22.438, 87.933, 48.800 | -1.967, -5.062, 3.933, 3.800 | 2.740 | 3.691 | The band's ends meet the cab fronts' shading; +/- two pixels at the ends. |
| F01 | x_both, front | windscreens (frame) | 4, 12, 28, 18 | `front-end/windscreens` | 13.333, 30.000, 80.000, 15.000 | 5.991, 23.000, 88.017, 20.250 | -7.342, -7.000, 8.017, 5.250 | 3.847 | 6.902 | Native pixel edge estimate; +/- one pixel. |
| F02 | x_both, front | number plate | 12, 23, 21, 26 | `front-end/number-plate` | 40.000, 57.500, 30.000, 7.500 | 33.833, 57.750, 32.333, 5.250 | -6.167, 0.250, 2.333, -2.250 | 1.057 | 2.750 | Native pixel edge estimate; +/- one pixel. |
| F03 | x_both, front | cream lamp band | 2, 23, 30, 28 | `front-end/lamp-panel` | 6.667, 57.500, 93.333, 12.500 | 6.167, 52.300, 87.667, 15.775 | -0.500, -5.200, -5.667, 3.275 | 2.437 | 3.660 | The band's rounded corners are shaded; +/- two pixels across. |
| F04 | x_both, front | roof headlight housing | 14, 4, 18, 10 | `front-end/top-lamp` | 46.667, 10.000, 13.333, 15.000 | 41.667, 5.000, 16.667, 11.500 | -5.000, -5.000, 3.333, -3.500 | 2.671 | 4.208 | A small painted housing; its depth on the roof is not drawn. |
