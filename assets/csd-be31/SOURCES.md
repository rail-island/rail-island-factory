# CSD Be31 source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/csdBe31.ts`, `generator/csdCoachParts.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [CSD coaches](../../docs/models/csd-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/coach/csd_be31/`:

- `native/vehicle.xml`: unchanged metadata (`CSD_Be31`, "CSD Be31"): 20 t, 80 km/h, author Vojtech Vohlidka (the original spelling is kept in the Windows-1250 file).
- `native/index.xml`: the unchanged simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `native/x_both.bmp`, `native/y_dec.bmp`, `native/z_both.bmp`: the unchanged original BMPs (0.1 m a pixel). No 4x texture was used or shipped.

The model is the two-axle coach with enclosed end vestibules. It uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## The prototype

Ce 3-2252 is a coach of the Czechoslovak Ce 3-22 series, the last of its family, built from 1931 with metal window
frames (an article on kalous.net describes the series and has side drawings; they are not stored here, their licence is
not stated). That year agrees with the "31" of the name. Third class became second in 1956, so the model shows "Be" and
the numeral 2 where the photographed car shows "Ce" and 3: the change of the letter is inferred, not photographed.

The photographs win over the 0.1 m/px raster: wheelbase 8.0 m (lettered "Rozvor 8 m"; the XML has 9.4 m), length over
the buffers 13.68 m (derived from the wheelbase by a projective fit of the panel joints; the XML has 15.5 m, no lettered
length was found), seven windows a side and no eighth narrow one. The plate gives 16 450 kg and 59 seats, the solebar
80 km/h; the game's figures were not changed.

## Coordinates and reconstruction

The middle of the car is 0, +X the end with the closer pair of windows, +Z the photographed side, metres, y from the
rail. The measurements are at the head of `generator/csdBe31.ts`. Guessed: the inside of the underframe between the
solebars, the brake rods, and the fittings of the left side that only one distant photograph shows.

## Measurement record

`native/landmarks.json` holds 34 native pixel-edge boxes with their model scopes, tolerances and uncertainty; `native/baseline.json` is the first authored geometry's measurement. [COMPARISON.md](COMPARISON.md) lists the normalized errors, the signed residual of every box and the model revision.
The rows of the narrow toilet window are dropped (the real car has none) and the side's rows carry 12 px: the
photographed car is 1.8 m shorter than the raster.

## Photographs

