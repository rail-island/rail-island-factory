# CD 110 038-7 against the native 110 046-0: native landmark comparison

**Covers** - the default build of `proc-vehicle-cd-110` against 16 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/czElectricComparison.ts`, `generator/czElectricReport.ts`, `test/czElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/cz-electrics.md](../../docs/models/cz-electrics.md)

Model revision: `d27e0a677` (measured when this file was written). Mapping: side column px = 72 + 10 x (the drawing shows the +Z side from outside, as the photographs), row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/cd_110_046/x_both.bmp`), z_right 144 x 60 px (`native/cd_110_046/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 7 | 0.90 | 3.72 |
| z_right | 9 | 0.45 | 2.53 |
| all | 16 | 0.65 | 3.05 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | cab/front-windows/right | 2.00, 18.00, 12.00, 9.00 | 1.59, 21.72, 13.03, 7.81 | 6.67, 30.00, 40.00, 15.00 | 5.30, 36.20, 43.43, 13.02 | -1.37, 6.20, 3.43, -1.98 | 5 | Cab front window over the hood, frame and glass; the photographs put the cab's windows at 3.01 to 3.80 m, 0.25 to 0.4 m lower than the native drawing. |
| F02 | x_front | cab/front-windows/left | 16.00, 18.00, 13.00, 9.00 | 15.38, 21.72, 13.03, 7.81 | 53.33, 30.00, 43.33, 15.00 | 51.27, 36.20, 43.43, 13.02 | -2.06, 6.20, 0.10, -1.98 | 5 | As F01, the other pane. |
| F03 | x_front | cab/front-windows/wall | 0.00, 15.00, 30.00, 12.00 | 0.43, 21.60, 29.14, 9.40 | 0.00, 25.00, 100.00, 20.00 | 1.43, 36.00, 97.13, 15.67 | 1.43, 11.00, -2.87, -4.33 | 7.5 | The cream upper cab; the photographs put its foot at 2.90 m and its head at 3.84 m under the roof plate, the native at 3.3 and 4.5 m. |
| F04 | x_front | front-hood/hood/front/band-1 | 4.00, 34.00, 22.00, 4.00 | 5.50, 35.90, 19.00, 3.10 | 13.33, 56.67, 73.33, 6.67 | 18.33, 59.83, 63.33, 5.17 | 5.00, 3.17, -10.00, -1.50 | 3.6 | The cream band across the hood end: 2.10 to 2.41 m on the photographs, 2.2 to 2.6 m in the native; the hood is 1.90 m wide, not 2.2 m. |
| F05 | x_front | underframe/front-end/number-plate | 11.00, 41.00, 8.00, 3.00 | 9.90, 43.40, 9.20, 2.00 | 36.67, 68.33, 26.67, 5.00 | 33.00, 72.33, 30.67, 3.33 | -3.67, 4.00, 4.00, -1.67 | 3 | The end plate; on 110 038-7 it hangs on the end rail, 0.2 m lower than the native's black one. |
| F06 | x_front | front-hood/hood-end/lamps/right-lamp | 5.00, 43.00, 3.00, 3.00 | 5.66, 40.70, 1.44, 3.30 | 16.67, 71.67, 10.00, 5.00 | 18.87, 67.83, 4.80, 5.50 | 2.20, -3.83, -5.20, 0.50 | 3 | Low marker lamp; the photographs show an upright lamp 0.33 m high at 1.60 to 1.93 m. |
| F07 | x_front | underframe/front-end/plough | 2.00, 52.00, 26.00, 6.00 | 3.20, 50.80, 23.60, 7.40 | 6.67, 86.67, 86.67, 10.00 | 10.67, 84.67, 78.67, 12.33 | 4.00, -2.00, -8.00, 2.33 | 2.5 | The plough: two plates with a joining strip, 0.18 to 0.60 m on the photographs. |
| S01 | z_right | cab/right-side/windows/window-1 | 61.00, 18.00, 3.00, 9.00 | 60.07, 22.12, 4.16, 8.06 | 42.36, 30.00, 2.08, 15.00 | 41.71, 36.87, 2.89, 13.43 | -0.65, 6.87, 0.81, -1.57 | 5 | The narrow window behind the door; the photographs put the cab's windows at 3.01 to 3.80 m, 0.25 to 0.4 m lower than the native drawing. |
| S02 | z_right | cab/right-side/windows/window-2 | 66.00, 18.00, 6.00, 9.00 | 65.72, 22.52, 4.16, 7.76 | 45.83, 30.00, 4.17, 15.00 | 45.64, 37.53, 2.89, 12.93 | -0.19, 7.53, -1.28, -2.07 | 5 | The door's own window; the photographs put the cab's windows at 3.01 to 3.80 m, 0.25 to 0.4 m lower than the native drawing. |
| S03 | z_right | cab/right-side/windows/window-3 | 74.00, 18.00, 6.00, 9.00 | 72.36, 22.12, 5.52, 8.06 | 51.39, 30.00, 4.17, 15.00 | 50.25, 36.87, 3.83, 13.43 | -1.14, 6.87, -0.33, -1.57 | 5 | The first of the sliding pair; the photographs put the cab's windows at 3.01 to 3.80 m, 0.25 to 0.4 m lower than the native drawing. |
| S04 | z_right | cab/right-side/windows/window-4 | 81.00, 18.00, 3.00, 9.00 | 78.12, 22.12, 5.91, 8.06 | 56.25, 30.00, 2.08, 15.00 | 54.25, 36.87, 4.11, 13.43 | -2.00, 6.87, 2.02, -1.57 | 5 | The second of the sliding pair, wider than drawn; the photographs put the cab's windows at 3.01 to 3.80 m, 0.25 to 0.4 m lower than the native drawing. |
| S05 | z_right | cab/right-side/door | 63.00, 29.00, 9.00, 16.00 | 63.84, 22.00, 7.42, 22.52 | 43.75, 48.33, 6.25, 26.67 | 44.33, 36.67, 5.15, 37.54 | 0.58, -11.67, -1.10, 10.87 | 7.1 | The door in its recess with its two grab rails; the photographs show the leaf reaching to the cab's head at 3.80 m, the native draws its seam to 3.1 m. |
| S06 | z_right | cab/right-side/number-plate | 75.00, 35.00, 9.00, 3.00 | 72.50, 35.75, 9.00, 2.10 | 52.08, 58.33, 6.25, 5.00 | 50.35, 59.58, 6.25, 3.50 | -1.74, 1.25, -0.00, -1.50 | 3 | Side plate; the photographs put it 0.06 to 0.96 m from the middle. |
| S07 | z_right | rear-hood/right-louvres/louvre-8 | 49.00, 29.00, 8.00, 16.00 | 47.98, 30.93, 7.14, 13.89 | 34.03, 48.33, 5.56, 26.67 | 33.32, 51.55, 4.96, 23.15 | -0.71, 3.22, -0.60, -3.52 | 3 | Tall louvre on the full-width block beside the cab. |
| S08 | z_right | rear-hood/right-louvres/louvre-4 | 20.00, 29.00, 7.00, 5.00 | 20.28, 30.73, 6.54, 4.89 | 13.89, 48.33, 4.86, 8.33 | 14.08, 51.22, 4.54, 8.15 | 0.19, 2.88, -0.32, -0.18 | 5 | Outermost upper hood louvre over the cream band. |
| S09 | z_right | rear-hood/right-louvres/louvre-7 | 27.00, 38.00, 7.00, 7.00 | 27.08, 39.98, 6.54, 4.74 | 18.75, 63.33, 4.86, 11.67 | 18.81, 66.63, 4.54, 7.90 | 0.06, 3.30, -0.32, -3.77 | 3 | Low louvre on the cabinet under the ramp. |
