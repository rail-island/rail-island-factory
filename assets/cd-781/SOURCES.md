# CD 781 source references

**Covers** - provenance of the M62 / T 679.1 / CD 781's native files and photographs, dimensions, coordinate conversion and reconstruction choices.
**Code** - `generator/cd781.ts`, `generator/cd781Body.ts`, `generator/cd781Under.ts`, `generator/dieselComparison.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

## Original evidence

`janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/diesel/`, both models by Vojtech Vohlidka:

- `native/`: `cd_781` (livery `cd781`, the default): `vehicle.xml` (116 t,
  1470 kW, 100 km/h), `index.xml` and the native `x_both`, `z_both`, `y_dec` BMPs.
- `native/liveries/cd_781_462/`: `cd_781_462` (livery `cd781No462`), its BMPs,
  `vehicle.xml` and `index.xml` (the same body; its roof's raised section spans
  source x 6.9 .. 11.8 instead of 6.1 .. 9.6).

`csd_t_679` (Borek Hudak) is **not** this class: its textures show the T 679.0
"Pomeranc" (CD 776), modelled as `veh-csd-t679-0` (`assets/csd-t679/`).
No `_4x` or other enhanced texture was used.

## Dimensions

17.55 m over the buffers, 2.95 m wide, 4.493 m high, 8.6 m between the pivots,
1.05 m wheels (de.wikipedia, CSD-Baureihe T 679.1, infobox); 2 x 2.1 m bogie
wheelbase (the M62's three-axle bogie). The XML draws the body 16.6 m long (source
x 0.5 .. 17.1) and its bogies 9.2 m apart; the model uses the published pivots and
wheelbase, and the body the photographs show (16.2 m).

## Coordinates and profiles

Factory X = source x - 8.8. `x_both` (30 x 50) is 3 x 5 m, `z_both`
(180 x 50) 18 x 5 m, 0.1 m a pixel; row r spans 5 - (r + 1) / 10 to 5 - r / 10 m.

- `alongz`: the face upright at source x 0.5 to 2.9 m, the windscreen raked
  back to 0.7 at 3.8 m, the roof rolling to 1.1 at 4.2 and 2.1 at 4.3 m; the
  raised section over the engine at 6.1 .. 9.6, to 4.5 m.
- `alongx`: upright sides to 3.5 m, the roof chamfered toward +-0.7 m at 4.6 m;
  the photographs show a steep flat shoulder from 3.62 to 4.08 m and a flat crown.
- `alongy`: the corners set back 0.2 m.

## Measured on photographs

The cameras of `photo-csd-t-679-1600.jpg`, `photo-lokomotiva-t679-1.jpg` and the two
broadside photographs of 781 529 were solved together from the published lengths
(axles, buffers, width); the measures below and those written in `cd781Body.ts` and
`cd781Under.ts` come from them, to about 3 cm.

- Face: its tip 8.1 m from the middle, bowed back 16 cm, corners of 0.4 m; panes
  1.1 by 0.72 m with a red pillar of 0.27 m at each edge; the belt at 2.63 .. 2.79 m,
  its points 6.99 m from the middle; the ledge at 1.67 .. 1.72 m.
- Right side: seven windows of 0.79 by 0.53 m, the tall grille after the first, a
  small and a low grille, the shutter 2.42 by 1.35 m in three panels. Left side: the
  same but one window, the tall grille and a second door where the right has two
  windows; no door at the cab behind them and no low grille.
- The roof's fittings (fan shutter, engine cover, horns, exhaust) from the three-quarter
  photographs; the places of the horns and the exhaust are good to about 0.2 m.

## Liveries and running numbers

| livery | number | source |
|---|---|---|
| `cd781` | 781 529-3 | the photographed 781 529 in red with the yellow line. Its sill reads 90 54 3 781 529-3; its plates carry the older T 679.1529 in the photographs, the model keeps the class 781 number on them |
| `cd781No462` | 781 462-7 | photographed in this livery with this plate on http://kolmix.cz/sergeje/ (thirteen views, looked at, not stored: no free licence) |

## Deviations

- The native drawing's yellow band 0.6 m wide, its face without pillars, its smaller
  windows and its short tank are contradicted by the photographs; those landmarks
  carry a `photoBox` with the reason.
- Standard 1.75 m buffer spacing; the BMP draws the buffer frames 2.0 m apart.
- Not modelled: printed data and the vehicle number on the sill, the driver's name
  under the cab window.

## Photographs

The first three are described in [PHOTOS.md](PHOTOS.md).

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-lokomotiva-t679-1.jpg` | Lokomotiva T679.1.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_T679.1.jpg | Lopatalopez | CC BY-SA 4.0 | head-on view of T 679.1600: panes, pillars, roof arch, lamps, plate, buffers, plough (solved camera) |
| `photo-csd-t-679-1600.jpg` | CSD T 679 1600.jpg | https://commons.wikimedia.org/wiki/File:CSD_T_679_1600.jpg | Rainerhaufe | CC BY-SA 4.0 | three-quarter view of the right side: roof, bogies, tank, step plates (solved camera) |
| `photo-781-529-praha-vrsovice-2019-05-02-08.jpg` | 781 529 Praha Vrsovice 2019-05-02 08.jpg | https://commons.wikimedia.org/wiki/File:781_529_Praha_Vrsovice_2019-05-02_08.jpg | PetrS. | CC BY-SA 4.0 | the cab of 781 529 close up: belt, ledge, lamps, emblem, wipers, skirt |
| `photo-t679-1168.jpg` | T679 1168.jpg | https://commons.wikimedia.org/wiki/File:T679_1168.jpg | Manfred Kopka | CC BY-SA 4.0 | the right side of a sister, for the parts common to the class |
| `photo-781-529-praha-vrsovice-2019-05-02-06.jpg` | 781 529 Praha Vrsovice 2019-05-02 06.jpg | https://commons.wikimedia.org/wiki/File:781_529_Praha_Vrsovice_2019-05-02_06.jpg | PetrS. | CC BY-SA 4.0 | the bogie close up: equaliser arches, axle boxes, coils, leaf springs, reservoir |
| `photo-lokomotiva-781-sergej.jpg` | Lokomotiva 781 - Sergej.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_781_-_Sergej.jpg | koffr at Czech Wikipedia | CC BY-SA 2.5 | the left side of a sister: the inner door, the roof |
| `photo-luzna-museum-csd-t679-1600-2017-06-25.jpg` | Luzna museum CSD T679-1600 2017-06-25.jpg | https://commons.wikimedia.org/wiki/File:Luzna_museum_CSD_T679-1600_2017-06-25.jpg | Herbert Ortner | CC BY 4.0 | three-quarter view of the left side at the radiator end |
| `photo-781-529-praha-vrsovice-2019-05-02-05.jpg` | 781 529 Praha Vrsovice 2019-05-02 05.jpg | https://commons.wikimedia.org/wiki/File:781_529_Praha_Vrsovice_2019-05-02_05.jpg | PetrS. | CC BY-SA 4.0 | brake cylinder, steps and junction box close up |
| `photo-781-529-praha-vrsovice-2019-05-02-09.jpg` | 781 529 Praha Vrsovice 2019-05-02 09.jpg | https://commons.wikimedia.org/wiki/File:781_529_Praha_Vrsovice_2019-05-02_09.jpg | PetrS. | CC BY-SA 4.0 | the left side of 781 529 at the radiator |
| `photo-brno-hlavni-nadrazi-den-zeleznice-2012-lokomotiva-t-679-1529.jpg` | Brno, hlavní nádraží, Den železnice 2012, lokomotiva T 679.1529.jpg | https://commons.wikimedia.org/wiki/File:Brno,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_Den_%C5%BEeleznice_2012,_lokomotiva_T_679.1529.jpg | Harold | CC BY-SA 3.0 | 781 529 as painted here, left side and radiator end: the livery and the running gear's light grey |
