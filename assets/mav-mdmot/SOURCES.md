# MAV MDmot source references

**Covers** - provenance, coordinate conversion, the four cars, dimensions and reconstruction choices of `veh-mav-mdmot`.
**Code** - `generator/mavMdmot.ts`, `generator/mdmotCab.ts`, `generator/mdmotUnder.ts`, `generator/unitParts.ts`, `generator/csdCoachParts.ts`, `generator/unitComparison.ts`, `native/mav_mdmot/landmarks.json`.
**See also** - [comparison (motor car)](COMPARISON.md), [photos](PHOTOS.md), [foreign multiple units](../../docs/models/foreign-units.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/dmu/`, all four by Ferencz Barnabas; the folders have no `image.bmp`.

| folder | vlakosimdb | title (index.xml) | model `unit` |
|---|---|---|---|
| `native/mav_mdmot/` | mav_mdmot | "MAV MDmot", 590 kW, 100 km/h | motorCar (the default) |
| `native/mav_ax/` | mav_ax | "MAV_Ax" | trailerAx |
| `native/mav_bx/` | mav_bx | "MAV_Bx" | trailerBx |
| `native/mav_btx/` | mav_btx | "MAV Btx" | drivingTrailer |

Each holds `vehicle.xml` (the unchanged Windows-1250 metadata), `index.xml` (the unchanged simplemodel) and the original BMPs, 0.1 m a pixel: `z_both.bmp` (both sides; 150 x 40 for the motor car, 220 x 40 for the others), `x_both.bmp` (the motor car's cab fronts, the trailers' gangway ends), the Btx's `x_dec.bmp` (its cab) and `x_inc.bmp` (its gangway end), and `y_dec.bmp` (the roofs). The vlakosimdb folder `mav_mdmot` also holds BMPs of the same names outside `model/`; they differ from the model's and are not used.

## Dimensions

- Motor car: 15.52 m over buffers, 2.85 m wide, 4.32 m high (with roof equipment), 8.05 m bogie pivots, 2.4 m wheelbase, 920 mm wheels (de.wikipedia "MAV-Baureihe MDmot").
- Trailers: the published set lengths (82.38 m for MDmot, Bx, Ax and Btx; 127.18 m for MDmot, three Bx, Ax and Btx) give 22.40 m for the Bx and, with vlakosimdb's equal Ax, 22.06 m for the Btx, matching vlakosimdb's `xsize` (22.4, 22.4, 22.06).
- Trailers' bogies: the BMP's bogie drawings, 15.5 m apart, 2.5 m wheelbase (no published figure was found).
- Heights: scaled by 1.07 from the XML (see below); widths the published 2.85 m.

## Coordinates and reconstruction

- The model is measured from the photographs ([PHOTOS.md](PHOTOS.md)), in metres behind the front buffer faces (`d`); model `X = length / 2 - d`. Each photograph's camera was solved from the known lengths (buffers over the ends and 1.75 m apart, bogie pivots, wheel diameter) and the model rendered through the same camera.
- vlakosimdb's drawing of the motor car is kept as a check only: `b = x + 15.26` from the BMP's left edge, which is the radiator hump's end and so the model's -X end. In the trains photographed at Nagykereki the hump stands at the coaches' end, so the leading cab is the other one.
- Heights: every source height times 1.07, scaled from the buffers' 1.75 m spacing on `photo-mdmot-3038-front-mateszalka-1996.jpg`; the photographs give the gutter 3.1 m, the motor car's crown 4.0 m, the windscreens 2.27 to 3.08 m, the lamp panel 1.28 to 1.91 m.
- The MDa 3017 photographs show the class in its original crimson and cream: they give shape only (roof, hump, louvres, doors, underframe), never paint.

## Deliberate choices

- Paint and numbers are those of the red livery on MDmot 3038 and Btx 039. The Btx's full number 50 55 27-05 039-5 is derived from Btx 009's (50 55 27-05 009-8) with its check digit. The Ax and Bx carry only "MAV" and their class numeral: no number of theirs was photographed legibly.
- The motor car's double doors lead to the baggage rooms and stay shut; both windows of a leaf pair are drawn.
- Guessed, for want of a clear photograph: the trailers' underframe boxes and roof ventilators, parts of the bogies' brake rigging.
- Buffers, screw couplings and buffer beams at both ends of every car; gangway tubes at the trailers' and the Btx's inner ends.

## Measurement record

`native/mav_mdmot/landmarks.json` holds 16 native pixel-edge boxes (12 side, 4 cab front) with their model scopes, tolerances and uncertainty; `baseline.json` is the geometry's measurement when the annotations were fixed. [COMPARISON.md](COMPARISON.md) lists the normalized errors at the model revision; with the height and width scales undone the residual is the transfer itself.
