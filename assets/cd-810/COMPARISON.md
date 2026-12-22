# CSD M 152.0604 (red): native landmark comparison

**Covers** - the build `proc-vehicle-cd-810` {} against 15 boxes annotated on the native vlakosimdb BMPs (`native/cd_810_1/landmarks.json`).
**Code** - `generator/dmuComparison.ts`, `generator/dmuReport.ts`, `test/czechDmus.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/czech-dmus.md](../../docs/models/czech-dmus.md)

Model revision: `a9da1da89` (measured when this file was written). Mapping: side column = 10 (x / 1.04824 + 6.65) (the XML body scaled to the published 13.103 m), row = 10 (4 - y); front column = 10 (1.5 - z), row = 10 (4 - y). Canvases: side 140 x 40 px (`native/cd_810_1/z_dec.bmp`), front 30 x 40 px (`native/cd_810_1/2x_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, projected orthographically with the documented scales undone, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| side | 9 | 0.00 | 0.99 |
| front | 6 | 2.37 | 3.21 |
| all | 15 | 0.95 | 1.88 |

| ID | View | Scope | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| S01 | side | body/right-side/windows/window-1/frame | 22.00, 11.00, 14.00, 9.00 | 23.46, 10.60, 12.83, 9.00 | 15.71, 27.50, 10.00, 22.50 | 16.76, 26.50, 9.17, 22.50 | 1.04, -1.00, -0.83, 0.00 | 1.5 | First saloon window, light grey frame over the cream band. |
| S02 | side | body/right-side/windows/window-3/frame | 52.00, 11.00, 14.00, 9.00 | 52.77, 10.60, 12.83, 9.00 | 37.14, 27.50, 10.00, 22.50 | 37.69, 26.50, 9.17, 22.50 | 0.55, -1.00, -0.83, 0.00 | 1.5 | Third saloon window. |
| S03 | side | body/right-side/windows/window-6/frame | 97.00, 11.00, 14.00, 9.00 | 96.73, 10.60, 12.83, 9.00 | 69.29, 27.50, 10.00, 22.50 | 69.09, 26.50, 9.17, 22.50 | -0.20, -1.00, -0.83, 0.00 | 1.5 | Last saloon window. |
| S04 | side | body/right-side/windows/end-window-1/frame | 7.00, 11.00, 5.00, 9.00 | 7.05, 10.50, 4.01, 9.50 | 5.00, 27.50, 3.57, 22.50 | 5.04, 26.25, 2.86, 23.75 | 0.04, -1.25, -0.71, 1.25 | 1.5 | Cab-end window beside the -X door. |
| S05 | side | body/right-side/windows/end-window-2/frame | 122.00, 11.00, 5.00, 9.00 | 121.94, 10.50, 4.01, 9.50 | 87.14, 27.50, 3.57, 22.50 | 87.10, 26.25, 2.86, 23.75 | -0.04, -1.25, -0.71, 1.25 | 1.5 | Cab-end window beside the +X door. |
| S06 | side | body/right-side/doors/door-1/outline | 13.00, 10.00, 8.00, 25.00 | 12.87, 10.00, 8.59, 22.85 | 9.29, 25.00, 5.71, 62.50 | 9.19, 25.00, 6.13, 57.13 | -0.09, 0.00, 0.42, -5.37 | 1.5 | Folding door, olive frame above the band, dark red edges below; reaches the step at 0.5 m. The model's leaf ends at 0.7 m, as photographed (810 545, 810 290). |
| S07 | side | body/right-side/doors/door-2/outline | 112.00, 10.00, 8.00, 25.00 | 111.54, 10.00, 8.59, 22.85 | 80.00, 25.00, 5.71, 62.50 | 79.67, 25.00, 6.13, 57.13 | -0.33, 0.00, 0.42, -5.37 | 1.5 | As S06. |
| S08 | side | body/right-side/doors/door-1/glass/frame | 15.00, 12.00, 4.00, 8.00 | 15.16, 10.80, 4.10, 8.90 | 10.71, 30.00, 2.86, 20.00 | 10.83, 27.00, 2.93, 22.25 | 0.12, -3.00, 0.07, 2.25 | 1.5 | Door window. |
| S10 | side | shell/cream-band, front-end/skin/cream-side, rear-end/skin/cream-side | 4.00, 10.00, 125.00, 11.00 | 5.56, 9.57, 121.89, 10.93 | 2.86, 25.00, 89.29, 27.50 | 3.97, 23.94, 87.06, 27.31 | 1.11, -1.06, -2.22, -0.19 | 1.5 | Cream window band 1.9 to 3.0 m from end wall to end wall; the body volume carries it between the cab ends' joins, each cab end's skin the last 0.3 m but for the rounded corner, which belongs to the face. |
| F01 | front | front-end/skin/pane-1-glass | 2.00, 13.00, 12.00, 7.00 | 1.37, 10.50, 12.94, 8.65 | 6.67, 32.50, 40.00, 17.50 | 4.57, 26.25, 43.13, 21.62 | -2.09, -6.25, 3.13, 4.12 | 1.5 | Left windscreen glass (seen from ahead). The model follows the photographs (PHOTOS.md): the panes run from the sill at 2.0 m to 2.9 m, 0.2 m taller than the BMP's rows 13 to 20. |
| F02 | front | front-end/skin/pane-2-glass | 18.00, 13.00, 12.00, 7.00 | 15.69, 10.50, 12.94, 8.65 | 60.00, 32.50, 40.00, 17.50 | 52.30, 26.25, 43.13, 21.62 | -7.70, -6.25, 3.13, 4.12 | 1.5 | Right windscreen glass; as F01, and the BMP runs it to the canvas edge. |
| F03 | front | front-end/lamps/left/housing | 0.00, 23.00, 6.00, 3.00 | -0.07, 21.90, 7.17, 3.40 | 0.00, 57.50, 20.00, 7.50 | -0.23, 54.75, 23.90, 8.50 | -0.23, -2.75, 3.90, 1.00 | 1.5 | Twin lamp housing on the yellow band (grey and white pixels); the model's protruding housing stands 0.13 m in from the corner as photographed. |
| F04 | front | front-end/lamps/right/housing | 24.00, 23.00, 6.00, 3.00 | 22.90, 21.90, 7.17, 3.40 | 80.00, 57.50, 20.00, 7.50 | 76.33, 54.75, 23.90, 8.50 | -3.67, -2.75, 3.90, 1.00 | 1.5 | As F03. |
| F06 | front | front-end/lamps/top/housing | 12.00, 8.00, 6.00, 3.00 | 12.62, 6.75, 4.76, 2.25 | 40.00, 20.00, 20.00, 7.50 | 42.07, 16.89, 15.87, 5.63 | 2.07, -3.11, -4.13, -1.87 | 1.5 | Twin top lamps in their black oval housing on the roof cap; 0.2 m higher in the model, as on the photographs. |
| F07 | front | front-end/skin/front-cream, front-end/skin/front-peak, front-end/skin/cream-side | 0.00, 8.00, 30.00, 13.00 | 0.00, 5.80, 30.00, 14.70 | 0.00, 20.00, 100.00, 32.50 | 0.00, 14.50, 100.00, 36.75 | 0.00, -5.50, 0.00, 4.25 | 1.5 | Cream upper face and the corners' cream band, from the windscreens' sill (row 20) to the roof cap (row 8). Re-annotated: the earlier box (rows 8 to 10) took only the strip over the windscreens, which no longer is a separate visor part; the model's roof peak reaches the photographed 3.42 m crown (row 5.8). |
