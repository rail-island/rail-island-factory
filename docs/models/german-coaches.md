# German coaches

**Covers** - the German passenger coaches transferred from vlakosimdb: the DB n-Wagen (six vlakosimdb coaches, built as the `unit` x `livery` coach cars of `veh-db-628`), the DB Regio double-deck coach (`veh-db-dosto`) and the DR double-deck coach in the Berlin livery (`veh-dr-sbahn-berlin`); their sources, builders, choices, the native comparison and tests.
**Code** - `generator/germanCoaches.ts`, `generator/dbNWagen.ts`, `generator/db628.ts` (the n-Wagen's design), `generator/dbDoubleDeck.ts`, `generator/dbDostoFace.ts`, `generator/dbDostoParts.ts`, `generator/drDoubleDeck.ts`, `generator/drDoubleDeckFace.ts`, `generator/germanCoachParts.ts`, `generator/csdCoachParts.ts`, `test/germanCoaches.test.ts`, `test/face-db-dosto.test.ts`, `assets/db-n-wagen/`, `assets/db-dosto/`, `assets/dr-sbahn-berlin/`
**See also** - [foreign-units.md](foreign-units.md) (the DB 628 design the n-Wagen belong to), [csd-coaches.md](csd-coaches.md) (the shared `Coach` builder, coordinates, the comparison method), [bmo-double-deck.md](bmo-double-deck.md) (the CSD member of the Goerlitz double-deck family), [parameters.md](parameters.md), [vehicles.md](vehicles.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

All three are rigid (one GLB node) and inside the coach budget (6,700 to 7,500
triangles; the DB double-deck coaches 11,200 and their driving trailer 15,600). The DB
Regio and DR double-deck coaches are `category: "Rail vehicles"`, `group: "coach"`
(`COACH_CATALOG`), registered as one family in `generate.ts` (`GERMAN_COACHES`).
The n-Wagen is no design of its own: the game runs its six coaches as the DB 628's
sets (the mint 628 with the iv coaches, the red 628vr with the vr ones), so
`dbNWagen.ts` builds them as the coach cars of `veh-db-628` (`unit` bn, abn, bdnrf;
the 628's `livery` mint paints them iv, red paints them vr), filed with the 628 as
a diesel unit ([foreign-units.md](foreign-units.md)). The source revision is
vlakosimdb `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`; all eleven vehicles are by
Karola Meyer.

| id | title | parameters (vlakosimdb) | over buffers | running gear |
|---|---|---|---|---|
| `veh-db-628` (the coach cars) | DB 628 | `unit`: `bn` (db_bnvr, db_bnvriv), `abn` (db_abnvr, db_abnvriv), `bdnrf` (db_bdnrf, db_bdnrfiv); `livery`: `red` (verkehrsrot, the n-Wagen's vr), `mint` (default; light grey, mint turquoise band, the n-Wagen's iv) | 26.4 m | bogies 19.0 m apart, 2.5 m wheelbase, 950 mm wheels |
| `veh-db-dosto` | DB Regio Double-Deck Coach | `variant`: `firstClass` (db_ds_re1), `secondClass` (default; db_ds_re2), `drivingTrailer` (db_ds_re2_s) | 26.8 m (driving trailer 27.2 m) | bogies 20.0 m apart, 2.5 m wheelbase, 920 mm wheels |
| `veh-dr-sbahn-berlin` | DR Double-Deck Coach (Berlin S-Bahn livery) | `variant`: `coach` (default; dr_sds_b), `drivingTrailer` (dr_sds_s, the DBmq) | 27.0 m | bogies 20.0 m apart, 2.5 m wheelbase, 900 mm wheels |

- **n-Wagen**: the 26.4 m local-service coach, 2.8 m wide (the XML plan), with two
  double doors, class plates or painted numerals in the piers, the DB logo, seven
  roof vents. `bn` 2nd class (14 windows), `abn` with the five wider-pitched 1st
  class windows between the doors and the yellow 1st class line, `bdnrf` the
  BDnrzf 740 driving trailer: the "Karlsruher Kopf" cab at -X (the XML's x = 0
  end, kept as the source has it) whose plan rounds from 1.05 m to 1.4 m half width
  and whose windscreens lean back on the XML's slope, a cab door, the luggage room's
  four-leaf folding door and a single door. The two liveries repaint one body:
  `vr` red with light grey stripes and doors, `iv` light grey with the mint
  turquoise window band and pastel line, the doors in the bands.
- **DB Regio double-deck coach**: the "Dosto 94" (1994-1997) in DB Regio red, drawn
  from photographs ([recognisable-trains.md](recognisable-trains.md) "db-dosto"): 2.78 m
  wide, the lower deck dropped to 0.52 m between the bogies, single-level end sections,
  the upper deck's windows bent round its curved walls, light grey plug doors with
  round-ended lights, class numerals, bicycle signs, a destination display. `firstClass`
  (DABpza 756) has the 1st class upper deck (yellow line, "1" numerals), `secondClass` is
  the DBpza 751, `drivingTrailer` the DABpbzfa 762 with the raked cab of the classes
  761/762 at +X: a two-pane windscreen under a full-width destination display, square
  lamp units and boxed buffers, a deep plough.
- **DR double-deck coach**: the Reichsbahn's Goerlitz double-deck single coach in the
  1987 Berlin livery (cream and dark red, a cream roof), drawn from photographs: the
  dropped lower deck, cream canopies over the doors, the DR emblem's dark red wings, the
  raised roof hatches; `drivingTrailer` the DBmq with its upright cab at -X: two rounded
  windscreens, a dark red gable round a centre lamp, an orange beam between large head
  lamps, plate buffers. vlakosimdb
  names them "DR S-Bahn Berlin"; they are loco-hauled coaches in the S-Bahn's colours,
  not S-Bahn units (the design id keeps vlakosimdb's name).

The source tree names each element: `body/<right|left>-side/window-<n>/frame`,
`.../upper-deck/window-<n>`, `.../door-<n>/outline`, `.../class-signs/sign-<n>`,
`<front|rear>-end/cab/windscreen`, `.../buffers/buffer-<n>`, `running-gear/bogie-<n>`.

## Sources and coordinates

Each folder keeps the native files per vlakosimdb key (`native/<key>/`: `vehicle.xml`,
`index.xml`, the original BMPs) with `landmarks.json` and `baseline.json`, a
`SOURCES.md` (what the XML and BMPs say, dimensions, choices) and a `PHOTOS.md`
(four Commons photographs each, CC BY, CC BY-SA or free use). The conventions are the
CSD coaches' ([csd-coaches.md](csd-coaches.md)): source `(x - centre, y, z)`, `z_dec`
the +Z side, 0.1 m a pixel. The colorize whose `dirs` comes first paints the x = 0
end. The double-deck driving trailer's side texture is its coach's layout two
pixels toward x = 0, so `dbDoubleDeck.ts` works in db_ds_re2 columns and shifts that
body 0.2 m (centre 13.6 m there, 13.4 m in its own canvas).

## How they are built

The bodies are `Volume`s of the shared `Coach` builder (`csdCoachParts.ts`): the XML
section scaled by the plan and clamped by the elevation, painted in bands; panels,
windows, doors, lamps, buffers, couplings and bogies are its primitives.
`germanCoachParts.ts` adds:

- `nosePanel`: a panel on a sloped nose, at each height on the face the clamped top
  sweeps between its stations (or on the end cap below it), kept `edge` metres inside
  the skin's width. The Karlsruher Kopf's windscreens, front panel and display, and the
  first double-deck cab used it.
- `noseTop`: adds a station wherever a sloped nose crosses a paint band's edge, and
  the volume's `trimCaps` drops the end caps of bands clipped away at the tip. Without
  them a band ran on from its last whole station to a 2 mm sliver at the next, a wedge
  standing ahead of the slope, and the clipped bands' caps floated at the tip as
  slivers (the regression test checks every band piece against the XML elevation).
- `dbLogo` (the DB "Keks": frame and letters, with a white field on a white band),
  `sideWindows` (a measured window list) and `skinNumeral` (a numeral that follows the
  skin over a section corner: the upper-deck "1").

## Choices and deviations

- Lengths: the n-Wagen and the DB double-deck coach have their published 26.4 m and
  26.8 m; the double-deck driving trailer 27.2 m (0.4 m over the published length, kept
  from its drawing's 26.8 m body); the DR coach
  27.0 m on its XML body (0.2 m over the published 26.8 m).
- Widths and heights follow the XML: the n-Wagen 2.8 m (published 2.825 m) and 3.9 m
  (4.05 m), the DR double-deck coach 3.0 m (2.78 m, as the Bmo) and 4.6 m. The DB
  double-deck coach has its published 2.78 m and the photographs' heights.
- Bogie pivots: 19.0 m (n-Wagen, published) and 20.0 m (double-deck; the BMPs paint
  20.2 m); wheel sizes are nominal (950 mm published; 920 and 900 mm assumed).
- Buffers keep the standard 1.75 m spacing; lamps are round lenses (the DB double-deck cab's in square units); the Karlsruher
  Kopf's lamps stay on its flat tip although the photographic end texture paints them
  on the rounded corners (those landmarks carry a 4.5-pixel tolerance).
- The DR coach takes only its places along the body from the BMPs; heights, paint, roof
  and both ends are the photographs' (`assets/dr-sbahn-berlin/SOURCES.md`).
- Running numbers: the n-Wagen's three are read from Commons file titles; the DB
  762's and 751's on a photograph and a file title, the 756's and the DR coaches' are
  illustrative (all check digits valid).
- Not modelled: small inscriptions, brake
  rigging; underframe boxes are generic.

## Measured comparison

Every vlakosimdb vehicle with its own geometry has a comparison (`GERMAN_TRANSFERS`,
measured by `csdCoachComparison.ts`): the three vr n-Wagen (the iv textures paint the
same boxes) and the two DR coaches. The three DB double-deck comparisons were retired
when that coach was redrawn from photographs: the places along it still agree with the
drawing, but its width, heights, cab, end and buffers were wrong
(`assets/db-dosto/COMPARISON-*.md` keep the old measurements and the reason). The boxes are connected
components of the frame pixels, door outlines from their edge and seam columns, and
the end details; tolerances are 1 pixel for windows and doors, 1.5 to 2 for numerals
and lamps, 2.5 for buffers. Mean absolute error over (left, top, width, height), in
percentage points of the canvas (`COMPARISON-*.md` in each folder):

| Vehicle | Boxes | Baseline (pp) | Final (pp) |
|---|---:|---:|---:|
| db_bnvr | 64 | 0.315 | 0.321 |
| db_abnvr | 64 | 0.303 | 0.223 |
| db_bdnrf | 59 | 0.487 | 0.497 |
| dr_sds_b | 66 | 0.290 | 1.280 |
| dr_sds_s | 68 | 0.242 | 1.385 |

The DR coaches moved away from the drawing on purpose: the photographs contradict its
heights and ends. The ABn improved when its painted numerals were drawn at their full 0.7 m height; the
n-Wagen end doors' windows moved 1 cm down off the door's top edge (flicker), the
Bdnrf's windscreen frames 5 mm up off the nose's corner. The largest residuals are
the buffer heads and the end canvases' 1-pixel lamps (one end pixel is 3.3 pp).
Regenerate with `pnpm exec tsx generator/csdCoachReport.ts db_bnvr db_abnvr db_bdnrf
dr_sds_b dr_sds_s`.

## Tests

`test/germanCoaches.test.ts`: the registration, parameters and their defaults; every
native box within its tolerance; length over buffers, axle positions, wheel size,
gauge and width for every compared vehicle; the n-Wagen's 2.8 m body, window counts
and cab (leaning windscreens, no gangway at the cab, the folding door's four windows);
the liveries repainting one body; the double-deck coaches' dropped floor and deck
window heights; `noseTop`'s extra stations; the DBmq's flat cab; valid running numbers and the triangle budget.
`test/face-db-dosto.test.ts`: the DB double-deck coach's cab, end, sides, running gear
and distant model.
The catalog sweep (`test/catalogSweep.ts`) covers determinism,
no flicker, envelope and GLB/JS agreement for the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)).
