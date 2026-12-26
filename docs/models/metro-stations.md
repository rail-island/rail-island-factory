# Metro stations

**Covers** - the five metro station types of the `metroStation` set: their decks, halls and street
entrances, the frames they are drawn in, their parameters and the rules they keep.
**Code** - `generator/sets/metroStation.ts`, `generator/sets/registry.ts`, `generator/previews/metroStations.ts`
**See also** - [platform-types.md](platform-types.md), [sets.md](sets.md), [previews.md](previews.md), [text.md](text.md), [token-prices.md](token-prices.md)

A metro station type is the whole of an underground station. The game draws one wherever a rail
platform lies fully in a tunnel. It uses the platform set's path frame and vocabulary for the
decks, so a type can stand in for any ground platform, and its ids are never shared with the
`platform` set's (one stored field names either; `test/metroStationSet.test.ts`).

## The types

| Type | Side / island | What it is | Tokens |
|---|---|---|---|
| `tiled_hall` | 5 / 8 | white tiles with a coloured band, light strips; on the street a stair with an iron arch | FREE (100 in a gift) |
| `colour_panels` | 5 / 8 | enamel panels in the colour, baffles under a dark ceiling, light troughs; a coloured frame | 200 |
| `vaulted_hall` | 6 / 10 | one concrete vault with ribs and coffers, lit from behind its ledges; an arched entrance | 250 |
| `glass_hall` | 6 / 10 | back-lit glass in steel frames, rings of light, glass balustrades; a glass pavilion | 300 |
| `palace_hall` | 7 / 12 | marble dado and pilasters, gilded cornices, columns, chandeliers; a stone portico | 400 |

`tiled_hall` is the set's default: the game also draws it for a ground platform type in a tunnel,
at that type's own width, so every function takes any width from 3 studs up.

## What the module gives

- `furnish(type, kind, length, width, params)` - a platform in the platform set's frame (`s` along,
  `u` from the edge or centred, `y` up): the deck with its end ramps, escalators, columns, benches,
  bins and map cases.
- `walkways(...)`, `exits(...)` - the crowds' ways, as the platform set's. An exit climbs: `at` on
  the lane, `via` up the escalator, `to` in the dark passage at its head.
- `hall(type, site, params)` - walls, ceiling, lamps and name boards for a `MetroHallSite`: the
  length, the distance to each wall, the ceiling, the tracks and the platforms across it. `s` runs
  along the tunnel's centre line and `u` across it. The game sweeps it along the bore's own curve.
- `entrance(type, width, params)` - station boxes round a stair, its mouth at +z and the pavement
  at y = 0, `ENTRANCE.slim` (2.3) or `ENTRANCE.full` (3.6) wide and `ENTRANCE.length` (7.6) long.
  `ENTRANCE_PATH` is the way a passenger takes down it.
- `label: true` marks a name board: the game writes the station's name on its two large faces, in
  `ink` on `color`. The hall has one every 22 studs on both walls, and over an island one hung
  across it every 36.

## Parameters

`TYPE_PARAMS` lists each type's own, as a city wall's: `colour`, `wall`, `floor`, `light`, `lamps`
and `columns` (the vault has none). A missing or unknown value builds as the default. Their titles
are exported text (`set.metroStation.<type>.param.<name>[.<value>]`).

## Rules

- **Inside today's tunnel.** The ceiling is the bore's (11.7): a vault or a palace gets its height
  from its shape. `vaultSpring(site)` starts the vault as low as the trains allow, so it is flat
  over outer tracks and round over a single one; what it leaves of the opening's corners is
  closed at both ends of the hall.
- **The trains' room.** Nothing hangs into `TRACK_CLEARANCE`: 10 studs within 1.4 of a track's
  centre (the contact wire and the pantograph), 8.7 within 2.5.
- **The passengers' room.** Nothing of a hall hangs lower than 4 studs over a platform's middle,
  and nothing on a deck stands in a lane, a gap or at an escalator's foot.
- **Escalators.** One under 80 studs, two up to 209, then one more every 70, in the furniture strip. Each climbs
  into a housing that reaches the ceiling, where it ends in the dark: nothing beyond is built.
- **No barriers.** The glass hall has no platform doors or screens: trains stop where the game
  stops them, not at fixed doors.
- **Nothing flickers.** No two colours' faces that can be seen lie in one plane.
- **Budget.** `metroBudget(length)`, 3,000 + 90 a stud, for a deck and for a hall alike.

## Pins and the preview

`pinCases.ts` pins every type's decks, hall, entrances and every value of its parameters. The
preview (`proc-preview-metro-station-<type>`) has the type's own parameters, `Rails` (one or two)
and `View`: the station cut open towards the viewer, the whole hall, or the entrance.
