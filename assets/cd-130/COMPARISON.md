# CD 130 036-7: native landmark comparison

**Covers** - the default build of `proc-vehicle-cd-130` against 16 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/czElectricComparison.ts`, `generator/czElectricReport.ts`, `test/czElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/cz-electrics.md](../../docs/models/cz-electrics.md)

Model revision: `293cec057` (measured when this file was written). Mapping: side column px = 79.5 - 10 x, row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/cd_130/x_both.bmp`), z_right 170 x 60 px (`native/cd_130/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 7 | 1.79 | 1.84 |
| z_right | 9 | 0.14 | 0.85 |
| all | 16 | 0.86 | 1.28 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | front-cab/fittings/headlight/lens, front-cab/fittings/headlight/horns | 11.00, 20.00, 8.00, 5.00 | 11.02, 19.68, 7.96, 5.35 | 36.67, 33.33, 26.67, 8.33 | 36.73, 32.80, 26.53, 8.92 | 0.07, -0.53, -0.13, 0.58 | 1.5 | Round headlamp housing on the roof's leading edge. The native 8 x 5 px box includes the grey dome round it, as the lens and the two horns beside it do in the photographs. |
| F02 | x_front | front-cab/skin/surround-3 | 0.00, 25.00, 13.00, 9.00 | 2.70, 26.32, 11.65, 7.91 | 0.00, 41.67, 43.33, 15.00 | 9.00, 43.87, 38.85, 13.18 | 9.00, 2.20, -4.48, -1.82 | 2.8 | Windscreen frame. The native pane runs to the body's edge; the photographs (123 008, 130 036) show a light frame from 0.06 to 1.24 m off the centre with a ventilation strip beside it. |
| F03 | x_front | front-cab/skin/surround-4 | 17.00, 25.00, 13.00, 9.00 | 15.64, 26.32, 11.65, 7.91 | 56.67, 41.67, 43.33, 15.00 | 52.15, 43.87, 38.85, 13.18 | -4.52, 2.20, -4.48, -1.82 | 2.8 | As F02, the other frame. |
| F04 | x_front | front-cab/fittings/number-plate | 10.00, 36.00, 9.00, 2.00 | 10.40, 36.85, 9.20, 2.00 | 33.33, 60.00, 30.00, 3.33 | 34.67, 61.42, 30.67, 3.33 | 1.33, 1.42, 0.67, 0.00 | 1.01 | Red plate at the cream/green boundary; +/- one pixel. |
| F05 | x_front | front-cab/fittings/lamps/lamp-1 | 5.00, 38.00, 2.00, 2.00 | 5.59, 39.70, 2.30, 2.30 | 16.67, 63.33, 6.67, 3.33 | 18.63, 66.17, 7.67, 3.83 | 1.97, 2.83, 1.00, 0.50 | 1.8 | Outer lamp, a 2 x 2 px patch; the photographs put it 0.83 m off the centre, 1.915 m up. |
| F06 | x_front | front-cab/skin/nose-band | 0.00, 45.00, 30.00, 3.00 | 0.30, 43.10, 29.40, 3.00 | 0.00, 75.00, 100.00, 5.00 | 1.00, 71.83, 98.00, 5.00 | 1.00, -3.17, -2.00, -0.00 | 2 | The yellow band across the nose. The native drawing puts it at 1.2 to 1.5 m, the photographs of 130 036 and 027 at 1.39 to 1.69 m. |
| F07 | x_front | underframe/front-end/buffers/right/head | 3.00, 48.00, 6.00, 4.00 | 2.91, 47.72, 6.68, 3.56 | 10.00, 80.00, 20.00, 6.67 | 9.70, 79.53, 22.27, 5.93 | -0.30, -0.47, 2.27, -0.73 | 1.5 | Buffer head, 0.67 x 0.36 m on the photographs. |
| S01 | z_right | body/sides/left-side/windows/window-1 | 38.00, 27.00, 10.00, 8.00 | 37.00, 27.60, 9.80, 7.40 | 22.35, 45.00, 5.88, 13.33 | 21.76, 46.00, 5.76, 12.33 | -0.59, 1.00, -0.12, -1.00 | 1.3 | Large machine-room window, frame and glass. |
| S02 | z_right | body/sides/left-side/windows/window-2 | 63.00, 30.00, 10.00, 5.00 | 62.00, 30.30, 9.80, 4.70 | 37.06, 50.00, 5.88, 8.33 | 36.47, 50.50, 5.76, 7.83 | -0.59, 0.50, -0.12, -0.50 | 1.3 | Small machine-room window under the grille, on this side only (130 002, 027 and 048). |
| S03 | z_right | body/sides/left-side/windows/window-3 | 87.00, 30.00, 10.00, 5.00 | 86.00, 30.30, 9.80, 4.70 | 51.18, 50.00, 5.88, 8.33 | 50.59, 50.50, 5.76, 7.83 | -0.59, 0.50, -0.12, -0.50 | 1.3 | As S02. |
| S04 | z_right | body/sides/left-side/windows/window-4 | 112.00, 27.00, 10.00, 8.00 | 110.80, 27.60, 9.80, 7.40 | 65.88, 45.00, 5.88, 13.33 | 65.18, 46.00, 5.76, 12.33 | -0.71, 1.00, -0.12, -1.00 | 1.3 | Large machine-room window. |
| S05 | z_right | body/sides/left-side/front-cab/door/window | 12.00, 26.00, 6.00, 8.00 | 12.80, 27.10, 4.80, 7.40 | 7.06, 43.33, 3.53, 13.33 | 7.53, 45.17, 2.82, 12.33 | 0.47, 1.83, -0.71, -1.00 | 1.3 | Cab door window at the front end. |
| S06 | z_right | body/sides/right-side/number-plate | 76.00, 41.00, 9.00, 3.00 | 75.90, 41.35, 9.10, 2.30 | 44.71, 68.33, 5.29, 5.00 | 44.65, 68.92, 5.35, 3.83 | -0.06, 0.58, 0.06, -1.17 | 1.3 | Red side plate; +/- one pixel. |
| S07 | z_right | body/shell/side-right/band-1, front-cab/skin/cream-face, rear-cab/skin/cream-face | 0.00, 25.00, 160.00, 12.00 | -0.35, 25.80, 159.70, 11.30 | 0.00, 41.67, 94.12, 20.00 | -0.21, 43.00, 93.94, 18.83 | -0.21, 1.33, -0.18, -1.17 | 1.5 | The cream upper band, 2.3 to 3.5 m, over the whole side including the rounded corners (painted with the ends). |
| S08 | z_right | roof-equipment/roof-hump/housing | 55.00, 16.00, 49.00, 4.00 | 56.00, 17.00, 47.00, 8.00 | 32.35, 26.67, 28.82, 6.67 | 32.94, 28.33, 27.65, 13.33 | 0.59, 1.67, -1.18, 6.67 | 4.1 | The raised grille housing. The native box holds only its top; the photographs show slopes from 1.0 m under it, so it is four pixels taller here, and its top at 4.3 m. |
| S09 | z_right | underframe/rear-end/buffers/left | 158.00, 48.00, 6.00, 4.00 | 160.05, 47.72, 5.50, 3.56 | 92.94, 80.00, 3.53, 6.67 | 94.15, 79.53, 3.24, 5.93 | 1.21, -0.47, -0.29, -0.73 | 2.1 | The buffers drawn at one end of the native side only; the model's are 0.62 m long to the published 17.21 m over the buffers. |
