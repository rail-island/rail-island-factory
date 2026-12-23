# DR 243 864: native landmark comparison

**Covers** - the default build of `proc-vehicle-dr-243` against 14 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `8dda3a103` (measured when this file was written). Mapping: side column px = 84 - 10 x, row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/dr_243/x_both.bmp`), z_right 170 x 60 px (`native/dr_243/z_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 5 | 1.58 | 4.55 |
| z_right | 9 | 0.54 | 1.83 |
| all | 14 | 0.91 | 2.80 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | body/front-cab/fittings/windscreen-left | 1.00, 25.00, 14.00, 9.00 | 4.01, 25.30, 10.38, 7.03 | 3.33, 41.67, 46.67, 15.00 | 13.37, 42.17, 34.60, 11.72 | 10.03, 0.50, -12.07, -3.28 | 3.7 | Left windscreen seen from ahead. The drawing's reaches the corner; on photo-243-864.jpg both panes stand in one frame 2.33 m wide, 0.3 m short of the sides. |
| F02 | x_front | body/front-cab/fittings/windscreen-right | 15.00, 25.00, 14.00, 9.00 | 15.61, 25.30, 10.38, 7.03 | 50.00, 41.67, 46.67, 15.00 | 52.03, 42.17, 34.60, 11.72 | 2.03, 0.50, -12.07, -3.28 | 3.7 | Right windscreen seen from ahead; as F01 (photo-243-864.jpg). |
| F03 | x_front | body/front-cab/fittings/top-headlight | 13.00, 34.00, 4.00, 2.00 | 13.94, 33.72, 2.12, 2.12 | 43.33, 56.67, 13.33, 3.33 | 46.47, 56.20, 7.07, 3.53 | 3.13, -0.47, -6.27, 0.20 | 1.9 | Headlight under the windscreens; round, 0.21 m across on photo-243-864.jpg. |
| F04 | x_front | body/front-cab/skin/band | 0.00, 43.00, 30.00, 4.00 | 0.29, 40.40, 29.42, 3.55 | 0.00, 71.67, 100.00, 6.67 | 0.97, 67.33, 98.07, 5.92 | 0.97, -4.33, -1.93, -0.75 | 2.7 | White band with the lamps, rows 43-46; its foot is at 1.61 m, its head at 1.96 m on photo-243-864.jpg, photo-bf-freiburg-breisg-143-617.jpg and photo-143-837.jpg. The rounded corners and the cab sides carry it on. |
| F05 | x_front | body/front-cab/fittings/right-lamps/tail-light | 26.00, 44.00, 3.00, 2.00 | 19.72, 40.55, 3.16, 3.16 | 86.67, 73.33, 10.00, 3.33 | 65.73, 67.58, 10.53, 5.27 | -20.93, -5.75, 0.53, 1.93 | 6.4 | Red tail lamp. The drawing puts it at the corner, outside the white one; on every photograph (photo-243-864.jpg, photo-bf-freiburg-breisg-143-617.jpg and photo-143-837.jpg) the red lamp is the inner one, 0.63 m from the middle, 0.32 m across. |
| S01 | z_right | body/sides/right-side/cab-front/cab-window/gasket | 15.00, 26.00, 7.00, 8.00 | 14.30, 25.00, 7.70, 7.90 | 8.82, 43.33, 4.12, 13.33 | 8.41, 41.67, 4.53, 13.17 | -0.41, -1.67, 0.41, -0.17 | 1.01 | Cab side window with its frame. |
| S02 | z_right | body/sides/right-side/cab-rear/cab-window/gasket | 146.00, 26.00, 7.00, 8.00 | 146.00, 25.00, 7.70, 7.90 | 85.88, 43.33, 4.12, 13.33 | 85.88, 41.67, 4.53, 13.17 | -0.00, -1.67, 0.41, -0.17 | 1.5 | Rear cab window; the texture is a pixel off symmetry. |
| S03 | z_right | body/sides/right-side/cab-front/door/joint | 30.00, 25.00, 7.00, 22.00 | 32.24, 25.70, 6.23, 17.30 | 17.65, 41.67, 4.12, 36.67 | 18.96, 42.83, 3.66, 28.83 | 1.31, 1.17, -0.45, -7.83 | 4.8 | Cab door, its seams faint; the leaf ends 1.70 m over the rail, over two step holes (photo-bf-freiburg-breisg-143-617.jpg). |
| S04 | z_right | body/sides/right-side/ribs | 40.00, 24.00, 89.00, 21.00 | 39.20, 26.10, 89.60, 16.55 | 23.53, 40.00, 52.35, 35.00 | 23.06, 43.50, 52.71, 27.58 | -0.47, 3.50, 0.35, -7.42 | 4.5 | The ribbed machine room; the ribs stop at 1.78 m, over the band (photo-143-837.jpg). |
| S05 | z_right | body/sides/right-side/roof-edge/louvre-1 | 28.00, 21.00, 41.00, 3.00 | 28.40, 21.03, 28.10, 3.21 | 16.47, 35.00, 24.12, 5.00 | 16.71, 35.05, 16.53, 5.35 | 0.24, 0.05, -7.59, 0.35 | 13 | Grille on the roof's edge; the drawing joins the louvre and half the closed sheet behind it, which photographs show apart (photo-bf-freiburg-breisg-143-617.jpg and photo-143-837.jpg). |
| S06 | z_right | body/sides/right-side/roof-edge/louvre-2 | 73.00, 21.00, 27.00, 3.00 | 76.40, 21.03, 13.60, 3.21 | 42.94, 35.00, 15.88, 5.00 | 44.94, 35.05, 8.00, 5.35 | 2.00, 0.05, -7.88, 0.35 | 13.5 | Grille on the roof's edge; as S05: the louvre is 1.36 m long (photo-bf-freiburg-breisg-143-617.jpg and photo-143-837.jpg). |
| S07 | z_right | body/sides/right-side/roof-edge/louvre-3 | 112.00, 21.00, 29.00, 3.00 | 110.40, 21.03, 28.80, 3.21 | 65.88, 35.00, 17.06, 5.00 | 64.94, 35.05, 16.94, 5.35 | -0.94, 0.05, -0.12, 0.35 | 1.7 | Grille on the roof's edge. |
| S08 | z_right | body/sides/right-side/number/plate | 80.00, 41.00, 9.00, 3.00 | 80.30, 39.80, 8.60, 2.00 | 47.06, 68.33, 5.29, 5.00 | 47.24, 66.33, 5.06, 3.33 | 0.18, -2.00, -0.24, -1.67 | 1.3 | Black number plate, 0.2 m high on photo-243-864.jpg. |
| S09 | z_right | body/shell/right-wall/band, body/shell/right-wall/band-2, body/front-cab/skin/band, body/rear-cab/skin/band | 8.00, 45.00, 152.00, 1.00 | 6.56, 40.40, 154.88, 3.55 | 4.71, 75.00, 89.41, 1.67 | 3.86, 67.33, 91.11, 5.92 | -0.85, -7.67, 1.69, 4.25 | 4.7 | The white line; it lies at 1.61-1.70 m between the doors and widens to 1.96 m on the cabs (photo-243-243.jpg). |
