# Tatra KT8D5 source references

**Covers** - provenance, coordinate mapping, dimensions, articulation and reconstruction choices of `veh-tatra-kt8`.
**Code** - `generator/trams.ts` (`tatraKt8`, `KT8_MAP`), `generator/tramKit.ts` (`articulate`), `native/tram_ckd_kt8/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams](../../docs/models/trams.md), [vehicle rig](../../docs/models/vehicle-rig.md).

## Original evidence

From `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, unchanged:

| folder | vlakosimdb | title | author | model value |
|---|---|---|---|---|
| `native/tram_ckd_kt8/` | `db/tram/tram_ckd_kt8` | Tram CKD Kt8 | Jan Prochazka | `livery` redWhite (default) |
| `native/tram_ckd_kt8_2/` | `db/tram/tram_ckd_kt8#2` | Tram CKD Kt8 - Red | Vojtech Vohlidka | `livery` red |
| `native/tram_ckd_kt8m/` | `db/tram/tram_ckd_kt8m` | Tram CKD Kt8 Modern | Vojtech Vohlidka | `livery` modern |

All three share the body (their `alongx` / `alongy` and side layouts are identical); they differ in paint and, for the modern one, longer roof covers (3.1..10.3 m and 18..25.2 m; the photographed Prague cars carry the short ones, so the model does). The modern drawing is **not** the KT8D5R.N2 low-floor rebuild: its middle section keeps the high floor, the original doors and bogies, so it is a livery (grey window band), not a variant. `3.bmp` is a 5 x 5 px material swatch.

## Coordinates and mapping

`z_inc` / `z_dec` map 290 x 60 px to x 0..29 m, y 0..6 m (the two sides are drawn alike: doors on both, the tram is double-ended); `x_both` 30 x 40 px to z -1.5..1.5 m, y 0..4 m, both ends.

X = (14.15 - x) * 30.3 / 27.3, Y = y * 3.145 / 3.4, Z = -z * 2.48 / 2.4

The drawing's bodies run 0.5..27.8 m (27.3 m); the published KT8D5 (cs.wikipedia "Tatra KT8D5": length 30,300 mm without couplers, width 2,480 mm, height 3,145 mm) is 11 % longer. Wheels 700 mm, bogie wheelbase 1.9 m, standard gauge.

## Articulation

Three sections, `section0` 0.5..10.5 m, `section1` 11.2..17.1 m, `section2` 17.8..27.8 m (the XML's `alongz` bodies), joined by two bellows (`joint0`, `joint1`) over the 0.7 m gaps; each hinge in the middle of its gap at floor height (0.83 m). Four bogies at 4.45, 10.85, 17.35 and 23.85 m (the BMP's wheels): one under each outer section's cab end, the middle section carrying the two under the joints - the KT8D5's arrangement, the outer sections resting on the middle one at the joints. The rig has no steering (rail vehicles follow the track) and allows 40 degrees per joint.

## Reconstruction

- Paint, from the photographs: `redWhite` cream with a red belt 0.91..1.53 m over the rail (Ostrava 1512, 1992); `modern` white with the same belt, a white line and a grey window band (Prague 9009, 9003); `red` all red after its drawing, no photograph found.
- Doors: five per side (columns 16, 66, 133, 199, 254), the outer two three-leaf, the others four-leaf; eight windows with a top transom at row 34.
- Pantographs: the front section's diamond collector raised to the 5.5 m display wire; the rear section's second collector folded (the source draws it folded), so exactly one is raised.
- Roof: smooth equipment covers over the outer sections, a ribbed one over the middle section and a lit route-number box over each cab.

## Fleet number

`9009` on the ends and by the end doors (`modern`, `red`): Prague's KT8D5 9009 on `photo-kt8d5-9009-door-side.jpg`. `redWhite` wears `1512`, Ostrava's (`photo-ostrava-tatra-kt8d5-1992.jpg`).

## Measurement record

`native/tram_ckd_kt8/landmarks.json` holds 23 native boxes (z_inc, x_both); `baseline.json` the first authored geometry's (mapped with the 0.4..27.8 m length before the 0.5 m XML end was adopted). See [COMPARISON.md](COMPARISON.md).

## Direction indicators

The vlakosimdb drawing shows no indicators; their places come from the photographs already listed in [PHOTOS.md](PHOTOS.md) (nothing new was downloaded):

| file | URL | author | licence | use |
|---|---|---|---|---|
| `photo-kt8d5-9090-front-three-quarter.jpg` | https://commons.wikimedia.org/wiki/File:Praha%2C_Nov%C3%A9_M%C4%9Bsto%2C_Tatra_KT8D5_na_Karlov%C4%9B_n%C3%A1m..jpg | PatrikPaprika | CC BY-SA 3.0 | an amber-clear-red lamp column on each chamfered cab corner, the amber lamp on top at the white stripe; a side repeater in a window pier of the front section |
| `photo-kt8d5-9009-door-side.jpg` | https://commons.wikimedia.org/wiki/File:Praha%2C_Libe%C5%88%2C_k%C5%99i%C5%BEovatka_Sokolovsk%C3%A1-Zenklova%2C_Tatra_KT8D5_%C4%8D._9009.jpg | Harold | CC BY-SA 3.0 | the side repeater at the foot of the pier between the front section's two windows |
| `photo-kt8d5rn2p-9074-modern.jpg` | https://commons.wikimedia.org/wiki/File:Malostransk%C3%A1%2C_Tatra_KT8D5R.N2P_na_lince_22.jpg | Honza Groh ( Jagro ) | CC BY-SA 3.0 | the same corner columns and repeater on the rebuilt car |

The KT8D5 is double-ended: the rear cab and the rear section mirror the front. The model draws the whole column, amber, clear and red (`indicators` and `indicator` scopes); see [trams.md](../../docs/models/trams.md).
## The ends

The T6A5's face (`generator/tatraAngularFace.ts`, `KT8_END`) at both ends, checked on 9048, 9009, 9003 and 1512, in metres over the rail: the windscreen 1.66..2.87, the crease 1.42, the white line 1.25..1.41 rising to 1.53..1.69 on the sides (the belt of 1512 tops at 1.39 on the face), the bumper 0.68..0.81 in two halves, the belt's foot 0.91 on the saloon and 0.66 on the cab.

## Photographs

Downloaded for the rebuilt ends, sides and roof:

| file | title | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ostrava-tatra-kt8d5-1992.jpg` | Ostrava, Tatra KT8D5 (1992).jpg | https://commons.wikimedia.org/wiki/File:Ostrava,_Tatra_KT8D5_(1992).jpg | Felix O | CC BY-SA 2.0 | 1512 in the delivery livery: the default `redWhite` colours, destination and route boxes, pantograph |
| `photo-miskolc-tatra-kt8d5-02.jpg` | Miskolc, Tatra KT8D5, 02.jpg | https://commons.wikimedia.org/wiki/File:Miskolc,_Tatra_KT8D5,_02.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | 211 (Miskolc): the face and the middle section's ribbed roof cover |
| `photo-krejcarek-9003.jpg` | Krejcárek, 9003.jpg | https://commons.wikimedia.org/wiki/File:Krejc%C3%A1rek,_9003.jpg | Tomáš Máca | CC BY-SA 3.0 | 9003: belt heights, roof covers, both pantographs |
