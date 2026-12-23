# CSD T 679.0 source references

**Covers** - identification and provenance of the T 679.0 "Pomeranc" (CD / ZSR 776): native files, photographs, dimensions, coordinate conversion and reconstruction choices.
**Code** - `generator/csdT679.ts`, `generator/csdT679Body.ts`, `generator/csdT679Under.ts`, `test/face-csdT679.test.ts`, `generator/dieselComparison.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

## Identification

The vlakosimdb model `csd_t_679` (title "CSD T 679", Borek Hudak) was listed
beside the CD 781 because the T 679.1 is the M62. Its textures show another
locomotive: a full-width orange body with a cream roof, a long dark machine-room
window between a louvred intake and a ladder, cream bands under the cab windows,
an olive frame band, a 19 m canvas and Co'Co' bogies. That is the CKD T 679.0
of 1962 .. 1965 (27 built, T 679.001 .. 027, later CD / ZSR 776 001 .. 027),
nicknamed "Pomeranc" for its orange paint (de.wikipedia, CSD-Baureihe T 679.0;
cs.wikipedia, Lokomotiva 776), as `photo-t679-0-side.jpg` confirms. It is its
own design, `veh-csd-t679-0`.

## Original evidence

`janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/diesel/csd_t_679`: `native/vehicle.xml` (114 t, 1470 kW,
100 km/h), `native/index.xml`, `x_both.bmp`, `z_both.bmp`, `y_dec.bmp`. No
enhanced texture exists or was used.

## Dimensions

18.0 m over the buffers, 3.1 m wide, 4.25 m high, 9.56 m between the pivots,
4.0 m bogie wheelbase (2 x 2.0), 1.0 m wheels, 114 t (de.wikipedia,
CSD-Baureihe T 679.0, infobox).

## Coordinates and profiles

The BMPs are 19 x 4.4 m (`z_both` 190 x 44 px) and 3 x 4.4 m (`x_both` 30 x 44),
0.1 m a pixel; row r spans 4.4 - (r + 1) / 10 to 4.4 - r / 10 m. The XML body
spans source x 0.6 .. 18.3 (17.7 m) with buffers to 18.6 - drawn longer than the
published locomotive. The model scales the drawing along x by K = 0.95:
Factory X = (source x - 9.45) * 0.95, a 16.8 m body with 0.6 m buffers, 18.0 m
over them. Heights and widths are unscaled.

The drawing's heights are not used: over the waist it stands about 0.5 m too
tall (eaves at 3.9 m; 3.31 m on the photographs below). Its positions along the
car agree with the photographs within a pixel.

## Photographs

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-t679-0-side.jpg` | T679 locomotive.jpg | https://commons.wikimedia.org/wiki/File:T679_locomotive.jpg | Rainerhaufe | CC BY-SA 3.0 | T 679.019: side, cab, livery, bogies |
| `photo-t678-locomotive.jpg` | T678 locomotive.jpg | https://commons.wikimedia.org/wiki/File:T678_locomotive.jpg | Rainerhaufe | CC BY-SA 3.0 | sister T 678.0012 (same body, other paint): the front |

Consulted, not stored (copyright): seven views of T 679.019 at
https://www.zeleznicnipoklady.cz/produkt/t-679-0019-t679-0019-t-679-019-t679-019-776-019/
(head-on, both cabs in three-quarter view, both sides) and the class's page at
prototypy.cz (running gear; the later red and yellow paints, not modelled).

## Measured on photographs

The cameras of eight views were solved together on 40 shared points (1 to 3 px
residual), scaled by the 18.0 m over the buffers. Metres over the rail, and from
the middle along the car; about 5 cm.

- Rails 1.195 .. 1.275 and 1.567 .. 1.655, waist 2.24, eaves 3.31, crown 3.94;
  half width 1.5 at the rails, 1.44 at the eaves. The nose's tip 8.65.
- Windscreens |z| 0.05 .. 1.11, 2.63 .. 3.27; quarter panes x 7.97 round to
  8.28; drop window 7.30 .. 7.89; door 6.56 .. 7.18, 1.70 .. 3.29.
- The whisker's point 1.96 on the centre line, the waist's height at |z| 1.25.
- Filter window -3.30 .. 3.91, 2.35 .. 3.25; shutters -6.28 .. -4.03,
  1.91 .. 3.14, beside the same cab on both sides.
- Head lamps |z| 0.88, 1.42; headlight 3.74; tank -1.61 .. 1.58, 0.27 .. 1.10.

## Running number

T 679.019: the locomotive every colour photograph above shows (the plate on its
side and the number on its nose), preserved in Bratislava. Its 1988 number is
776 019-2.

## Deviations

- The scale K above (published length).
- No tail lamp is photographed, so none is drawn.
- The badge writes "CKD" in a row; the real one interlaces the letters. The
  small stencils on the brown band are plain lines.
- The roof's top hatches are seen only from the side; their width is a guess.
