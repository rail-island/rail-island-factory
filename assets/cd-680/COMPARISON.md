# CD 681 end car native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/emu471.ts`, `generator/emu680.ts`, `generator/emuComparison.ts`, `generator/emuReport.ts`.
**See also** - [source notes](SOURCES.md), [Czech electric units](../../docs/models/czech-emus.md).

Model geometry revision (SHA-256 of comparison GLB): `3b7b2fdab6cf0e48f652506011210d8a67158e53581b88bf98f6f06198d8183f`.

Regenerate with `pnpm exec tsx generator/emuReport.ts cd_681`. The baseline is the first authored geometry (`native/cd_681/baseline.json`); baseline and final use the same annotations. Built with `unit=endCar` of `proc-vehicle-cd-680`.

Canvases: sides 25 x 5 m (250 x 50 px), ends 3 x 5 m (30 x 50 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * (27.70 - (Factory X + 13.85)): the cab tip at column 0, the model at +X; both sides use the same mapping, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (5 - y), physical heights: no scale is undone.

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_inc, right | 15 | 1.748 | 3.360 |
| x_inc, front | 5 | 1.723 | 4.731 |
| x_dec, rear | 3 | 2.222 | 5.867 |
| All | 23 | 1.804 | 3.985 |

With the documented scales undone (side lengths / 1.1080, model heights / 1.0000, end-view widths / 0.9333: the published dimensions against the XML's), the final MAE is 3.240 pp over the same 23 boxes; the residual left is the transfer itself.

One pixel is 0.400 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.000 pp vertically.

Annotated views (generated locally, not committed):

- z_inc, right: [native](../../export/review/cd_681/z_inc-right-native.svg), [model](../../export/review/cd_681/z_inc-right-model.svg)
- x_inc, front: [native](../../export/review/cd_681/x_inc-front-native.svg), [model](../../export/review/cd_681/x_inc-front-model.svg)
- x_dec, rear: [native](../../export/review/cd_681/x_dec-rear-native.svg), [model](../../export/review/cd_681/x_dec-rear-model.svg)
- [Three-quarter view](../../export/review/cd_681/three-quarter-front.png), [thumbnail](../../export/thumbs/proc-vehicle-cd-680.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| P01 | z_inc, right | window 1 (short) glass | 63, 24, 69, 28 | `body/right-side/windows/window-1` | 25.200, 48.000, 2.400, 8.000 | 25.360, 50.600, 2.160, 10.100 | 0.160, 2.600, -0.240, 2.100 | 0.745 | 1.275 | The photographs show nine even windows 1.96 m apart, 1.24 m wide, from 1.965 to 2.47 m; the drawing's are uneven, narrower and higher. The tolerance is that difference. |
| P02 | z_inc, right | window 2 glass | 80, 24, 89, 28 | `body/right-side/windows/window-2` | 32.000, 48.000, 3.600, 8.000 | 29.680, 50.600, 4.960, 10.100 | -2.320, 2.600, 1.360, 2.100 | 0.961 | 2.095 | The photographs show nine even windows 1.96 m apart, 1.24 m wide, from 1.965 to 2.47 m; the drawing's are uneven, narrower and higher. The tolerance is that difference. |
| P03 | z_inc, right | window 5 glass | 134, 24, 143, 28 | `body/right-side/windows/window-5` | 53.600, 48.000, 3.600, 8.000 | 53.200, 50.600, 4.960, 10.100 | -0.400, 2.600, 1.360, 2.100 | 1.544 | 1.615 | The photographs show nine even windows 1.96 m apart, 1.24 m wide, from 1.965 to 2.47 m; the drawing's are uneven, narrower and higher. The tolerance is that difference. |
| P04 | z_inc, right | window 9 glass | 206, 24, 215, 28 | `body/right-side/windows/window-9` | 82.400, 48.000, 3.600, 8.000 | 84.560, 50.600, 4.960, 10.100 | 2.160, 2.600, 1.360, 2.100 | 2.322 | 2.055 | The photographs show nine even windows 1.96 m apart, 1.24 m wide, from 1.965 to 2.47 m; the drawing's are uneven, narrower and higher. The tolerance is that difference. |
| P05 | z_inc, right | entrance door outline | 236, 17, 246, 48 | `body/right-side/doors/door-1/outline` | 94.400, 34.000, 4.000, 62.000 | 104.160, 40.200, 4.040, 39.800 | 9.760, 6.200, 0.040, -22.200 | 2.682 | 9.550 | The photographs put the door's head at 2.99 m under the teal roof edge and its foot at the sill, below the drawing's. The tolerance is that difference. |
| P06 | z_inc, right | entrance door window | 239, 24, 242, 31 | `body/right-side/doors/door-1/window` | 95.600, 48.000, 1.200, 14.000 | 105.220, 51.400, 1.440, 10.800 | 9.620, 3.400, 0.240, -3.200 | 2.614 | 4.115 | The photographs show the door's pane level with the windows, lower than drawn. The tolerance is that difference. |
| P07 | z_inc, right | cab door outline | 28, 20, 35, 40 | `cab/right-cab-door/outline` | 11.200, 40.000, 2.800, 40.000 | 11.970, 42.632, 3.179, 33.707 | 0.770, 2.632, 0.379, -6.293 | 0.378 | 2.519 | The photographs show the cab door from 1.19 to 2.86 m between its two rails. The tolerance is that difference. |
| P08 | z_inc, right | CD emblem | 182, 33, 188, 38 | `body/right-side/emblem` | 72.800, 66.000, 2.400, 10.000 | 74.241, 68.801, 1.678, 6.595 | 1.441, 2.801, -0.722, -3.405 | 2.085 | 2.092 | The photographs show a smaller emblem, 0.33 m high. The tolerance is that difference. |
| P09 | z_inc, right | skirt panels between the bogies | 64, 43, 184, 47 | `body/right-side/skirt-panels` | 25.600, 86.000, 48.000, 8.000 | 27.920, 82.800, 51.080, 7.200 | 2.320, -3.200, 3.080, -0.800 | 2.098 | 2.350 | The panels' ends are measured on the photographs, whose bogies stand 19.0 m apart. The tolerance is that difference. |
| P10 | z_inc, right | sign by the door | 230, 24, 232, 28 | `body/right-side/signs` | 92.000, 48.000, 0.800, 8.000 | 101.840, 51.200, 0.720, 7.600 | 9.840, 3.200, -0.080, -0.400 | 2.506 | 3.380 | The photographs show the sign on the lower window band. The tolerance is that difference. |
| P11 | z_inc, right | roof cover | 96, 10, 183, 15 | `roof-equipment/roof-cover-1` | 38.400, 20.000, 34.800, 10.000 | 42.400, 23.200, 39.200, 12.800 | 4.000, 3.200, 4.400, 2.800 | 1.976 | 3.600 | The photographs show one hipped cover, longer and lower (3.84 m) than drawn. The tolerance is that difference. |
| P12 | z_inc, right | window band (black) | 48, 20, 249, 31 | `body/band-band` | 19.200, 40.000, 80.400, 22.000 | 20.440, 49.350, 89.917, 15.800 | 1.240, 9.350, 9.517, -6.200 | 2.702 | 6.577 | The photographs put the band from 1.74 to 2.53 m, the drawing from 1.9 to 3.0 m. The tolerance is that difference. |
| P13 | z_inc, right | nose silhouette with the plough | 0, 14, 25, 48 | `cab/nose`, `cab/plough` | 0.000, 28.000, 10.000, 68.000 | -0.000, 32.800, 20.440, 61.600 | -0.000, 4.800, 10.440, -6.400 | 0.320 | 5.410 | The model's nose is one smooth surface back to the window band's front edge (5.1 m), as photographed; the drawing's ends at the windscreen's head. Lower roof (3.36 m) and a skirt foot at 0.28 m on the photographs. The tolerance is that difference. |
| P14 | z_inc, right | cab-end bogie (drawn) | 20, 41, 57, 50 | `running-gear/bogie-1/wheelset`, `running-gear/bogie-1/wheelset-2`, `running-gear/bogie-1/frame` | 8.000, 82.000, 14.800, 18.000 | 11.960, 82.352, 14.880, 17.648 | 3.960, 0.352, 0.080, -0.352 | 0.636 | 1.186 | Bogie centres 19.0 m apart as published and photographed, not the drawn 17.7 m. The tolerance is that difference. |
| P15 | z_inc, right | inner bogie (drawn) | 197, 41, 233, 50 | `running-gear/bogie-2/wheelset`, `running-gear/bogie-2/wheelset-2`, `running-gear/bogie-2/frame` | 78.800, 82.000, 14.400, 18.000 | 87.960, 82.352, 14.880, 17.648 | 9.160, 0.352, 0.480, -0.352 | 2.648 | 2.586 | Drawn bogie silhouette; the model's bogie has the published 2.7 m wheelbase. |
| Q01 | x_inc, front | windscreen frame | 2, 19, 28, 30 | `cab/nose/screen-surround` | 6.667, 38.000, 86.667, 22.000 | 19.277, 40.600, 61.447, 20.500 | 12.610, 2.600, -25.220, -1.500 | 2.652 | 10.482 | The photographs show a windscreen 1.85 m wide between broad rounded corners, not the drawing's full width. The tolerance is that difference. |
| Q02 | x_inc, front | left lamp | 2, 33, 7, 36 | `cab/lamps/lamp-1` | 6.667, 66.000, 16.667, 6.000 | 18.174, 65.109, 14.495, 4.135 | 11.508, -0.891, -2.172, -1.865 | 1.000 | 4.109 | The photographs show almond lamp units inside the yellow band, 0.5 to 0.99 m from the centre line. The tolerance is that difference. |
| Q03 | x_inc, front | right lamp | 23, 33, 28, 36 | `cab/lamps/lamp-2` | 76.667, 66.000, 16.667, 6.000 | 67.330, 65.109, 14.495, 4.135 | -9.336, -0.891, -2.172, -1.865 | 0.722 | 3.566 | The photographs show almond lamp units inside the yellow band, 0.5 to 0.99 m from the centre line. The tolerance is that difference. |
| Q04 | x_inc, front | roof cover (cab view) | 5, 10, 25, 15 | `roof-equipment/roof-cover-1` | 16.667, 20.000, 66.667, 10.000 | 17.333, 23.200, 65.333, 12.800 | 0.667, 3.200, -1.333, 2.800 | 1.667 | 2.000 | Cover top 3.84 m on the photographs. The tolerance is that difference. |
| Q05 | x_inc, front | teal lower nose and plough | 0, 40, 30, 48 | `cab/nose/teal-foot`, `cab/plough` | 0.000, 80.000, 100.000, 16.000 | 3.333, 77.200, 93.333, 17.200 | 3.333, -2.800, -6.667, 1.200 | 2.575 | 3.500 | The photographs show the nose's teal foot at 0.96 m in front, climbing along the flank to 1.14 m; the skirt's foot at 0.28 m. The tolerance is that difference. |
| G01 | x_dec, rear | gangway door frame | 4, 17, 26, 39 | `rear-end/door-frame/outline` | 13.333, 34.000, 73.333, 44.000 | 22.000, 40.000, 56.000, 38.000 | 8.667, 6.000, -17.333, -6.000 | 3.500 | 9.500 | No photograph shows the end wall; the frame fits under the photographed lower roof. The tolerance is that difference. |
| G02 | x_dec, rear | gangway door leaves | 6, 19, 24, 39 | `rear-end/doors` | 20.000, 38.000, 60.000, 40.000 | 25.333, 41.600, 49.333, 35.200 | 5.333, 3.600, -10.667, -4.800 | 1.500 | 6.100 | No photograph shows the end wall; the leaves fit the frame. The tolerance is that difference. |
| G03 | x_dec, rear | roof cover (end view) | 5, 10, 25, 15 | `roof-equipment/roof-cover-1` | 16.667, 20.000, 66.667, 10.000 | 17.333, 23.200, 65.333, 12.800 | 0.667, 3.200, -1.333, 2.800 | 1.667 | 2.000 | Cover top 3.84 m on the photographs. The tolerance is that difference. |
