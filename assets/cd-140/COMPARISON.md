# CD 140 004: native landmark comparison

**Covers** - the default build of `proc-vehicle-cd-140` against 14 boxes annotated on the native vlakosimdb BMPs (`native/landmarks.json`).
**Code** - `generator/czElectricComparison.ts`, `generator/czElectricReport.ts`, `test/czElectrics.test.ts`
**See also** - [SOURCES.md](SOURCES.md), [docs/models/cz-electrics.md](../../docs/models/cz-electrics.md)

Model revision: `a5338349d` (measured when this file was written). Mapping: side column px = 85.5 - x / 0.09006 (the native body scaled to the published 14.50 m), row = 10 (6 - y); front column = 10 (1.5 - z). Canvases: x_front 30 x 60 px (`native/x_both.bmp`), z_right 180 x 60 px (`native/z_both.bmp`).

Each vector is (left, top, width, height) in native pixels; percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the view's canvas, origin top left. Delta = model minus source in percentage points. MAE = sum(|delta|) / (4 * boxes). Model boxes are the bounds of the actual GLB vertices of the named scopes, occluded vertices included.

| View | Boxes | MAE baseline (pp) | MAE now (pp) |
|---|---:|---:|---:|
| x_front | 6 | 0.86 | 3.81 |
| z_right | 8 | 0.34 | 0.69 |
| all | 14 | 0.57 | 2.03 |

