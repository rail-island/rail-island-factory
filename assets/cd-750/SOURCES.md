# CD 749 / 750 / 753 / 754 source references

**Covers** - provenance of the T 478 family's native files and photographs, dimensions, coordinate conversion and reconstruction choices.
**Code** - `generator/cd750.ts`, `generator/cd750Body.ts`, `generator/cd750Under.ts`, `generator/cd750Loco.ts`, `generator/cdCargo7537.ts`, `generator/cd749.ts`, `generator/dieselParts.ts`, `generator/dieselComparison.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/diesel/`:

| design `livery` | vlakosimdb model | author (index.xml) | files here |
|---|---|---|---|
| `cd750` (default) | `cd_750` | Jan Prochazka | `native/` (`vehicle.xml`, `index.xml`, `x_both.bmp`, `z_both.bmp`, `y_dec.bmp`) |
| `cd750No308` | `cd_750_308` | Vojtech Vohlidka | `native/liveries/cd_750_308/` (BMPs, `vehicle.xml`) |
| `cd753` | `cd_753` | Vojtech Vohlidka | `native/liveries/cd_753/` (BMPs, `vehicle.xml`, its own `index.xml`) |
| `cd754` | `cd_754` | Vojtech Vohlidka | `native/liveries/cd_754/` |
| `cd754No013` | `cd_754_013` | Vojtech Vohlidka | `native/liveries/cd_754_013/` |
| `veh-cd-749` `cd749` (default) | `cd_749` | Vojtech Vohlidka | `native/liveries/cd_749/` (BMPs, `vehicle.xml`, its own `index.xml`: the Bardotka body) |
| `veh-cd-749` `cd749No264`, `cd749No121` | - | - | no native model: the bands are read from the photographs (`photo-749-264-*.jpg`, `photo-749-121-*.jpg`) on the `cd_749` body |
| `cd754Blue` | - | - | no native model: CD's current blue read from the photograph `photo-754-045-cd-blue.jpg` (PHOTOS.md) on the `cd_750` body |
| `cdCargo7537` | - | - | no native model: the CZ LOKO rebuild for CD Cargo, measured on five photographs (section "CD Cargo 753.7" below) on the `cd_750` body, drawn by `generator/cdCargo7537.ts` |

The original Windows-1250 spellings are kept in the XML files. The `cd_750`,
`cd_750_308`, `cd_754` and `cd_754_013` models share one geometry (the `m753`
simplemodel on a 16 x 5 m canvas); `cd_753` draws the same body on a 16.5 m
canvas with separate wheel and tank clips; `cd_749` is the T 478.1 body.
`cd_751` (T 478.1 with steam heating) is in the webapp's `db/archived.json` and
was deliberately left out. No `_4x` or other enhanced texture was used for
measurement or shipped; the model uses solid-colour materials only.

## Identification

- T 478.3 / CD 753 "Brejlovec" and its rebuild with electric train heating, CD
  750, and the T 478.4 / CD 754 share the body (de.wikipedia, CSD-Baureihe
  T 478.3 and T 478.4): the vlakosimdb models confirm it, drawing all of them on
  one simplemodel.
- T 478.1 / CD 751 "Bardotka" or "Zamracena", rebuilt as the CD 749 from 1992,
  has its own cab: the nose leaning out under the windscreen and the brow over
  it (the `cd_749` XML's `front`, `cab` and `light` clips; photographs). It is
  therefore its own design, `veh-cd-749` (`generator/cd749.ts`), drawn by `buildT478`.

## Dimensions

- T 478.3 / 478.4: 16.54 m over the buffers, 3.074 m wide, 4.335 m high, 9.0 m
  between the pivots, 2.4 m bogie wheelbase, 1.0 m wheels (de.wikipedia,
  CSD-Baureihe T 478.3 and T 478.4, infoboxes).
- T 478.1: 16.50 m over the buffers (de.wikipedia, CSD-Baureihe T 478.1). The
  pivots, wheelbase and wheels are not given there; the model uses the
  T 478.3's, which the XML bogie clips of both bodies also show (2.4 m
  wheelbase, 9.2 m between the drawn pivots).

