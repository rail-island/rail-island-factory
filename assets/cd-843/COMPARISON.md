# CD 843 024-1 (motor car): native landmark comparison

**Covers** - the build `proc-vehicle-cd-843` {} against 15 boxes annotated on the native vlakosimdb BMPs (`native/cd_843/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `052b6c7ea` (measured when this file was written). Mapping: side column = 10 (x + 12.05) (unscaled: the XML's 24.1 m body is the published one), row = 10 (5 - y); front column = 10 (1.5 - z), row = 10 (5 - y). Canvases: side 250 x 50 px (`native/cd_843/843_z_both.bmp`), front 30 x 50 px (`native/cd_843/843_x_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 10 | 0.00 | 1.14 |
| front | 5 | 0.63 | 6.53 |
| all | 15 | 0.21 | 2.93 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-1/frame | 74.00, 22.00, 13.00, 11.00 | 76.00, 22.00, 12.00, 9.90 | 29.60, 44.00, 5.20, 22.00 | 30.40, 44.00, 4.80, 19.80 | 0.80, 0.00, -0.40, -2.20 | 1.5 | First saloon window, grey frame with a sash bar; the model stands at the photographed place, 0.13 m nearer the middle. |
| S02 | side | body/right-side/windows/window-5/frame | 138.00, 22.00, 13.00, 11.00 | 139.70, 22.00, 12.00, 9.90 | 55.20, 44.00, 5.20, 22.00 | 55.88, 44.00, 4.80, 19.80 | 0.68, 0.00, -0.40, -2.20 | 1.5 | Fifth saloon window. |
| S03 | side | body/right-side/windows/window-7/frame | 208.00, 22.00, 13.00, 11.00 | 209.30, 22.00, 12.10, 9.90 | 83.20, 44.00, 5.20, 22.00 | 83.72, 44.00, 4.84, 19.80 | 0.52, 0.00, -0.36, -2.20 | 1.5 | Last saloon window. |
| S04 | side | body/right-side/windows/toilet-window-1/frame | 44.00, 22.00, 7.00, 11.00 | 44.60, 22.00, 6.20, 9.90 | 17.60, 44.00, 2.80, 22.00 | 17.84, 44.00, 2.48, 19.80 | 0.24, 0.00, -0.32, -2.20 | 1.5 | Toilet window. |
| S05 | side | body/right-side/windows/narrow-window-1/frame | 182.00, 26.00, 7.00, 7.00 | 183.40, 22.00, 6.10, 9.90 | 72.80, 52.00, 2.80, 14.00 | 73.36, 44.00, 2.44, 19.80 | 0.56, -8.00, -0.36, 5.80 | 1.5 | Drawn as a small high window; the photographs show a narrow one as tall as its neighbours (843 010, 843 020), which the model follows. |
| S06 | side | rear-end/skin/quarter-window-seals | 0.00, 20.00, 6.00, 9.00 | 0.78, 20.20, 4.72, 8.90 | 0.00, 40.00, 2.40, 18.00 | 0.31, 40.40, 1.89, 17.80 | 0.31, 0.40, -0.51, -0.20 | 1.5 | Cab side window at the -X end, on the tapered cab side. |
| S07 | side | body/right-side/doors/door-3/outline | 18.00, 20.00, 11.00, 21.00 | 18.15, 20.40, 12.80, 19.50 | 7.20, 40.00, 4.40, 42.00 | 7.26, 40.80, 5.12, 39.00 | 0.06, 0.80, 0.72, -3.00 | 1.5 | Luggage door behind the -X cab; 1.28 m wide on the photographs of 843 004. |
| S08 | side | body/right-side/doors/door-4/outline | 61.00, 21.00, 9.00, 26.00 | 62.70, 20.40, 7.90, 24.75 | 24.40, 42.00, 3.60, 52.00 | 25.08, 40.80, 3.16, 49.50 | 0.68, -1.20, -0.44, -2.50 | 1.5 | Single door; reaches below the floor to the step; 0.79 m wide on the photographs. |
| S09 | side | body/right-side/doors/door-5/outline | 155.00, 21.00, 17.00, 26.00 | 156.40, 20.40, 15.20, 24.75 | 62.00, 42.00, 6.80, 52.00 | 62.56, 40.80, 6.08, 49.50 | 0.56, -1.20, -0.72, -2.50 | 1.5 | Double door. |
| S10 | side | shell/cream-band, front-end/skin/cream, rear-end/skin/cream | 0.00, 34.00, 241.00, 6.00 | -0.00, 33.08, 241.00, 5.73 | 0.00, 68.00, 96.40, 12.00 | -0.00, 66.15, 96.40, 11.45 | -0.00, -1.85, 0.00, -0.55 | 1.5 | Cream band; 1.12 to 1.69 m on the photographs. |
| F01 | front | front-end/skin/window-1 | 2.00, 17.00, 7.00, 12.00 | 4.21, 18.75, 6.31, 8.20 | 6.67, 34.00, 23.33, 24.00 | 14.05, 37.50, 21.02, 16.40 | 7.38, 3.50, -2.31, -7.60 | 1.5 | Left front window; the photographs show a wide low windscreen, 0.63 by 0.82 m, not a tall narrow pane. |
| F02 | front | front-end/skin/window-2 | 21.00, 17.00, 7.00, 12.00 | 19.48, 18.75, 6.31, 8.20 | 70.00, 34.00, 23.33, 24.00 | 64.93, 37.50, 21.02, 16.40 | -5.07, 3.50, -2.31, -7.60 | 1.5 | As F01. |
| F03 | front | front-end/cab/door-outline-1 | 11.00, 17.00, 8.00, 23.00 | 11.55, 18.85, 6.90, 13.55 | 36.67, 34.00, 26.67, 46.00 | 38.50, 37.70, 23.00, 27.10 | 1.83, 3.70, -3.67, -18.90 | 1.5 | Front door with its frame; on the photographs its rubber frame and seams end at the cream band. |
| F04 | front | front-end/cab/lamp-1 | 1.00, 34.00, 4.00, 6.00 | 3.50, 29.00, 5.60, 3.35 | 3.33, 68.00, 13.33, 12.00 | 11.67, 58.00, 18.67, 6.70 | 8.33, -10.00, 5.33, -5.30 | 1.5 | Drawn as a square housing on the cream band; the photographs show round lamps on a console over it. |
| F05 | front | front-end/cab/lamp-2 | 25.00, 34.00, 4.00, 6.00 | 20.90, 29.00, 5.60, 3.35 | 83.33, 68.00, 13.33, 12.00 | 69.67, 58.00, 18.67, 6.70 | -13.67, -10.00, 5.33, -5.30 | 1.5 | As F04. |