| ID | View | Element | Source px | Model px | Source % | Model % | Delta pp | Tolerance px | Note |
|---|---|---|---|---|---|---|---|---:|---|
| F01 | x_front | front-cab/fittings/screens/right-frame | 3.00, 26.00, 11.00, 7.00 | 2.37, 26.28, 11.94, 8.43 | 10.00, 43.33, 36.67, 11.67 | 7.89, 43.79, 39.78, 14.05 | -2.11, 0.46, 3.12, 2.38 | 1.5 | Windscreen with its frame. The photographs of 140 004 (photo-e499004olomouc2) show a frame 0.84 m high, a pixel more than drawn. |
| F02 | x_front | front-cab/fittings/screens/left-frame | 16.00, 26.00, 11.00, 7.00 | 15.70, 26.28, 11.94, 8.43 | 53.33, 43.33, 36.67, 11.67 | 52.33, 43.79, 39.78, 14.05 | -1.00, 0.46, 3.12, 2.38 | 1.5 | As F01. |
| F03 | x_front | front-cab/fittings/lines/field, front-cab/fittings/lines/field-2 | 7.00, 38.00, 16.00, 7.00 | 3.47, 36.50, 23.07, 11.70 | 23.33, 63.33, 53.33, 11.67 | 11.56, 60.83, 76.89, 19.50 | -11.78, -2.50, 23.55, 7.83 | 7.1 | The whiskers. The drawing has a short straight V; on the photographs of 140 004 they rise in two curves into the waist band, 2.3 m across, and run down to the buffer beam behind the plate. |
| F04 | x_front | front-cab/fittings/number-plate | 10.00, 45.00, 10.00, 2.00 | 11.55, 43.89, 6.90, 2.00 | 33.33, 75.00, 33.33, 3.33 | 38.50, 73.15, 23.00, 3.33 | 5.17, -1.85, -10.33, -0.00 | 3.2 | Plate under the whiskers' tip. The cast plate of 140 004 is 0.69 m wide on the photographs, the drawn one 1.0 m. |
| F05 | x_front | front-cab/fittings/lamps/right-lamp | 4.00, 43.00, 2.00, 2.00 | 4.98, 41.15, 2.59, 2.59 | 13.33, 71.67, 6.67, 3.33 | 16.59, 68.58, 8.63, 4.31 | 3.25, -3.09, 1.96, 0.98 | 1.9 | Low lamp, a 2 x 2 px patch; on the photographs the lens stands 1.76 m up, 0.16 m higher than the patch. |
| F06 | x_front | front-cab/fittings/lamps/top-lamp | 13.00, 22.00, 4.00, 3.00 | 13.32, 22.10, 3.35, 3.47 | 43.33, 36.67, 13.33, 5.00 | 44.41, 36.83, 11.18, 5.78 | 1.08, 0.17, -2.15, 0.78 | 1.01 | Top lamp over the windscreen. |
| S01 | z_right | sides/right-side/portholes/porthole-6 | 37.00, 26.00, 8.00, 8.00 | 37.87, 25.90, 9.10, 8.20 | 20.56, 43.33, 4.44, 13.33 | 21.04, 43.17, 5.06, 13.67 | 0.48, -0.17, 0.61, 0.33 | 1.15 | Porthole with its rim; the rim of this one is hinged and 0.82 m wide on the photographs. |
| S02 | z_right | sides/right-side/portholes/porthole-4 | 73.00, 26.00, 8.00, 8.00 | 72.53, 26.02, 8.84, 7.96 | 40.56, 43.33, 4.44, 13.33 | 40.30, 43.37, 4.91, 13.27 | -0.26, 0.03, 0.47, -0.07 | 1.01 | Porthole with its rim. |
| S03 | z_right | sides/right-side/portholes/porthole-1 | 127.00, 26.00, 8.00, 8.00 | 124.16, 26.02, 8.84, 7.96 | 70.56, 43.33, 4.44, 13.33 | 68.98, 43.37, 4.91, 13.27 | -1.58, 0.03, 0.47, -0.07 | 2.9 | Porthole with its rim. Drawn 4.1 m from the middle, the one at the other end 4.0 m; the photographs of 140 004 show both 3.88 m from it. |
| S04 | z_right | sides/right-side/front-cab/cab-window | 18.00, 26.00, 6.00, 8.00 | 17.99, 26.20, 5.22, 7.95 | 10.00, 43.33, 3.33, 13.33 | 10.00, 43.67, 2.90, 13.25 | -0.00, 0.33, -0.43, -0.08 | 1.01 | The cab window at this end of the side; the drawing shows the same opening as a door's window, the photographs show a door at the viewer's left end only. |
| S05 | z_right | sides/right-side/number-plate | 72.00, 40.00, 9.00, 3.00 | 81.66, 39.85, 7.63, 2.30 | 40.00, 66.67, 5.00, 5.00 | 45.37, 66.42, 4.24, 3.83 | 5.37, -0.25, -0.76, -1.17 | 9.7 | Red side plate. Drawn off the middle; on the photographs of 140 004 it is in the middle, 0.69 m wide, under the lion shield. |
| S06 | z_right | body/shell/side-right/band-2, front-cab/skin/silver-face, rear-cab/skin/silver-face | 5.00, 35.00, 161.00, 1.00 | 5.04, 36.55, 160.92, 1.45 | 2.78, 58.33, 89.44, 1.67 | 2.80, 60.92, 89.40, 2.42 | 0.02, 2.58, -0.05, 0.75 | 1.6 | The pale blue line under the light band. 140 004 has one silver band, 2.20 to 2.345 m between red lines, in place of both drawn lines (photo-140-004-praha-vrsovice-2019-05-02-01). |
| S07 | z_right | body/shell/side-right/band-2, front-cab/skin/silver-face, rear-cab/skin/silver-face | 5.00, 37.00, 161.00, 1.00 | 5.04, 36.55, 160.92, 1.45 | 2.78, 61.67, 89.44, 1.67 | 2.80, 60.92, 89.40, 2.42 | 0.02, -0.75, -0.05, 0.75 | 1.01 | The white line over the dark blue; the same silver band as S06. |
| S08 | z_right | roof-equipment/equipment-box/right-panels | 55.00, 17.00, 61.00, 2.00 | 54.61, 19.00, 61.78, 1.97 | 30.56, 28.33, 33.89, 3.33 | 30.34, 31.67, 34.32, 3.28 | -0.22, 3.33, 0.43, -0.05 | 2.1 | The panelled box between the pantographs' louvres; on the photographs it stands 0.2 m lower than drawn, its top at 4.1 m. |