## Coordinates and profiles

Factory X = source x - centre, centre 7.65 (Brejlovec, body 0 .. 15.3) or 8.25
(Bardotka, body 0.6 .. 15.9 on a 16.5 m canvas). The colorize maps `x_both`
(30 x 50) to 3 x 5 m and `z_both` (160 or 165 x 50) to 16 or 16.5 x 5 m: 0.1 m
a pixel; a row r spans 5 - (r + 1) / 10 to 5 - r / 10 m. `x_both` serves both
ends, `z_both` both sides.

- Brejlovec (`alongz`, `alongx`, `alongy`; the native drawing's, since corrected on the photographs): the frame 1.1 .. 1.6 m with 0.4 by
  0.2 m chamfered corners; the lower body leaning out from 0.2 m behind the end
  at 1.6 m to 0.1 m at 2.6 m; the cab face at the end from 2.6 to 3.6 m with a
  0.1 m V in plan; the roof rolling back to 0.3 m at 3.8 m, 1.1 m at 4.1 m and
  2.1 m at 4.2 m, its section 3.0 m wide to 3.6 m, 2.8 at 3.8, 2.0 at 4.0 and
  0.4 at 4.2 m. The headlight housing (`light`) is the clip's 1.0 m wide ridge
  standing out where the roof slopes down; the raised hatch (`roof`) spans
  source x 5.0 .. 10.6, the fuel tank (`base`) 5.4 .. 9.9 at 0.2 .. 1.1 m.
- Bardotka: the nose from 0.7 m behind the end at 1.6 m out to 0.2 m at 2.7 m,
  V-shaped in plan (0.2, 0.3 and 0.8 at |z| = 0, 1.1 and 1.5); the sill back to
  0.6 at 2.9 m; the windscreen raked to 0.8 at 3.7 m; the brow out again to 0.6
  at 3.72 .. 3.9 m and the roof rolling to 2.6 at 4.3 m; the headlight housing
  on the brow (+-0.4 m, 3.7 .. 4.2 m); the exhaust at source x 5.4 .. 5.6 to
  4.6 m; the raised radiator roof 6.9 .. 11.1 m.

Livery bands were read row by row from each model's `x_both` and `z_both`.
The 750 liveries' yellow "sweep" (low at the cabs, high along the machine room,
diagonals between) follows `z_both` columns 0 .. 36 and 116 .. 159.

## Running numbers

| livery | number | source |
|---|---|---|
| `cd750` | 750 330-3 | photographed in this livery (`photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg`) |
| `cd750No308` | 750 308-9 | the vlakosimdb model's name; a photograph (railpictures.net 217363, looked at only) shows it |
| `cd753` | 753 286-4 | photographed in this livery (`photo-753-286-front.jpg`) |
| `cd754` | 754 046-1 | photographed in this livery (`photo-754-046-three-quarter.jpg`) |
| `cd754No013` | 754 013-1 | photographed in this livery (`photo-lokomotiva-754-013-1-v-bucovicich.jpg`) |
| `cd754Blue` | 754 045-3 | photographed in this livery (`photo-754-045-cd-blue.jpg`) |
| `cdCargo7537` | 753 762-4 | legible on its front plate (`photo-dieselova-lokomotiva-753-762-4-liberec.jpg`); UIC 92 54 2 753 762-4 on the frame |
| `cd749` (`veh-cd-749`) | 749 107-9 | in the grey and red (CT24, 2018, "Pul stoleti na kolejich ... Bardotka cislo 121"); the native plate does not resolve digits |
| `cd749No264` (`veh-cd-749`) | 749 264-8 | photographed in this livery (`photo-749-264-side.jpg`, `photo-749-264-three-quarter.jpg`) |
| `cd749No121` (`veh-cd-749`) | 749 121-0 | photographed in this livery (`photo-749-121-front.jpg`, `photo-749-121-three-quarter.jpg`) |

The two photographed Bardotka liveries (CT24, 2018: 749 121 "combines red, blue
and cream", 749 264 is "cream and green with black details", 749 107 the
"typical grey and red"):

