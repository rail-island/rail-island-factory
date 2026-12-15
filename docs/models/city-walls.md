# City walls

**Covers** - the `cityWall` set: the four wall types, what the game keeps and what the module
draws (a curtain stretch, a tower, a gate), the type data the game places by, the player's
parameters and the tower rules, the frame and the shapes (the `prism` among them), each type's
drawing, the far level, the triangle budgets, the site preview and the checks.
**Code** - `generator/sets/cityWall.ts`, `generator/previews/cityWalls.ts`,
`generator/sets/pinCases.ts` (the `cityWall` cases), `test/cityWall.test.ts`
**See also** - [sets.md](sets.md) (the registry, landed sets, pins, the export),
[bridges.md](bridges.md) (the box frame the walls share), [previews.md](previews.md),
[token-prices.md](token-prices.md), [text.md](text.md), [surfaces.md](surfaces.md), the game's
`docs/gameplay/city-walls.md` and its spec `docs/specs/2026-12-14-city-walls.md`

## The split with the game

A wall is a path the player draws: line and arc segments the game stores, each with its type and
parameters. The game walks the walls into runs, finds where a run stops - a free end, a junction
of three or more walls, a bend sharper than the type's `cornerAngle`, a gate where an at-grade
road or railway crosses it - and stands towers there and in between by the type's tower rules.
It then hands the module three kinds of piece, each pure and topology-free like the bridge kit:

| Function | What the game passes | What comes back |
|---|---|---|
| `buildCurtain(type, params, stations, caps, detail)` | the stretch between two fixed points, already trimmed by the tower's `towerHalf` or by the gate's `width / 2 + gateExtra`, sampled about every 2 studs (an arc denser): each station's centre XZ, the `ground` there and the `low`est ground across the wall's thickness; `caps.start` / `caps.end` say an end is a free end with no tower | the curtain following the ground, its crenellations, logs or coping, and the finished end of a free end |
| `buildTower(type, params, site, role, detail)` | the tower's centre, ground, lowest ground under its footprint and the wall's heading there; its role (`end`, `junction`, `corner`, `interval`) | the tower; a type without towers returns nothing |
| `buildGate(type, params, site, opening, detail)` | the crossing's centre on the wall, the WALL's heading, the opening `width` along the wall (widened for a skewed crossing) and the `clearance` over `site.ground` (a road about 9, an electrified railway about 15) | the gate, drawn square to the wall, standing within `width / 2 + gateExtra` either side of the centre (a moulding or eave at most half a stud further), nothing inside the opening below the clearance |

`towerRules(type, params)` is the other half: `{ spacing, endTowers, junctionTowers }`, the
largest gap between towers along a run (null for no interval towers), whether a free end stands
a tower and whether junctions and sharp corners do. A type without towers answers
`{ null, false, false }`; `towerSpacing: none` drops the interval towers only, and with
`endTowers: no` as well there are no towers at all. An unknown type builds as `stone_medieval`,
an unknown or missing value as the parameter's default.

## The types

| Type | `height` | `thickness` | Towers (`towerHalf`) | `gateExtra` | `gateMaxWidth` | `maxSlope` | `cornerAngle` | Price, RT |
|---|---|---|---|---|---|---|---|---|
| `stone_medieval` Medieval Stone Wall | 10 | 3 | yes (3.5) | 4.5 | 40 | 0.45 | 35 | 400 |
| `brick_town` Brick Town Wall | 8 | 2.4 | yes (3) | 4 | 36 | 0.4 | 35 | 300 |
| `palisade` Wooden Palisade | 6 | 1.2 | yes, watchtowers (2.5) | 1.6 | 24 | 0.6 | 45 | 150 |
| `garden_wall` Garden Wall | 2.4 | 0.8 | no (0) | 1.6 | 20 | 0.5 | 45 | 100 |

