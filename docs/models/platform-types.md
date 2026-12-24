# Platform types

**Covers** - the `platform` set: the rail platforms the game lays along existing track as
station parts, the path frame they are drawn in, side platforms and islands, the
measurements the game builds with (widths, edge offset, rail distance, deck
height), the four types, the end ramps, the stairwells and exits, the gauge rule, walkways, the budget, the pins and the site preview.
**Code** - `generator/sets/platform.ts`, `generator/previews/platforms.ts`,
`generator/sets/registry.ts` (the `platform` entry), `generator/tokenPrices.ts`,
`generator/sets/pinCases.ts`, `test/sets.test.ts`, `test/setPins.test.ts`, `test/previews.test.ts`,
`test/platformSet.test.ts`
**See also** - [sets.md](sets.md), [station-types.md](station-types.md), [previews.md](previews.md),
[text.md](text.md), the game's `docs/gameplay/rail-platforms.md`

A rail platform is not a rectangle like a station: the player picks a start and an end on
existing track and the game lays the platform along it - straight or curved, level or
graded, on the ground, on a bridge or in a tunnel. A **one-rail** platform has a side
platform on each side of its track; a **two-rail** platform builds a second track beside the
first and lays an island between them. The set module says what a type is and draws it in a
frame the game bends along the track; the game finds the track, builds the second rail,
widens bridges and tunnels and makes the platform a part of a station.

## The path frame

- `s` runs **along** the platform, `0..length`, the arc length of the track's centreline.
- `u` runs **across**, from the platform's **edge**: on a side platform (`kind: "side"`) `u = 0`
  is the coping beside the track and `u` grows away from it, to the platform's width; on an
  island (`kind: "island"`) `u` is centred, `-width/2..width/2`, with a track beyond each edge.
