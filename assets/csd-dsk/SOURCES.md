# CSD Dsk source references

**Covers** - provenance, coordinate conversion and reconstruction choices.
**Code** - `generator/csdDsk.ts`, `generator/csdCoachParts.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [CSD coaches](../../docs/models/csd-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/coach/csd_dsk/`:

- `native/vehicle.xml`: unchanged metadata (`CSD_Dsk`, "CSD Dsk"): 10 t, 80 km/h, author Vojtech Vohlidka (the original spelling is kept in the Windows-1250 file).
- `native/index.xml`: the unchanged simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `native/x_dec.bmp`, `native/x_inc.bmp`, `native/y_dec.bmp`, `native/z_both.bmp`: the unchanged original BMPs (0.1 m a pixel). No 4x texture was used or shipped.

The model is the two-axle luggage van. It uses procedural surfaces and solid-colour materials; nothing reads a database checkout or a texture at run time.

## Which vehicle this is

The ČSD two-axle guard's van of the goods trains, class Ds, Česká Lípa 1948-1951, later fitted with a stove ("-k": Ds-k, from 1983 Daa-k, then Da-k). The raster agrees with its published diagram: open platform, lookout ducket, three windows, a door with a centre post, 10.70 m over buffers, 6.00 m wheelbase (parostroj.net coach catalogue, "Ds 1948-1951", after Jindra and Frolik, Osobni vozy CSD, 1967; looked at, not stored). The unit modelled is 30 54 940 5 127-2.

The photograph used before, `Ddk 6-3777` at Luzna u Rakovnika (https://commons.wikimedia.org/wiki/File:Luzna_8.jpg), shows another type, a van for passenger trains with vertical sheeting and no ducket or braces; it was removed. It still backs the number format of the Be31 and Bi20.

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - centre, y, z)`, metres, with `centre` the midpoint between the buffer heads; `z_dec` paints the right (+Z) side. See [csd-coaches.md](../../docs/models/csd-coaches.md). Length, axles (source x 1.9 and 8.1), van, roof height, windows, doors and the blunt end's posts keep the raster; the photographs decide the rest:

- posts and braces in the body's green (the raster's near-black lines are shadow), at the photographed places; no braces on the ends;
- the left side has no window between ducket and door (127-2, 462-3, 352), the right side has (940 7 206-2): the landmark L03 was dropped;
- the ducket has two face panes and glazed cheeks, 2.05 to 3.0 m over the rail; R07 and L07 now compare the front pane, with a tolerance of 2.6 px in height;
- wheels of 1.0 m, not 0.8 m; the side ends at 1.0 m over a dark frame.

## Running number

`30 54 940 5 127-2`, read from the photograph (the check digit fits). There it stands with the later class `Da-k` and owner `CZ-ČDC`; the model writes `Ds-k` and `ČSD`, the same van before 1983. That combination is inferred, no photograph of it was found.

## Measurement record

`native/landmarks.json` holds 21 native pixel-edge boxes with their model scopes, tolerances and uncertainty; `native/baseline.json` is the first authored geometry's measurement. [COMPARISON.md](COMPARISON.md) lists the residuals and the model revision.

## Photographs

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-ceske-drahy-caboose.jpg` | České dráhy - caboose.JPG | https://commons.wikimedia.org/wiki/File:%C4%8Cesk%C3%A9_dr%C3%A1hy_-_caboose.JPG | Pudelek (Marcin Szala) | CC BY-SA 3.0 | the unit modelled, 30 54 940 5 127-2: platform end and left side, three-quarter: ducket, braces, windows, lettering, chimney, platform rails and steps, running gear |
| `photo-vagon-da-k.jpg` | Vagón Da-k.jpg | https://commons.wikimedia.org/wiki/File:Vag%C3%B3n_Da-k.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | sister 940 5 462-3 from the platform end, left side: platform end wall and rails, ducket roof, steps, brake hoses |
| `photo-vagon-da-k-01.jpg` | Vagón Da-k (01).jpg | https://commons.wikimedia.org/wiki/File:Vag%C3%B3n_Da-k_(01).jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | the same 940 5 462-3 from the blunt end, left side seen square: door with its centre post, brace, end posts, underframe |
| `photo-pribram-nadrazi-vagon-cd-cargo.jpg` | Příbram, nádraží, vagón ČD Cargo.jpg | https://commons.wikimedia.org/wiki/File:P%C5%99%C3%ADbram,_n%C3%A1dra%C5%BE%C3%AD,_vag%C3%B3n_%C4%8CD_Cargo.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | sister 940 5 352 from the blunt end above: roof seams, end wall posts, side footboard, battery box |
| `photo-vuz-da-k-beroun.jpg` | Vůz Da-k, Beroun.jpg | https://commons.wikimedia.org/wiki/File:V%C5%AFz_Da-k,_Beroun.jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | sister 940 7 206-2, the right side: its three windows, braces, end wall |
