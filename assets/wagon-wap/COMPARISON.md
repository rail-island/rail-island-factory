# Wap - full#2 native reference comparison

**Covers** - native pixel annotations, baseline and final orthographic errors.
**Code** - `generator/freightWagons.ts`, `generator/hopperWagons.ts`, `generator/freightWagonParts.ts`, `generator/freightTransfers.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`.
**See also** - [source notes](SOURCES.md), [Freight wagons (container, flat, sliding-wall, hopper)](../../docs/models/freight-wagons.md).

Model geometry revision (SHA-256 of comparison GLB): `b22473d60ba766c4990d2796ed9f6a170415ffabdea23882ef2b14bc1402ff32`.

Regenerate with `pnpm exec tsx generator/csdCoachReport.ts n_wap-full_2`. The baseline is the first authored geometry (`native/n_wap-full_2/baseline.json`); baseline and final use the same annotations. Built with the `coal` load of `proc-vehicle-wap-hopper-wagon`.

Canvases: sides 14 x 5 m (140 x 50 px), ends 3 x 5 m (30 x 50 px), including empty space, 0.1 m a pixel. Origin top left; x right, y down. Side u = 10 * source x = 10 * (Factory X + 6.75); both sides keep increasing source x, so the left (-Z) elevation is mirrored relative to an outside observer, as its BMP is. Ends are seen from outside: rear u = 10 * (z + 1.5), front u = 10 * (1.5 - z). v = 10 * (5 - y).

Each vector is (left, top, width, height). Percentages are 100*x/W, 100*y/H, 100*w/W, 100*h/H of the native canvas. Signed delta = model minus source in percentage points. MAE = sum(abs(delta)) / (4 * number of boxes). Model boxes are the bounds of actual GLB vertices of the named scopes, occluded vertices included. Only the original BMPs define the measurements, never the 4x textures.

| View | Boxes | Baseline MAE (pp) | Final MAE (pp) |
|---|---:|---:|---:|
| z_both, right | 4 | 0.067 | 1.653 |
| z_both, left | 4 | 0.067 | 1.653 |
| All | 8 | 0.067 | 1.653 |

One pixel is 0.714 pp horizontally on the sides, 3.333 pp horizontally on the ends and 2.000 pp vertically. The model was authored from these same measured boxes, so the residuals measure the transfer onto the XML clip shapes (0.1 m posts the BMPs paint wider, loads bounded by their XML hulls) and the deliberate mechanical choices (1.75 m buffer spacing, 920 mm wheels, the ISO 40 ft container, the 3.1 m width), not photographic accuracy.

Annotated views (generated locally, not committed):

- z_both, right: [native](../../export/review/n_wap-full_2/z_both-right-native.svg), [model](../../export/review/n_wap-full_2/z_both-right-model.svg)
- z_both, left: [native](../../export/review/n_wap-full_2/z_both-left-native.svg), [model](../../export/review/n_wap-full_2/z_both-left-model.svg)
- [Three-quarter view](../../export/review/n_wap-full_2/three-quarter.png), [thumbnail](../../export/thumbs/proc-vehicle-wap-hopper-wagon.png)

| ID | View | Element | Native pixel edges | Mesh scope(s) | Source % (x,y,w,h) | Model % | Signed delta (pp) | Baseline abs. mean (pp) | Final abs. mean (pp) | Uncertainty |
|---|---|---|---|---|---|---|---|---:|---:|---|
| R01 | z_both, right | upper bulge | 9, 9, 133, 20 | `body/upper` | 6.429, 18.000, 88.571, 22.000 | 6.286, 21.400, 87.429, 23.600 | -0.143, 3.400, -1.143, 1.600 | 0.000 | 1.571 | XML 4.1 m high from 3.0 m, 12.4 m long; the photographs give 2.75..3.93 m and 12.24 m (camera fits, wapHopper.ts). |
| R02 | z_both, right | flap 1 | 15, 24, 67, 38 | `body/right-side-flaps/flap-1` | 10.714, 48.000, 37.143, 28.000 | 9.857, 48.200, 37.500, 27.500 | -0.857, 0.200, 0.357, -0.500 | 0.089 | 0.479 | Painted 5.2 m long, 1.2..2.6 m up; the photographed upright panel is 5.25 m, 1.21..2.59 m up, the post standing 0.1 m nearer the platform. |
| R03 | z_both, right | flap 2 | 75, 24, 127, 38 | `body/right-side-flaps/flap-2` | 53.571, 48.000, 37.143, 28.000 | 52.643, 48.200, 37.500, 27.500 | -0.929, 0.200, 0.357, -0.500 | 0.179 | 0.496 | Painted 5.2 m long, 1.2..2.6 m up; the photographed upright panel is 5.25 m, 1.21..2.59 m up, the post standing 0.1 m nearer the platform. |
| R04 | z_both, right | centre post | 68, 20, 74, 41 | `body/right-side-flaps/post` | 48.571, 40.000, 4.286, 42.000 | 47.143, 47.100, 5.714, 35.700 | -1.429, 7.100, 1.429, -6.300 | 0.000 | 4.064 | Painted 0.6 m wide, 0.9..3.0 m up; photographed 0.8 m between the flaps and 2.65 m high, up to the hinge rail. |
| L01 | z_both, left | upper bulge | 9, 9, 133, 20 | `body/upper` | 6.429, 18.000, 88.571, 22.000 | 6.286, 21.400, 87.429, 23.600 | -0.143, 3.400, -1.143, 1.600 | 0.000 | 1.571 | XML 4.1 m high from 3.0 m, 12.4 m long; the photographs give 2.75..3.93 m and 12.24 m (camera fits, wapHopper.ts). |
| L02 | z_both, left | flap 1 | 15, 24, 67, 38 | `body/left-side-flaps/flap-1` | 10.714, 48.000, 37.143, 28.000 | 9.857, 48.200, 37.500, 27.500 | -0.857, 0.200, 0.357, -0.500 | 0.089 | 0.479 | Painted 5.2 m long, 1.2..2.6 m up; the photographed upright panel is 5.25 m, 1.21..2.59 m up, the post standing 0.1 m nearer the platform. |
| L03 | z_both, left | flap 2 | 75, 24, 127, 38 | `body/left-side-flaps/flap-2` | 53.571, 48.000, 37.143, 28.000 | 52.643, 48.200, 37.500, 27.500 | -0.929, 0.200, 0.357, -0.500 | 0.179 | 0.496 | Painted 5.2 m long, 1.2..2.6 m up; the photographed upright panel is 5.25 m, 1.21..2.59 m up, the post standing 0.1 m nearer the platform. |
| L04 | z_both, left | centre post | 68, 20, 74, 41 | `body/left-side-flaps/post` | 48.571, 40.000, 4.286, 42.000 | 47.143, 47.100, 5.714, 35.700 | -1.429, 7.100, 1.429, -6.300 | 0.000 | 4.064 | Painted 0.6 m wide, 0.9..3.0 m up; photographed 0.8 m between the flaps and 2.65 m high, up to the hinge rail. |
