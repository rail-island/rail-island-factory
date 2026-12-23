# N_Faccs native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/freightWagons.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`.
**See also** - [source notes](SOURCES.md), [Freight wagons (container, flat, sliding-wall, hopper)](../../docs/models/freight-wagons.md).

Model geometry revision (SHA-256 of comparison GLB): `74d7a4d9c22e5edf064457273db66dfbc5dc1f76e6fff7c3cd3360df0faf103f`.

Regenerate with `pnpm exec tsx generator/csdCoachReport.ts n_faccs`. The baseline is the first authored geometry (`native/n_faccs/baseline.json`); baseline and final use the same annotations. Built with `livery=cd`, the `iron-ore` load of `proc-vehicle-faccs-hopper-wagon`.

Canvases: sides 12.8 x 4.2 m (128 x 42 px), ends 3 x 4.2 m (30 x 42 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * source x = 10 * (Factory X + 6.4); both sides keep increasing source x, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (4.2 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_both, right | 4 | 0.098 | 4.984 |
| z_both, left | 4 | 0.098 | 4.984 |
| All | 8 | 0.098 | 4.984 |

One pixel is 0.781 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.381 pp vertically. The model was authored from these same measured boxes, so the residuals measure the transfer onto the XML clip shapes (0.1 m posts the BMPs paint wider, loads bounded by their XML hulls) and the deliberate mechanical choices (1.75 m buffer spacing, 920 mm wheels, the ISO 40 ft container, the 3.1 m width), not photographic accuracy.

Annotated views (generated locally, not committed):

- z_both, right: [native](../../export/review/n_faccs/z_both-right-native.svg), [model](../../export/review/n_faccs/z_both-right-model.svg)
- z_both, left: [native](../../export/review/n_faccs/z_both-left-native.svg), [model](../../export/review/n_faccs/z_both-left-model.svg)
- [Three-quarter view](../../export/review/n_faccs/three-quarter.png), [thumbnail](../../export/thumbs/proc-vehicle-faccs-hopper-wagon.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| R01 | z_both, right | hopper body | 20, 0, 108, 30 | `hopper/body`, `supports` | 15.625, 0.000, 68.750, 71.429 | 16.406, 5.476, 67.188, 66.190 | 0.781, 5.476, -1.562, -5.238 | 0.000 | 3.265 | XML `box` 2.0..10.8 m and 4.2 m high, painted down to the frame; the photographs give 8.54 m and 3.97 m (camera fits, faccsHopper.ts). Below the hopper stand its end plates and posts, so they are measured with it. |
| R02 | z_both, right | underframe | 1, 30, 126, 33 | `underframe/frame`, `front-end/buffer-beam`, `rear-end/buffer-beam` | 0.781, 71.429, 97.656, 7.143 | 5.664, 71.429, 88.672, 8.095 | 4.883, -0.000, -8.984, 0.952 | 0.391 | 3.705 | XML 0.1..12.6 m; the photographed wagon is 12.54 m over buffers (painted on it) and 11.35 m over the headstocks. |
| R03 | z_both, right | discharge chute 1 | 44, 33, 62, 41 | `underframe/chutes/chute-1` | 34.375, 78.571, 14.063, 19.048 | 35.000, 63.095, 13.594, 28.643 | 0.625, -15.476, -0.469, 9.595 | 0.000 | 6.541 | From the XML `unload` 4.4..6.2 m, 0.1..0.9 m; photographed 0.37 m over the rail, its floor rising to 1.55 m in the open bay behind the solebar, which the BMP hides. |
| R04 | z_both, right | discharge chute 2 | 66, 33, 84, 41 | `underframe/chutes/chute-2` | 51.563, 78.571, 14.063, 19.048 | 51.406, 63.095, 13.594, 28.643 | -0.156, -15.476, -0.469, 9.595 | 0.000 | 6.424 | From the XML `unload` 6.6..8.4 m, 0.1..0.9 m; photographed 0.37 m over the rail, its floor rising to 1.55 m in the open bay behind the solebar, which the BMP hides. |
| L01 | z_both, left | hopper body | 20, 0, 108, 30 | `hopper/body`, `supports` | 15.625, 0.000, 68.750, 71.429 | 16.406, 5.476, 67.188, 66.190 | 0.781, 5.476, -1.562, -5.238 | 0.000 | 3.265 | XML `box` 2.0..10.8 m and 4.2 m high, painted down to the frame; the photographs give 8.54 m and 3.97 m (camera fits, faccsHopper.ts). Below the hopper stand its end plates and posts, so they are measured with it. |
| L02 | z_both, left | underframe | 1, 30, 126, 33 | `underframe/frame`, `front-end/buffer-beam`, `rear-end/buffer-beam` | 0.781, 71.429, 97.656, 7.143 | 5.664, 71.429, 88.672, 8.095 | 4.883, -0.000, -8.984, 0.952 | 0.391 | 3.705 | XML 0.1..12.6 m; the photographed wagon is 12.54 m over buffers (painted on it) and 11.35 m over the headstocks. |
| L03 | z_both, left | discharge chute 1 | 44, 33, 62, 41 | `underframe/chutes/chute-1` | 34.375, 78.571, 14.063, 19.048 | 35.000, 63.095, 13.594, 28.643 | 0.625, -15.476, -0.469, 9.595 | 0.000 | 6.541 | From the XML `unload` 4.4..6.2 m, 0.1..0.9 m; photographed 0.37 m over the rail, its floor rising to 1.55 m in the open bay behind the solebar, which the BMP hides. |
| L04 | z_both, left | discharge chute 2 | 66, 33, 84, 41 | `underframe/chutes/chute-2` | 51.563, 78.571, 14.063, 19.048 | 51.406, 63.095, 13.594, 28.643 | -0.156, -15.476, -0.469, 9.595 | 0.000 | 6.424 | From the XML `unload` 6.6..8.4 m, 0.1..0.9 m; photographed 0.37 m over the rail, its floor rising to 1.55 m in the open bay behind the solebar, which the BMP hides. |
