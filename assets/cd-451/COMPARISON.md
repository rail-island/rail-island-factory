# CD 451 motor car native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/emu451.ts`, `generator/emuClassicKit.ts`, `generator/emuComparison.ts`, `generator/emuReport.ts`.
**See also** - [source notes](SOURCES.md), [older Czech electric units](../../docs/models/czech-emus-classic.md).

Model geometry revision (SHA-256 of comparison GLB): `599b62fff5711a48b48ecb73e0fe4cdc2cb79a745334f55d58882ba65e87a53b`.

Regenerate with `pnpm exec tsx generator/emuReport.ts cd_451`. The baseline is the first authored geometry (`native/cd_451/baseline.json`); baseline and final use the same annotations. Built with `unit=motorCar` of `proc-vehicle-cd-451`.

Canvases: sides 25 x 6 m (250 x 60 px), ends 3 x 6 m (30 x 60 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * (23.919 - (Factory X + 11.911)): the BMP has the cab at column 0, the model at +X; both sides use the same mapping, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (6 - y), physical heights: no scale is undone.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| em475_z_both, right | 15 | 0.501 | 1.772 |
| em475_x_inc, front | 7 | 2.287 | 3.438 |
| em475_x_dec, rear | 2 | 1.875 | 1.417 |
| All | 24 | 1.136 | 2.228 |

With the documented scales undone (side lengths / 0.9645, model heights / 1.0000, end-view widths / 1.0000: the published dimensions against the XML's), the final MAE is 2.059 pp over the same 24 boxes; the residual left is the transfer itself.

One pixel is 0.400 pp horizontally on the sides, 3.333 pp horizontally on the ends and 1.667 pp vertically.

Annotated views (generated locally, not committed):

- em475_z_both, right: [native](../../export/review/cd_451/em475_z_both-right-native.svg), [model](../../export/review/cd_451/em475_z_both-right-model.svg)
- em475_x_inc, front: [native](../../export/review/cd_451/em475_x_inc-front-native.svg), [model](../../export/review/cd_451/em475_x_inc-front-model.svg)
- em475_x_dec, rear: [native](../../export/review/cd_451/em475_x_dec-rear-native.svg), [model](../../export/review/cd_451/em475_x_dec-rear-model.svg)
- [Three-quarter view](../../export/review/cd_451/three-quarter-front.png), [thumbnail](../../export/thumbs/proc-vehicle-cd-451.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| S01 | em475_z_both, right | louvre 1 panel | 26, 28, 34, 36 | `body/right-side/louvres/louvre-1/panel` | 10.400, 46.667, 3.200, 13.333 | 10.223, 48.750, 3.067, 13.533 | -0.177, 2.083, -0.133, 0.200 | 0.121 | 0.648 | Native pixel edge estimate; +/- one pixel. |
| S02 | em475_z_both, right | louvre 3 panel | 44, 28, 52, 36 | `body/right-side/louvres/louvre-3/panel` | 17.600, 46.667, 3.200, 13.333 | 17.901, 48.750, 3.067, 13.533 | 0.301, 2.083, -0.133, 0.200 | 0.185 | 0.679 | Native pixel edge estimate; +/- one pixel. |
| S03 | em475_z_both, right | machine room door outline | 35, 36, 52, 47 | `body/right-side/machine-room-door/outline` | 14.000, 60.000, 6.800, 18.333 | 13.696, 46.083, 7.677, 33.533 | -0.304, -13.917, 0.877, 15.200 | 0.185 | 7.575 | Grey outline on grey; bottom edge +/- one pixel. |
| S04 | em475_z_both, right | window behind the louvres, frame | 55, 28, 62, 36 | `body/right-side/windows/cab-end-window/frame` | 22.000, 46.667, 2.800, 13.333 | 22.488, 48.883, 2.901, 13.350 | 0.488, 2.217, 0.101, 0.017 | 0.220 | 0.706 | Native pixel edge estimate; +/- one pixel. |
| S05 | em475_z_both, right | door 1 outline | 70, 31, 87, 55 | `body/right-side/doors/door-1/outline` | 28.000, 51.667, 6.800, 40.000 | 28.112, 53.767, 5.008, 36.117 | 0.112, 2.100, -1.792, -3.883 | 0.309 | 1.972 | Native pixel edge estimate; +/- one pixel. |
| S06 | em475_z_both, right | door 1, first window | 72, 37, 77, 46 | `body/right-side/doors/door-1/frame` | 28.800, 61.667, 2.000, 15.000 | 31.196, 61.000, 1.440, 15.333 | 2.396, -0.667, -0.560, 0.333 | 0.273 | 0.989 | Native pixel edge estimate; +/- one pixel. |
| S07 | em475_z_both, right | window 1 (small) frame | 93, 36, 101, 46 | `body/right-side/windows/window-1/frame` | 37.200, 60.000, 3.200, 16.667 | 36.172, 60.933, 3.179, 15.600 | -1.028, 0.933, -0.021, -1.067 | 0.359 | 0.762 | Native pixel edge estimate; +/- one pixel. |
| S08 | em475_z_both, right | window 2 frame | 105, 36, 117, 46 | `body/right-side/windows/window-2/frame` | 42.000, 60.000, 4.800, 16.667 | 41.079, 60.933, 4.336, 15.600 | -0.921, 0.933, -0.464, -1.067 | 0.416 | 0.846 | Native pixel edge estimate; +/- one pixel. |
| S09 | em475_z_both, right | window 4 frame | 137, 36, 149, 46 | `body/right-side/windows/window-4/frame` | 54.800, 60.000, 4.800, 16.667 | 52.907, 60.933, 3.977, 15.600 | -1.893, 0.933, -0.823, -1.067 | 0.529 | 1.179 | Native pixel edge estimate; +/- one pixel. |
| S10 | em475_z_both, right | window 6 (small) frame | 169, 36, 177, 46 | `body/right-side/windows/window-6/frame` | 67.600, 60.000, 3.200, 16.667 | 64.469, 60.933, 3.152, 15.600 | -3.131, 0.933, -0.048, -1.067 | 0.629 | 1.295 | Native pixel edge estimate; +/- one pixel. |
| S11 | em475_z_both, right | door 2 outline | 183, 31, 200, 55 | `body/right-side/doors/door-2/outline` | 73.200, 51.667, 6.800, 40.000 | 70.561, 53.767, 5.162, 36.117 | -2.639, 2.100, -1.638, -3.883 | 0.711 | 2.565 | Native pixel edge estimate; +/- one pixel. |
| S12 | em475_z_both, right | inner end window 1 frame | 207, 29, 213, 39 | `body/right-side/windows/window-7/frame` | 82.800, 48.333, 2.400, 16.667 | 78.508, 49.900, 2.959, 15.533 | -4.292, 1.567, 0.559, -1.133 | 0.757 | 1.888 | Native pixel edge estimate; +/- one pixel. |
| S13 | em475_z_both, right | inner end window 2 frame | 216, 29, 228, 39 | `body/right-side/windows/window-8/frame` | 86.400, 48.333, 4.800, 16.667 | 83.369, 49.900, 4.340, 15.533 | -3.031, 1.567, -0.460, -1.133 | 0.810 | 1.548 | Native pixel edge estimate; +/- one pixel. |
| S14 | em475_z_both, right | luggage door outline | 232, 28, 245, 49 | `body/right-side/doors/luggage-door/outline` | 92.800, 46.667, 5.200, 35.000 | 88.809, 46.667, 5.247, 32.667 | -3.991, -0.000, 0.047, -2.333 | 0.871 | 1.593 | Grey outline on grey; +/- one pixel. |
| S15 | em475_z_both, right | roof ventilator housing | 92, 17, 181, 21 | `roof-equipment/ventilator` | 36.800, 28.333, 35.600, 6.667 | 34.439, 30.750, 33.697, 9.333 | -2.361, 2.417, -1.903, 2.667 | 1.143 | 2.337 | The BMP shows its visible top; the model's measured bounds include its foot inside the roof. |
| F01 | em475_x_inc, front | windscreen (glass band of the nose) | 0, 28, 30, 35 | `body/nose/glass-band` | 0.000, 46.667, 100.000, 11.667 | 14.799, 49.767, 70.402, 11.900 | 14.799, 3.100, -29.598, 0.233 | 0.427 | 11.933 | Light glass on the BMP; the band's top +/- one pixel. |
| F02 | em475_x_inc, front | roof lamp housing | 10, 23, 20, 27 | `cab/top-lamp` | 33.333, 38.333, 33.333, 6.667 | 36.000, 34.250, 28.000, 9.667 | 2.667, -4.083, -5.333, 3.000 | 2.917 | 3.771 | Dark housing; the photographs put its mouth at 3.37 to 3.69 m, its back rising to 3.95 m. |
| F03 | em475_x_inc, front | lamp pod (left in the BMP), white lens | 2, 44, 4, 46 | `cab/lamp-pods/right/head/lens` | 6.667, 73.333, 6.667, 3.333 | 7.690, 73.745, 6.221, 3.110 | 1.023, 0.412, -0.446, -0.223 | 2.042 | 0.526 | A 2 x 2 pixel lens; the model's round lens is 0.3 m across. |
| F04 | em475_x_inc, front | lamp pod (left in the BMP), red lens | 3, 47, 4, 49 | `cab/lamp-pods/right/tail/lens` | 10.000, 78.333, 3.333, 3.333 | 8.222, 81.078, 4.490, 2.245 | -1.778, 2.744, 1.156, -1.089 | 1.542 | 1.692 | A 1 x 2 pixel lens. |
| F05 | em475_x_inc, front | lamp pod (left in the BMP) | 1, 42, 6, 49 | `cab/lamp-pods/right` | 3.333, 70.000, 16.667, 11.667 | 2.326, 71.593, 17.733, 14.051 | -1.007, 1.593, 1.067, 2.385 | 1.667 | 1.513 | Native pixel edge estimate; +/- one pixel. |
| F06 | em475_x_inc, front | CD emblem | 13, 41, 18, 45 | `cab/emblem` | 43.333, 68.333, 16.667, 6.667 | 40.250, 70.335, 19.275, 5.829 | -3.083, 2.001, 2.608, -0.837 | 2.163 | 2.133 | Native pixel edge estimate; +/- one pixel. |
| F07 | em475_x_inc, front | coupler head | 12, 48, 18, 55 | `cab/coupler/head` | 40.000, 80.000, 20.000, 11.667 | 41.000, 82.500, 19.333, 5.833 | 1.000, 2.500, -0.667, -5.833 | 5.250 | 2.500 | Mechanical constraint: the Scharfenberg head is 0.34 m wide (emuParts centreCoupler); the BMP paints the whole draw gear dark on the dark apron. |
| R01 | em475_x_dec, rear | end door outline | 10, 26, 21, 45 | `rear-end/end-door/outline` | 33.333, 43.333, 36.667, 31.667 | 33.333, 44.667, 33.333, 31.667 | 0.000, 1.333, -3.333, -0.000 | 2.500 | 1.167 | Native pixel edge estimate; +/- one pixel. |
| R02 | em475_x_dec, rear | marker lamp (left in the BMP) | 6, 43, 8, 44 | `rear-end/marker-lamps/sweep-1` | 20.000, 71.667, 6.667, 1.667 | 16.667, 71.667, 3.333, 1.667 | -3.333, -0.000, -3.333, 0.000 | 1.250 | 1.667 | A 2 x 1 pixel lamp. |
