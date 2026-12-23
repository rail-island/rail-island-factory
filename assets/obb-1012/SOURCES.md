# OBB 1012 source references

**Covers** - the photographs and what was measured on them, provenance of the native vlakosimdb files, dimensions and their sources, the coordinate conversion and reconstruction choices.
**Code** - `generator/obb1012.ts`, `generator/obb1012Body.ts`, `generator/obb1012Under.ts`, `generator/mainlineComparison.ts`, `native/landmarks.json`.
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/mainline-electrics.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/electric/<model>/model/`, unchanged. No `_4x` or other
enhanced texture was used or shipped.

| Folder | vlakosimdb model | Author (index.xml) |
|---|---|---|
| `native/` | `obb 1012` | Karola Meyer |

## Dimensions

From de.wikipedia (OBB 1012): 19.30 m over the buffers, 2.8 m bogie wheelbase;
three prototypes of 1996 (SGP, Siemens, ELIN, ABB), sold to Hector Rail in 2007.
Wheels (1.15 m) assumed from the contemporary OBB 1016 data sheet; the pivots
(10.3 m apart) are measured, see below.

## Coordinates and profiles

The side BMP is 193 x 58 pixels on 18 x 6 m; the native body spans 0.4 .. 17.6
m, 17.2 m against the real one's 18.3 m, so x is scaled by 1.064: column px ->
x = (96.5 - px) * 0.09923, row r -> y = 6.0 - r * 0.10345. The end BMP is 30 x
60 on 3 x 6 m.

These are the native drawing's coordinates only (`native/landmarks.json`). Its long
sloping wedge of a nose, wide lamp boxes and tall windscreen disagree with every
photograph, so the model follows the photographs and the landmark tolerances state
by how much each native box is off.

## Photographs

All from Wikimedia Commons, the licence read on each file's page. All show the
three locomotives of the class: 1012 001 and 002 in OBB service, and Hector Rail
141 003, the former 1012 003 (same body, other paint).

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-1012-001-front34.jpg` | Eisenbahnfoto sl 00111.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00111.jpg | Stefan.lefnaer | CC BY-SA 3.0 | three-quarter view: livery, number 1012 001-2 |
| `photo-1012-001-front.jpg` | Eisenbahnfoto sl 00227.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00227.jpg | Stefan.lefnaer | CC BY-SA 3.0 | the front: brow, screen, emblem, number, lamps, plough |
| `photo-1012-001-cab-side.jpg` | Eisenbahnfoto sl 00112.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00112.jpg | Stefan.lefnaer | CC BY-SA 3.0 | the nose's profile, red sweep, window, skirt, bogie, pantograph |
| `photo-1012-rear-cab-side.jpg` | Eisenbahnfoto sl 00113.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00113.jpg | Stefan.lefnaer | CC BY-SA 3.0 | the other end's side with the door |
| `photo-1012-002-front34.jpg` | Eisenbahnfoto sl 00228.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00228.jpg | Stefan.lefnaer | CC BY-SA 3.0 | slats, side emblem, roof grilles, folded pantograph, coupling |
| `photo-1012-line.jpg` | Eisenbahnfoto sl 00711.jpg | https://commons.wikimedia.org/wiki/File:Eisenbahnfoto_sl_00711.jpg | Stefan.lefnaer | CC BY-SA 3.0 | the whole locomotive on the line |
| `photo-hectorrail-141-003-front34.jpg` | Hectorrail 141 003-4 2010-05-19 Hallsberg.jpg | https://commons.wikimedia.org/wiki/File:Hectorrail_141_003-4_2010-05-19_Hallsberg.jpg | Peter Rabijns | CC BY 2.0 | the front in even light: corners, plough, buffers |
| `photo-hectorrail-141-003-side.jpg` | S - HR - 3.1. 141 003-4 - 2010-05-19 - Hallsberg (2) (15616190410).jpg | https://commons.wikimedia.org/wiki/File:S_-_HR_-_3.1._141_003-4_-_2010-05-19_-_Hallsberg_(2)_(15616190410).jpg | BB.12069 | CC BY 2.0 | the whole side: every station along it |

## Measurements

One set of stations and five cameras were fitted together to 80 points of the five
sharpest photographs, held by the published 19.30 m over the buffers; the residuals
are 1 to 3 px on 1280 px wide pictures. Metres from the middle and over the rail.

- **Nose**: tip 9.22 at 1.95 up; 0.19 back at the screen's foot (2.56), 0.77 at
  the shoulder (3.425), 1.68 at the ridge (4.02): blunt below, about 32 degrees back above.
- **Front**: screen 2.09 wide, 2.64 to 3.365; lamp clusters 0.455 to 1.01 from the
  middle, 1.72 to 1.858 up; red band 1.42 to 1.94.
- **Side**: white over grey at 1.285; slats to |x| 4.24; door 5.62 to 6.21 at the
  end on the viewer's left only; cab window 7.0 to 7.54, 2.6 to 3.25.
- **Running gear**: pivots at 5.15, jacking points at 5.15 and 7.68, skirt openings
  2.86 to 7.32, the skirt's bottom 0.42.

Guessed: the bogies' inner faces, the roof between the pantographs (seen only from
the side) and the number on the second end (taken as the first's).

## Running number

1012 001-2, as painted on the nose and sides in the 1997 photographs.
