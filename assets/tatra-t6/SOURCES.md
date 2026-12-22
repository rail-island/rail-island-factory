# Tatra T6A5 source references

**Covers** - provenance, coordinate mapping, dimensions and reconstruction choices of `veh-tatra-t6`.
**Code** - `generator/trams.ts` (`tatraT6`, `T6_MAP`), `generator/tramKit.ts`, `native/tram_ckd_t6/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams](../../docs/models/trams.md).

## Original evidence

`native/tram_ckd_t6/` comes unchanged from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/tram/tram_ckd_t6` ("Tram CKD T6 Solo", author Vojtech Vohlidka; the original spelling is kept in the Windows-1250 `vehicle.xml`): the simplemodel `index.xml`, the native BMPs and `image.bmp`. No `_4x` texture was used.

`db/train/tram/rtram_t6` ("Tram T6", the same author) is archived in the game (`rail-island-webapp/db/archived.json`, `train-tram-rtram-t6`) and was deliberately not transferred.

## Coordinates and mapping

`z_inc` / `z_dec` map 160 x 60 px to x 0..16 m, y 0..6 m; `x_inc` / `x_dec` 30 x 60 px to z -1.5..1.5 m, y 0..6 m. `x_inc` (headlights) is the x = 0 end, the model's front; `z_inc` (the doors) the Factory right.

X = (8.0 - x) * 14.7 / 15.2, Y = y * 3.165 / 3.5, Z = -z * 2.5 / 2.4

The drawing's body is 15.2 m long (0.4..15.6 m) and 3.5 m high; the published T6A5 (Wikipedia en/cs, "Tatra T6A5") is 14,700 mm long, 2,500 mm wide and 3,165 mm high. 700 mm wheels, a 1.9 m bogie wheelbase and standard gauge are real sizes.

## Reconstruction

- Body: flat sides to 3.32 m with a shallow camber to 3.5 m, the plan narrowing from behind the end doors to a face 0.76 m in half width, skirts down to 0.4 m between the bogies; the ends below.
- Paint (Prague, from the photographs, source metres): white skirt, a red belt 0.70..1.52 m, a white line to 1.69, a dark grey window band to 3.24 and a white cornice; the cabs a grey bumper 0.72..0.92 m and a grey strip under the windscreen.
- Right side: three two-leaf plug doors at columns 14, 72 and 130, four windows; left side: seven windows with a top transom at row 32.
- Roof: a single-arm pantograph, hinge at x 4.9 m, the knee toward the rear and the head over 4.4 m (as drawn on z_inc), raised to the 5.5 m display wire; the ribbed equipment cover 8.9..12.4 m from the XML, a small light box behind it and the dark flared vent over the cab from the photographs.

## Fleet number

`8745`, painted on the sides: Prague's T6A5 8745, photographed (`photo-tatra-t6a5-8745-dp-praha-28134245817.jpg`).

## Measurement record

`native/tram_ckd_t6/landmarks.json` holds 18 native boxes (z_inc, z_dec, x_inc); `baseline.json` the first authored geometry's. See [COMPARISON.md](COMPARISON.md).

## Direction indicators

The vlakosimdb drawing shows no indicators; their places come from photographs ([PHOTOS.md](PHOTOS.md)):

| file | URL | author | licence | use |
|---|---|---|---|---|
| `photo-t6a5-8601-front.jpg` | https://commons.wikimedia.org/wiki/File:Praha%2C_Tatra_T6A5_%C4%8D._8601.jpg | Oleksandr Dede | CC BY-SA 4.0 | front: an upright cluster at each corner of the end, the amber lamp on top, just above the headlights |
| `photo-t6a5-pair-three-quarter.jpg` | https://commons.wikimedia.org/wiki/File:Praha%2C_souprava_tramvaj%C3%AD_Tatra_T6A5.jpg | Petr Dadak from Ostrava-Poruba 8, Czech Republic | CC BY-SA 2.0 | the same cluster from the side, on the cab corner |
| `photo-t6a5-8626-rear.jpg` | https://commons.wikimedia.org/wiki/File:Tatra_T6A5%2C_-8625%2B8626%2C_DP_Praha_%2842284199544%29.jpg | Janusz Jakubowski from Warsaw, Poland | CC BY 2.0 | rear: the same clusters on the rear corners (downloaded for this) |

The model draws each cluster on the cab side behind the corner post, amber over clear at the front and amber over red at the rear, and a repeater in a window pier of each side (`indicators` scopes); see [trams.md](../../docs/models/trams.md).
## The ends

The ends of `generator/tatraAngularFace.ts` (`T6_END`), in metres over the rail, from 8601, 8652 and 8745 (front) and 8626 (rear), scaled on the published width and height: the windscreen 1.67..2.90, the crease under it 1.43, the white line 1.26..1.42 rising to 1.37..1.53 on the sides, the bumper 0.68..0.81, the red belt down to 0.63 on the sides; the face 1.58 m wide, its windscreen leaning back 0.30 m; lamps 1.14 m apart at 1.05.

## Photographs

Downloaded for the rebuilt ends, sides and roof:

| file | title | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-praha-liben-krizovatka-sokolovska-zenklova-tatra-t6a5-c-8652.jpg` | Praha, Libeň, křižovatka Sokolovská-Zenklova, Tatra T6A5 č. 8652+?.jpg | https://commons.wikimedia.org/wiki/File:Praha,_Libe%C5%88,_k%C5%99i%C5%BEovatka_Sokolovsk%C3%A1-Zenklova,_Tatra_T6A5_%C4%8D._8652%2B%3F.jpg | Harold | CC BY-SA 3.0 | door side and front: display, wiper, bumper, coupler, lamp cluster, side repeater |
| `photo-praha-kobylisy-tramvaj-t6a5.jpg` | Praha, Kobylisy, Tramvaj T6A5.JPG | https://commons.wikimedia.org/wiki/File:Praha,_Kobylisy,_Tramvaj_T6A5.JPG | named on the Commons page (the download returned only a reuse note) | CC BY-SA 3.0 | left side of 8607: six windows, their pitch, the louvres |
| `photo-tatra-t6a5-8745-dp-praha-28134245817.jpg` | Tatra T6A5, -8745, DP Praha (28134245817).jpg | https://commons.wikimedia.org/wiki/File:Tatra_T6A5,_-8745,_DP_Praha_(28134245817).jpg | Janusz Jakubowski from Warsaw, Poland | CC BY 2.0 | 8745, the car whose number the model carries: doors, belt, face |
