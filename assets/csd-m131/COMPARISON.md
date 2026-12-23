# CSD M 131.1238 (motor car): native landmark comparison

**Covers** - the build `proc-vehicle-csd-m131` {} against 12 boxes annotated on the native vlakosimdb BMPs (`native/csd_m131/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `b31010983` (measured when this file was written). Mapping: side column = 10 (x / 1.05217 + 5.85) (the XML scaled to the published 12.1 m over the buffers), row = 10 (5 - y); front column = 10 (1.5 - z), row = 10 (5 - y). Canvases: side 140 x 50 px (`native/csd_m131/z_both.bmp`), front 30 x 50 px (`native/csd_m131/x_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 8 | 0.13 | 1.97 |
| front | 4 | 1.50 | 3.22 |
| all | 12 | 0.59 | 2.39 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-1/frame | 21.00, 23.00, 9.00, 9.00 | 25.86, 22.80, 9.34, 7.84 | 15.00, 46.00, 6.43, 18.00 | 18.47, 45.60, 6.67, 15.68 | 3.47, -0.40, 0.24, -2.32 | 5.5 | First saloon window. Contradicted by the photographs (photo-m-131-1228-praha-smichov-2018-03.jpg): the five windows stand 0.5 m nearer the +X end. |
| S02 | side | body/right-side/windows/window-3/frame | 49.00, 23.00, 9.00, 9.00 | 53.64, 22.80, 9.34, 7.84 | 35.00, 46.00, 6.43, 18.00 | 38.32, 45.60, 6.67, 15.68 | 3.32, -0.40, 0.24, -2.32 | 5.5 | Third window; 0.5 m nearer the +X end in the photographs. |
| S03 | side | body/right-side/windows/window-5/frame | 77.00, 23.00, 9.00, 9.00 | 81.80, 22.80, 9.34, 7.84 | 55.00, 46.00, 6.43, 18.00 | 58.43, 45.60, 6.67, 15.68 | 3.43, -0.40, 0.24, -2.32 | 5.5 | Fifth window; 0.5 m nearer the +X end in the photographs. |
| S04 | side | body/right-side/windows/end-window-1/frame | 100.00, 23.00, 7.00, 9.00 | 103.84, 22.80, 4.44, 7.84 | 71.43, 46.00, 5.00, 18.00 | 74.17, 45.60, 3.17, 15.68 | 2.75, -0.40, -1.83, -2.32 | 4.5 | Window beyond the +X door; photographed narrower and 0.3 m nearer the end. |
| S05 | side | body/right-side/doors/door-1/outline | 10.00, 23.00, 8.00, 19.00 | 8.41, 21.50, 7.22, 20.38 | 7.14, 46.00, 5.71, 38.00 | 6.01, 43.00, 5.16, 40.76 | -1.13, -3.00, -0.55, 2.76 | 3 | Door near the -X end; photographed 0.2 m nearer the end, to 2.85 m. |
| S06 | side | body/right-side/doors/door-2/outline | 90.00, 23.00, 8.00, 19.00 | 95.99, 21.50, 6.89, 20.38 | 64.29, 46.00, 5.71, 38.00 | 68.57, 43.00, 4.92, 40.76 | 4.28, -3.00, -0.79, 2.76 | 6.5 | Door near the +X end; photographed 0.6 m nearer the end, its light clear of the fifth window. |
| S07 | side | body/right-side/doors/door-1/glass/frame | 12.00, 25.00, 4.00, 7.00 | 10.09, 22.88, 4.48, 7.87 | 8.57, 50.00, 2.86, 14.00 | 7.20, 45.76, 3.20, 15.74 | -1.37, -4.24, 0.34, 1.74 | 3 | Door window; 0.2 m nearer the end in the photographs. |
| S08 | side | roof/ventilator-1, roof/ventilator-2, roof/ventilator-3, roof/ventilator-4 | 26.00, 15.00, 69.00, 2.00 | 28.28, 15.58, 60.45, 1.09 | 18.57, 30.00, 49.29, 4.00 | 20.20, 31.16, 43.18, 2.18 | 1.63, 1.16, -6.11, -1.82 | 9 | The strip along the roof is no radiator: photographs from above (photo-m-131-1228-praha-smichov-2018-01.jpg) show four flat ventilators in a row on a clean roof, spanning nearly the strip's length. |
| F01 | front | front-end/windows/window-1/reveal | 3.00, 23.00, 8.00, 9.00 | 5.37, 22.74, 5.92, 7.87 | 10.00, 46.00, 26.67, 18.00 | 17.90, 45.48, 19.73, 15.74 | 7.90, -0.52, -6.93, -2.26 | 3 | Left end window; photographed flat in the end wall, 0.59 m wide, not wrapping round (photo-zeleznicni-muzeum-rosice-06.jpg). |
| F02 | front | front-end/windows/window-2/reveal | 19.00, 23.00, 8.00, 9.00 | 18.71, 22.74, 5.92, 7.87 | 63.33, 46.00, 26.67, 18.00 | 62.37, 45.48, 19.73, 15.74 | -0.97, -0.52, -6.93, -2.26 | 3 | Right end window, as the left. |
| F03 | front | front-end/end-door, front-end/gangway-plate/right-leaf, front-end/gangway-plate/left-leaf | 12.00, 23.00, 6.00, 18.00 | 11.53, 21.28, 6.94, 17.27 | 40.00, 46.00, 20.00, 36.00 | 38.43, 42.56, 23.13, 34.54 | -1.57, -3.44, 3.13, -1.46 | 2.5 | End door and the gangway plate's two leaves before it; photographed to 1.15 m, the drawing to 0.9 m. |
| F04 | front | front-end/headlamp-1/rim | 4.00, 37.00, 2.00, 2.00 | 5.44, 33.93, 2.49, 2.49 | 13.33, 74.00, 6.67, 4.00 | 18.15, 67.87, 8.30, 4.98 | 4.81, -6.13, 1.64, 0.98 | 4 | Headlamp, a 2 x 2 px patch; photographed 0.25 m across, 0.2 m nearer the middle and higher. |
