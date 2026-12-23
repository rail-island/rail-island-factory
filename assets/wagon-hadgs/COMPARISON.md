# Hadgs native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/freightWagons.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`.
**See also** - [source notes](SOURCES.md), [Freight wagons (container, flat, sliding-wall, hopper)](../../docs/models/freight-wagons.md).

Model geometry revision (SHA-256 of comparison GLB): `8bf0d3d77b8244c3c13347ae5d1f8b477e40477fb8b77943fadeb447639cf283`.

Regenerate with `pnpm exec tsx generator/csdCoachReport.ts n_hadgs`. The baseline is the first authored geometry (`native/n_hadgs/baseline.json`); baseline and final use the same annotations.

Canvases: sides 16.8 x 4.3 m (168 x 43 px), ends 3 x 4.3 m (30 x 43 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * source x = 10 * (Factory X + 8.4); both sides keep increasing source x, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (4.3 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_both, right | 8 | 0.306 | 4.034 |
| z_both, left | 8 | 0.306 | 4.034 |
| All | 16 | 0.306 | 4.034 |

One pixel is 0.595 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.326 pp vertically. The model was authored from these same measured boxes, so the residuals measure the transfer onto the XML clip shapes (0.1 m posts the BMPs paint wider, loads bounded by their XML hulls) and the deliberate mechanical choices (1.75 m buffer spacing, 920 mm wheels, the ISO 40 ft container, the 3.1 m width), not photographic accuracy.

Annotated views (generated locally, not committed):

- z_both, right: [native](../../export/review/n_hadgs/z_both-right-native.svg), [model](../../export/review/n_hadgs/z_both-right-model.svg)
- z_both, left: [native](../../export/review/n_hadgs/z_both-left-native.svg), [model](../../export/review/n_hadgs/z_both-left-model.svg)
- [Three-quarter view](../../export/review/n_hadgs/three-quarter.png), [thumbnail](../../export/thumbs/proc-vehicle-hadgs-hopper-wagon.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| R01 | z_both, right | body | 3, 1, 165, 34 | `body/shell`, `body/roof` | 1.786, 2.326, 96.429, 76.744 | 4.792, 7.326, 90.417, 69.884 | 3.006, 5.000, -6.012, -6.860 | 0.581 | 5.220 | XML 16.2 m long, 4.3 m high; the photographs give 15.19 m and 3.99 m (camera fits, hadgsWagon.ts). |
| R02 | z_both, right | roof band | 5, 1, 164, 4 | `body/roof` | 2.976, 2.326, 94.643, 6.977 | 4.792, 7.326, 90.417, 11.163 | 1.815, 5.000, -4.226, 4.186 | 1.163 | 3.807 | As the body: the photographed roof is 15.19 m long, its ridge 3.99 m up, its eaves at 3.5 m. |
| R03 | z_both, right | post at 1.6 m | 16, 6, 17, 33 | `body/right-side/posts/post-2` | 9.524, 13.953, 0.595, 62.791 | 11.220, 20.233, 1.012, 57.186 | 1.696, 6.279, 0.417, -5.605 | 0.000 | 3.499 | Painted at 1.6 m; photographed at 1.97 m, 3.43 m high. |
| R04 | z_both, right | post at 7.2 m | 72, 7, 73, 32 | `body/right-side/posts/post-5` | 42.857, 16.279, 0.595, 58.140 | 39.226, 22.791, 1.071, 55.233 | -3.631, 6.512, 0.476, -2.907 | 0.000 | 3.381 | Painted at 7.2 m; the nearest photographed post is the hatch post at 6.68 m. |
| R05 | z_both, right | post at 9.7 m | 97, 7, 98, 32 | `body/right-side/posts/post-8` | 57.738, 16.279, 0.595, 58.140 | 59.702, 22.791, 1.071, 55.233 | 1.964, 6.512, 0.476, -2.907 | 0.000 | 2.965 | Painted at 9.7 m; the nearest photographed post is the hatch post at 10.12 m. |
| R06 | z_both, right | post at 15.1 m | 151, 6, 152, 33 | `body/right-side/posts/post-11` | 89.881, 13.953, 0.595, 62.791 | 87.768, 20.233, 1.012, 57.186 | -2.113, 6.279, 0.417, -5.605 | 0.000 | 3.603 | Painted at 15.1 m; photographed at 14.83 m, 3.43 m high. |
| R07 | z_both, right | door 1 stiffener at 3.1 m | 31, 7, 32, 33 | `body/right-side/door-1/frame/outer-upright` | 18.452, 16.279, 0.595, 60.465 | 18.012, 23.256, 0.381, 47.907 | -0.440, 6.977, -0.214, -12.558 | 0.641 | 5.047 | Painted down to 1.0 m; the photographed door ends at 1.24 m over its discharge flaps, its edge at 3.03 m. |
| R08 | z_both, right | door 2 stiffener at 10.9 m | 109, 7, 110, 32 | `body/right-side/door-2/frame/inner-upright` | 64.881, 16.279, 0.595, 58.140 | 66.464, 23.256, 0.381, 47.907 | 1.583, 6.977, -0.214, -10.233 | 0.060 | 4.752 | Painted down to 1.1 m; the photographed door ends at 1.24 m over its discharge flaps, its edge at 11.17 m. |
| L01 | z_both, left | body | 3, 1, 165, 34 | `body/shell`, `body/roof` | 1.786, 2.326, 96.429, 76.744 | 4.792, 7.326, 90.417, 69.884 | 3.006, 5.000, -6.012, -6.860 | 0.581 | 5.220 | XML 16.2 m long, 4.3 m high; the photographs give 15.19 m and 3.99 m (camera fits, hadgsWagon.ts). |
| L02 | z_both, left | roof band | 5, 1, 164, 4 | `body/roof` | 2.976, 2.326, 94.643, 6.977 | 4.792, 7.326, 90.417, 11.163 | 1.815, 5.000, -4.226, 4.186 | 1.163 | 3.807 | As the body: the photographed roof is 15.19 m long, its ridge 3.99 m up, its eaves at 3.5 m. |
| L03 | z_both, left | post at 1.6 m | 16, 6, 17, 33 | `body/left-side/posts/post-2` | 9.524, 13.953, 0.595, 62.791 | 11.220, 20.233, 1.012, 57.186 | 1.696, 6.279, 0.417, -5.605 | 0.000 | 3.499 | Painted at 1.6 m; photographed at 1.97 m, 3.43 m high. |
| L04 | z_both, left | post at 7.2 m | 72, 7, 73, 32 | `body/left-side/posts/post-5` | 42.857, 16.279, 0.595, 58.140 | 39.226, 22.791, 1.071, 55.233 | -3.631, 6.512, 0.476, -2.907 | 0.000 | 3.381 | Painted at 7.2 m; the nearest photographed post is the hatch post at 6.68 m. |
| L05 | z_both, left | post at 9.7 m | 97, 7, 98, 32 | `body/left-side/posts/post-8` | 57.738, 16.279, 0.595, 58.140 | 59.702, 22.791, 1.071, 55.233 | 1.964, 6.512, 0.476, -2.907 | 0.000 | 2.965 | Painted at 9.7 m; the nearest photographed post is the hatch post at 10.12 m. |
| L06 | z_both, left | post at 15.1 m | 151, 6, 152, 33 | `body/left-side/posts/post-11` | 89.881, 13.953, 0.595, 62.791 | 87.768, 20.233, 1.012, 57.186 | -2.113, 6.279, 0.417, -5.605 | 0.000 | 3.603 | Painted at 15.1 m; photographed at 14.83 m, 3.43 m high. |
| L07 | z_both, left | door 1 stiffener at 3.1 m | 31, 7, 32, 33 | `body/left-side/door-1/frame/outer-upright` | 18.452, 16.279, 0.595, 60.465 | 18.012, 23.256, 0.381, 47.907 | -0.440, 6.977, -0.214, -12.558 | 0.641 | 5.047 | Painted down to 1.0 m; the photographed door ends at 1.24 m over its discharge flaps, its edge at 3.03 m. |
| L08 | z_both, left | door 2 stiffener at 10.9 m | 109, 7, 110, 32 | `body/left-side/door-2/frame/inner-upright` | 64.881, 16.279, 0.595, 58.140 | 66.464, 23.256, 0.381, 47.907 | 1.583, 6.977, -0.214, -10.233 | 0.060 | 4.752 | Painted down to 1.1 m; the photographed door ends at 1.24 m over its discharge flaps, its edge at 11.17 m. |