`TYPE_META` carries these (studs; `height` is the curtain's top over its ground with the
crenellations); the export writes them onto the types in `cityWall.meta.json`, with the price
([token-prices.md](token-prices.md)). The masonry types gate a four-track railway (34 studs and
more); a garden wall refuses an opening wider than 20.

## Parameters

`TYPE_PARAMS` lists each type's own, in display order, in the bridge's shape (`name`, `title`,
`values` of `{ value, title }`, `default`); the titles are exported text
(`set.cityWall.<type>.param.<name>[.<value>]`, [text.md](text.md)). The game stores the chosen
values on each wall segment.

| Type | Parameters (default first in bold) |
|---|---|
| `stone_medieval` | `stone`: **sandstone**, limestone, granite; `towerShape`: **square**, round; `towerSpacing`; `endTowers` |
| `brick_town` | `brick`: **red**, yellow; `towerSpacing`; `endTowers` |
| `palisade` | `timber`: **natural**, dark; `towerSpacing`; `endTowers` |
| `garden_wall` | `finish`: **stone**, plaster |

`towerSpacing` is `dense`, **`normal`**, `sparse` or `none`: 30, 45 or 70 studs between towers
on the masonry types, 20, 32 or 48 between a palisade's watchtowers. `endTowers` is **`yes`** or
`no`. The stone, brick and timber values pick the colour and the surface (the photo) the masonry
or timber draws with - the bridge set's masonry surfaces (`bridge-sandstone`, `bridge-limestone`,
`bridge-granite`, `bridge-brick`, `bridge-brick-yellow`, `bridge-timber`) - and the roof colour
that goes with it (red tile on sandstone and yellow brick, slate on limestone, granite and red
brick, shingle on timber).

## Frame and shapes

World space, studs, Y up; the bridge set's frame, so the game draws the walls with its bridge box
code. A piece carries `material` (`masonry`, `timber`, `plaster`, `roof`, `metal`, `dark`), its
own `color`, an optional `surface` and its `part` (`curtain`, `tower`, `gate`).

- `box`: `center`, `size`, `yaw`; turned by Euler(0, yaw, 0), so with yaw = atan2(dx, dz) of a
  heading `size.z` runs along it and `size.x` across. `topScale` scales the top face's X and Z (a
  pyramid roof: 0; a battered base, a lancet window, a niche).
- `span`: a box from `a` to `b`, `w` wide and `h` high (a roof plane from its ridge to its eave).
- `wall`: a slab of varying height swept along `points`, across [`u0`, `u1`] along (tz, -tx) of
  the path's tangent (tx, tz), from `bottoms[i]` to `tops[i]` (absolute Y) at station i: a
  curtain's body, parapets, plinth and coping, and a gate's arch (its underside traces the arch).
- `prism`: an upright n-sided prism or frustum, base centre `center` (y the bottom), `radius` at
  the bottom, `topRadius` at the top (0: a cone), `height`, `sides`, `yaw`; vertex k lies at angle
  yaw + 2 PI k / sides, at (sin, cos) of it from the centre - three.js's `CylinderGeometry`
  turned by Euler(0, yaw, 0). Round towers and their roofs, bartizans, finials, log points.

`wallTriangles(boxes)` counts a list as the game draws it: 12 a box or span, 8 per wall segment
and 4 for its caps, 4 per side of a prism (3 for a cone).

## The drawings

Every foundation reaches 0.6 stud below the lowest ground (a garden wall 0.4), and every top
follows the ground, so a run drapes over hills; the crenellations stand at a regular pitch along
the stretch, centred so both ends finish alike, sunk into the parapet so a slope never opens a
gap under them. Slabs keep only the stations that bend their plan or their heights.

