# CD 181 105: native landmark comparison

**Covers** - the default build of `proc-vehicle-cd-180` against 17 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/mainlineComparison.ts`, `generator/mainlineReport.ts`, `test/mainlineElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

Model revision: `d93bb54bb` (measured when this file was written). Mapping: side column px = 94 - 10 x, row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/cd_181/x_both.bmp`), z_right 220 x 60 px (`native/cd_181/z_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 7 | 1.45 | 2.91 |
| z_right | 10 | 0.07 | 1.45 |
| all | 17 | 0.64 | 2.05 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | body/front-cab/skin/windscreen-left-frame | 3.00, 26.00, 11.00, 9.00 | 1.72, 26.00, 12.70, 8.20 | 10.00, 43.33, 36.67, 15.00 | 5.74, 43.33, 42.33, 13.67 | -4.26, -0.00, 5.66, -1.33 | 1.7 | Left windscreen seen from ahead, pale frame included. On photo-csd-182-168-5.jpg the frame is 1.27 m wide with only a narrow post between the two. |
| F02 | x_front | body/front-cab/skin/windscreen-right-frame | 16.00, 26.00, 11.00, 9.00 | 15.58, 26.00, 12.70, 8.20 | 53.33, 43.33, 36.67, 15.00 | 51.94, 43.33, 42.33, 13.67 | -1.40, -0.00, 5.66, -1.33 | 1.7 | Right windscreen seen from ahead; as F01. |
| F03 | x_front | body/front-cab/fittings/roof-lamp | 13.00, 20.00, 4.00, 4.00 | 10.45, 19.09, 9.10, 5.75 | 43.33, 33.33, 13.33, 6.67 | 34.83, 31.81, 30.33, 9.58 | -8.50, -1.52, 17.00, 2.91 | 5.2 | Roof headlight; the native box is its dark housing. On photo-csd-182-168-5.jpg the lamp is 0.5 m across between two small round vents, both in the model's box. |
| F04 | x_front | body/front-cab/fittings/number-plate | 11.00, 36.00, 9.00, 3.00 | 10.20, 39.80, 9.60, 2.00 | 36.67, 60.00, 30.00, 5.00 | 34.00, 66.33, 32.00, 3.33 | -2.67, 6.33, 2.00, -1.67 | 3.9 | Red plate. The drawing has it straight under the windscreens; on photo-181-105-side.jpg and photo-csd-182-168-5.jpg it stands on the lamp bar, 1.92 m over the rail. |
| F05 | x_front | body/front-cab/skin/cream-face | 0.00, 25.00, 30.00, 11.00 | 0.35, 25.00, 29.30, 11.00 | 0.00, 41.67, 100.00, 18.33 | 1.17, 41.67, 97.67, 18.33 | 1.17, 0.00, -2.33, 0.00 | 1.5 | Cream band across the end, rows 25-35. |
| F06 | x_front | body/shell/left/band-green-2, body/shell/right/band-green-2 | 0.00, 37.00, 30.00, 8.00 | 0.35, 37.20, 29.30, 7.30 | 0.00, 61.67, 100.00, 13.33 | 1.17, 62.00, 97.67, 12.17 | 1.17, 0.33, -2.33, -1.17 | 1.5 | Green band between the pale lines, rows 37-44, on the sides. |
| F07 | x_front | body/front-cab/fittings/lamps/right/lens | 24.00, 39.00, 3.00, 3.00 | 22.68, 39.81, 2.04, 1.99 | 80.00, 65.00, 10.00, 5.00 | 75.60, 66.34, 6.80, 3.31 | -4.40, 1.34, -3.20, -1.69 | 1.5 | A white cross, 3 x 3 px; on photo-csd-182-168-5.jpg a lens 0.2 m across at the end of the lamp bar, 0.87 m from the middle. |
| S01 | z_right | body/sides/left-side/window-1 | 35.00, 26.00, 11.00, 9.00 | 31.25, 26.50, 9.50, 7.50 | 15.91, 43.33, 5.00, 15.00 | 14.20, 44.17, 4.32, 12.50 | -1.70, 0.83, -0.68, -2.50 | 3.8 | Machine-room window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S02 | z_right | body/sides/left-side/window-2 | 56.00, 26.00, 11.00, 9.00 | 52.65, 26.50, 9.50, 7.50 | 25.45, 43.33, 5.00, 15.00 | 23.93, 44.17, 4.32, 12.50 | -1.52, 0.83, -0.68, -2.50 | 3.4 | Divided window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S03 | z_right | body/sides/left-side/window-3 | 76.00, 26.00, 11.00, 9.00 | 76.95, 26.50, 9.50, 7.50 | 34.55, 43.33, 5.00, 15.00 | 34.98, 44.17, 4.32, 12.50 | 0.43, 0.83, -0.68, -2.50 | 1.6 | Divided window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S04 | z_right | body/sides/left-side/window-4 | 99.00, 26.00, 11.00, 9.00 | 101.55, 26.50, 9.50, 7.50 | 45.00, 43.33, 5.00, 15.00 | 46.16, 44.17, 4.32, 12.50 | 1.16, 0.83, -0.68, -2.50 | 2.6 | Window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S05 | z_right | body/sides/left-side/window-5 | 121.00, 26.00, 11.00, 9.00 | 125.85, 26.50, 9.50, 7.50 | 55.00, 43.33, 5.00, 15.00 | 57.20, 44.17, 4.32, 12.50 | 2.20, 0.83, -0.68, -2.50 | 4.9 | Window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S06 | z_right | body/sides/left-side/window-6 | 142.00, 26.00, 11.00, 9.00 | 148.05, 26.50, 9.50, 7.50 | 64.55, 43.33, 5.00, 15.00 | 67.30, 44.17, 4.32, 12.50 | 2.75, 0.83, -0.68, -2.50 | 6.1 | Window. Its place and height fitted on photo-181-105-side.jpg, photo-182-099.jpg and photo-csd-182-168-5.jpg: 0.95 m wide, 2.6 to 3.35 m over the rail. |
| S07 | z_right | body/sides/left-side/door-front/window | 19.00, 26.00, 6.00, 9.00 | 18.70, 26.30, 4.60, 7.40 | 8.64, 43.33, 2.73, 15.00 | 8.50, 43.83, 2.09, 12.33 | -0.14, 0.50, -0.64, -2.67 | 1.7 | Cab door window, 7.07 to 7.53 m from the middle on the photographs; the drawing sets the door 0.3 m further out. |
| S08 | z_right | body/sides/left-side/door-front/seams | 17.00, 25.00, 10.00, 23.00 | 16.60, 25.70, 7.40, 18.10 | 7.73, 41.67, 4.55, 38.33 | 7.55, 42.83, 3.36, 30.17 | -0.18, 1.17, -1.18, -8.17 | 5 | Cab door between its seams; its foot stands above the two toe holes on every photograph, the drawing takes it down to them. |
| S09 | z_right | body/sides/left-side/number-plate | 88.00, 40.00, 10.00, 3.00 | 89.80, 40.65, 8.40, 2.10 | 40.00, 66.67, 4.55, 5.00 | 40.82, 67.75, 3.82, 3.50 | 0.82, 1.08, -0.73, -1.50 | 1.9 | Red number plate, at the car's middle on photo-181-105-side.jpg. |
| S10 | z_right | body/shell/left/band-cream | 12.00, 25.00, 164.00, 11.00 | 16.00, 25.00, 156.00, 11.00 | 5.45, 41.67, 74.55, 18.33 | 7.27, 41.67, 70.91, 18.33 | 1.82, 0.00, -3.64, -0.00 | 8.1 | Cream band of the side between the cab ends; the model's ends take it over 7.8 m from the middle, where the nose begins to round on the photographs. |
