# DNT 184 503: native landmark comparison

**Covers** - the default build of `proc-vehicle-dnt-184-5` against 11 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `157f1c79` (measured when this file was written). Mapping: side column px = 101.5 - 10 x, row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/dnt_184.5/x_both.bmp`), z_right 204 x 60 px (`native/dnt_184.5/z_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 5 | 0.42 | 3.72 |
| z_right | 6 | 0.17 | 1.70 |
| all | 11 | 0.37 | 2.62 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | front-cab/fittings/windscreen-left/frame | 1.00, 25.00, 13.00, 9.00 | 3.62, 25.98, 10.92, 7.40 | 3.33, 41.67, 43.33, 15.00 | 12.07, 43.30, 36.41, 12.33 | 8.74, 1.63, -6.92, -2.67 | 3 | Windscreen on the right of the locomotive, seen from ahead; 1.09 m wide on the type drawing and photographs, against the native 1.3 m. |
| F02 | x_front | front-cab/fittings/windscreen-right/frame | 16.00, 25.00, 13.00, 9.00 | 15.45, 25.98, 10.92, 7.40 | 53.33, 41.67, 43.33, 15.00 | 51.51, 43.30, 36.41, 12.33 | -1.82, 1.63, -6.92, -2.67 | 3 | The other windscreen, as F01. |
| F03 | x_front | front-cab/fittings/headlight-panel | 11.00, 35.00, 7.00, 3.00 | 12.65, 34.90, 4.70, 2.19 | 36.67, 58.33, 23.33, 5.00 | 42.17, 58.17, 15.67, 3.65 | 5.50, -0.17, -7.67, -1.35 | 2.5 | The panel round the twin headlight; 0.47 m wide on photographs, against the native 0.7 m. |
| F04 | x_front | front-cab/skin/white-band, front-cab/skin/black-field | 0.00, 38.00, 30.00, 6.00 | 0.45, 38.30, 29.10, 7.40 | 0.00, 63.33, 100.00, 10.00 | 1.50, 63.83, 97.00, 12.33 | 1.50, 0.50, -3.00, 2.33 | 2 | The native cream band, rows 38-43; the photographed white band over the black field stands here. |
| F05 | x_front | front-cab/fittings/number-plate | 12.00, 47.00, 6.00, 2.00 | 10.50, 44.38, 9.00, 2.00 | 40.00, 78.33, 20.00, 3.33 | 35.00, 73.97, 30.00, 3.33 | -5.00, -4.37, 10.00, 0.00 | 3 | Red plate low on the end; larger and 0.25 m higher on every photograph. |
| S01 | z_right | sides/right-side/window-1 | 48.00, 26.00, 13.00, 10.00 | 48.20, 27.95, 9.10, 7.31 | 23.53, 43.33, 6.37, 16.67 | 23.63, 46.58, 4.46, 12.18 | 0.10, 3.25, -1.91, -4.48 | 4 | Large machine-room window; the type drawing and photographs make it 0.91 m wide, not 1.3 m. |
| S02 | z_right | sides/right-side/window-2 | 78.00, 28.00, 11.00, 8.00 | 75.50, 28.53, 9.00, 6.73 | 38.24, 46.67, 5.39, 13.33 | 37.01, 47.55, 4.41, 11.22 | -1.23, 0.88, -0.98, -2.12 | 5 | Small divided window; nearer the middle on the type drawing and photographs. |
| S03 | z_right | sides/right-side/window-3 | 114.00, 28.00, 11.00, 8.00 | 118.50, 28.53, 9.00, 6.73 | 55.88, 46.67, 5.39, 13.33 | 58.09, 47.55, 4.41, 11.22 | 2.21, 0.88, -0.98, -2.12 | 5 | Small divided window; as S02. |
| S04 | z_right | sides/right-side/window-4 | 142.00, 26.00, 13.00, 10.00 | 145.70, 27.95, 9.10, 7.31 | 69.61, 43.33, 6.37, 16.67 | 71.42, 46.58, 4.46, 12.18 | 1.81, 3.25, -1.91, -4.48 | 4 | Large machine-room window; as S01. |
| S06 | z_right | front-cab/skin/white-band, front-cab/skin/black-field, rear-cab/skin/white-band, rear-cab/skin/black-field | 5.00, 38.00, 193.00, 6.00 | 4.88, 38.30, 193.24, 7.40 | 2.45, 63.33, 94.61, 10.00 | 2.39, 63.83, 94.73, 12.33 | -0.06, 0.50, 0.12, 2.33 | 2 | The native cream band; the white band over the black field, as F04. |
| S08 | z_right | roof-equipment/hood/middle-panel | 89.00, 14.00, 25.00, 6.00 | 88.30, 15.85, 26.40, 5.35 | 43.63, 23.33, 12.25, 10.00 | 43.28, 26.42, 12.94, 8.92 | -0.34, 3.08, 0.69, -1.08 | 5 | The middle roof cover; the photographed panel is 2.0 m long and slopes from the deck to 4.4 m. |