- `cd749No264`: the cream nose up to the windscreen, green round the windscreen
  and on the cab sides above 2.6 m (cream below), on the machine room a green
  skirt (1.6 .. 1.85 m), the cream band (to 2.6 m) and green to the cant; the
  maroon roof, brow and headlight housing; the black frame, the red plough.
- `cd749No121`: on the nose a red, cream (1.72 .. 2.5 m) and red band under the
  navy windscreen, brow and roof; the sides red from the frame to 2.65 m under
  the windows, navy above; the navy frame, the red plough.

## Deviations

- The standard 1.75 m buffer spacing and 1.03 m height (the BMPs draw the buffer
  frames 2.1 m apart).
- The Brejlovec follows its photographs where the native drawing is coarser (native/landmarks.json).
- The XML draws the pivots 9.2 m apart; the model uses the published 9.0 m.
- The right cab's side windows are drawn 2 px off the left cab's mirror image;
  the model mirrors the left cab.
- Not modelled: the side's printed details (UIC data panels, small hatches)
  and the 749's rib pattern below the windows (one flat band).
- 749 264's plough is red with a yellow foot, and 749 121's frame carries red
  lining; both are drawn in one colour.

## CD Cargo 753.7 (`cdCargo7537`)

The `cdCargo7537` value of `livery` (docs/models/diesel-locos.md, "CD Cargo 753.7"). Downloaded from
Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-753-777-cz-cdc-chalupki.jpg` | 753 777 CZ-CDC Chalupki.jpg | https://commons.wikimedia.org/wiki/File:753_777_CZ-CDC_Chalupki.jpg | Petr Štefek | CC BY-SA 3.0 cz | cab 2 three-quarter and the left side: face, headlight and horns, frame lamps, plough, colour samples, check sheets |
| `photo-cdc-753752-novybor.jpg` | ČDC 753752 NovyBor.jpg | https://commons.wikimedia.org/wiki/File:%C4%8CDC_753752_NovyBor.jpg | Matijak | CC BY-SA 4.0 | near head-on face: the CD mark's size (0.5 m high), the twin lamps' spacing, the plough stripes |
| `photo-cd-753-778-liberec.jpg` | CD 753 778 Liberec.jpg | https://commons.wikimedia.org/wiki/File:CD_753_778_Liberec.jpg | Rainerhaufe | CC BY-SA 4.0 | left side by cab 2 (projective fit, ~80 px/m): cab windows and door unchanged from the 750, paint edge at 2.75 m, cooler block, slanted grilles, portholes, hood 4.95 .. 10.65 m, the louvre and slot by cab 1 |
| `photo-dieselova-lokomotiva-753-762-4-liberec.jpg` | Dieselová lokomotiva 753.762-4 - Liberec.JPG | https://commons.wikimedia.org/wiki/File:Dieselov%C3%A1_lokomotiva_753.762-4_-_Liberec.JPG | Miroslav Tomeš | CC BY 3.0 | cab 1 three-quarter: the running number 753 762-4 (the model's), red plate, twin lamps, square buffers, emblem, sockets |
| `photo-hostivice-lokomotiva-753-759-cd-cargo.jpg` | Hostivice, lokomotiva 753-759 ČD Cargo.JPG | https://commons.wikimedia.org/wiki/File:Hostivice,_lokomotiva_753-759_%C4%8CD_Cargo.JPG | Sefjo | CC BY-SA 3.0 | the right side square on (projective fit, 70 - 76 px/m, the 2.4 m wheelbase and 15.3 m body): every s position (portholes 2.71 .. 10.04 at a 1.465 m pitch, grilles, logo, signs, hood, fans, exhaust), heights (paint edge 2.76, cab windows 2.84 .. 3.5, porthole centre 3.06, hood top 4.41), the fuel tank and reservoirs |

From atlaslokomotiv.net ("Lokomotivni rada 753.7", technical data) and cs.wikipedia ("Lokomotiva 753.7"):
16,660 mm over the buffers (deformation elements), 15,260 mm body, 2,950 mm wide, 4,170 mm high,
9,000 mm between the pivots, 2,400 mm bogie wheelbase, 1,000 mm wheels, 72 t, 1,455 kW
(Caterpillar 3512 B DI-TA), 100 km/h, 2,500 l of fuel; the body, frame and bogies are the T 478.3's,
altered only in the roof. CD Cargo's thirty units were delivered 2008 - 2010.

The running number 753 762-4 is legible on photo-dieselova-lokomotiva-753-762-4-liberec.jpg
(its UIC number 92 54 2 753 762-4 on the frame). The body geometry is the CD 750's
(generator/cd750Body.ts, generator/cd750Under.ts).

## Photographs of the redraw

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails. The body (`generator/cd750Body.ts`)
and running gear (`generator/cd750Under.ts`) are measured on them; they win over the native drawing.
750 308-9 itself was only looked at (railpictures.net photo 217363, copyright Stanislav Zapletal, not stored here).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-dieselova-lokomotiva-750-330-3-liberec.jpg` | Dieselová lokomotiva 750.330-3 - Liberec.JPG | https://commons.wikimedia.org/wiki/File:Dieselov%C3%A1_lokomotiva_750.330-3_-_Liberec.JPG | Miroslav Tomeš | CC BY 3.0 | the main measurement of the redraw (camera fit, rms 2 px): cab, windscreen frame, top lamp and horns, wall, portholes, hood, bogies, ladder; the number 750 330-3 |
| `photo-16-05-97-plzen-hl-n-750-330-33326198386.jpg` | 16.05.97 Plzeň hl.n. 750.330 (33326198386).jpg | https://commons.wikimedia.org/wiki/File:16.05.97_Plze%C5%88_hl.n._750.330_(33326198386).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | the default livery: 750 330-3 in green, grey and yellow, striped plough, light buffer edges |
| `photo-lokomotiva-754-013-1-v-bucovicich.jpg` | Lokomotiva 754 013-1 v Bučovicích.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_754_013-1_v_Bu%C4%8Dovic%C3%ADch.jpg | TOP Ten 2022 | CC BY-SA 4.0 | livery `cd754No013` and its number; the 754's twin exhaust and fan domes |
| `photo-mezimesti-750-333-3-6-2006.jpg` | Meziměstí 750 333-3 6 2006.jpg | https://commons.wikimedia.org/wiki/File:Mezim%C4%9Bst%C3%AD_750_333-3_6_2006.jpg | Tomáš Ságner | CC BY-SA 3.0 | the class 750's side: ribs, portholes, radiator louvres, the yellow sweep |
| `photo-lokomotiva-754.jpg` | Lokomotiva 754.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_754.jpg | Petr Hubík | CC BY 2.5 | 754 007-3: the class 754's face and roof edge |
| `photo-lokomotiva-750-400.jpg` | Lokomotiva 750 400.jpg | https://commons.wikimedia.org/wiki/File:Lokomotiva_750_400.jpg | Vít Javůrek | Public domain | the class 750's side and roof: single square exhaust, resistor rack |
| `photo-cd-class-754-detail-side-view.jpg` | ČD Class 754 - detail - side view.jpg | https://commons.wikimedia.org/wiki/File:%C4%8CD_Class_754_-_detail_-_side_view.jpg | High Contrast | CC BY 3.0 de | 754 060-2 square on: the fuel tank, the reservoirs lying across, the ribs and the service door |
| `photo-753-360-cd-kuks-mn.jpg` | 753 360 CD Kuks Mn.jpg | https://commons.wikimedia.org/wiki/File:753_360_CD_Kuks_Mn.jpg | Petr Štefek | CC BY 3.0 | 753 360-7: the class 753's face, lamp and horns, louvres and hood |
| `photo-750-bezdez-1998.jpg` | 750 bezdez 1998.jpg | https://commons.wikimedia.org/wiki/File:750_bezdez_1998.jpg | PetrS. | CC BY-SA 3.0 | a class 750 in red and yellow: hood louvres, portholes, radiator louvres, the flat fans, the frame's deep end |
