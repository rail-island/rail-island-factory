# DR 243 / DB 143 / 112 source references

**Covers** - provenance of the native vlakosimdb files and the photographs, dimensions, what was measured, and the running numbers.
**Code** - `generator/dr243.ts`, `generator/dr243Body.ts`, `generator/dr243Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) | Livery value |
|---|---|---|---|
| `native/dr_243/` | `dr_243` | Karola Meyer | `dr243` (default) |
| `native/db_143/` | `db_143` (S-Bahn) | Karola Meyer | `db143` |
| `native/db_143vr/` | `db_143vr` | Karola Meyer | `db143vr` |
| `native/db_112/` | `db_112` | Karola Meyer | `db112` |

`db_143 007` (Florian Wassmann) is archived in the game and was left out.

## Dimensions

From de.wikipedia (DR-Baureihe 243): 16.64 m over the buffers, a 15.34 m body,
8.5 m between the pivots (8.4 m on the 112), 3.3 m bogie wheelbase, 1.25 m
wheels, 3.12 m wide, 3.98 m high. The DR 212 / DB 112 is the related design on
the same body (other gearing, 8.4 m pivots), so vlakosimdb's `db_112` is a
livery of this design.

## Coordinates and profiles

Every canvas 0.1 m a pixel; the body spans 0.6 .. 16.0 m of the 17 m canvas and
the texture is centred on column 84: column px -> x = (84 - px) / 10, row r ->
y = 6.0 - r / 10.

These are the drawing's own; where it disagrees with the photographs the model
follows the photographs (each landmark's `uncertainty` names the one).

## Measured on photographs

One set of dimensions and four cameras were solved together over
photo-143-837, photo-bf-freiburg-breisg-143-617, photo-243-864 and
photo-243-243 (rms 1 to 4 px, the length over the buffers and their spacing
given); the camera of the 112 171 photograph was then solved on that body.
Heights over the rail:

- **Body**: 2.94 m wide, upright from 1.03 m to 3.57 m, then the slanting roof
  edge to 3.9 m; both sides are drawn alike.
- **Front**: upright to a crease at 2.38 m, 0.11 m back at the screens' head;
  both panes in one frame 2.33 m wide, 2.70-3.54 m; the third headlamp at
  2.52 m, 0.21 m across; round lamps 0.32 m across at 1.79 m, white 1.00 m and
  red 0.63 m from the middle; the white band 1.61-1.96 m; the grated step at
  1.43 m; the open foot below 1.25 m, 2.26 m wide.
- **Sides**: thirteen ribs from 1.79 to 3.36 m between x = -4.5 and 4.5, the
  door x 4.56-5.17, the cab window x 6.20-6.97, louvres x 2.75-5.56,
  -0.60-0.76 and -5.52 to -2.64 with closed sheets between them.
- **Roof**: post insulators in pairs at x 2.55, 0.95, -0.7 and -2.15, 4.55 m high.
- **Running gear**: three coils in a row at the pivot (0.36-1.0 m), one at each
  axle beside its damper; two ploughs 0.14-0.5 m, 0.9 m apart.

Guessed: the 112's underside and buffers (dark on every free photograph of it,
drawn as the 243's), the transformer's shape and the roof walk.

## Running numbers

- 243 864-6: photographed in DR livery (photo-243-864.jpg).
- 143 617-9: photographed in S-Bahn paint (photo-bf-freiburg-breisg-143-617.jpg).
- 143 837-3: photographed in traffic red (photo-143-837.jpg).
- 112 171-4: photographed in orient red with the bib (photo-20-11-94-furstenwalde-spree-112-171-32181680603.jpg).

## Photographs

photo-243-864.jpg and photo-243-243.jpg are described in [PHOTOS.md](PHOTOS.md); the others:

| File | Title | URL | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-bf-freiburg-breisg-143-617.jpg` | Bf Freiburg (Breisg.), 143 617.jpg | https://commons.wikimedia.org/wiki/File:Bf_Freiburg_(Breisg.),_143_617.jpg | Falk2 | CC BY 3.0 | front, right-hand side, roof and S-Bahn paint of 143 617-9; a solved camera |
| `photo-112-139-flickr-8252334406.jpg` | 112 139 (Flickr 8252334406).jpg | https://commons.wikimedia.org/wiki/File:112_139_(Flickr_8252334406).jpg | Torsten Maue from Magdeburg, Deutschland | CC BY 2.0 | the 112: the other side (advertising paint) |
| `photo-143-837.jpg` | 143 837.jpg | https://commons.wikimedia.org/wiki/File:143_837.jpg | Thomas Wolf (Der Wolf im Wald) | CC BY-SA 2.5 | front, side, roof, running gear and traffic red of 143 837-3; a solved camera |
| `photo-hugh-llewelyn-143-606-5699547257.jpg` | Hugh llewelyn 143 606 (5699547257).jpg | https://commons.wikimedia.org/wiki/File:Hugh_llewelyn_143_606_(5699547257).jpg | Hugh Llewelyn | CC BY-SA 2.0 | traffic red on a sister, the front |
| `photo-oberhausen-west-dr-243-179-china-trein-51955842937.jpg` | Oberhausen West DR 243 179 China trein (51955842937).jpg | https://commons.wikimedia.org/wiki/File:Oberhausen_West_DR_243_179_China_trein_(51955842937).jpg | Rob Dammers | CC BY 2.0 | DR red in service, the side and roof |
| `photo-dbag-143-stromabnehmer.jpg` | DBAG 143 Stromabnehmer.jpg | https://commons.wikimedia.org/wiki/File:DBAG_143_Stromabnehmer.jpg | Gerhard Jacobs Gerhard de | CC BY-SA 3.0 | the single-arm pantograph and its insulators |
| `photo-112-139-flickr-7899824286.jpg` | 112 139 (Flickr 7899824286).jpg | https://commons.wikimedia.org/wiki/File:112_139_(Flickr_7899824286).jpg | Torsten Maue from Magdeburg, Deutschland | CC BY 2.0 | the 112: body and running gear (advertising paint) |
| `photo-16-02-97-koln-hbf-112-167-32965209730.jpg` | 16.02.97 Köln Hbf 112.167 (32965209730).jpg | https://commons.wikimedia.org/wiki/File:16.02.97_K%C3%B6ln_Hbf_112.167_(32965209730).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | the 112 in orient red with the white bib |
| `photo-20-11-94-furstenwalde-spree-112-171-32181680603.jpg` | 20.11.94 Furstenwalde (Spree) 112.171 (32181680603).jpg | https://commons.wikimedia.org/wiki/File:20.11.94_Furstenwalde_(Spree)_112.171_(32181680603).jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 112 171-4: bib, single lamps, badge and number; a solved camera |
