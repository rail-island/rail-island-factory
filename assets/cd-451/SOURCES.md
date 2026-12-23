# CD 451 source references

**Covers** - provenance, coordinate conversion, the two cars, dimensions and reconstruction choices.
**Code** - `generator/emu451.ts`, `generator/cd451Face.ts`, `generator/cd451Body.ts`, `generator/cd451Under.ts`, `generator/emuClassicKit.ts`, `generator/emuParts.ts`, `generator/csdCoachParts.ts`, `generator/emuComparison.ts`, `native/cd_451/landmarks.json`.
**See also** - [comparison (451 motor car)](COMPARISON.md), [photos](PHOTOS.md), [older Czech electric units](../../docs/models/czech-emus-classic.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/emu/cd 451/`, one folder each under `native/`:

| folder | vlakosimdb | author (index.xml) | model `unit` |
|---|---|---|---|
| `native/cd_451/` | cd 451/cd_451 (CD 451, 59 t, 660 kW, 100 km/h) | Jan Prochazka | motorCar (the default) |
| `native/cd_051/` | cd 451/cd_051 (CD 051, 40 t) | Jan Prochazka | trailer |

Each holds `vehicle.xml` (the unchanged Windows-1250 metadata), `index.xml` (the unchanged simplemodel: `alongx`/`alongy`/`alongz` clips, colorizes and, for the 451, the baked polygons) and the original BMPs (0.1 m a pixel; the 051's 60-row `x_both.bmp` is stretched over 5 m). No 4x texture was used or shipped. Nothing reads a database checkout or a texture at run time; the model is procedural with solid-colour materials.

## Coordinates and reconstruction

The shapes come from the photographs below; vlakosimdb gives the frame (which end is which, the car lengths) and the measured comparison.

- Length: the published 95.29 m of the four-car set over the couplers (cs.wikipedia) against the XML's 98.8 m: `K_X = 95.29 / 98.8 = 0.9645` scales every length. The motor car is 24.11 m, the trailer 23.53 m over the coupling faces, the native split; the cars themselves are lettered 24.60 m and 23.05 m. Body metres run from the inner end wall, the cab stands at +X.
- Photographs: six views (451 088 head on and at three quarters, both sides of the cab, the saloon, the inner end) were solved together as cameras round one set of points, 0.8 to 2.5 px rms, scaled by the bogie centres lettered on the cars (18.20 m) and the 1.435 m gauge. The measured places stand in the headers of `cd451Face.ts` (u, metres behind the front bogie's centre) and `cd451Body.ts`; the trailer's from two side views.
- Against the XML: the roof is 3.88 m high on both cars (XML 3.8 and 3.9 m), the body's lower edge 0.57 m between the bogies and 0.71 m over them (0.4 or 0.2 m and 0.8 m), the chin 0.31 m; the doors are 1.30 m wide and 2.77 m high at the top (1.7 and 2.9 m); the windows stand up to 0.4 m from their native boxes; the trailer's bogies are 18.20 m apart as on the motor car (19.7 m); the motor car has a cab door on its right side and a window in its place on the left.
- Bogies: 2.5 m wheelbase and 1000 mm wheels under the motor car, 2.4 m and 920 mm under the trailer, drawn after the two bogie photographs.
- Guessed: the inner end wall (its door is the native box, 0.1 m lower), the boxes under the floor, the roof over the canopy.

## Running numbers

`NUMBERS_451`: the motor car carries 451 032-7, legible on `photo-451-032-front-ricany-2007.jpg` (a car in the modelled livery), on its nose and sides; the trailer the illustrative 051 032-1 of the same technical unit. Both check digits are valid (`tractionCheckDigit`).

## CD blue livery

The `cdBlue` livery (451 056-6 in CD's current blue, the Najbrt scheme) is read from a photograph, not from vlakosimdb:

| file | page | author | licence | use |
|---|---|---|---|---|
| `photo-451-056-cd-blue-masarykovo-2014.jpg` | https://commons.wikimedia.org/wiki/File:Masarykovo_n%C3%A1dra%C5%BE%C3%AD,_pan%C5%A5%C3%A1k_v_najbrtu.jpg | PatrikPaprika | CC BY-SA 4.0 | the paint boundaries, the doors, the front emblem and the running number 451 056-6 |

The motor car carries 451 056-6 (legible on the photo), the trailer the illustrative 051 056 of the same unit (`number451`). The trailer's paint is read from the trailers behind the motor car in the photo; its bands run level to its ends. See docs/models/czech-emus-classic.md.

## Photographs

| file | original | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-1-eelektricka-jednotka-451088-9-zepredu-bubenske-nadrazi.jpg` | 1.Eelektrická jednotka 451088-9 zepředu Bubenské nádraží.JPG | https://commons.wikimedia.org/wiki/File:1.Eelektrick%C3%A1_jednotka_451088-9_zep%C5%99edu_Bubensk%C3%A9_n%C3%A1dra%C5%BE%C3%AD.JPG | Elektracentrum | CC BY-SA 4.0 | head on: screens and corner windows, pods, lamp scoop, coupler and hoses, paint lines |
| `photo-451059-60-praha-hlavni-nadrazi.jpg` | 451059-60 Praha hlavní nádraží.jpg | https://commons.wikimedia.org/wiki/File:451059-60_Praha_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD.jpg | PetrS. | CC BY-SA 3.0 | right side of a whole set 451 059: both cars' doors and windows, the trailer's roof grille |
| `photo-bogie-cd-class-051.jpg` | Bogie CD Class 051.jpg | https://commons.wikimedia.org/wiki/File:Bogie_CD_Class_051.jpg | PetrS. | CC BY-SA 3.0 | trailer bogie standing free: U plate, coil springs, leaf pack, axle boxes |
| `photo-hlavni-nadrazi-jednotka-451-3.jpg` | Hlavní nádraží, jednotka 451 (3).jpg | https://commons.wikimedia.org/wiki/File:Hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_jednotka_451_(3).jpg | Dezidor | CC BY 3.0 | left side of the cab and machine room: louvres, cab window, shoulder line, wedge and grilles on the roof, lettered 24.60 m and 18.20 m |
| `photo-hlavni-nadrazi-jednotka-451-4.jpg` | Hlavní nádraží, jednotka 451 (4).jpg | https://commons.wikimedia.org/wiki/File:Hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_jednotka_451_(4).jpg | Dezidor | CC BY 3.0 | left side of the saloon: doors, windows, the step in the upper paint, canopy vents, place of the running number |
| `photo-kralupy-nad-vltavou-elektricka-jednotka-451-3.jpg` | Kralupy nad Vltavou, elektrická jednotka 451 (3).JPG | https://commons.wikimedia.org/wiki/File:Kralupy_nad_Vltavou,_elektrick%C3%A1_jednotka_451_(3).JPG | PatrikPaprika | CC BY-SA 3.0 | right side of the cab: cab door, handrails, steps, corner window |
| `photo-roztoky-u-prahy-jednotka-451-02.jpg` | Roztoky u Prahy, jednotka 451 (02).jpg | https://commons.wikimedia.org/wiki/File:Roztoky_u_Prahy,_jednotka_451_(02).jpg | PatrikPaprika | CC BY-SA 4.0 | right side at the inner end: pantograph, tall doors with louvres, high windows |

The older photographs are listed in [PHOTOS.md](PHOTOS.md).

## Measurement record

`native/cd_451/landmarks.json` holds 24 native pixel-edge boxes (15 side, 7 cab front, 2 inner end) with their model scopes, tolerances and uncertainty; `baseline.json` is the geometry's measurement when the annotations were fixed. [COMPARISON.md](COMPARISON.md) lists the normalized errors and the signed residual of every box at the model revision. The model follows the photographs where they differ, so the residual (2.2 pp) is the native drawing's distance from them.
