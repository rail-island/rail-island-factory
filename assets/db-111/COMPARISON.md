# DB 111 147: native landmark comparison

**Covers** - the default build of `proc-vehicle-db-111` against 15 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `ee018bbb8` (measured when this file was written). Mapping: side column px = 83.65 - 10 x, row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/db_111/x_both.bmp`), z_right 170 x 60 px (`native/db_111/z_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 6 | 0.99 | 3.54 |
| z_right | 9 | 0.16 | 1.34 |
| all | 15 | 0.49 | 2.22 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | body/front-cab/fittings/windscreen-left | 2.00, 26.00, 12.00, 7.00 | 4.54, 24.57, 10.16, 7.00 | 6.67, 43.33, 40.00, 11.67 | 15.14, 40.94, 33.85, 11.67 | 8.47, -2.39, -6.15, 0.00 | 2.7 | Left windscreen seen from ahead. Two large panes share one thin post on the photographs (photo-111-143-4-auf-werksprobeahrt-im-bw-gieenscan-140123-0075.jpg), a metre wide each and 0.14 m higher; the drawing parts them. |
| F02 | x_front | body/front-cab/fittings/windscreen-right | 16.00, 26.00, 12.00, 7.00 | 15.30, 24.57, 10.16, 7.00 | 53.33, 43.33, 40.00, 11.67 | 51.01, 40.94, 33.85, 11.67 | -2.32, -2.39, -6.15, 0.00 | 2 | Right windscreen seen from ahead. As F01. |
| F03 | x_front | body/front-cab/fittings/white-field-right | 20.00, 37.00, 10.00, 3.00 | 17.43, 38.00, 8.95, 3.10 | 66.67, 61.67, 33.33, 5.00 | 58.11, 63.33, 29.82, 5.17 | -8.55, 1.66, -3.51, 0.17 | 2.7 | White field right of the badge. Photographed from 0.24 to 1.14 m off the middle, not to the corner (photo-br-111-147-imgp7151.jpg). |
| F04 | x_front | body/front-cab/fittings/white-field-left | 0.00, 37.00, 10.00, 3.00 | 3.62, 38.00, 8.95, 3.10 | 0.00, 61.67, 33.33, 5.00 | 12.07, 63.33, 29.82, 5.17 | 12.07, 1.66, -3.51, 0.17 | 3.8 | White field left of the badge. As F03. |
| F05 | x_front | body/front-cab/fittings/right-lamp | 22.00, 43.00, 3.00, 3.00 | 22.65, 43.17, 2.36, 2.36 | 73.33, 71.67, 10.00, 5.00 | 75.50, 71.95, 7.87, 3.93 | 2.17, 0.28, -2.13, -1.07 | 1.5 | Headlight, a few pixels: position only. |
| F06 | x_front | body/front-cab/fittings/right-lamp/tail-glass | 26.00, 44.00, 3.00, 2.00 | 23.24, 45.06, 1.19, 0.18 | 86.67, 73.33, 10.00, 3.33 | 77.45, 75.10, 3.96, 0.31 | -9.22, 1.76, -6.04, -3.03 | 2.9 | Red tail lamp. On the photographs it shares the round lamp with the headlight (photo-br-111-147-imgp7151.jpg); the model reddens the foot of its glass. |
| S01 | z_right | body/sides/right-side/grille-bank-front | 33.00, 25.00, 32.00, 7.00 | 32.55, 25.25, 24.53, 7.16 | 19.41, 41.67, 18.82, 11.67 | 19.15, 42.08, 14.43, 11.93 | -0.26, 0.42, -4.39, 0.27 | 7.6 | Front grille bank. Two panels 2.45 m long together with paint on both sides, measured on photo-111-224.jpg and photo-111-174-blue-beige.jpg; the drawing runs them to the windows. |
| S02 | z_right | body/sides/right-side/grille-bank-rear | 103.00, 25.00, 32.00, 7.00 | 110.22, 25.25, 24.53, 7.16 | 60.59, 41.67, 18.82, 11.67 | 64.84, 42.08, 14.43, 11.93 | 4.25, 0.42, -4.39, 0.27 | 7.6 | Rear grille bank. As S01. |
| S03 | z_right | body/sides/right-side/window-1/frame | 65.00, 25.00, 12.00, 8.00 | 65.65, 25.45, 10.65, 6.65 | 38.24, 41.67, 7.06, 13.33 | 38.62, 42.42, 6.26, 11.08 | 0.38, 0.75, -0.79, -2.25 | 1.5 | Window, the frames of neighbours shared. |
| S04 | z_right | body/sides/right-side/window-2/frame | 77.00, 25.00, 13.00, 8.00 | 77.50, 25.45, 11.30, 6.65 | 45.29, 41.67, 7.65, 13.33 | 45.59, 42.42, 6.65, 11.08 | 0.29, 0.75, -1.00, -2.25 | 1.8 | Window. |
| S05 | z_right | body/sides/right-side/window-3/frame | 90.00, 25.00, 13.00, 8.00 | 90.25, 25.45, 11.35, 6.65 | 52.94, 41.67, 7.65, 13.33 | 53.09, 42.42, 6.68, 11.08 | 0.15, 0.75, -0.97, -2.25 | 1.8 | Window. |
| S06 | z_right | body/sides/right-side/cab-front/cab-window | 17.00, 26.00, 5.00, 6.00 | 16.01, 25.55, 5.44, 6.10 | 10.00, 43.33, 2.94, 10.00 | 9.42, 42.58, 3.20, 10.17 | -0.58, -0.75, 0.26, 0.17 | 1.01 | Cab side window. |
| S07 | z_right | body/sides/right-side/cab-front/door/joint | 23.00, 25.00, 9.00, 22.00 | 22.99, 26.00, 6.22, 15.40 | 13.53, 41.67, 5.29, 36.67 | 13.52, 43.33, 3.66, 25.67 | -0.01, 1.67, -1.64, -11.00 | 6.8 | Cab door. The drawing takes the two handrails for the leaf; the photographs show its joint 0.61 m wide from 1.86 to 3.40 m (photo-db-111-017-0.jpg). |
| S08 | z_right | body/sides/right-side/badge | 81.00, 37.00, 5.00, 4.00 | 81.15, 37.00, 5.00, 4.00 | 47.65, 61.67, 2.94, 6.67 | 47.74, 61.67, 2.94, 6.67 | 0.09, 0.00, 0.00, -0.00 | 1.01 | The DB emblem. |
| S09 | z_right | body/sides/right-side/number | 79.00, 46.00, 10.00, 2.00 | 80.62, 45.75, 6.08, 1.27 | 46.47, 76.67, 5.88, 3.33 | 47.43, 76.25, 3.58, 2.12 | 0.96, -0.42, -2.31, -1.22 | 4 | Painted running number. 0.6 m wide on photo-111-224.jpg. |
