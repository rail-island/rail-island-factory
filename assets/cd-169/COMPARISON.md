# CD 169 001: native landmark comparison

**Covers** - the default build of `proc-vehicle-cd-169` against 16 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/czElectricComparison.ts`, `generator/czElectricReport.ts`, `test/czElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/cz-electrics.md](../../docs/models/cz-electrics.md)

Model revision: `d27e0a677` (measured when this file was written). Mapping: side column px = 90 - x / 0.0971 (the native body scaled to the published 16.70 m), row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/x_both.bmp`), z_right 180 x 60 px (`native/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 6 | 0.83 | 3.12 |
| z_right | 10 | 0.18 | 1.59 |
| all | 16 | 0.43 | 2.16 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | front-cab/windscreen/right-pane/glass | 2.00, 26.00, 13.00, 9.00 | 3.70, 25.20, 11.00, 6.55 | 6.67, 43.33, 43.33, 15.00 | 12.33, 42.00, 36.67, 10.92 | 5.67, -1.33, -6.67, -4.08 | 2.5 | The type drawing and the photographs put the one-piece screen at 2.78 to 3.52 m; the native draws it lower and wider. |
| F02 | x_front | front-cab/windscreen/left-pane/glass | 15.00, 26.00, 13.00, 9.00 | 15.30, 25.20, 11.00, 6.55 | 50.00, 43.33, 43.33, 15.00 | 51.00, 42.00, 36.67, 10.92 | 1.00, -1.33, -6.67, -4.08 | 2.5 | As F01. |
| F03 | x_front | body/shell/front/band-1 | 0.00, 41.00, 30.00, 4.00 | 0.30, 40.70, 29.40, 3.95 | 0.00, 68.33, 100.00, 6.67 | 1.00, 67.83, 98.00, 6.58 | 1.00, -0.50, -2.00, -0.08 | 1.01 | The dark buffer band across the nose, 1.5 to 1.9 m. |
| F04 | x_front | front-cab/buffer-band/lamp-1 | 2.00, 42.00, 2.00, 2.00 | 3.52, 41.27, 2.76, 2.76 | 6.67, 70.00, 6.67, 3.33 | 11.73, 68.78, 9.20, 4.60 | 5.07, -1.22, 2.53, 1.27 | 1.6 | Outer lamp in the dark band, a 2 x 2 px patch; 1.01 m off the middle on the type drawing. |
| F05 | x_front | front-cab/headlight | 12.00, 35.00, 6.00, 4.00 | 12.65, 33.50, 4.70, 2.40 | 40.00, 58.33, 20.00, 6.67 | 42.17, 55.83, 15.67, 4.00 | 2.17, -2.50, -4.33, -2.67 | 1.65 | The twin headlight under the windscreen, 0.47 x 0.24 m at 2.53 m on the photographs of 169 001-5; the native patch is larger and lower. |
| F06 | x_front | roof-equipment/front-intake | 10.00, 21.00, 10.00, 3.00 | 8.80, 18.80, 12.40, 4.80 | 33.33, 35.00, 33.33, 5.00 | 29.33, 31.33, 41.33, 8.00 | -4.00, -3.67, 8.00, 3.00 | 2.45 | The louvred air intake on the cab roof; the box itself stands 0.1 m above the roof (type drawing). |
| S01 | z_right | body/shell/side-left/band-2 | 25.00, 42.00, 126.00, 2.00 | 26.76, 42.00, 126.48, 1.50 | 13.89, 70.00, 70.00, 3.33 | 14.87, 70.00, 70.26, 2.50 | 0.98, 0.00, 0.26, -0.83 | 1.8 | Blue stripe, between the cab joints at 6.14 m (type drawing); the native starts 0.17 m behind them. |
| S02 | z_right | body/shell/side-left/band-1, body/shell/side-left/band-3 | 25.00, 41.00, 126.00, 4.00 | 26.76, 40.70, 126.48, 3.95 | 13.89, 68.33, 70.00, 6.67 | 14.87, 67.83, 70.26, 6.58 | 0.98, -0.50, 0.26, -0.08 | 1.8 | White stripe edges, as S01. |
| S03 | z_right | sides/left-side/roof-grilles/grille-1 | 115.00, 21.00, 37.00, 5.00 | 114.08, 20.15, 33.41, 3.60 | 63.89, 35.00, 20.56, 8.33 | 63.38, 33.58, 18.56, 6.00 | -0.51, -1.42, -1.99, -2.33 | 3.65 | Roof-edge grille, rear bay; the type drawing leaves wider red gaps between the three bays than the native. |
| S04 | z_right | sides/left-side/roof-grilles/grille-2 | 67.00, 21.00, 47.00, 5.00 | 70.51, 20.15, 38.97, 3.60 | 37.22, 35.00, 26.11, 8.33 | 39.17, 33.58, 21.65, 6.00 | 1.95, -1.42, -4.46, -2.33 | 8.1 | Middle grille, as S03: 3.74 m long on the type drawing and in the side photograph. |
| S05 | z_right | sides/left-side/roof-grilles/grille-3 | 28.00, 21.00, 38.00, 5.00 | 32.51, 20.15, 33.41, 3.60 | 15.56, 35.00, 21.11, 8.33 | 18.06, 33.58, 18.56, 6.00 | 2.50, -1.42, -2.55, -2.33 | 4.65 | Front grille, as S03. |
| S06 | z_right | sides/left-side/front-cab/door | 17.00, 28.00, 8.00, 20.00 | 17.60, 25.70, 9.15, 20.30 | 9.44, 46.67, 4.44, 33.33 | 9.78, 42.83, 5.08, 33.83 | 0.33, -3.83, 0.64, 0.50 | 2.35 | Cab door from 1.40 to 3.43 m on the type drawing; the native bottom was estimated from the handrail lines. |
| S07 | z_right | sides/left-side/front-cab/door/window | 18.00, 28.00, 6.00, 7.00 | 19.96, 26.70, 3.71, 7.30 | 10.00, 46.67, 3.33, 11.67 | 11.09, 44.50, 2.06, 12.17 | 1.09, -2.17, -1.27, 0.50 | 2.35 | Door window, 0.36 m wide on the type drawing. |
| S08 | z_right | sides/left-side/rear-cab/roundel | 162.00, 28.00, 8.00, 7.00 | 162.25, 34.65, 5.05, 4.90 | 90.00, 46.67, 4.44, 11.67 | 90.14, 57.75, 2.80, 8.17 | 0.14, 11.08, -1.64, -3.50 | 6.7 | The maker's roundel: the native patch is the cab's side window; the photographs show the roundel under that window. |
| S09 | z_right | sides/left-side/number-plate | 84.00, 37.00, 11.00, 3.00 | 84.34, 37.50, 11.33, 2.70 | 46.67, 61.67, 6.11, 5.00 | 46.85, 62.50, 6.29, 4.50 | 0.19, 0.83, 0.18, -0.50 | 1.01 | Side plate. |
| S10 | z_right | roof-equipment/roof-cover/loft-1 | 69.00, 17.00, 43.00, 4.00 | 70.43, 15.40, 39.14, 4.30 | 38.33, 28.33, 23.89, 6.67 | 39.13, 25.67, 21.74, 7.17 | 0.80, -2.67, -2.15, 0.50 | 3.9 | The resistor box between the collectors, 3.8 m long and up to 4.46 m on the type drawing; its native edge is ragged. |
