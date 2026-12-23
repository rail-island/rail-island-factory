# CSD B native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/csdGreenCoach.ts`, `generator/cdYCoachBody.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`.
**See also** - [source notes](SOURCES.md), [CSD coaches](../../docs/models/csd-coaches.md).

Model geometry revision (SHA-256 of comparison GLB): `870af77a114e997254d1e7e24ec27fc6945f541ea98627f1d102608d097ac647`.

Regenerate with `pnpm exec tsx generator/csdCoachReport.ts csd_b`. The baseline is the first authored geometry (`native/csd_b/baseline.json`); baseline and final use the same annotations. Built with `variant=classB` of `proc-vehicle-csd-classic-green-coach`.

Canvases: sides 25 x 5 m (250 x 50 px), ends 3 x 5 m (30 x 50 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * source x = 10 * (Factory X + 12.25); both sides keep increasing source x, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (5 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_dec, right | 16 | 0.000 | 0.630 |
| z_inc, left | 16 | 0.000 | 0.630 |
| x_both, rear | 8 | 0.690 | 1.948 |
| x_both, front | 8 | 0.690 | 1.948 |
| All | 48 | 0.230 | 1.069 |

One pixel is 0.400 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.000 pp vertically. The model was authored from these same measured boxes, so the residuals measure the transfer onto the XML body (tapered and rounded ends, sloped faces, 5 mm edge clearances) and the deliberate mechanical choices (1.75 m buffer spacing, round lamp lenses), not photographic accuracy.

Annotated views (generated locally, not committed):

- z_dec, right: [native](../../export/review/csd_b/z_dec-right-native.svg), [model](../../export/review/csd_b/z_dec-right-model.svg)
- z_inc, left: [native](../../export/review/csd_b/z_inc-left-native.svg), [model](../../export/review/csd_b/z_inc-left-model.svg)
- x_both, rear: [native](../../export/review/csd_b/x_both-rear-native.svg), [model](../../export/review/csd_b/x_both-rear-model.svg)
- x_both, front: [native](../../export/review/csd_b/x_both-front-native.svg), [model](../../export/review/csd_b/x_both-front-model.svg)
- [Three-quarter view](../../export/review/csd_b/three-quarter.png), [thumbnail](../../export/thumbs/proc-vehicle-csd-classic-green-coach.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| R01 | z_dec, right | window 1 frame | 18, 19, 26, 30 | `body/right-side/window-1/frame` | 7.200, 38.000, 3.200, 22.000 | 7.200, 38.800, 3.200, 23.600 | 0.000, 0.800, 0.000, 1.600 | 0.000 | 0.600 | Native pixel edge estimate; +/- one pixel. |
| R02 | z_dec, right | window 2 frame | 30, 19, 43, 30 | `body/right-side/window-2/frame` | 12.000, 38.000, 5.200, 22.000 | 12.400, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R03 | z_dec, right | window 3 frame | 49, 19, 62, 30 | `body/right-side/window-3/frame` | 19.600, 38.000, 5.200, 22.000 | 20.000, 38.800, 5.200, 23.600 | 0.400, 0.800, 0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R04 | z_dec, right | window 4 frame | 68, 19, 81, 30 | `body/right-side/window-4/frame` | 27.200, 38.000, 5.200, 22.000 | 27.600, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R05 | z_dec, right | window 5 frame | 87, 19, 100, 30 | `body/right-side/window-5/frame` | 34.800, 38.000, 5.200, 22.000 | 35.200, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R06 | z_dec, right | window 6 frame | 106, 19, 119, 30 | `body/right-side/window-6/frame` | 42.400, 38.000, 5.200, 22.000 | 42.800, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R07 | z_dec, right | window 7 frame | 125, 19, 138, 30 | `body/right-side/window-7/frame` | 50.000, 38.000, 5.200, 22.000 | 50.400, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R08 | z_dec, right | window 8 frame | 144, 19, 157, 30 | `body/right-side/window-8/frame` | 57.600, 38.000, 5.200, 22.000 | 58.000, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R09 | z_dec, right | window 9 frame | 163, 19, 176, 30 | `body/right-side/window-9/frame` | 65.200, 38.000, 5.200, 22.000 | 65.600, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R10 | z_dec, right | window 10 frame | 182, 19, 195, 30 | `body/right-side/window-10/frame` | 72.800, 38.000, 5.200, 22.000 | 73.200, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R11 | z_dec, right | window 11 frame | 201, 19, 214, 30 | `body/right-side/window-11/frame` | 80.400, 38.000, 5.200, 22.000 | 80.800, 38.800, 5.200, 23.600 | 0.400, 0.800, 0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| R12 | z_dec, right | window 12 frame | 219, 19, 227, 30 | `body/right-side/window-12/frame` | 87.600, 38.000, 3.200, 22.000 | 87.600, 38.800, 3.200, 23.600 | -0.000, 0.800, 0.000, 1.600 | 0.000 | 0.600 | Native pixel edge estimate; +/- one pixel. |
| R13 | z_dec, right | door 1 outline | 3, 19, 14, 38 | `body/right-side/door-1/outline` | 1.200, 38.000, 4.400, 38.000 | 2.000, 38.600, 4.000, 37.400 | 0.800, 0.600, -0.400, -0.600 | 0.000 | 0.600 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| R14 | z_dec, right | door 1 window 1 frame | 9, 20, 13, 29 | `body/right-side/door-1/window-1/frame` | 3.600, 40.000, 1.600, 18.000 | 3.720, 40.400, 1.520, 19.000 | 0.120, 0.400, -0.080, 1.000 | 0.000 | 0.400 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| R15 | z_dec, right | door 2 outline | 231, 19, 242, 38 | `body/right-side/door-2/outline` | 92.400, 38.000, 4.400, 38.000 | 92.000, 38.600, 4.000, 37.400 | -0.400, 0.600, -0.400, -0.600 | 0.000 | 0.500 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| R16 | z_dec, right | door 2 window 1 frame | 232, 20, 236, 29 | `body/right-side/door-2/window-1/frame` | 92.800, 40.000, 1.600, 18.000 | 92.760, 40.400, 1.520, 19.000 | -0.040, 0.400, -0.080, 1.000 | 0.000 | 0.380 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| L01 | z_inc, left | window 1 frame | 18, 19, 26, 30 | `body/left-side/window-1/frame` | 7.200, 38.000, 3.200, 22.000 | 7.200, 38.800, 3.200, 23.600 | 0.000, 0.800, 0.000, 1.600 | 0.000 | 0.600 | Native pixel edge estimate; +/- one pixel. |
| L02 | z_inc, left | window 2 frame | 30, 19, 43, 30 | `body/left-side/window-2/frame` | 12.000, 38.000, 5.200, 22.000 | 12.400, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L03 | z_inc, left | window 3 frame | 49, 19, 62, 30 | `body/left-side/window-3/frame` | 19.600, 38.000, 5.200, 22.000 | 20.000, 38.800, 5.200, 23.600 | 0.400, 0.800, 0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L04 | z_inc, left | window 4 frame | 68, 19, 81, 30 | `body/left-side/window-4/frame` | 27.200, 38.000, 5.200, 22.000 | 27.600, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L05 | z_inc, left | window 5 frame | 87, 19, 100, 30 | `body/left-side/window-5/frame` | 34.800, 38.000, 5.200, 22.000 | 35.200, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L06 | z_inc, left | window 6 frame | 106, 19, 119, 30 | `body/left-side/window-6/frame` | 42.400, 38.000, 5.200, 22.000 | 42.800, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L07 | z_inc, left | window 7 frame | 125, 19, 138, 30 | `body/left-side/window-7/frame` | 50.000, 38.000, 5.200, 22.000 | 50.400, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L08 | z_inc, left | window 8 frame | 144, 19, 157, 30 | `body/left-side/window-8/frame` | 57.600, 38.000, 5.200, 22.000 | 58.000, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L09 | z_inc, left | window 9 frame | 163, 19, 176, 30 | `body/left-side/window-9/frame` | 65.200, 38.000, 5.200, 22.000 | 65.600, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L10 | z_inc, left | window 10 frame | 182, 19, 195, 30 | `body/left-side/window-10/frame` | 72.800, 38.000, 5.200, 22.000 | 73.200, 38.800, 5.200, 23.600 | 0.400, 0.800, -0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L11 | z_inc, left | window 11 frame | 201, 19, 214, 30 | `body/left-side/window-11/frame` | 80.400, 38.000, 5.200, 22.000 | 80.800, 38.800, 5.200, 23.600 | 0.400, 0.800, 0.000, 1.600 | 0.000 | 0.700 | Native pixel edge estimate; +/- one pixel. |
| L12 | z_inc, left | window 12 frame | 219, 19, 227, 30 | `body/left-side/window-12/frame` | 87.600, 38.000, 3.200, 22.000 | 87.600, 38.800, 3.200, 23.600 | -0.000, 0.800, 0.000, 1.600 | 0.000 | 0.600 | Native pixel edge estimate; +/- one pixel. |
| L13 | z_inc, left | door 1 outline | 3, 19, 14, 38 | `body/left-side/door-1/outline` | 1.200, 38.000, 4.400, 38.000 | 2.000, 38.600, 4.000, 37.400 | 0.800, 0.600, -0.400, -0.600 | 0.000 | 0.600 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| L14 | z_inc, left | door 1 window 1 frame | 9, 20, 13, 29 | `body/left-side/door-1/window-1/frame` | 3.600, 40.000, 1.600, 18.000 | 3.720, 40.400, 1.520, 19.000 | 0.120, 0.400, -0.080, 1.000 | 0.000 | 0.400 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| L15 | z_inc, left | door 2 outline | 231, 19, 242, 38 | `body/left-side/door-2/outline` | 92.400, 38.000, 4.400, 38.000 | 92.000, 38.600, 4.000, 37.400 | -0.400, 0.600, -0.400, -0.600 | 0.000 | 0.500 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| L16 | z_inc, left | door 2 window 1 frame | 232, 20, 236, 29 | `body/left-side/door-2/window-1/frame` | 92.800, 40.000, 1.600, 18.000 | 92.760, 40.400, 1.520, 19.000 | -0.040, 0.400, -0.080, 1.000 | 0.000 | 0.380 | Door leaf edges inferred from the dark gap column; +/- two pixels. |
| B01 | x_both, rear | gangway frame | 7, 17, 23, 37 | `rear-end/gangway` | 23.333, 34.000, 53.333, 40.000 | 19.000, 32.240, 62.000, 43.760 | -4.333, -1.760, 8.667, 3.760 | 0.000 | 4.630 | The photographs win: two rubber rollers 1.8 m over all with a head roll to 3.39 m, their foot at 1.2 m. |
| B02 | x_both, rear | end door outline | 9, 19, 21, 37 | `rear-end/end-door/outline` | 30.000, 38.000, 40.000, 36.000 | 30.000, 38.000, 40.000, 36.000 | -0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Door between the gangway posts; the raster shows the frame, not the leaf edge. |
| B03 | x_both, rear | end door window 1 | 10, 20, 13, 29 | `rear-end/end-door/window-1/frame` | 33.333, 40.000, 10.000, 18.000 | 34.000, 40.400, 11.667, 17.200 | 0.667, 0.400, 1.667, -0.800 | 0.000 | 0.883 | Native pixel edge estimate; +/- one pixel. |
| B04 | x_both, rear | end door window 2 | 17, 20, 20, 29 | `rear-end/end-door/window-2/frame` | 56.667, 40.000, 10.000, 18.000 | 54.333, 40.400, 11.667, 17.200 | -2.333, 0.400, 1.667, -0.800 | 0.000 | 1.300 | Native pixel edge estimate; +/- one pixel. |
| B05 | x_both, rear | tail lamp 1 | 4, 34, 6, 36 | `rear-end/tail-lamps/lamp-1` | 13.333, 68.000, 6.667, 4.000 | 10.767, 69.060, 9.800, 5.880 | -2.567, 1.060, 3.133, 1.880 | 0.500 | 2.160 | One-to-three-pixel lamp patch; a round lens of the stated size is kept. |
| B06 | x_both, rear | tail lamp 2 | 24, 34, 26, 36 | `rear-end/tail-lamps/lamp-2` | 80.000, 68.000, 6.667, 4.000 | 79.433, 69.060, 9.800, 5.880 | -0.567, 1.060, 3.133, 1.880 | 0.500 | 1.660 | One-to-three-pixel lamp patch; a round lens of the stated size is kept. |
| B07 | x_both, rear | buffer head 1 | 2, 38, 7, 42 | `rear-end/buffers/buffer-1/sweep-1` | 6.667, 76.000, 16.667, 8.000 | 11.167, 76.600, 19.333, 7.200 | 4.500, 0.600, 2.667, -0.800 | 2.508 | 2.142 | Standard 1.75 m buffer spacing kept; the coarse raster places the heads wider. |
| B08 | x_both, rear | buffer head 2 | 23, 38, 28, 42 | `rear-end/buffers/buffer-2/sweep-1` | 76.667, 76.000, 16.667, 8.000 | 69.500, 76.600, 19.333, 7.200 | -7.167, 0.600, 2.667, -0.800 | 2.008 | 2.808 | Standard 1.75 m buffer spacing kept; the coarse raster places the heads wider. |
| F01 | x_both, front | gangway frame | 7, 17, 23, 37 | `front-end/gangway` | 23.333, 34.000, 53.333, 40.000 | 19.000, 32.240, 62.000, 43.760 | -4.333, -1.760, 8.667, 3.760 | 0.000 | 4.630 | The photographs win: two rubber rollers 1.8 m over all with a head roll to 3.39 m, their foot at 1.2 m. |
| F02 | x_both, front | end door outline | 9, 19, 21, 37 | `front-end/end-door/outline` | 30.000, 38.000, 40.000, 36.000 | 30.000, 38.000, 40.000, 36.000 | -0.000, 0.000, 0.000, -0.000 | 0.000 | 0.000 | Door between the gangway posts; the raster shows the frame, not the leaf edge. |
| F03 | x_both, front | end door window 1 | 10, 20, 13, 29 | `front-end/end-door/window-1/frame` | 33.333, 40.000, 10.000, 18.000 | 34.000, 40.400, 11.667, 17.200 | 0.667, 0.400, 1.667, -0.800 | 0.000 | 0.883 | Native pixel edge estimate; +/- one pixel. |
| F04 | x_both, front | end door window 2 | 17, 20, 20, 29 | `front-end/end-door/window-2/frame` | 56.667, 40.000, 10.000, 18.000 | 54.333, 40.400, 11.667, 17.200 | -2.333, 0.400, 1.667, -0.800 | 0.000 | 1.300 | Native pixel edge estimate; +/- one pixel. |
| F05 | x_both, front | tail lamp 1 | 4, 34, 6, 36 | `front-end/tail-lamps/lamp-2` | 13.333, 68.000, 6.667, 4.000 | 10.767, 69.060, 9.800, 5.880 | -2.567, 1.060, 3.133, 1.880 | 0.500 | 2.160 | One-to-three-pixel lamp patch; a round lens of the stated size is kept. |
| F06 | x_both, front | tail lamp 2 | 24, 34, 26, 36 | `front-end/tail-lamps/lamp-1` | 80.000, 68.000, 6.667, 4.000 | 79.433, 69.060, 9.800, 5.880 | -0.567, 1.060, 3.133, 1.880 | 0.500 | 1.660 | One-to-three-pixel lamp patch; a round lens of the stated size is kept. |
| F07 | x_both, front | buffer head 1 | 2, 38, 7, 42 | `front-end/buffers/buffer-2/sweep-1` | 6.667, 76.000, 16.667, 8.000 | 11.167, 76.600, 19.333, 7.200 | 4.500, 0.600, 2.667, -0.800 | 2.508 | 2.142 | Standard 1.75 m buffer spacing kept; the coarse raster places the heads wider. |
| F08 | x_both, front | buffer head 2 | 23, 38, 28, 42 | `front-end/buffers/buffer-1/sweep-1` | 76.667, 76.000, 16.667, 8.000 | 69.500, 76.600, 19.333, 7.200 | -7.167, 0.600, 2.667, -0.800 | 2.008 | 2.808 | Standard 1.75 m buffer spacing kept; the coarse raster places the heads wider. |
