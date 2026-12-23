# CSD M 240.0113: native landmark comparison

**Covers** - the build `proc-vehicle-csd-m240` {} against 14 boxes annotated on the native vlakosimdb BMPs (`native/csd_m240/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `dffd15883` (measured when this file was written). Mapping: side column = 10 (x / 0.97368 + 9.55) (the XML scaled to the published 18.5 m over the buffers), row = 10 (4 - y); front column = 10 (1.5 - z), row = 10 (4 - y). Canvases: side 191 x 40 px (`native/csd_m240/z_both.bmp`), front 30 x 40 px (`native/csd_m240/x_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 9 | 0.19 | 2.05 |
| front | 5 | 1.51 | 2.20 |
| all | 14 | 0.66 | 2.10 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-2/frame | 81.00, 10.00, 13.00, 11.00 | 81.22, 11.05, 11.55, 9.60 | 42.41, 25.00, 6.81, 27.50 | 42.53, 27.63, 6.05, 24.00 | 0.12, 2.63, -0.76, -3.50 | 1.5 | First large saloon window with sash bar. |
| S02 | side | body/right-side/windows/window-6/frame | 154.00, 10.00, 13.00, 11.00 | 155.12, 11.05, 11.55, 9.60 | 80.63, 25.00, 6.81, 27.50 | 81.21, 27.63, 6.05, 24.00 | 0.59, 2.63, -0.76, -3.50 | 1.5 | Last large window. |
| S03 | side | body/right-side/windows/luggage-window-1/frame | 46.00, 10.00, 7.00, 11.00 | 43.12, 11.10, 8.01, 9.40 | 24.08, 25.00, 3.66, 27.50 | 22.58, 27.75, 4.19, 23.50 | -1.51, 2.75, 0.53, -4.00 | 1.5 | Toilet window behind the -X doors, drawn 0.7 m wide; the photographs have 0.78 m of it on this side (-5.10 to -4.32 m). |
| S04 | side | rear-end/skin/windscreen-1-rubber, rear-end/skin/windscreen-2-rubber | 3.00, 10.00, 8.00, 11.00 | 5.99, 11.15, 7.64, 9.30 | 1.57, 25.00, 4.19, 27.50 | 3.14, 27.88, 4.00, 23.25 | 1.57, 2.88, -0.19, -4.25 | 1.5 | The end's window wrapping round to the side; on the photographs the windscreen ends 0.45 m further back, and the cab door's narrow light follows it. |
| S05 | side | body/right-side/doors/door-2 | 24.00, 9.00, 12.00, 23.00 | 26.59, 10.25, 10.17, 18.55 | 12.57, 22.50, 6.28, 57.50 | 13.92, 25.63, 5.32, 46.37 | 1.35, 3.13, -0.96, -11.13 | 1.5 | Luggage door pair near -X; on the photographs it stands 0.25 m nearer the middle (-6.71 to -5.72 m) and starts at the gutter. |
| S06 | side | body/right-side/doors/door-3/outline, body/right-side/door-fittings/riser-1 | 55.00, 10.00, 8.00, 22.00 | 53.60, 10.20, 8.42, 20.60 | 28.80, 25.00, 4.19, 55.00 | 28.06, 25.50, 4.41, 51.50 | -0.73, 0.50, 0.22, -3.50 | 1.5 | Single door, grey frame. |
| S07 | side | body/right-side/doors/door-4/outline, body/right-side/door-fittings/riser-2 | 128.00, 10.00, 8.00, 22.00 | 127.24, 10.20, 8.42, 20.60 | 67.02, 25.00, 4.19, 55.00 | 66.62, 25.50, 4.41, 51.50 | -0.40, 0.50, 0.22, -3.50 | 1.5 | Single door near +X. |
| S08 | side | body/right-side/windows/window-1/frame | 70.00, 11.00, 4.00, 10.00 | 65.51, 11.05, 11.55, 9.60 | 36.65, 27.50, 2.09, 25.00 | 34.30, 27.63, 6.05, 24.00 | -2.35, 0.13, 3.96, -1.00 | 1.5 | First saloon window: 0.4 m wide in the BMP, as wide as the others on every photograph. |
| S09 | side | shell/red-band, front-end/skin/red, rear-end/skin/red | 4.00, 22.00, 183.00, 10.00 | 5.05, 22.12, 180.89, 12.43 | 2.09, 55.00, 95.81, 25.00 | 2.65, 55.31, 94.71, 31.06 | 0.55, 0.31, -1.10, 6.06 | 1.5 | Red band 0.9 to 1.85 m; 0.91 to 1.785 m on the photographs, and down to the front's own bottom edge (0.545 m) round the ends. |
| F01 | front | front-end/skin/windscreen-1-rubber | 0.00, 10.00, 10.00, 11.00 | 0.16, 11.15, 10.86, 9.30 | 0.00, 25.00, 33.33, 27.50 | 0.53, 27.88, 36.21, 23.25 | 0.53, 2.88, 2.88, -4.25 | 1.5 | Left windscreen wrapping round the corner; on the photographs its sill is 0.1 m lower and it reaches 0.05 m nearer the middle. |
| F02 | front | front-end/skin/windscreen-2-rubber | 20.00, 10.00, 10.00, 11.00 | 18.98, 11.15, 10.86, 9.30 | 66.67, 25.00, 33.33, 27.50 | 63.25, 27.88, 36.21, 23.25 | -3.42, 2.88, 2.88, -4.25 | 1.5 | Right windscreen, as the left. |
| F03 | front | front-end/door | 11.00, 10.00, 8.00, 19.00 | 11.34, 10.19, 7.33, 18.27 | 36.67, 25.00, 26.67, 47.50 | 37.79, 25.48, 24.42, 45.67 | 1.12, 0.48, -2.25, -1.83 | 1.5 | End door: the BMP frames door and window in one; the photographs show two leaves 0.7 m wide up to 2.42 m under the window's rounded panel. |
| F04 | front | front-end/top-lamp/rim | 13.00, 4.00, 4.00, 4.00 | 13.31, 5.31, 3.37, 3.37 | 43.33, 10.00, 13.33, 10.00 | 44.38, 13.28, 11.25, 8.43 | 1.04, 3.28, -2.09, -1.57 | 1.5 | Headlamp on the roof dome over the end door; 0.34 m across on the photographs, centred 3.30 m up. |
| F05 | front | front-end/lamp-1/housing | 4.00, 24.00, 3.00, 3.00 | 4.28, 23.38, 3.65, 3.74 | 13.33, 60.00, 10.00, 7.50 | 14.26, 58.45, 12.15, 9.35 | 0.92, -1.55, 2.15, 1.85 | 1.5 | Lamp on the red band in its domed housing; 0.15 m further out on the photographs (z 0.89 m). |
