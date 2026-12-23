# CSD 456.0 - sources

**Covers** - the provenance of `veh-csd-456-0`: the vlakosimdb files, the running number, dimensions, the photographs consulted.
**Code** - `generator/csd456.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_456_0` | `db/train/loco/steam/csd_456_0` | the locomotive |

## The class

CKD Prague built 27 engines in 1928-1932 on the lines of the 455.1: 446.001 - 446.013, renumbered 456.0 in 1930, then
456.014 - 456.027. Nickname "Krasin" after the icebreaker. The last, 456.021 and 456.025, ran at Louny until 1972. None
is preserved and no other railway had the type, so there are no sisters to photograph today.

Data (de.wikipedia, cojeco.cz, parniloko.wz.cz): 1'D2' h2t, 14,905 mm over the buffers, wheelbase 11,560 mm, drivers
1,625 mm (de.wikipedia 1,575), cylinders 600 x 720 mm, 13 bar, boiler axis 3,200 mm, 110 t in service, 1,650 hp
indicated (1,215 kW), 80 km/h.

## Running number

`456.025`: on the drawing and on three of the photographs below, 1971-72.

## Photographs and drawings

**No freely licensed photograph of the class was found** (Wikimedia Commons searched for 456.0, 446.0 and Krasin).
All of these are in copyright: consulted and measured, not stored.

| source | shows | used for |
|---|---|---|
| parniloko.wz.cz, `web/loko/rady/400/4560/4560.html` | dimensioned side drawing of 456.025 | every length and height |
| the same page | 456.025 at Louny with a train, colour (Jiri Maurenz) | front, star, plate, left side |
| the same page | 456.013, Martin 1969 (archive MDC) | right side |
| ostramo.parostroj.net, `vozidla/Krasin/456_025.jpg` | 456.025 front right, winter, colour | front, paint, tanks, casing |
| Zeleznicar 4/2019 (seznam.cd.cz), article by Miroslav Petr | 446.001 at the works 1928 | front, cylinder casing, lamps |
| the same article | 456.017 at Decin, 10 September 1969 | front right, pipes, rails, casing |
| the same article | 456.025 near Chrastany, August 1971 | rear, bunker, cab |
| the same article | an engine of the class from above, with a star | roof, front |
| obchod.cekul.cz, image 414 | CKD works photograph, right side | side, lining when new (not modelled) |
| obchod.cekul.cz, images 415, 416, and diskuze.modely.biz topic 759 | HO models; a report of red wheels on a colour photograph of 456.021 | wheel colour only |

Four cameras (446.001, 456.025 in colour, 456.017, 456.025 from the rear) were solved on the drawing's points, residuals
mostly 1 - 6 px; widths come from them, good to 3 - 6 cm. The drawing's "4260" over the chimney is a misprint: at its own
scale the chimney is 4.63 m high.

vlakosimdb disagrees: its engine is 0.8 m too low with 0.9 m carrying wheels. The drawing and the photographs win; the
comparison's tolerances are widened with the reason in `landmarks.json`.
