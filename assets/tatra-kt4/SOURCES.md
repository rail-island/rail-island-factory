# Tatra KT4 source references

**Covers** - provenance, coordinate mapping, dimensions, articulation and reconstruction choices of `veh-tatra-kt4`.
**Code** - `generator/tatraKt4.ts` (`tatraKt4`, `KT4_MAP`), `generator/tramEnds.ts`, `generator/tramKit.ts` (`articulate`), `native/tram_ckd_kt4/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams](../../docs/models/trams.md), [vehicle rig](../../docs/models/vehicle-rig.md).

## Original evidence

`native/tram_ckd_kt4/` comes unchanged from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/tram/tram_ckd_kt4` ("Tram CKD Kt4", author Jan Prochazka): `vehicle.xml`, the simplemodel `index.xml` and the native BMPs (no `image.bmp` in the source). No `_4x` texture was used.

## Coordinates and mapping

`z_inc` / `z_dec` map 220 x 40 px to x 0..22 m, y 0..4 m; `x_inc` / `x_dec` 30 x 40 px to z -1.5..1.5 m, y 0..4 m.

X = (11.1 - x) * 18.11 / 21.2, Y = y * 3.1 / 3.25, Z = -z

The drawing is 21.2 m long over its bodies (0.5..21.7 m), 18 % longer than the published KT4 (cs.wikipedia "Tatra KT4": 18,110 mm without couplers, 2,200 mm wide, 3,100 mm high). The width needs no scaling. Wheels 700 mm, bogie wheelbase 1.9 m, standard gauge.

## Articulation

Two sections, `section0` 0.5..10.6 m and `section1` 11.5..21.7 m (the XML's bodies), each on one bogie under its middle (5.75 and 16.2 m, the BMP's wheels; 8.9 m apart in the model), joined by one bellows over the 0.9 m gap; the hinge in the middle of the gap at 0.86 m. No steering; 40 degrees bend.

## Reconstruction

The drawing gives the scale, the two sections, the bogies, the doors and the saloon windows; the photographs give the rest (docs/models/recognisable-trams.md, "tatra-kt4").

- Ends: an upright dash and one screen raked 0.25 m between 1.68 and 2.90 m, quarter panes, the driver's window, the roof's lip; from Goerlitz 6, the head-on Weimar photograph and Gera 320. Measured on the head-on photograph, scaled to the 2.2 m width.
- Paint: Goerlitz car 6 in July 1992, ivory with a red belt 0.763..1.36 m (the drawing's 0.8..1.5 m in source metres agrees to a pixel). The advertising panel is left out.
- Doors: four four-leaf doors (columns 20, 80, 124, 184), two lights a leaf, a grey ventilation panel over each; the left side has windows only.
- Roof: the single-arm pantograph of car 6 over the front bogie, raised to the 5.5 m display wire; the resistor box over the rear bogie (16.3..17.7 m) and vents.
- Rear: the shape and lamp clusters of Tallinn 170 and the paint of Goerlitz 302/318; car 6's own rear is on no photograph, so its number there is inferred.


## Fleet number

6, with the SWG (Stadtwerke Goerlitz) emblem and "3 TIERPARK", as photographed in July 1992.


## Measurement record

`native/tram_ckd_kt4/landmarks.json` holds 17 native boxes (z_inc, x_inc); `baseline.json` the first authored geometry's. See [COMPARISON.md](COMPARISON.md).

## Direction indicators

The vlakosimdb drawing shows no indicators; their places come from the photographs already listed in [PHOTOS.md](PHOTOS.md) (nothing new was downloaded):

| file | URL | author | licence | use |
|---|---|---|---|---|
| `photo-kt4d-169-door-side.jpg` | https://commons.wikimedia.org/wiki/File:TLT_Tatra_KT4D_169_02-12-2022.jpg | Robbie Klinkenberg | CC BY 4.0 | front: an upright lamp outboard of each headlight, on the rounded corner |
| `photo-kt4d-174-side.jpg` | https://commons.wikimedia.org/wiki/File:TLT_Tatra_KT4D_174_02-12-2022.jpg | Robbie Klinkenberg | CC BY 4.0 | the same from the other quarter |
| `photo-kt4d-170-front-three-quarter.jpg` | https://commons.wikimedia.org/wiki/File:TLT_Tatra_KT4D_170_02-12-2022.jpg | Robbie Klinkenberg | CC BY 4.0 | despite its name the rear end: a three-chamber lamp cluster at each corner at the top of the red band, the middle chamber red; the model takes the outer chamber as the amber indicator (the photograph does not show which is amber) |

No side repeaters show on the KT4D. The model draws the amber lenses only (`indicators` scopes); see [trams.md](../../docs/models/trams.md).

## Photographs

| file | title | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-gorlitz-tatra-no-6-july-1992.jpg` | Görlitz Tatra no. 6 July 1992.jpg | https://commons.wikimedia.org/wiki/File:G%C3%B6rlitz_Tatra_no._6_July_1992.jpg | O | CC BY-SA 2.0 | Goerlitz 6: the modelled car: front, door side, livery, pantograph |
| `photo-straenbahn-gera-ddr-tatra-tram-320-and-trabant-aug-1989.jpg` | Straßenbahn Gera DDR Tatra Tram 320 and Trabant. Aug 1989.jpg | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Gera_DDR_Tatra_Tram_320_and_Trabant._Aug_1989.jpg | Felix O | CC BY-SA 2.0 | Gera 320: the left side's windows, louvres, screen and quarter panes |
| `photo-20220604-tatra-kt4-weimar.jpg` | 20220604 Tatra KT4 Weimar.jpg | https://commons.wikimedia.org/wiki/File:20220604_Tatra_KT4_Weimar.jpg | G7 (Diskussion) | CC BY-SA 4.0 | Erfurt car head-on: the screen, visor, lamps, bumper, wipers, plates |
| `photo-302-318demiani.jpg` | 302+318Demiani.JPG | https://commons.wikimedia.org/wiki/File:302%2B318Demiani.JPG | Xenofoncz | CC BY-SA 3.0 | Goerlitz 302 and 318: front and rear in the ivory and red livery |
