# DB V 100 / 212 source references

**Covers** - provenance of the three native models of the DB class 212, the dimensions, the coordinate conversion and the reconstruction choices.
**Code** - `generator/db212.ts`, `generator/db212Body.ts`, `generator/db212Under.ts`, `generator/smallDieselKit.ts`, `generator/smallDieselComparison.ts`, `native/landmarks.json`
**See also** - [photographs](PHOTOS.md), [comparison](COMPARISON.md), [the model's reference](../../docs/models/small-diesels.md)

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/loco/diesel/`, models
by Karola Meyer, unchanged: `db_212/` (old red, the default), `db_212bb/`
(ocean blue and beige) and `db_212nr/` (traffic red), each with
`vehicle.xml`, `x_both.bmp` (30 x 50), `y_dec.bmp`, `z_both.bmp` (140 x 50)
and `image.bmp`. The three `index.xml` are byte-identical; one copy is kept
in `native/db_212/`. The design is one body with a `livery` parameter.

## Where the photographs win

The model was first a transfer of these 0.1 m drawings. Photographs of 212
325-5, 212 364, 212 371-9, 212 314-9, 212 260-4 and V 100 2091 contradict
them, so the drawing is no longer followed in:

- **the cab**: 2.8 m long with three framed windows a side in the drawing;
  2.17 m with one wide window band parted by two slim posts, and a wide
  rounded pane either side of the stack, on the photographs;
- **the roof**: a slab 0.5 m deep in the drawing; a thin sheet arched across,
  its eaves drooping past the walls, on the photographs;
- **the hoods**: 2.0 m wide in the drawing; 2.16 to 2.32 m on the photographs,
  the engine's part wider than the radiator's, and no handrail along them;
- **the ends**: a grille on both in the drawing. The photographs show it on the
  long end only, two doors with a low louvre each on the short one;
- **the lamps**: white over red in the drawing, red over white on every photograph;
- **the light line**: 0.1 m higher on the photographs, and stopping at the
  corners of the radiator end, where the number stands (212 371-9).

The raster comparison keeps the eight boxes the photographs agree with (deck
line, hood, wheel, lamps, cab front pane, body line), seven with wider
tolerances; the other seven were dropped.

## Dimensions

From de.wikipedia (DB-Baureihe V 100): 12.30 m over the buffers (212 022
on; 12.10 m before), 4.275 m high, 6.00 m between the pivots, 2.20 m bogie
wheelbase, 0.95 m wheels.

## Coordinates and profiles

`colorize` maps `z_both` to 14 x 5 m and `x_both` to 3 x 5 m: 0.1 m a pixel.
Side column px -> x = px / 10 - 6.05 (the source's x, centred on the hoods),
row r -> y = 5 - r / 10; end column u -> z = 1.5 - u / 10 seen from ahead.

The heights and lengths below are measured on the photographs by fitting each
one's camera to the published wheelbase, buffers and height (`db212Body.ts`):

- **Hoods**: from 5.60 m (radiator end) to 4.95 m (door end) off the middle;
  deck at 1.45 m, light line 3.00..3.09 m, crown 3.36 m.
- **Cab**: 0.72 m to 1.45 m the other side of the middle, 2.96 m wide, leaning in
  from 3.13 m; windows 3.28..3.82 m; roof 3.87 m at the eaves, 4.22 m at the crown.
- **Stacks**: 4.275 m, the published height.

## Running numbers

DB computer numbers use the same check digit scheme as the CSD 1988 numbers.
Illustrative units photographed in each paint (PHOTOS.md): 212 325-5 (old
red), 212 364-4 (ocean blue), 212 260-4 (traffic red).

## Deviations

- Not on a photograph: the roof's fittings from straight above, and the left
  side of the short hood's small louvres in old red (taken from 212 260-4).
- vlakosimdb's 212 376-8 is photographed in ocean blue only. The traffic red
  locomotive is 212 260-4, which carried 714 010 on its cab and a light strip in
  place of the number over the radiator; the cab here shows 212 260-4.
- The lettering of the later owners and the department ("Netz Notfalltechnik") is left out.

## Photographs

The three older files are described in [PHOTOS.md](PHOTOS.md).

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-wittenberge-bw-v100-212-314-9.jpg` | Wittenberge BW V100 212 314-9.jpg | https://commons.wikimedia.org/wiki/File:Wittenberge_BW_V100_212_314-9.jpg | Radler59 (talk) | CC BY-SA 4.0 | side at near-true scale, running gear, roof, proportions (212 314-9; paint of its later owner EGP, shape only) |
| `photo-diesel-lok-utl-212-371-mit-rungenwagen-in-donaueschingen-202.jpg` | Diesel-Lok UTL 212 371 mit Rungenwagen in Donaueschingen (2025).jpg | https://commons.wikimedia.org/wiki/File:Diesel-Lok_UTL_212_371_mit_Rungenwagen_in_Donaueschingen_(2025).jpg | JoachimKohler-HB | CC BY-SA 4.0 | the radiator end in old red: line ends, number, lamps, buffer beam (212 371-9) |
| `photo-heidelberg-v100-v212-325-2019-04-17-13-50-08.jpg` | Heidelberg - V100 - V212 325 - 2019-04-17 13-50-08.jpg | https://commons.wikimedia.org/wiki/File:Heidelberg_-_V100_-_V212_325_-_2019-04-17_13-50-08.jpg | Photographs by Radosław Drożdżewski (User:Zwiadowca21) | CC BY-SA 4.0 | 212 325-5 head on: widths, cab outline, roof arch, door end |
| `photo-212-260-4-714-010-db-notfalltechnik-fulda-25-10-14-154879289.jpg` | 212 260-4 714 010 DB Notfalltechnik Fulda 25.10.14 (15487928939).jpg | https://commons.wikimedia.org/wiki/File:212_260-4_714_010_DB_Notfalltechnik_Fulda_25.10.14_(15487928939).jpg | Paul Smith from UK | CC BY 2.0 | traffic red: paint, left side, emblem, radiator end (212 260-4 as 714 010) |
