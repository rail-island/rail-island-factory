# CD 740 / 742 / 743 source references

**Covers** - provenance of the three native models the design's variants come from, the dimensions, the coordinate conversion and the reconstruction choices.
**Code** - `generator/cd742.ts`, `generator/cd742Body.ts`, `generator/cd742Under.ts`, `generator/smallDieselKit.ts`, `generator/smallDieselComparison.ts`, `native/landmarks.json`
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/small-diesels.md)

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/diesel/`,
unchanged:

- `viamont_742.507/` (in `native/viamont_742.507/`), "V 742.507" by Borek
  Hudak: `vehicle.xml`, `index.xml`, `x_both.bmp`, `y_dec.bmp`, `z_both.bmp`,
  `z_dec.bmp`, `z_inc.bmp` (140 x 50; z_dec and z_inc are the two sides, the
  lettering mirrored on z_inc) and `image.bmp`. The default variant.
- `viamont_740.627/` (in `native/viamont_740.627/`), "V 740.627", same author:
  the same body but for the short hood, which is 2.3 m wide and only 3.2 m
  high (XML box clips), and separate x_dec / x_inc ends (the cab's front
  windows show on x_inc).
- `cd_743_002/` (in `native/cd_743_002/`), "CD 743 002" by Vojtech Vohlidka:
  its own, slightly lower drawing of the same body (frame 1.1..1.6 m, hood to
  4.2 m, the cab at the other end of its canvas) in the blue, light blue and
  white paint with the red line and diagonal white stripes.

The drawings give the design its `variant` values (`viamont742`, the default,
`viamont740` and `cd743`) and their numbers. The shape and the paint come from
the photographs in [PHOTOS.md](PHOTOS.md).

## Where the photographs win

The model was first a transfer of these 0.1 m drawings. Photographs of every
class contradict them, so the drawing is no longer followed in:

- **the short hood**: `viamont_740.627` draws it 3.2 m high with cab windows
  over it. 740 550, 740 534 and 740 658 have it as high as the long hood,
  without any window. No photograph shows a lowered hood in Viamont paint;
- **the cab side**: three tall slanted windows and a door between them in the
  drawing; three wide panes side by side, and doors in the cab's front walls
  beside the hood, on the photographs;
- **the cab's place**: 2.4 m long in the drawing, 1.8 m on 743 007;
- **the paint heights**: up to 0.2 m lower on 740 550 than in the drawing;
- **the 743's paint**: white below and dark blue above in the drawing. 743 002-8
  itself is white above and light blue below at the cab end, the reverse at the
  long hood's end, the change made by leaning bars, on a green frame;
- **the frame**: a plain slab in the drawing; end boxes with steps cut in behind
  them and ribbed or cut-away sills on the photographs;
- **the hood's ends**: a grille in the middle of both ends in the drawing; on
  the photographs doors on the short one, a tall narrow louvre on the long one.

The raster comparison ([COMPARISON.md](COMPARISON.md)) keeps the six boxes the
photographs agree with (wheels, tank, top lamp, plough, the band across the hood
end), four of them with wider tolerances; the other twelve were dropped.

## Dimensions

From atlaslokomotiv.net (Lokomotiva 742, 743) and cs.wikipedia: 13.60 m over
the buffers, a 12.30 m main frame, 3.13 m wide over the handrails (drawn 3.09 m
for the loading gauge), 4.472 m high, 6.70 m between the pivots, 2.40 m bogie
wheelbase, 1.00 m wheels. The 740 (T 448.0) and 743 (T 466.3) share the length
and running gear. Everything else is measured on `photo-743-007-side.jpg` (a
camera 11.5 m off, fitted to the known length and pivots: 81.4 px/m at the hood,
85.7 px/m at the cab side) and `photo-740-550-viamont-livery.jpg` (a projective
fit along the hood).

## Running numbers

The vlakosimdb models' names, check digits by the 1988 scheme: 742 507-7,
740 627-5, 743 002-8. 743 002-8 is photographed in this paint. **No photograph
of 742 507 or 740 627 was found**, and none of any 742 in Viamont paint: the
742 wears the paint of Viamont's 740 534 and 740 550 on the 742's body
(742 516, 742 522), which is an assumption taken from the drawing.

## Deviations

- The 743's right side is drawn with the same leaning bars as its photographed
  left side.
- The hood doors in the middle of 740 534's right side stand open on the
  photograph; there the louvres are repeated from the left side.
- The small inscriptions are left out but for the running numbers.
