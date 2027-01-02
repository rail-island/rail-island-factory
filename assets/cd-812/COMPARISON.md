# CD 812 613-8 (motor car): native landmark comparison

**Covers** - the build `proc-vehicle-cd-812` {} against 11 boxes annotated on the native vlakosimdb BMPs (`native/cd_812_613/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `2e301720d` (measured when this file was written). Mapping: side column = 10 (x / 0.96467 + 7.5) (the XML scaled to the published 14.47 m over the buffers), row = 10 (6 - y); the front is compared with photographs, not the BMP. Canvases: side 160 x 60 px (`native/cd_812_613/z_dec.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 11 | 1.16 | 1.41 |
| all | 11 | 1.16 | 1.41 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-1/frame | 31.00, 30.00, 13.00, 9.00 | 29.70, 31.45, 13.17, 8.45 | 19.38, 50.00, 8.13, 15.00 | 18.56, 52.42, 8.23, 14.08 | -0.81, 2.42, 0.10, -0.92 | 1.5 | First saloon window; the photographs put its foot at 2.01 m and its head at 2.855 m, a pixel under the drawing. |
| S02 | side | body/right-side/windows/window-3/frame | 61.00, 30.00, 13.00, 9.00 | 60.67, 31.45, 13.17, 8.45 | 38.13, 50.00, 8.13, 15.00 | 37.92, 52.42, 8.23, 14.08 | -0.20, 2.42, 0.10, -0.92 | 1.5 | Third saloon window, as S01. |
| S03 | side | body/right-side/windows/window-6/frame | 106.00, 30.00, 13.00, 9.00 | 107.14, 31.45, 13.17, 8.45 | 66.25, 50.00, 8.13, 15.00 | 66.96, 52.42, 8.23, 14.08 | 0.71, 2.42, 0.10, -0.92 | 1.5 | Last saloon window, as S01. |
| S04 | side | body/right-side/windows/window-4/frame | 76.00, 30.00, 13.00, 9.00 | 76.16, 31.45, 13.17, 8.45 | 47.50, 50.00, 8.13, 15.00 | 47.60, 52.42, 8.23, 14.08 | 0.10, 2.42, 0.10, -0.92 | 1.5 | Fourth saloon window, as S01. |
| S05 | side | body/right-side/doors/door-1/outline | 18.00, 28.00, 10.00, 27.00 | 17.93, 29.80, 8.14, 24.93 | 11.25, 46.67, 6.25, 45.00 | 11.21, 49.67, 5.09, 41.55 | -0.04, 3.00, -1.16, -3.45 | 2.5 | The door behind the -X cab: 0.79 m wide on the photographs, its foot at 0.525 m, where the drawing gives it 1 m. |
| S06 | side | body/right-side/doors/door-2/outline | 122.00, 28.00, 10.00, 27.00 | 123.93, 29.80, 8.14, 24.93 | 76.25, 46.67, 6.25, 45.00 | 77.46, 49.67, 5.09, 41.55 | 1.21, 3.00, -1.16, -3.45 | 2.5 | As S05 behind the +X cab. |
| S07 | side | body/right-side/doors/door-1/glass-1/frame | 20.00, 32.00, 6.00, 10.00 | 19.67, 32.55, 4.66, 11.30 | 12.50, 53.33, 3.75, 16.67 | 12.29, 54.25, 2.92, 18.83 | -0.21, 0.92, -0.83, 2.17 | 2.5 | Door window: 1.62 to 2.75 m on the photographs. |
| S08 | side | body/right-side/emblem | 47.00, 42.00, 8.00, 5.00 | 39.55, 43.10, 5.14, 3.90 | 29.38, 70.00, 5.00, 8.33 | 24.72, 71.83, 3.21, 6.50 | -4.66, 1.83, -1.79, -1.84 | 8 | Black CD emblem on the white band: on the 2005 photographs it stands nearer the door than drawn. |
| S09 | side | body/right-side/display | 76.00, 41.00, 12.00, 4.00 | 74.48, 41.20, 14.72, 3.30 | 47.50, 68.33, 7.50, 6.67 | 46.55, 68.67, 9.20, 5.50 | -0.95, 0.33, 1.70, -1.17 | 3 | Destination display: a black strip in a framed panel on the photographs, wider and lower than drawn. |
| S10 | side | shell/greyline-band, front-end/skin/grey-line, rear-end/skin/grey-line | 5.00, 48.00, 140.00, 1.00 | 4.91, 48.17, 140.17, 1.08 | 3.13, 80.00, 87.50, 1.67 | 3.07, 80.29, 87.61, 1.79 | -0.05, 0.29, 0.11, 0.13 | 1.5 | Dark grey line under the white band, end to end; the cab ends' skins carry it round the noses. |
| S11 | side | shell/green-band, front-end/skin/green, rear-end/skin/green | 4.00, 24.00, 142.00, 23.00 | 4.49, 27.47, 141.01, 20.48 | 2.50, 40.00, 88.75, 38.33 | 2.81, 45.79, 88.13, 34.13 | 0.31, 5.79, -0.62, -4.21 | 3.5 | Green: window band, roof and the cab noses, tip to tip. The photographs put its foot at 1.84 m and the crown at 3.42 m, the class 810 body's own; the drawing stretches the roof to 3.7 m. |
