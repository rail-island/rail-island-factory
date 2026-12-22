# DB Regio double-deck coach source references

**Covers** - provenance, coordinate conversion, measurements, dimensions and reconstruction choices of the parametric `veh-db-dosto`: the photographs it is drawn from and the three vlakosimdb coaches it began as.
**Code** - `generator/dbDoubleDeck.ts`, `generator/dbDostoFace.ts`, `generator/dbDostoParts.ts`, `generator/germanCoaches.ts`, `native/<key>/landmarks.json`.
**See also** - [photos](PHOTOS.md), [German coaches](../../docs/models/german-coaches.md), [CSD coaches](../../docs/models/csd-coaches.md) (the shared builder and the comparison method), [Bmo double-deck coach](../../docs/models/bmo-double-deck.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directories `db/train/coach/<key>/`, all by Karola Meyer:

| key | vlakosimdb title | design parameters |
|---|---|---|
| `db_ds_re1` | DB DS Re 1Kl | `variant=firstClass` |
| `db_ds_re2` | DB DS Re 2Kl | `variant=secondClass` (the default) |
| `db_ds_re2_s` | DB DS Re 2Kl S | `variant=drivingTrailer` |

Each `native/<key>/` keeps the unchanged `vehicle.xml` (Windows-1250), the simplemodel `index.xml` and the original BMPs (`x_both`, `x_both1`, `y_dec`, `z_both`, 0.1 m a pixel), with `landmarks.json` and `baseline.json`. No 4x texture was used or copied.

## What the XML says

- One section for all three: 3.0 m wide up to 3.4 m, then the upper deck's sloped walls to (1.0, 4.3) and the roof to 4.8 m, which the elevation cuts at 4.6 m (the model cuts the section there). The XML's left roof point is (-1.0, 4.2), the right (1.0, 4.3); the model keeps the section symmetric at 4.3 m.
- re1 and re2: the body from 0.2 to 26.6 m on a plain 3.0 m plan; the elevation's chamfered bottom corners are the underframe. The model adds buffers to 0 and 26.8 m.
- re2_s: the body from 0 to 26.8 m with the cab at the far end: the elevation rises from (26.8, 1.1) to (26.7, 2.0), slopes the windscreen back to (26.2, 3.3) and the roof to (24.8, 4.6).
- Colorizes: `z_both` paints both sides with u along source x; `x_both` both ends of re2; re1 both ends with `x_both1`; re2_s its x = 0 end with `x_both1` (a gangway end) and its cab with `x_both`.

The model is source `(x - 13.4, y, z)` for re1 and re2. The re2_s side texture is the re2 layout drawn two pixels toward x = 0 (its body starts at 0 instead of 0.2 m), so the builder works in re2 columns, adds 0.2 m to re2_s source x and centres the coach at 13.6 m in those coordinates: the comparison's re2_s centre is 13.4 m in its own.

## What the BMPs say

- Paint: grey roof above 4.1 m, red down to 3.1 m, a white line 3.0..3.1 m (yellow over the double-deck section on re1, columns 52..215, and re2_s, its columns 72..191: the 1st class upper deck), red to 0.9 m, and under the dropped centre a white 0.7..0.9 m and grey 0.5..0.7 m stripe; the single-level ends carry the white stripe at 0.9..1.1 m.
- The lower deck drops from 0.9 m to 0.5 m between columns 51..55 and 213..217 (re2), as on the Bmo.
- Windows (connected components of the dark frame pixels): ten upper-deck windows (rows 10..18, 3.1..4.0 m, on the sloped wall; the outer two narrower), six lower-deck windows (rows 31..39) and three end-section windows (rows 20..28) on re1 and re2, two on re2_s whose x = 0 end carries a grille panel instead.
- Doors at columns 56..72 and 195..211 (rows 23..44, down to the dropped floor), two windows each.
- The class numerals: "2" beside the doors on the lower deck (rows 32..38), "1" on the upper deck of re1 and re2_s (rows 11..17). The destination display (columns 119..131 on re1/re2, 134..146 on re2_s; rows 23..26), the DB logo (re1 columns 79..86, re2_s 181..188), red-outlined hatches (re1/re2 columns 245..261, re1's service hatch 12..19) and re2_s's grille panel (columns 4..20, two louvre groups per side).
- Ends: a gangway door with two windows in the black gangway field, red lamps at columns 2..4 and 24..26 (1.65 m), buffers. The cab (`x_both` of re2_s): the windscreen frame columns 6..24 rows 20..33 with the glass 1.8..2.6 m and the destination display above it, head lamps at columns 7..8 and 22..23 (1.45 m).
- Bogies painted at about 3.3 and 23.5 m.

## Which build

"Dosto 94" (Waggonbau Goerlitz / DWA, 1994-1997): the coaches DBz 751 and DABz 756 and the driving trailers
DBbzf 761 and DABbzf 762 with the angular ("third") head and Goerlitz VIII bogies (de.wikipedia.org
"Bombardier-Doppelstockwagen"). The drawing's driving trailer, with ten upper windows at an even pitch and
a 1st class upper deck, is the 762 photographed at Luetzschena; the 761 of the Freiburg, Giessen and
Nienburg photographs has the same cab but eight upper windows, one apart from the other seven. The model
is the 762.

## Dimensions

From de.wikipedia.org "Doppelstockwagen" and "Bombardier-Doppelstockwagen": 26.8 m long, 4.60 m high and
2,780 mm wide. The model: 26.8 m over buffers (the driving trailer 27.2 m, kept from the first model), 4.61 m
high, 2.78 m wide over the body, bogies 20.0 m apart with 2.5 m wheelbase and 920 mm wheels (342 px/m on
the bogie photograph).

## Measured on the photographs

A projective fit of the 762's and the 751's sides (known: length, height, bogie centres) confirms the
drawing's places along the coach to 0.1 m and gives the heights: white foot band 0.96 - 1.20 over the
bogies and 0.79 - 1.03 between them, grey sole 0.52 - 0.79, lower windows 1.10 - 2.03, end windows
2.24 - 3.13, light line 3.04 - 3.20, upper windows 3.24 - 4.07, eave 4.13, doors 0.55 - 2.84.
The cab, back from its tip on the centre line: 0 at 1.69 m (the crease), 0.36 at 2.36 (the screen's foot),
0.98 at 3.43 (its head), 1.27 at 3.92 (over the display), 2.3 at the crown.

## Choices and deviations

- The places along the coach are the drawing's; everything else is the photographs'. The comparison with
  the drawing is retired (COMPARISON-*.md give the reason).
- The 762's far side is not photographed: its air intake is the Giessen 761's, on the same side.
- The 1st class coach is drawn after the 751 and the 762: only its blurred neighbour in the 751's
  photograph shows one. Its roof louvres are the ones on the Gronau coach.
- The gangway door, its window and plate follow the mint coach of a sister build and the Gronau photograph.
- `DOSTO_NUMBERS`: the 762's `50 80 80-35 367-7` is read on its photograph, the 751's 26-35 241 on the file's
  title; the 756's `50 80 36-35 052-0` is illustrative. All check digits are valid.
- Left out: small inscriptions, the uncoupler and brake cocks' labels, a second pair of roof vents, the
  steps under the cab, the tail signal brackets seen on some 761s.

## Photographs

The first four files' records are in [PHOTOS.md](PHOTOS.md); these were added for the redraw.

| file | Commons title | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-driving-trailer-side-hoellentalbahn.jpg` | Hoellentalbahn doppelstockwagen.jpg | https://commons.wikimedia.org/wiki/File:Hoellentalbahn_doppelstockwagen.jpg | Siegfried Wessler | CC BY-SA 2.0 de | the driving trailer's side: nose rake, cab window, cheeks |
| `photo-dbpza-751-4-side.jpg` | 26-35 241 DBpza 751,4.jpg | https://commons.wikimedia.org/wiki/File:26-35_241_DBpza_751,4.jpg | InterCity 2063 | CC BY-SA 4.0 | the 2nd class coach's side: windows, doors, signs, lockers, hatches, number |
| `photo-dabpbzfa-762-luetzschena.jpg` | J39 616 Hp L(u umlaut)tzschena, DABpbzfa 762.jpg | https://commons.wikimedia.org/wiki/File:J39_616_Hp_L%C3%BCtzschena,_DABpbzfa_762.jpg | Falk2 | CC BY-SA 4.0 | the driving trailer drawn: cab, lamps, side, 1st class stripe, number |
| `photo-driving-trailer-giessen-2010.jpg` | Gie(sharp s)en Regionalexpress Bahnhof01 2010-02-27.jpg | https://commons.wikimedia.org/wiki/File:Gie%C3%9Fen_Regionalexpress_Bahnhof01_2010-02-27.jpg | KlausFoehl | CC BY-SA 3.0 | the 761's cab from the other side at eye level, buffers, air intake |
| `photo-coach-end-gronau.jpg` | BV-Gronau - Bahn(u umlaut)bergang Vilbeler Stra(sharp s)e, Zugende in der Mitte.jpg | https://commons.wikimedia.org/wiki/File:BV-Gronau_-_Bahn%C3%BCbergang_Vilbeler_Stra%C3%9Fe,_Zugende_in_der_Mitte.jpg | ManuelB701 | CC0 | a red coach's end: rollers, grey rim, roof louvres |
| `photo-coach-end-mint.jpg` | Bf Lr, DABpz 751.jpg | https://commons.wikimedia.org/wiki/File:Bf_Lr,_DABpz_751.jpg | Falk2 | CC BY 3.0 | the end door, its window and lamps (a sister build in mint) |
