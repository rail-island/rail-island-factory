# MUV 69 source references

**Covers** - provenance of the MUV 69 track motor car's photographs and native files, what was measured on them and the reconstruction choices.
**Code** - `generator/muv69.ts`, `generator/muv69Crane.ts`, `generator/smallDieselComparison.ts`, `native/landmarks.json`, `test/face-muv-69.test.ts`
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/small-diesels.md)

## The modelled car

MUV 69.960 (built 1984, "ROK V. 1984" on its frame) as photographed at
Straskov in 2009, `photo-muv-69-960.jpg`: front, left side, paint, lettering,
crane. The photographs show five different builds; the others only supply
measurements:

- `photo-muv-v-kostelci-bocne.jpg` (MUV 69 023, 1971) is the side-on view: all
  lengths and heights. It shares the 960's cab, windows, doors and frame, not
  its paint, crane or boxes under the frame.
- `photo-muv-69-1-se-snehovou-frezou.jpg` (MUV 69.1 ev. c. 961) confirms the
  cab and "ROZVOR 4200".
- `photo-muv-69-2-hostivar.jpg` and `photo-muv-69-bratislava.jpg` are later or
  rebuilt cars with another cab; nothing is taken from them.

## Measurements

- cs.wikipedia (MUV 69): 6.76 m over the couplers, 7.4 to 9 t, 81 kW.
- The wheelbase is painted on the cars: 4.20 m. It scales the side view: 172
  px/m over the wheels, 176 px/m over the frame. Frame 6.34 m long, 0.57 to
  0.82 m over the rail; cab x 0.72 to 2.99, waist 1.70, roof 2.44; wheels
  0.72 m; axles at x 1.87 and -2.33.
- The camera of the 960's photograph was solved from 19 points of the frame,
  cab and wheels: all but the rear wheel within 7 px. It gives the frame's
  width (2.45 m), the cab's (2.25 m), the radiator box, the posts, the lamps
  and the crane, and repeats the 023's windows and doors within 0.05 m.

The game figures (8.5 t, 81 kW, 40 km/h) are the real car's, not the native
file's 5 t, 5 kW and 15 km/h.

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/muv/muv_69/`,
"MUV 69" by PaV, unchanged: `native/vehicle.xml` (5 t, 5 kW, 15 km/h),
`native/index.xml`, `x_dec.bmp`, `x_inc.bmp` (30 x 50), `y_dec.bmp`,
`z_dec.bmp` and `z_inc.bmp` (62 x 50). No `image.bmp` exists. Its heights (deck
0.8 m, roof 2.4 m) agree with the photographs; its 3.0 m width, 3.73 m
wheelbase and olive frame line do not, and the photographs win.

## Guessed or not drawn

- Not photographed on the 960: its right side (drawn as the left; under the
  frame a plain locker), the rear wall of the cab, the tail beam (the front's,
  with the 023's short hanging posts) and the engine under the cab.
- The crane's hinge comes 0.2 m behind the couplers in the photograph; it is
  drawn 0.3 m further forward so nothing reaches past them.
- The jib's lower end is hidden behind the cab: its length and hook are assumed.
