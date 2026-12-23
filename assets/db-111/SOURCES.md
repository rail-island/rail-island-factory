# DB 111 source references

**Covers** - provenance of the native vlakosimdb files, dimensions and their sources, the coordinate conversion and reconstruction choices.
**Code** - `generator/db111.ts`, `generator/db111Body.ts`, `generator/db111Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) | Livery value |
|---|---|---|---|
| `native/db_111/` | `db_111` | Karola Meyer | `db111` (default) |
| `native/db_111_bb/` | `db_111_bb` | Karola Meyer | `db111Bb` |
| `native/db_111_s/` | `db_111_s` | Karola Meyer | `db111S` |

## Photographs

From Wikimedia Commons, the licence read on each file's page (two older ones: [PHOTOS.md](PHOTOS.md)).

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-111-143-4-auf-werksprobeahrt-im-bw-gieenscan-140123-0075.jpg` | 111 143-4 auf Werksprobeahrt im Bw GießenScan-140123-0075.jpg | https://commons.wikimedia.org/wiki/File:111_143-4_auf_Werksprobeahrt_im_Bw_Gie%C3%9FenScan-140123-0075.jpg | Mariolu04 | CC BY-SA 4.0 | the front nearly square on, the S-Bahn livery, its number, red pantographs, the coupling and hoses |
| `photo-db-111-017-0.jpg` | DB 111 017-0.jpg | https://commons.wikimedia.org/wiki/File:DB_111_017-0.jpg | ANKAWÜ | CC BY-SA 3.0 | the cab corner close up: door, handrails, steps, window, springs (another livery) |
| `photo-111-224.jpg` | 111-224.jpg | https://commons.wikimedia.org/wiki/File:111-224.jpg | Benedictus | CC BY-SA 3.0 | the whole side: grilles, windows, badge, lettering, roof equipment (ozeanblau-beige, red pantographs) |
| `photo-111-111-luetzel-03042010.jpg` | 111 111 Luetzel 03042010.JPG | https://commons.wikimedia.org/wiki/File:111_111_Luetzel_03042010.JPG | Total number of my uploaded files: 1116 | CC BY-SA 3.0 | verkehrsrot from ahead and the side: bands, badges, underframe |
| `photo-krupp-111-123.jpg` | Krupp 111 123.jpg | https://commons.wikimedia.org/wiki/File:Krupp_111_123.jpg | Manfred Kopka | CC BY-SA 4.0 | the bare bodyshell: nose, cut-out, screen openings |
| `photo-db-111109-5.jpg` | DB 111109-5.jpg | https://commons.wikimedia.org/wiki/File:DB_111109-5.jpg | Foto: Peter Wittmann | CC BY-SA 3.0 | ozeanblau-beige in service |
| `photo-br-111-147-imgp7151.jpg` | BR 111 147 IMGP7151.jpg | https://commons.wikimedia.org/wiki/File:BR_111_147_IMGP7151.jpg | Smial | CC BY-SA 2.0 de | verkehrsrot front: number 111 147-5, white field, badge, rectangular buffers |

## Dimensions

From de.wikipedia (DB-Baureihe 111): 16.75 m over the buffers, 7.9 m between
the pivots, 3.4 m bogie wheelbase, 11.3 m total, 1.25 m wheels, 3.13 m wide
(the model 3.09 m over its handrails, inside the 3.1 m loading gauge), 4.489 m
high; 227 built (111 001-227); the S-Bahn units 111 111-188 in orange and kieselgrau.

## Measured on the photographs

Five photographs (111 147, 143, 111, 017 and 224) were solved together, their
cameras and about 25 stations of the locomotive at once, held by the published
length, pivots and wheels: residuals about 1.5 px. The 111 174 view was then fitted to
these stations. Metres from the middle and over the rail:

- **Nose**: tip 7.71, nearly flat across with rounded corners 0.9 m deep in the side view, upright to 2.5 and
  leaning back above; the side leans in above 1.77; roof crown 3.88.
- **Front**: lower lamps 0.883 off the middle at 1.565, the upper at 2.632; badge at 2.045 (2.265 in
  ozeanblau-beige, clear of the blue); white fields 0.243 to 1.137 out, 1.89 to 2.20 up.
- **Side**: grilles 2.657, 3.85 and 5.11 (2.767 to 3.475 up); handrails 5.344 and 6.11; cab window 6.22 to
  6.764; the light line at 1.145; the apron's slant from 6.36 to 6.88.
- **Paint**: verkehrsrot over a grey sill to 1.48 with a grey band 2.755 to 3.48 between the doors; blue to
  1.935; orange 1.775 to 2.768.

Estimated, not measured: the insides of the bogies, the underfloor behind its containers and
the roof insulators' exact places.

## The native drawings

Used by the first model, now only by the comparison (`native/landmarks.json`). Every canvas 0.1 m a pixel; the
body spans 0.45 .. 16.28 m of the 17 m canvas: column px -> x = (83.65 - px) / 10, row r -> y = 6.0 - r / 10.
Lengths and paint agree with the photographs; the plan (`alongy`), a wedge 0.88 m deep, the grilles that
run on to the windows and the parted windscreens do not, and each landmark's tolerance says by how much.

## Running numbers

- 111 147-5: photographed in verkehrsrot (photo-br-111-147-imgp7151.jpg).
- 111 174-9: photographed in ozeanblau-beige (photo-111-174-blue-beige.jpg).
- 111 143-4: photographed in the S-Bahn's livery (the photo-111-143-4 file).