| File | Title | Origin | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-ce-3-2252-csd-2018-vrsovice-07.jpg` | Ce 3-2252 CSD 2018 Vrsovice 07.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_07.jpg | PetrS. | CC BY-SA 4.0 | right side, -X end: window and panel pitch, lettering, paint, roof edge, underframe box |
| `photo-ce-3-2252-csd-2018-vrsovice-09.jpg` | Ce 3-2252 CSD 2018 Vrsovice 09.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_09.jpg | PetrS. | CC BY-SA 4.0 | side, other end: window pitch, class numeral, vestibule, steps |
| `photo-ce-3-2252-csd-2018-vrsovice-08.jpg` | Ce 3-2252 CSD 2018 Vrsovice 08.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_08.jpg | PetrS. | CC BY-SA 4.0 | side three-quarter: truss rods, hoods, roof |
| `photo-ce-3-2252-csd-2018-vrsovice-01.jpg` | Ce 3-2252 CSD 2018 Vrsovice 01.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_01.jpg | PetrS. | CC BY-SA 4.0 | vestibule corner: cut-away roof brow, side door, handrail, steps, gate plate |
| `photo-ce-3-2252-csd-2018-vrsovice-11.jpg` | Ce 3-2252 CSD 2018 Vrsovice 11.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_11.jpg | PetrS. | CC BY-SA 4.0 | other vestibule corner: ladder, brow, door, steps |
| `photo-ce-3-2252-csd-2018-vrsovice-06.jpg` | Ce 3-2252 CSD 2018 Vrsovice 06.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_06.jpg | PetrS. | CC BY-SA 4.0 | wheel, leaf spring, axle guard and box, solebar lettering |
| `photo-ce-3-2252-csd-2018-vrsovice-23.jpg` | Ce 3-2252 CSD 2018 Vrsovice 23.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_23.jpg | PetrS. | CC BY-SA 4.0 | end wall above the door: roof curve, seams, brackets |
| `photo-ce-3-2252-csd-2018-vrsovice-24.jpg` | Ce 3-2252 CSD 2018 Vrsovice 24.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_24.jpg | PetrS. | CC BY-SA 4.0 | end wall, other half |
| `photo-ce-3-2252-csd-2018-vrsovice-03.jpg` | Ce 3-2252 CSD 2018 Vrsovice 03.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_03.jpg | PetrS. | CC BY-SA 4.0 | battery box, spring hanger, truss foot, solebar lettering |
| `photo-ce-3-2252-csd-2018-vrsovice-05.jpg` | Ce 3-2252 CSD 2018 Vrsovice 05.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_05.jpg | PetrS. | CC BY-SA 4.0 | truss, brake cylinder side, solebar lettering |
| `photo-ce-3-2252-csd-2018-vrsovice-16.jpg` | Ce 3-2252 CSD 2018 Vrsovice 16.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_16.jpg | PetrS. | CC BY-SA 4.0 | dynamo, solebar lettering, spring |
| `photo-ce-3-2252-csd-2018-vrsovice-18.jpg` | Ce 3-2252 CSD 2018 Vrsovice 18.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_18.jpg | PetrS. | CC BY-SA 4.0 | end wall: pipe duct, buffer, lamp iron |
| `photo-ce-3-2252-csd-2018-vrsovice-22.jpg` | Ce 3-2252 CSD 2018 Vrsovice 22.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_22.jpg | PetrS. | CC BY-SA 4.0 | brow over the vestibule door from below |
| `photo-ce-3-2252-csd-2018-vrsovice-17.jpg` | Ce 3-2252 CSD 2018 Vrsovice 17.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_17.jpg | PetrS. | CC BY-SA 4.0 | steps and spring hanger from the track |
| `photo-ce-3-2252-csd-2018-vrsovice-13.jpg` | Ce 3-2252 CSD 2018 Vrsovice 13.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_13.jpg | PetrS. | CC BY-SA 4.0 | other end: pipes, spring, wheel |
| `photo-ce-3-2252-csd-2018-vrsovice-10.jpg` | Ce 3-2252 CSD 2018 Vrsovice 10.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_10.jpg | PetrS. | CC BY-SA 4.0 | weight plate: 16 450 kg, 59 seats |
| `photo-ce-3-2252-csd-2018-vrsovice-15.jpg` | Ce 3-2252 CSD 2018 Vrsovice 15.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_15.jpg | PetrS. | CC BY-SA 4.0 | the whole left side, square on: seven windows, the toilet's pane, drain pipes, dynamo, roof edge strip |
| `photo-ce-3-2252-csd-2018-vrsovice-21.jpg` | Ce 3-2252 CSD 2018 Vrsovice 21.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_21.jpg | PetrS. | CC BY-SA 4.0 | beaded joint, hinge and small lettering beside a vestibule door |
| `photo-ce-3-2252-csd-2018-vrsovice-25.jpg` | Ce 3-2252 CSD 2018 Vrsovice 25.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_25.jpg | PetrS. | CC BY-SA 4.0 | vestibule, steps, battery box and the stage and handrails on the roof |
| `photo-ce-3-2252-csd-2018-vrsovice-02.jpg` | Ce 3-2252 CSD 2018 Vrsovice 02.jpg | https://commons.wikimedia.org/wiki/File:Ce_3-2252_CSD_2018_Vrsovice_02.jpg | PetrS. | CC BY-SA 4.0 | wheel, leaf spring, shackles, axle guard and box, square on |
