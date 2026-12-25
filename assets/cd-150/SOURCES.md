# CD 150 source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/cd150.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [vehicles](../../docs/models/vehicles.md).

## Original evidence

All native source files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory
`db/train/loco/electric/cd_150/`:

- `native/vehicle.xml`: unchanged vehicle metadata, author Borek Hudak (original
  spelling is retained in the Windows-1250 file), 84 t, 4000 kW, 140 km/h.
- `native/index.xml`: unchanged geometry, including editor clipping profiles,
  baked polygons, texture mappings and the two `/pant` instances.
- `native/x_both.bmp`, `z_dec.bmp`, `z_inc.bmp`, `y_dec.bmp`: unchanged original
  BMPs. No 4x textures were used for measurement or shipped in the new model.
- `native/pant.xml`: unchanged root component extracted from
  `jt7_src/out/jt7/objects/pant.zip` at that same revision. This component is not
  local to the locomotive's model folder; it has two linked triangular arms.

The original source attribution is preserved here and in the retained metadata.
The new factory model uses procedural surfaces and solid-colour materials;
there is no runtime reference to a database checkout or external textures.

## Coordinates

Source `(x, y, z)` maps to Factory `(x - 8.5, y, -z)`, in metres. XML colorize
maps the front 30 x 60 BMP to 3 x 6 m and the side 170 x 60 BMPs to 17 x 6 m:
0.10 m per native pixel. Both side comparison canvases retain increasing source
X; this mirrors the left elevation relative to an outside observer.

## What the photographs decide

The first model was fitted to the native raster; since December 2026 the shape
is measured on the photographs below. Cameras were fitted to 150 226 and 150 203
(sides), 150 222 and 150 209 (fronts) together, sharing one set of dimensions, to
1.1 to 4.3 px; the scale is the locomotive's own lettering, 8.30 m between the
pivots and 3.20 m wheelbase (the raster gave 8.40 and 3.30 m). The dimensions
stand as comments in `generator/cd150Body.ts` and `generator/cd150Under.ts`.

- 16.80 m over buffers and the symmetrical ends: the native cabs differ by
  0.1 m, the photographs show no difference.
- Interpretations: brake cylinders, motors, sand pipes, the roof between the
  pantographs, and the CEZ engine's other side and ends.
- The rear (-X) pantograph is raised, the front one folded. The collector's top,
  5.88 m, is the game's contact wire.
- The 350s are drawn on the 150's body, with their third row of filters and the
  air conditioners the photographs show (not on 350 004); their own roof
  equipment and the operator's mark are left out.

## Measurement record

`native/landmarks.json` contains 39 fixed front and side annotations of the native
raster (`box`). Where the photographs measure otherwise a row also has a `photoBox`
from the fitted cameras and its note, which the comparison then uses.
`native/baseline.json` is the first authored geometry's record. See
[COMPARISON.md](COMPARISON.md) for errors, views and the model hash.

## Photographs

Downloaded from Wikimedia Commons for the model page's Images tab and visual
checks; downscaled to at most 1600 px on the long side, otherwise unchanged.
They decide the model's shape and paint (see "What the photographs decide"). Licences require attribution (and share-alike for derivatives of
the photographs themselves); the procedural model is not a derivative copy.