- **Medieval stone wall.** The body up to the wall-walk (7.7), a parapet either side up to the
  crenels' sills (8.7) and merlons on both parapets every 2.6 studs to 10. A free end closes on a
  quoined end pier. A square tower (15 high, 1.5 more at a junction or corner) has a battered base,
  a corbelled band, a crenellated parapet with merlons at the corners and mid-sides and arrow slits
  on every face; a round one is a drum, its radius reaching the curtain's corners so no daylight
  opens where the square end meets the round face, with a battered base, a corbelled ring, a
  steep conical roof and a finial. The gatehouse spans the opening: two flanking blocks from the
  jambs out to `gateExtra`, a segmental arch springing just above the clearance with a lighter
  ring on both faces, a row of windows, a corbelled band, a crenellated parapet round the top and
  a low hipped roof; with round towers, four round bartizans on its corners.
- **Brick town wall.** A darker brick plinth, the body up to the sills (6.8), a white string
  course under the parapet, merlons on both edges and a whitewashed pointed niche every 6 studs
  on both faces (the blind arcade). A tower: plinth, shaft, white string course and niches, dark
  lancets under the eaves, a tall pyramid roof and finial. The gate tower: brick piers, a pointed
  arch with a white ring, lancet windows, a string course, a gable roof running along the wall
  and stepped gables at both ends.
- **Wooden palisade.** Squared logs side by side with a thin seam, each with a four-sided point,
  a little taller or shorter and stepped in or out, in three tones; a free end closes on a thicker
  post. A watchtower: a planked body closing the line under the platform, corner posts, cross
  braces, the fighting platform with its breastwork and a pyramid roof. The gate: two heavy posts
  as wide as `gateExtra`, a lintel just above the clearance, a top beam with short uprights
  between, and a little gable roof.
- **Garden wall.** The wall (with a stone plinth under plaster), a coping and a pier every 5 studs
  or so with its cap; a free end stands a last pier. The gateway: two taller piers with caps and
  pointed finials, no lintel.

## The far level

`detail: "low"`, what the game draws far away: a curtain is one plain slab through the middle of
its crenellations (thinned to the stations that bend it more than a third of a stud), a tower one
box (square, the brick tower with its pyramid roof, the watchtower with its roof) or an 8-sided
drum and cone, a gate its piers and a lintel over the arch, with the roof.

## Budgets

The contract's budgets, held by `test/cityWall.test.ts` with `wallTriangles` over every parameter
combination; measured worst cases in brackets.

| Piece | Near | Far |
|---|---|---|
| a 100-stud curtain, sampled every 2 studs over rolling ground | 2,500 (stone 2,004, brick 2,220, palisade 2,040, garden 1,572) | 250 (148) |
| a tower | 1,500 (round stone 322) | 150 (56) |
| a gate at the type's widest opening | 2,500 (stone at 40 studs 1,612) | 250 (72) |

## The site preview

`generator/previews/cityWalls.ts` draws one page per type (`proc-preview-city-wall-<type>`,
Structures, group `cityWall`): an L-shaped run over rolling ground from a free end through a
gate, past an interval tower, round a corner and on to a second free end. Towers stand where the
game's rules stand them (`towerRules`), and every stretch is trimmed as the game trims it; a
garden wall's run is drawn at half the size. The page's parameters are the type's own, then one
preview parameter, `crossing`: a road (an opening 10 wide, 9 high), an electrified railway (10,
15) or two tracks (18, 15), drawn through the gate. The far level is the module's.

## Checks

- `test/cityWall.test.ts`: every type and parameter combination builds at both levels, well
  formed (finite, tagged, coloured, known surfaces, walls in lockstep); each type's parameters and
  defaults; the tower rules; no gate piece reaches into the opening (|along| < width / 2, between
  the ground and the clearance, within the wall's thickness) at four widths, two clearances and
  both levels, and every piece stays within `width / 2 + gateExtra` (half a stud of moulding
  allowed); the foundation and the height over the ground; the budgets; that a build depends on
  its inputs alone; a round tower's drum reaching the curtain's corners.
- The pins (`cityWall` in `test/fixtures/set-pins.json`): the type data, parameters and tower
  rules, and every type's curtain, towers and gates at both levels on a fixed bending run.
- `test/sets.test.ts`: the module bundles with no imports and declares every export.
