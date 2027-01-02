# NYC 20th Century Limited (1938)

**Covers** - `proc-vehicle-nyc-20th-century-limited`, the cars Henry Dreyfuss styled for the New York Central's New York - Chicago train: what makes them recognisable, the four cars, measures, what differs from the real ones and the tests.
**Code** - `generator/nycCentury.ts` (layout, paint, distant model, `NYC_CENTURY_DESIGNS`), `generator/nycCenturyParts.ts` (end fairings, lounge end, truck, lettering, roof, underframe), `test/nycCentury.test.ts`, `assets/nyc-20th-century-limited/`
**See also** - [us-steam.md](us-steam.md) (the J-3a Hudson that pulled it), [world-coaches.md](world-coaches.md) (the coach kit), [pioneer-zephyr.md](pioneer-zephyr.md), [loading-gauge.md](loading-gauge.md), [the source notes](../../assets/nyc-20th-century-limited/SOURCES.md)

## The cars

They couple behind `proc-vehicle-nyc-hudson` and its tender, whose greys they share. `unit`:

| value | car | windows | berths or seats |
|---|---|---|---|
| `sleeper` (default) | Imperial Court: 4 compartments, 2 drawing rooms, 4 double bedrooms | 13 on the rooms' side, 9 along the corridor | 22 |
| `roomette` | Cascade Valley: 10 roomettes, 5 double bedrooms | 9 | 20 |
| `dining` | dining car 680 | 6 in the dining room, 6 small ones at the kitchen | 38 |
| `observation` | Manhattan Island: master room, bedroom, bar, two lounges | 11 and two curved ones a side | 36 |

There is no `train` value: the real cars coupled freely, so a player couples them.

## What makes them recognisable

- **Side**: a dark band through the windows with two aluminium stripes between them, a fine bright line at the eaves and one
  over the skirt; PULLMAN spaced out along the letterboard, the car's name small under the band.
- **Ends**: smooth full-width fairings over the gangways; the vestibule plain grey, without the band.
- **Below**: a skirt leaning in between the trucks, cut in round arches over them; bright roller-bearing covers.
- **Lounge end**: half an ellipse in plan under a domed roof, the band and stripes running on round it between tall curved
  windows; a flat door panel with the square lighted sign "20TH CENTURY LIMITED", two rails over it, a dark platform, and a teardrop marker lamp
  under each eave; a radio aerial along the roof.

## Measures

| measure | value |
|---|---|
| over the couplers; body; truck centres; wheelbase | 25.9; 25.2; 18.14 (observation car 17.77); 2.59 m |
| width; eaves; crown | 3.05 (3.18 over the handrails); 3.47; 4.11 m |
| lounge end | 1.5 m deep |

## Deviations

- Only the sleeper's two sides are each from a photograph. The other cars show the photographed side on both.
- The observation car's windows are placed to about 0.5 m; the diner's from its unpainted shell, its lettering after the railroad's other diners.
- No photograph shows the greys in colour: they are the Hudson's tender's.
- Overall sizes and weights are the usual ones of Pullman-Standard's lightweight cars. The Century club car, the 17-roomette City and the
  13-bedroom County sleepers and the mail car are not drawn.

## Tests

`test/nycCentury.test.ts`: published length and gauge, windows a side, doors, the stripes round the tail, the sign, wheels on the rail, budget, overlaps, distant model.