- `photo-150-222-front-three-quarter.jpg` - "I10 333 Bf Zilina, 150 222.jpg" by Falk2, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File%3AI10_333_Bf_%C5%BDilina%2C_150_222.jpg - 150 222 in the CD green/cream livery at Zilina, 2012 - the modelled unit: front mask, lamps, plate, emblem and skirt.
- `photo-150-green-side-three-quarter.jpg` - "Electric locomotive class 150 of Ceske drahy.jpg" by Rainerhaufe, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File%3AElectric_locomotive_class_150_of_%C4%8Cesk%C3%A9_dr%C3%A1hy.jpg - a class 150 in the green/cream livery, 2006 - side, cab door, band boundary and the green skirt lowered between the bogies.
- `photo-150-209-front-depot.jpg` - "Lokomotivni depo Praha-Vrsovice, lokomotiva 150.209 (2).jpg" by Jan Polak, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File%3ALokomotivn%C3%AD_depo_Praha-Vr%C5%A1ovice%2C_lokomotiva_150.209_%282%29.jpg - 150 209 lifted in Praha-Vrsovice depot, 2015 - straight front, green/cream mask, plate and emblem.
- `photo-150-209-bogie.jpg` - "Lokomotivni depo Praha-Vrsovice, lokomotiva 150.209, podvozek (1).jpg" by Jan Polak, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File%3ALokomotivn%C3%AD_depo_Praha-Vr%C5%A1ovice%2C_lokomotiva_150.209%2C_podvozek_%281%29.jpg - 150 209 bogie from below, 2015 - wheels, axle boxes, motor and suspension.
- `photo-150-226-side.jpg` - "150 226-9 Bohumin.jpg" by Akjam-Sen, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File%3A150_226-9_Bohumin.jpg - 150 226-9 at Bohumin, 2016 - near-orthogonal side (later blue livery, same body).
- `photo-150-203-side.jpg` - "150 203 Chomutov.jpg" by Rainerhaufe, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File%3A150_203_Chomutov.jpg - 150 203 at Chomutov, 2018 - side with the lowered skirt and roof equipment (later blue livery).
- `photo-151-023-green-three-quarter.jpg` - "CD 151 023 Lüfterseite Dampflokfest 2025.jpg" by Rainerhaufe, CC0,
  https://commons.wikimedia.org/wiki/File:CD_151_023_L%C3%BCfterseite_Dampflokfest_2025.jpg - 151 023-9 preserved in the CD green/cream, 2025 - the grille side, filters, shutters, pod, screens, facet and plough; the `cd151` livery.
- `photo-151-019-cez-side.jpg` - "CD 151 019-7 Reklamní lokomotiva ČEZ.jpg" by Jiří Suchomel, CC BY-SA 2.0,
  https://commons.wikimedia.org/wiki/File:CD_151_019-7_Reklamn%C3%AD_lokomotiva_%C4%8CEZ.jpg - 151 019-7 with the CEZ advertising paint - the grille side square on; the `cd151Cez` livery.
- `photo-350-020-retro-front.jpg` - "350.020-4 „Retro Gorila” 1.8.2022 in Bratislava Hlavná Stanica.jpg" by Sotous zo senca, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File:350.020-4_%E2%80%9ERetro_Gorila%E2%80%9D_1.8.2022_in_Bratislava_Hlavn%C3%A1_Stanica.jpg - 350 020-4 in the first blue/cream livery put back on, 2022; the `zsr350` livery.
- `photo-350-001-three-quarter.jpg` - "ZSSK 350.001 - Ex 601 TATRAN - Štrba - Slovakia - Summer 2023.jpg" by Viktor Šesták, CC BY 2.0,
  https://commons.wikimedia.org/wiki/File:ZSSK_350.001_-_Ex_601_TATRAN_-_%C5%A0trba_-_Slovakia_-_Summer_2023.jpg - 350 001 in two greys, 2023; the `zsr350No001` livery.
- `photo-350-002-three-quarter.jpg` - "350.002 in Praha-Krč.jpg" by Sächsische IV K, CC0,
  https://commons.wikimedia.org/wiki/File:350.002_in_Praha-Kr%C4%8D.jpg - 350 002-2 in red and white, window side; the `zsr350No002` livery.
- `photo-350-003-three-quarter.jpg` - "20240809 ZSSK 350003.jpg" by Alex Noble, CC0,
  https://commons.wikimedia.org/wiki/File:20240809_ZSSK_350003.jpg - 350 003-0 in red, white and grey, 2024, grille side; the `zsr350No003` livery.
- `photo-350-004-front.jpg` - "ZSSK 350 004-8.jpg" by Benkó Zsolt, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File:ZSSK_350_004-8.jpg - 350 004-8 in blue and white; the `zsr350No004` livery.

## Liveries (`livery` parameter)

Every livery is read from its photograph above (`photo` in `CD150_LIVERIES`), with
a number a photograph shows. The vlakosimdb side BMPs they were first read from stay
unchanged under `native/liveries/<model>/` (`x_both.bmp`, `z_dec.bmp`, `z_inc.bmp`,
`janproch/vlakosimdb` commit `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/electric/<model>/model/`): `cd_151`, `cd_151_cez` and `zsr_350_001` to
`zsr_350_004` by Vojtech Vohlidka, `zsr_350` by Jan Prochazka. Several drew an
earlier paint of the same engine.
