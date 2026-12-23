# OBB 1040 013: native landmark comparison

**Covers** - the default build of `proc-vehicle-obb-1040` against 13 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `b31010983` (measured when this file was written). Mapping: side column px = 65.5 + x / 0.10504 (the native body scaled to the published 12.92 m over the buffers), row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/x_both.bmp`), z_right 170 x 60 px (`native/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 5 | 1.33 | 4.05 |
| z_right | 8 | 0.27 | 0.87 |
| all | 13 | 0.68 | 2.09 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | body/front-cab/skin/windscreen-left-frame | 2.00, 23.00, 12.00, 10.00 | 5.15, 24.15, 9.20, 7.60 | 6.67, 38.33, 40.00, 16.67 | 17.18, 40.25, 30.66, 12.67 | 10.51, 1.92, -9.34, -4.00 | 3.3 | Left windscreen seen from ahead. The drawing fills each half of the end with glass; on photo-1040-selzthal-2.jpg the frame is 0.91 m wide, stops 0.45 m short of the side and leaves a body-coloured post. |
| F02 | x_front | body/front-cab/skin/windscreen-right-frame | 16.00, 23.00, 12.00, 10.00 | 15.65, 24.15, 9.20, 7.60 | 53.33, 38.33, 40.00, 16.67 | 52.16, 40.25, 30.66, 12.67 | -1.18, 1.92, -9.34, -4.00 | 3 | Right windscreen seen from ahead; as F01 (photo-1040-selzthal-2.jpg). |
| F03 | x_front | body/front-cab/fittings/lamps/right | 23.00, 38.00, 3.00, 4.00 | 20.31, 37.29, 4.82, 4.82 | 76.67, 63.33, 10.00, 6.67 | 67.70, 62.15, 16.07, 8.03 | -8.97, -1.18, 6.07, 1.37 | 2.8 | Headlight, drawn as a small disc near the corner; on photo-1040-selzthal-2.jpg a drum 0.48 m across, 0.77 m from the middle. |
| F04 | x_front | body/front-cab/fittings/emblem | 13.00, 38.00, 5.00, 4.00 | 11.64, 35.88, 6.37, 4.05 | 43.33, 63.33, 16.67, 6.67 | 38.81, 59.79, 21.24, 6.75 | -4.52, -3.54, 4.57, 0.08 | 2.3 | The OBB emblem; larger, higher and nearly in the middle on photo-1040-selzthal-2.jpg. |
| F05 | x_front | body/front-cab/skin/cream-face | 0.00, 33.00, 30.00, 1.00 | 0.80, 33.20, 28.40, 1.07 | 0.00, 55.00, 100.00, 1.67 | 2.67, 55.33, 94.67, 1.78 | 2.67, 0.33, -5.33, 0.12 | 1.8 | The stripe, cream on every photograph; the cab is narrower (2.84 m) than the drawn end (photo-1040-selzthal-2.jpg). |
| S01 | z_right | body/sides/right-side/rear-window/frame | 41.00, 27.00, 7.00, 5.00 | 40.56, 26.00, 5.90, 7.00 | 24.12, 45.00, 4.12, 8.33 | 23.86, 43.33, 3.47, 11.67 | -0.26, -1.67, -0.65, 3.33 | 2.1 | Window; the glass is 0.2 m taller on photo-1040-selzthal-1.jpg. |
| S02 | z_right | body/sides/right-side/front-window/frame | 83.00, 27.00, 7.00, 5.00 | 84.54, 26.00, 5.90, 7.00 | 48.82, 45.00, 4.12, 8.33 | 49.73, 43.33, 3.47, 11.67 | 0.91, -1.67, -0.65, 3.33 | 2.1 | Window; as S01 (photo-1040-selzthal-1.jpg). |
| S03 | z_right | body/sides/right-side/rear-louvre-3 | 32.00, 26.00, 7.00, 7.00 | 32.39, 25.72, 6.63, 7.36 | 18.82, 43.33, 4.12, 11.67 | 19.05, 42.87, 3.90, 12.27 | 0.23, -0.47, -0.22, 0.60 | 1.01 | Louvre panel. |
| S04 | z_right | body/sides/right-side/front-louvre-3 | 92.00, 26.00, 7.00, 7.00 | 91.98, 25.72, 6.63, 7.36 | 54.12, 43.33, 4.12, 11.67 | 54.11, 42.87, 3.90, 12.27 | -0.01, -0.47, -0.22, 0.60 | 1.01 | Louvre panel. |
| S05 | z_right | body/sides/right-side/cab-front/door/seams | 101.00, 24.00, 7.00, 20.00 | 101.73, 24.26, 6.17, 18.08 | 59.41, 40.00, 4.12, 33.33 | 59.84, 40.43, 3.63, 30.13 | 0.43, 0.43, -0.49, -3.20 | 2 | Cab door between the handrails; top and bottom estimated. |
| S06 | z_right | body/front-cab/skin/cream-face, body/rear-cab/skin/cream-face, body/machine-room/right/band-1-2 | 11.00, 33.00, 110.00, 1.00 | 10.76, 33.20, 109.48, 1.07 | 6.47, 55.00, 64.71, 1.67 | 6.33, 55.33, 64.40, 1.78 | -0.14, 0.33, -0.31, 0.12 | 2.5 | The stripe, round the corners of the cabs. |
| S07 | z_right | body/frame/beam, body/frame/flange, body/front-end/deck, body/rear-end/deck | 8.00, 44.00, 115.00, 6.00 | 8.09, 43.94, 114.81, 5.06 | 4.71, 73.33, 67.65, 10.00 | 4.76, 73.23, 67.54, 8.43 | 0.06, -0.10, -0.11, -1.57 | 1.5 | The grey frame: the sill between the headstocks and their decks. |
| S08 | z_right | body/sides/right-side/emblem | 95.00, 38.00, 5.00, 4.00 | 91.76, 36.40, 6.12, 4.10 | 55.88, 63.33, 2.94, 6.67 | 53.98, 60.67, 3.60, 6.83 | -1.90, -2.67, 0.66, 0.17 | 3.4 | The OBB emblem; 0.34 m nearer the middle, larger and higher on photo-1040-selzthal-1.jpg. |
