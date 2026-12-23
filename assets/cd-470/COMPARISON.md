# CD 470 motor car native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/emu470.ts`, `generator/emuClassicKit.ts`, `generator/emuComparison.ts`, `generator/emuReport.ts`.
**See also** - [source notes](SOURCES.md), [older Czech electric units](../../docs/models/czech-emus-classic.md).

Model geometry revision (SHA-256 of comparison GLB): `8005a68d5e5a7f999717c0851dd85753a3e5e7e3fc314ca8e1ce17559cbf543b`.

Regenerate with `pnpm exec tsx generator/emuReport.ts cd_470`. The baseline is the first authored geometry (`native/cd_470/baseline.json`); baseline and final use the same annotations. Built with `unit=motorCar` of `proc-vehicle-cd-470`.

Canvases: sides 25 x 6 m (250 x 60 px), ends 3 x 6 m (30 x 60 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * (26.184 - (Factory X + 12.984)): the BMP has the cab at column 0, the model at +X; both sides use the same mapping, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (6 - y), physical heights: no scale is undone.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_both, right | 13 | 1.453 | 2.350 |
| x_inc, front | 7 | 0.427 | 2.890 |
| x_dec, rear | 1 | 0.000 | 0.000 |
| All | 21 | 1.042 | 2.418 |

With the documented scales undone (side lengths / 1.0776, model heights / 1.0000, end-view widths / 1.0000: the published dimensions against the XML's), the final MAE is 1.829 pp over the same 21 boxes; the residual left is the transfer itself.

One pixel is 0.400 pp horizontally on the sides, 3.333 pp horizontally on the ends and 1.667 pp vertically.

Annotated views (generated locally, not committed):

- z_both, right: [native](../../export/review/cd_470/z_both-right-native.svg), [model](../../export/review/cd_470/z_both-right-model.svg)
- x_inc, front: [native](../../export/review/cd_470/x_inc-front-native.svg), [model](../../export/review/cd_470/x_inc-front-model.svg)
- x_dec, rear: [native](../../export/review/cd_470/x_dec-rear-native.svg), [model](../../export/review/cd_470/x_dec-rear-model.svg)
- [Three-quarter view](../../export/review/cd_470/three-quarter-front.png), [thumbnail](../../export/thumbs/proc-vehicle-cd-470.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| S02 | z_both, right | cab door outline | 10, 28, 17, 51 | `body/right-side/cab-door/outline` | 4.000, 46.667, 2.800, 38.333 | 5.129, 46.667, 3.233, 37.500 | 1.129, -0.000, 0.433, -0.833 | 0.152 | 0.599 | Traced from the door's handrails; +/- one pixel. The model follows the photographs: the photographs put the door 0.2 to 0.3 m further back and lower. The tolerance is that difference. |
| S03 | z_both, right | louvre 1 (machine room) | 38, 29, 51, 47 | `body/right-side/louvres/louvre-1/panel` | 15.200, 48.333, 5.200, 30.000 | 13.275, 50.500, 4.871, 17.000 | -1.925, 2.167, -0.329, -13.000 | 0.396 | 4.355 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: the two louvres stand on the machine room doors, right side x 3.08 .. 4.21. The tolerance is that difference. |
| S04 | z_both, right | window 1 (small) frame | 54, 29, 59, 40 | `body/right-side/windows/window-1/frame` | 21.600, 48.333, 2.000, 18.333 | 24.439, 49.167, 2.931, 17.500 | 2.839, 0.833, 0.931, -0.833 | 0.458 | 1.359 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: the tall window stands at x 5.67 .. 6.35. The tolerance is that difference. |
| S05 | z_both, right | door 1 outline | 64, 34, 79, 56 | `body/right-side/doors/door-1/outline` | 25.600, 56.667, 6.000, 36.667 | 31.249, 56.333, 6.465, 35.333 | 5.649, -0.333, 0.465, -1.333 | 0.613 | 1.945 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: the photographs of both sides put this door 0.85 m further back, x 7.25 .. 8.75. The tolerance is that difference. |
| S06 | z_both, right | window 2 frame | 81, 36, 94, 47 | `body/right-side/windows/window-2/frame` | 32.400, 60.000, 5.200, 18.333 | 38.749, 60.000, 5.129, 18.333 | 6.349, -0.000, -0.071, 0.000 | 0.729 | 1.605 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: five equal windows from x 8.99, 1.528 m apart. The tolerance is that difference. |
| S07 | z_both, right | window 4 frame | 116, 36, 129, 47 | `body/right-side/windows/window-4/frame` | 46.400, 60.000, 5.200, 18.333 | 51.921, 60.000, 5.129, 18.333 | 5.521, -0.000, -0.071, 0.000 | 1.000 | 1.398 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: five equal windows from x 8.99, 1.528 m apart. The tolerance is that difference. |
| S08 | z_both, right | window 6 frame | 150, 36, 163, 47 | `body/right-side/windows/window-6/frame` | 60.000, 60.000, 5.200, 18.333 | 65.093, 60.000, 5.129, 18.333 | 5.093, -0.000, -0.071, 0.000 | 1.264 | 1.291 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: five equal windows from x 8.99, 1.528 m apart. The tolerance is that difference. |
| S09 | z_both, right | door 2 outline | 165, 34, 180, 56 | `body/right-side/doors/door-2/outline` | 66.000, 56.667, 6.000, 36.667 | 70.989, 56.333, 6.465, 35.333 | 4.989, -0.333, 0.465, -1.333 | 1.396 | 1.780 | Native pixel edge estimate; +/- one pixel. |
| S10 | z_both, right | window 7 frame | 186, 29, 194, 38 | `body/right-side/windows/window-7/frame` | 74.400, 48.333, 3.200, 15.000 | 80.170, 48.000, 2.931, 16.333 | 5.770, -0.333, -0.269, 1.333 | 1.504 | 1.926 | Native pixel edge estimate; +/- one pixel. The model's window is 1.2 pixels narrower. The tolerance is that difference. |
| S11 | z_both, right | window 8 frame | 197, 29, 210, 38 | `body/right-side/windows/window-8/frame` | 78.800, 48.333, 5.200, 15.000 | 84.911, 48.000, 5.172, 16.333 | 6.111, -0.333, -0.028, 1.333 | 1.628 | 1.951 | Native pixel edge estimate; +/- one pixel. |
| S12 | z_both, right | louvre 2 (inner end) | 214, 29, 222, 47 | `body/right-side/louvres/louvre-2/panel` | 85.600, 48.333, 3.200, 30.000 | 91.161, 48.000, 2.371, 15.333 | 5.561, -0.333, -0.829, -14.667 | 1.722 | 5.348 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: half as high in the photographs. The tolerance is that difference. |
| S13 | z_both, right | yellow band | 17, 27, 243, 33 | `body/yellow-band` | 6.800, 45.000, 90.400, 10.000 | 2.880, 44.958, 101.858, 10.000 | -3.920, -0.042, 11.458, -0.000 | 3.140 | 3.855 | The BMP starts the band behind the cab door; the model's body band starts at the cab section. The tolerance is that difference. |
| S14 | z_both, right | raised roof at the inner end | 214, 13, 243, 19 | `roof-equipment/raised-roof` | 85.600, 21.667, 11.600, 10.000 | 92.238, 21.667, 12.370, 15.167 | 6.638, 0.000, 0.770, 5.167 | 4.886 | 3.144 | The model follows the BMP, which draws it from column 214; the XML clips it from 22.6 m (column 226). The model's box has the same top and length and reaches 3.1 pixels lower, because its node takes in the roof side under the drawn strip. The tolerance is that difference. |
| F01 | x_inc, front | windscreen frame | 3, 24, 27, 35 | `cab/windscreen/frame` | 10.000, 40.000, 80.000, 18.333 | 17.046, 40.962, 65.909, 18.179 | 7.046, 0.962, -14.091, -0.154 | 0.030 | 5.563 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: 1.94 m wide in three photographs, the drawing 2.4 m. The tolerance is that difference. |
| F02 | x_inc, front | windscreen pane (left in the BMP) | 4, 25, 14, 34 | `cab/mask/window-1` | 13.333, 41.667, 33.333, 15.000 | 19.418, 42.183, 29.844, 15.800 | 6.085, 0.517, -3.489, 0.800 | 0.015 | 2.723 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: see F01. The tolerance is that difference. |
| F03 | x_inc, front | windscreen pane (right in the BMP) | 16, 25, 26, 34 | `cab/mask/window-2` | 53.333, 41.667, 33.333, 15.000 | 50.738, 42.183, 29.844, 15.800 | -2.595, 0.517, -3.489, 0.800 | 0.015 | 1.850 | Native pixel edge estimate; +/- one pixel. The model follows the photographs: see F01. The tolerance is that difference. |
| F04 | x_inc, front | top lamp | 13, 21, 17, 23 | `cab/top-lamp` | 43.333, 35.000, 13.333, 3.333 | 41.167, 36.500, 17.667, 4.000 | -2.167, 1.500, 4.333, 0.667 | 0.170 | 2.167 | A 4 x 2 pixel lamp. The model follows the photographs: 0.52 x 0.23 m in the photographs. |
| F05 | x_inc, front | white lamp (left in the BMP) | 2, 40, 4, 42 | `cab/lamps/right/upper` | 6.667, 66.667, 6.667, 3.333 | 4.200, 63.433, 12.933, 5.467 | -2.467, -3.233, 6.267, 2.133 | 1.333 | 3.525 | A 2 x 2 pixel lamp. The model's lamp has the size measured on the photographs of the face. The tolerance is that difference. |
| F06 | x_inc, front | red lamp (left in the BMP) | 2, 43, 4, 45 | `cab/lamps/right/lower` | 6.667, 71.667, 6.667, 3.333 | 4.200, 69.433, 12.933, 5.467 | -2.467, -2.233, 6.267, 2.133 | 1.417 | 3.275 | A 2 x 2 pixel lamp. The model's lamp has the size measured on the photographs of the face. The tolerance is that difference. |
| F07 | x_inc, front | yellow band | 0, 39, 30, 46 | `cab/mask/yellow-field` | 0.000, 65.000, 100.000, 11.667 | 0.000, 62.667, 100.000, 13.833 | 0.000, -2.333, 0.000, 2.167 | 0.011 | 1.125 | Native pixel edge estimate; +/- one pixel. The model's band follows the face measured on the photographs. The tolerance is that difference. |
| R01 | x_dec, rear | end door outline | 9, 27, 21, 46 | `rear-end/end-door/outline` | 30.000, 45.000, 40.000, 31.667 | 30.000, 45.000, 40.000, 31.667 | -0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Native pixel edge estimate; +/- one pixel. |
