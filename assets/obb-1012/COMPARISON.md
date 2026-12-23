# OBB 1012 001-2: native landmark comparison

**Covers** - the default build of `proc-vehicle-obb-1012` against 9 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `af004e2e7` (measured when this file was written). Mapping: side column px = 96.5 - x / 0.09923 (the native body scaled to the published 18.3 m), row = (6 - y) / 0.10345; front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/x_both.bmp`), z_right 193 x 58 px (`native/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 4 | 1.52 | 8.19 |
| z_right | 5 | 0.30 | 2.35 |
| all | 9 | 0.85 | 4.95 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | body/front-cab/skin/windscreen-frame | 1.00, 23.00, 28.00, 12.00 | 4.06, 25.90, 21.89, 8.25 | 3.33, 38.33, 93.33, 20.00 | 13.52, 43.17, 72.96, 13.75 | 10.19, 4.83, -20.37, -6.25 | 6.2 | The windscreen. The photographs show a lower and narrower pane under a deep brow (photo-1012-001-front.jpg). |
| F02 | x_front | body/front-cab/skin/red-sweep | 0.00, 39.00, 30.00, 7.00 | 0.00, 32.27, 30.00, 13.38 | 0.00, 65.00, 100.00, 11.67 | 0.00, 53.78, 100.00, 22.31 | 0.00, -11.22, 0.00, 10.64 | 6.8 | The red band across the nose. The model's box also counts the sweep's rise along the cab side. |
| F03 | x_front | body/front-cab/fittings/lamps/right | 17.00, 41.00, 12.00, 3.00 | 19.44, 41.30, 5.80, 1.62 | 56.67, 68.33, 40.00, 5.00 | 64.78, 68.83, 19.33, 2.70 | 8.12, 0.50, -20.67, -2.30 | 6.3 | Right lamp cluster seen from ahead. The photographs show a cluster half as wide (photo-1012-001-front.jpg). |
| F04 | x_front | body/front-cab/fittings/lamps/left | 1.00, 41.00, 12.00, 3.00 | 4.77, 41.30, 5.80, 1.62 | 3.33, 68.33, 40.00, 5.00 | 15.89, 68.83, 19.33, 2.70 | 12.55, 0.50, -20.67, -2.30 | 6.3 | Left lamp cluster seen from ahead. As F03. |
| S01 | z_right | body/sides/right-side/machine-room/red-slats | 51.00, 24.00, 91.00, 15.00 | 53.77, 26.55, 85.46, 12.45 | 26.42, 41.38, 47.15, 25.86 | 27.86, 45.78, 44.28, 21.47 | 1.44, 4.40, -2.87, -4.40 | 5.6 | The red machine room. The photographs put its slats at |x| 4.24 m (photo-hectorrail-141-003-side.jpg). |
| S02 | z_right | body/sides/right-side/machine-room/white-slats | 55.00, 40.00, 83.00, 1.00 | 53.77, 39.20, 85.46, 5.08 | 28.50, 68.97, 43.01, 1.72 | 27.86, 67.58, 44.28, 8.75 | -0.64, -1.38, 1.27, 7.03 | 4.2 | The light line under it: five white slats in the photographs (photo-1012-002-front34.jpg). |
| S03 | z_right | body/sides/right-side/cab-front/window | 23.00, 25.00, 5.00, 7.00 | 20.51, 26.58, 5.44, 6.28 | 11.92, 43.10, 2.59, 12.07 | 10.63, 45.83, 2.82, 10.83 | -1.29, 2.73, 0.23, -1.24 | 2.6 | Cab side window: nearer the nose in the photographs (photo-1012-001-cab-side.jpg). |
| S04 | z_right | body/sides/right-side/roof-grilles | 55.00, 17.00, 83.00, 4.00 | 54.07, 19.50, 84.85, 4.06 | 28.50, 29.31, 43.01, 6.90 | 28.02, 33.62, 43.97, 7.00 | -0.48, 4.31, 0.96, 0.10 | 2.6 | Grilles on the leaning upper side: 0.2 m lower in the photographs. |
| S05 | z_right | body/frame | 5.00, 44.00, 183.00, 5.00 | 2.58, 45.43, 187.85, 8.51 | 2.59, 75.86, 94.82, 8.62 | 1.33, 78.33, 97.33, 14.67 | -1.26, 2.47, 2.51, 6.05 | 5 | The grey skirt: hangs to 0.42 m between the bogies and under the cabs in the photographs. |
