# Habis Transwaggon 1 native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/freightWagons.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`.
**See also** - [source notes](SOURCES.md), [Freight wagons (container, flat, sliding-wall, hopper)](../../docs/models/freight-wagons.md).

Model geometry revision (SHA-256 of comparison GLB): `e06d1f3c83d03917d1eaf7e7e3f62e0128fc8287578168674996e389adf09f06`.

Regenerate with `pnpm exec tsx generator/csdCoachReport.ts n_habis_tw1`. The baseline is the first authored geometry (`native/n_habis_tw1/baseline.json`); baseline and final use the same annotations. Built with `livery=tw1` of `proc-vehicle-habis-sliding-wall-wagon`.

Canvases: sides 24 x 5 m (240 x 50 px), ends 3 x 5 m (30 x 50 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * source x = 10 * (Factory X + 11.6); both sides keep increasing source x, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (5 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_dec, right | 6 | 0.042 | 2.439 |
| z_inc, left | 6 | 0.042 | 2.720 |
| All | 12 | 0.042 | 2.579 |

One pixel is 0.417 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.000 pp vertically. The model was authored from these same measured boxes, so the residuals measure the transfer onto the XML clip shapes (0.1 m posts the BMPs paint wider, loads bounded by their XML hulls) and the deliberate mechanical choices (1.75 m buffer spacing, 920 mm wheels, the ISO 40 ft container, the 3.1 m width), not photographic accuracy.

Annotated views (generated locally, not committed):

- z_dec, right: [native](../../export/review/n_habis_tw1/z_dec-right-native.svg), [model](../../export/review/n_habis_tw1/z_dec-right-model.svg)
- z_inc, left: [native](../../export/review/n_habis_tw1/z_inc-left-native.svg), [model](../../export/review/n_habis_tw1/z_inc-left-model.svg)
- [Three-quarter view](../../export/review/n_habis_tw1/three-quarter.png), [thumbnail](../../export/thumbs/proc-vehicle-habis-sliding-wall-wagon.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| R01 | z_dec, right | roof and top rail band | 5, 9, 227, 18 | `body/roof` | 2.083, 18.000, 92.500, 18.000 | 2.250, 19.100, 92.167, 16.500 | 0.167, 1.100, -0.333, -1.500 | 0.000 | 0.775 | The light band rows 9..17: roof slope and top rail (XML base2 3.2..4.1 m). |
| R02 | z_dec, right | sliding walls with posts and rails | 5, 18, 227, 39 | `body/wall-1`, `body/wall-2`, `body/wall-3` | 2.083, 36.000, 92.500, 42.000 | 2.250, 35.349, 92.167, 41.851 | 0.167, -0.651, -0.333, -0.149 | 0.000 | 0.325 | Wall panels rows 18..36 and the bottom rail rows 37..38. Both photographs show three sliding walls a side where the native draws two; the outline is the same. |
| R03 | z_dec, right | TRANSWAGGON plate | 87, 23, 146, 30 | `body/right-side/name-plate` | 36.250, 46.000, 24.583, 14.000 | 34.104, 48.000, 28.458, 13.000 | -2.146, 2.000, 3.875, -1.000 | 0.000 | 2.255 | The photograph habis-kecskemet.jpg has the plate over the whole middle wall, 6.83 m long (native 5.9 m); widened for its ends. |
| R04 | z_dec, right | label board | 7, 19, 19, 37 | `body/right-side/label-board` | 2.917, 38.000, 5.000, 36.000 | 3.083, 39.000, 3.625, 29.600 | 0.167, 1.000, -1.375, -6.400 | 0.150 | 2.235 | The photographed board is 0.87 m wide and ends 1.57 m up; the native one is wider, longer and not the same on both sides. Widened for that. |
| R05 | z_dec, right | data panel (the photographed number board) | 18, 34, 34, 38 | `body/right-side/number-board` | 7.500, 68.000, 6.667, 8.000 | 6.625, 51.600, 3.042, 20.600 | -0.875, -16.400, -3.625, 12.600 | 0.100 | 8.375 | The native black panel is in no photograph; at its place stands the white number board, 0.73 m wide and 1.39..2.42 m up. Widened for that. |
| R06 | z_dec, right | underframe and fishbelly | 5, 39, 227, 47 | `underframe` | 2.083, 78.000, 92.500, 16.000 | 2.271, 77.100, 92.125, 14.800 | 0.187, -0.900, -0.375, -1.200 | 0.000 | 0.666 | Rows 39..46, columns 5..226 (0.5..22.7 m); the end frames' feet at 0.3..0.5 and 22.7..22.9 m share the colour. |
| L01 | z_inc, left | roof and top rail band | 5, 9, 227, 18 | `body/roof` | 2.083, 18.000, 92.500, 18.000 | 2.250, 19.100, 92.167, 16.500 | 0.167, 1.100, -0.333, -1.500 | 0.000 | 0.775 | The light band rows 9..17: roof slope and top rail (XML base2 3.2..4.1 m). |
| L02 | z_inc, left | sliding walls with posts and rails | 5, 18, 227, 39 | `body/wall-1`, `body/wall-2`, `body/wall-3` | 2.083, 36.000, 92.500, 42.000 | 2.250, 35.349, 92.167, 41.851 | 0.167, -0.651, -0.333, -0.149 | 0.000 | 0.325 | Wall panels rows 18..36 and the bottom rail rows 37..38. Both photographs show three sliding walls a side where the native draws two; the outline is the same. |
| L03 | z_inc, left | TRANSWAGGON plate | 86, 23, 145, 30 | `body/left-side/name-plate` | 35.833, 46.000, 24.583, 14.000 | 34.104, 48.000, 28.458, 13.000 | -1.729, 2.000, 3.875, -1.000 | 0.000 | 2.151 | The photograph habis-kecskemet.jpg has the plate over the whole middle wall, 6.83 m long (native 5.9 m); widened for its ends. |
| L04 | z_inc, left | label board | 210, 19, 225, 37 | `body/left-side/label-board` | 87.500, 38.000, 6.250, 36.000 | 89.958, 39.000, 3.625, 29.600 | 2.458, 1.000, -2.625, -6.400 | 0.150 | 3.121 | The photographed board is 0.87 m wide and ends 1.57 m up; the native one is wider, longer and not the same on both sides. Widened for that. |
| L05 | z_inc, left | data panel (the photographed number board) | 198, 34, 214, 38 | `body/left-side/number-board` | 82.500, 68.000, 6.667, 8.000 | 87.000, 51.600, 3.042, 20.600 | 4.500, -16.400, -3.625, 12.600 | 0.100 | 9.281 | The native black panel is in no photograph; at its place stands the white number board, 0.73 m wide and 1.39..2.42 m up. Widened for that. |
| L06 | z_inc, left | underframe and fishbelly | 5, 39, 227, 47 | `underframe` | 2.083, 78.000, 92.500, 16.000 | 2.271, 77.100, 92.125, 14.800 | 0.187, -0.900, -0.375, -1.200 | 0.000 | 0.666 | Rows 39..46, columns 5..226 (0.5..22.7 m); the end frames' feet at 0.3..0.5 and 22.7..22.9 m share the colour. |