- `y` is **up** from the track's base level, the rail bed the track's points stand on (the same
  base a station's `PLATFORM_HEIGHT` is measured from), so the deck top is `DECK_HEIGHT` (1.75).

`furnish(type, kind, length, width)` returns two lists:

- **strips** - a rectangle `u0..u1 x y0..y1` swept along the path from `s0` to `s1`: the deck,
  its paving, the coping, the safety line and tactile strip, a canopy's roof and fascia, the
  heritage valance. The game sweeps them along the track's exact curve and grade. A strip with
  `slope` is a ramp: its top climbs from `y0` at `s0` to `y1` at `s1` (`1`) or falls from `y1`
  to `y0` (`-1`) while its bottom stays at `y0`, a wedge. A strip with a `rise` is tilted across
  the platform: its section stands `rise` higher at `u1` than at `u0`, a slope of a roof.
- **items** - a short part centred at one `(s, u, y)`, `ss` along by `sy` up by `su` across,
  turned to the path's heading at `s`: lamps, benches, bins, columns, signs, shelters. Its
  `shape` is a box, a `cylinder`, `sphere` or `dome` (`sides` round, 8), a `gable` (a prism across
  the platform, its point up) or a `dagger` (a prism along it, its point down); `pitch` tilts it
  along the platform (positive lifts the +s end), `roll` across it (positive lowers the +u end).
  Preview and game turn an item into a box of the station set and mesh it with that set's
  `stationBoxMesh` (`platformItemBox`, `generator/previews/platforms.ts`).

A `detail` flag marks near-only pieces the far level drops.

## Measurements

`TYPE_META[type]` is what the game reads without drawing (`platform.meta.json` carries it):

| Field | Meaning |
|---|---|
| `sideWidth` | a side platform's width (a one-rail platform has two) |
| `islandWidth` | the island's width on a two-rail platform |
| `edgeOffset` | a track's centre to the platform edge: 4, half a station's rail row, so trains clear it as in a station |
| `railDistance` | the two tracks' centres apart on a two-rail platform: `islandWidth + 2 * edgeOffset` |
| `deckHeight` | the deck's top above the track's base (1.75) |

There is no steepest grade: a platform follows its track at any grade a rail may have.

`MIN_LENGTH` (30) is the shortest platform the game builds; there is no longest.

## The types

| Type | Side / island | What it is |
|---|---|---|
| `concrete` | 4 / 6 | bare concrete deck under lamps on bracket arms, a railing along a side platform's back (FREE) |
| `canopy` | 5 / 8 | the concrete deck under a steel butterfly roof: two slopes with a glazed band falling to a valley gutter on one row of columns, a beam up under each slope, light strips, a round clock (FREE) |
| `heritage` | 6 / 10 | brick paving under a gabled timber roof on cast-iron posts: tie beams, king posts and rafters, spandrel brackets, dagger boards along the eaves, lanterns hung from the beams, a round clock; globe lamps on the open deck |
| `glass_shelters` | 5 / 8 | glazed waiting shelters with white roofs and a bench inside, lamps on bracket arms between them |

Every type has paving joints every 6 studs, name boards between two posts, slatted benches with
armrests, bins, a ticket machine and, on a longer platform, a timetable case. A platform does not
know its track's number, so it draws none: the game shows its own tag.

The game's FREE accounts have the first two; the others are collected like station types and
priced in `generator/tokenPrices.ts`.

## Rules

- **The gauge.** Nothing leaves the platform's own span (`u0..u1`): `furnish` clips every strip
  and drops every item that would hang over a track, so the loading gauge holds on any curve.
  A part drawn a hair too wide is lost whole (a side platform's shelter roofs once were), so
  `test/platformSet.test.ts` counts the roofs.
- **End ramps.** Every type's deck runs down to the track's base over its last `END_RAMP`
  (3.5) studs at each end, a concrete wedge across the whole width (two `slope` strips), as an
  open-ended station platform does (`station.ts`, `RAMP_LENGTH`). The paving, coping, safety
  line and tactile strip stop where the ramps begin; no item stands on a ramp (`furnish` drops
  any that would), a canopy's covered run keeps 1.5 studs clear of them, and the walkway lanes
  end half a stud past them.
- **Stairwells.** Every platform is reached from below, as a station's are: a 7.4-stud well cut
  through the deck in its furniture strip (`wells`) - 1.45 to 1.55 wide along the back of a side
  platform, 1.4 down the middle of an island, 1 on an island narrower than 6 - with a six-step
  flight down from its +s end to a dark passage and a railing on posts round the other three
  sides. One on a platform shorter than 100 studs, two up to 300, then one more every 100, evenly
  along it; one moves up to 16 studs along to stand beside a glazed shelter. Lamps and canopy
  posts step aside for a well and the way in at its head; a bench, bin, name board or shelter in
  its place is left out. The passage floor lies half a stud below the track's base, inside a
  bridge's deck.
- **Exits.** `exits(type, kind, length, width)` gives the crowds the way off down every
  stairwell from each lane: `at` on the lane beside its head, `via` down the flight, `to` in the
  passage, where a passenger vanishes. No platform is left by its end ramps.
- **One furniture strip.** Benches, lamps, columns and shelters stand along the back of a side
  platform or down the middle of an island, leaving a clear lane by every edge. Each takes its
  stretch of the line (`Line`: first the posts and shelters, then the boards, the furniture and the
  lamps), so nothing stands through another; what finds no free stretch near its place is left out.
- **Nothing floats, nothing flickers.** Every lamp hangs on something that stands, and no two
  colours' faces lie in one plane: the game draws the parts exactly as given.
- **Walkways.** `walkways(type, kind, length, width)` gives the crowds a lane along every edge,
  in the band between the tactile strip and the furniture, a waiting zone beside it from one end
  of the level deck to the other, and on an island the `gaps` where its furniture strip can be
  crossed: at the head of every stairwell and between the furniture. An island narrower than 6
  studs has its lanes past the wells' railings and its zones broken at the wells.
- **Budget.** `platformTriangles(build)` counts a build (12 a strip or box, a shape by `itemTriangles`);
  `platformBudget(length)` is 1,000 + 30 a stud. The game sweeps a strip once per path piece,
  so its own count grows with the curve's pieces, not here.

## Pins and the preview

`pinCases.ts` pins `TYPE_META` and every type's side platform and island at 40 and 120 studs
with its walkways and exits. The site's preview (`proc-preview-platform-<type>`, Structures) lays the
platform along a 60-stud curve of 140-stud radius with a `Rails` parameter: one rail (a side
platform each side of the track) or two (the island between two tracks), sweeping and turning
exactly as the game does.
