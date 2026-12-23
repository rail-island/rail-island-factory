# CSD M 296.1028: native landmark comparison

**Covers** - the build `proc-vehicle-csd-m296` {} against 15 boxes annotated on the native vlakosimdb BMPs (`native/csd_m296/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `d27e0a677` (measured when this file was written). Mapping: side column = 10 (x / 1.00772 + 12.45) (the XML scaled to the published 24.79 m over the buffers), row = 10 (5 - y); front column = 10 (1.5 - z), row = 10 (5 - y). Canvases: side 250 x 50 px (`native/csd_m296/z_both.bmp`), front 30 x 50 px (`native/csd_m296/x_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 10 | 0.17 | 1.22 |
| front | 5 | 0.71 | 3.43 |
| all | 15 | 0.35 | 1.96 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-1/frame | 28.00, 20.00, 13.00, 10.00 | 31.62, 20.45, 12.70, 9.80 | 11.20, 40.00, 5.20, 20.00 | 12.65, 40.90, 5.08, 19.60 | 1.45, 0.90, -0.12, -0.40 | 1.5 | First engine room window. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: it stands 0.36 m further from the end than drawn. |
| S02 | side | body/right-side/windows/window-3/frame | 111.00, 20.00, 13.00, 10.00 | 107.43, 20.45, 12.80, 9.80 | 44.40, 40.00, 5.20, 20.00 | 42.97, 40.90, 5.12, 19.60 | -1.43, 0.90, -0.08, -0.40 | 1.5 | First saloon window. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: the row starts 0.36 m nearer the engine room. |
| S03 | side | body/right-side/windows/window-8/frame | 201.00, 20.00, 13.00, 10.00 | 197.34, 20.45, 12.80, 9.80 | 80.40, 40.00, 5.20, 20.00 | 78.93, 40.90, 5.12, 19.60 | -1.47, 0.90, -0.08, -0.40 | 1.5 | Last saloon window. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: as S02, the pitch is 1.812 m. |
| S04 | side | body/right-side/windows/small-window-1/frame | 88.00, 20.00, 7.00, 10.00 | 83.12, 20.45, 6.75, 9.80 | 35.20, 40.00, 2.80, 20.00 | 33.25, 40.90, 2.70, 19.60 | -1.95, 0.90, -0.10, -0.40 | 1.5 | The toilet's narrow window. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: it stands 0.49 m nearer the engine room. |
| S05 | side | body/right-side/windows/cab-window-1/frame | 228.00, 19.00, 6.00, 10.00 | 228.40, 20.45, 4.47, 8.35 | 91.20, 38.00, 2.40, 20.00 | 91.36, 40.90, 1.79, 16.70 | 0.16, 2.90, -0.61, -3.30 | 1.5 | Cab side window at +X. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: narrower and shorter, 0.45 by 0.84 m. |
| S06 | side | body/right-side/doors/door-2 | 71.00, 20.00, 13.00, 19.00 | 71.71, 20.15, 10.62, 19.85 | 28.40, 40.00, 5.20, 38.00 | 28.68, 40.30, 4.25, 39.70 | 0.28, 0.30, -0.95, 1.70 | 1.5 | Luggage double door with two narrow windows; lower edge estimated. The photographs make the two leaves 1.07 m wide together. |
| S07 | side | body/right-side/doors/door-3/outline | 94.00, 18.00, 7.00, 22.00 | 93.34, 20.15, 9.13, 20.20 | 37.60, 36.00, 2.80, 44.00 | 37.34, 40.30, 3.65, 40.40 | -0.26, 4.30, 0.85, -3.60 | 1.5 | Passenger door, edges at columns 94 and 100. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: its head is 0.09 m under the gutter, not at 3.2 m. |
| S08 | side | body/right-side/doors/door-4/outline | 216.00, 18.00, 8.00, 22.00 | 214.60, 20.15, 8.93, 20.20 | 86.40, 36.00, 3.20, 44.00 | 85.84, 40.30, 3.57, 40.40 | -0.56, 4.30, 0.37, -3.60 | 1.5 | Passenger door near +X. As S07. |
| S09 | side | shell/cream-band, front-end/skin/cream, rear-end/skin/cream | 6.00, 19.00, 237.00, 12.00 | 5.22, 19.30, 238.56, 11.65 | 2.40, 38.00, 94.80, 24.00 | 2.09, 38.60, 95.42, 23.30 | -0.31, 0.60, 0.62, -0.70 | 2 | Cream window band, which runs on round both ends to the car's tips. |
| S10 | side | body/right-side/radiator-grille | 21.00, 12.00, 31.00, 6.00 | 22.49, 14.00, 30.66, 5.00 | 8.40, 24.00, 12.40, 12.00 | 9.00, 28.00, 12.27, 10.00 | 0.60, 4.00, -0.13, -2.00 | 1.5 | Radiator grille on the roof's side slope (XML `roof` clip 2.3 to 5.2 m). The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: the opening is 3.10 to 3.56 m up. |
| F01 | front | front-end/skin/windscreen-1-glass | 0.00, 18.00, 8.00, 11.00 | 0.99, 20.66, 7.44, 7.28 | 0.00, 36.00, 26.67, 22.00 | 3.30, 41.32, 24.79, 14.56 | 3.30, 5.32, -1.88, -7.44 | 1.5 | Left cab window. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: 0.78 m high, wrapped round the corner. |
| F02 | front | front-end/skin/windscreen-2-glass | 22.00, 18.00, 8.00, 11.00 | 21.57, 20.66, 7.44, 7.28 | 73.33, 36.00, 26.67, 22.00 | 71.91, 41.32, 24.79, 14.56 | -1.43, 5.32, -1.88, -7.44 | 1.5 | Right cab window. As F01. |
| F03 | front | front-end/gangway-door | 8.00, 18.00, 14.00, 13.00 | 8.96, 18.80, 12.08, 19.45 | 26.67, 36.00, 46.67, 26.00 | 29.87, 37.60, 40.27, 38.90 | 3.20, 1.60, -6.40, 12.90 | 1.5 | Gangway door pair with its frame. The photographs (853 029, 854 027, 032 and two of 853 025 from above, one solved scale) are followed instead: the leaves reach down to the buffer beam at 1.17 m. |
| F04 | front | front-end/lamps/lamps-1 | 2.00, 33.00, 6.00, 3.00 | 1.80, 32.75, 6.95, 3.00 | 6.67, 66.00, 20.00, 6.00 | 6.00, 65.50, 23.17, 6.00 | -0.67, -0.50, 3.17, 0.00 | 1.5 | Lamp housing. |
| F05 | front | front-end/lamps/lamps-2 | 22.00, 33.00, 6.00, 3.00 | 21.25, 32.75, 6.95, 3.00 | 73.33, 66.00, 20.00, 6.00 | 70.83, 65.50, 23.17, 6.00 | -2.50, -0.50, 3.17, 0.00 | 1.5 | As F04. |
