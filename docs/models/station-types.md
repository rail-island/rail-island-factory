# Station types

**Covers** - the eight railway station types of the `station` set: the layout recipes, the deck
every type stands on (platform end ramps, the stairwell in every platform, the depot's barrow
crossing), the furniture strip, what each type builds, the walkways and the exits the game's
crowds use, the train sheds' shared vault, the shapes beyond the box, the passenger detail every
type carries, the loading-gauge rule, the no-flicker rule, the triangle budget the types are
held to and the headless passenger view.
**Code** - `generator/sets/station.ts`, `generator/previews/stations.ts`,
`generator/previews/wayKit.ts`, `generator/renderPassengerView.ts`, `generator/coplanar.ts`,
`test/stationSet.test.ts`, `test/setPins.test.ts`
**See also** - [sets.md](sets.md) (the registry, landed modules, pins), [previews.md](previews.md),
[stations.md](stations.md) (the station buildings, fixed models), [lod.md](lod.md),
`.agents/skills/station/SKILL.md` (the checklist for changing a type)

## Frame and layout

A station is built in its own frame: x across the tracks, z along them, y up from the terrain
level, in studs. The game lays out a station of N tracks by its type's recipe
(`buildLayout`): rows of `platform`, `rail`, `island`, `building` and `gap`, saved with the
station so a later recipe change never moves a placed one. `furnish(type, length, layout)`
returns the boxes over any layout. The deck sits at `PLATFORM_HEIGHT` (1.75); a rail row is 8
wide over a 5-stud ballast bed.

**The gauge rule.** Nothing may hang below `PLATFORM_HEIGHT + ROOF_HEIGHT` (12.5) over a
ballast bed. `test/stationSet.test.ts` checks every box of every type at 1, 2, 3, 4 and 8
tracks and 40, 60, 120 and 240 studs; a tilted slab ending at the platform edge may reach a
fifth of a stud past it, and the village depot's crossing planks lie over the beds below the
rail heads (1.528 studs up: the game's running surface).

## The deck

`pushDeck` paves every walkable band (a deck row plus the ballast shoulders it borrows), with
the edge coping, the yellow safety lines and the cobbled outer trim, cut round the stairwells
and broken where a notch cuts a track edge (the depot's crossing). Two options:

- **End ramps.** The open-ended types (`platforms_only`, `platforms_shared`,
  `cantilever_wings`, `concourse`, `village_depot`, `heritage_canopy`) run each platform down to
  the terrain over its last `RAMP_LENGTH` (3.5) studs: a tilted slab (`rotX`) over a stepped
  fill that closes the wedge beneath it. Their furniture stays on the level deck: name boards
  1.2 studs in from the ramp, the wind shelters and the depot's fence inside it
  (`endInset(type)` for the fallback boards). The two train sheds keep full-height ends, under
  their end screens.
- **Stairwells.** Every platform and island deck of every type but `concourse` (whose
  footbridge lands in a stair tower on every band) and `village_depot` (its crossing, below)
  gets the underpass stairwell, the outer platforms too: a 3 x 9 stud opening in the deck's
  furniture strip (below), one on a station shorter than 100 studs, two at the quarter points
  otherwise, each centred in the bay of its type's supports nearest that point and set back
  0.72 studs so the well and the way in at its head sit in the bay's middle (`deckWells`,
  `pushUnderpasses`). The well holds a flight of six steps from the +Z end down below the
  terrain to a dark passage floor at y = -0.9, contrasting nosings, a round handrail down each
  side wall and the lit mouth of the passage at the -Z end; a glass balustrade closes three
  sides, and a glass canopy on four posts covers its head (none under the two train sheds'
  roofs). A glass lift stands at the well's closed end, or at the nearest free spot of the
  strip where a pier stands there. The masts, posts and columns a type can move step aside for
  the well, its lift and its head (`dodge`); the sheds' piers and pilasters stay on their ribs
  and the well sits between them (a pier that would still stand in it is left out, the
  springing beam or cornice carrying the rib), the plinth wall of a side platform's pier line
  broken round it.
- **The narrow well.** The plain deck's 3-stud platforms (a 4.5-stud band with the shoulder)
  take a narrow stairwell: a 1.55-stud opening along the back of the platform, one steel
  railing on posts along the walking side and across the closed end, one handrail down the
  back wall, no canopy and no lift. Nothing about the layout's widths changes.
- **The well between two tracks.** The plain deck's narrow platforms between two adjacent
  tracks (the 3 studs its continuous slab paves between two ballast beds) take a narrower well
  down their middle (`stripWells`): a 1-stud opening at the same points along the station as
  the side platforms' wells, so one underpass reads across the tracks, a steel railing on posts
  along both sides and across the closed end, a round handrail down each side wall, no canopy
  and no lift. Nothing else stands on these platforms; the game's crowds walk past the well
  either side of it (Walkways). Its row is the `-X` track's (the row the strip is paved on).
- **The barrow crossing.** The village depot's passengers cross the rails: timber planks over
  every track opposite the house door, 3.2 studs along the track, laid either side of each rail
  and between them with the flangeways open, their tops at 1.52 (flush with the rail heads);
  the paved strips between the tracks are cut through and filled with timber to the same level,
  and a short ramp (1.3 studs) is cut into the far platform's and the house deck's edges down to
  the planks, the coping, safety line and tactile strip broken there (`pushBarrowCrossing`).

## The furniture strip

Everything that stands on a deck band - benches, bins, shelters, waiting rooms, lifts, the
stairwells, posted name boards, departure boards and clocks on posts or masts, columns, masts,
posts, piers, lamps, fences, vending and ticket machines, info pillars, signs - stands inside
one **furniture strip** of the band (`stripOf`): along the back of a side platform, along the
centreline of an island. Between the strip and every edge that faces a track runs a clear
walking band, from the strip to the tactile strip behind the safety line (1.2 studs in from the
edge), where the crowds walk (Walkways, below). What hangs over the walking band (a roof, a
name board on rods, a departure board, a lamp) hangs above head height.

| band | strip (from the back, or about the centreline) | walking band |
|---|---|---|
| island | +-2.4 studs about the centreline (+-4.2 on the grand terminus' 14-stud islands) | 2.9 (3.1) |
| 6-stud side platform | 0.5 to 4.1 (to 4.65 under the arch shed's pier, 4.45 past the wings' masts, 4.3 past the terminus' pilasters) | 2.2 (1.65, 1.85, 2.0) |
| the plain deck's 3-stud platform | 0.5 to 2.25 | 1.05 |
| the depot's house strip | the 1.4-stud bench row along the house wall | 1.7 |

A strip's `line` is where a row of supports stands: the island's centreline; on a side platform
the strip's middle (the shared platforms' columns, the concourse's columns and tower), the
canopy's middle (the heritage posts), the band's middle (the arch shed's piers, the wings'
masts) or 0.7 studs behind it (the grand terminus' side pier lines, which move the vaults'
springing out with them).

## The types

| type | layout | what it builds |
|---|---|---|
| `platforms_only` | plain deck, 3-stud platforms | ramps, narrow stairwells, posted name boards, benches, a railing along the open back, lamps |
| `platforms_shared` | pairs, 10-stud islands | a V-roof over every band (below), stairwells |
| `arch_shed` | pairs | a glass vault per track group (below), stairwells |
| `cantilever_wings` | pairs | masts on every band, tilted wings with a glazed tip over the pairs (below), stairwells |
| `concourse` | pairs | low canopies and a glazed footbridge with a stair tower on every band (below) |
| `village_depot` | tracks side by side, a 10-stud house strip | the country station (below), the barrow crossing, a post-and-rail fence and lamps on the far platform, a yard past the buildings |
| `heritage_canopy` | pairs | a gabled timber umbrella canopy on cast-iron posts over every band (below), stairwells |
| `grand_terminus` | pairs, 14-stud islands | stone arcades and glazed vaults, nave and aisles on a wide station (below), stairwells |

### The shared platforms

`platforms_shared` puts a V-roof draining to a valley gutter over every band - a butterfly
canopy on one row of columns about 15 studs apart in the band's strip, each with a base, a
capital, a cross beam under the valley and two struts up to the eaves. Each slope is solid at the
valley and the eave with a glazed skylight band between; fascias close the eaves and both roof
ends. The name board hangs at each roof end under the valley, framed top and bottom, on two rods
down from the roof's underside. A departure board (lit on both faces) and a two-faced clock hang
from cross beams. Each island gets a glass waiting shelter with a bench near each stairwell; the
benches, each with a bin, stand between the columns on the level deck, clear of the ramps.

### Platform furniture

A bench is three seat slats and two back rails on a steel frame at each end (`pushBench`); a
clock is round, its dial and hands on one face or both (`pushClock`, `pushTwoFacedClock`). A
**posted name board** (`pushNameBoard`: the plain deck, the depot's far platform, a shed too short
for its own) is held between two slim posts past its ends, a rail along its foot, a tenth of the
station's length long and 3.6 to 6 studs.

The roofed types share their fittings: a departure board lit on both faces, a two-faced clock,
an island's glass waiting shelter with a bench (centred in the strip, open to the -X track), and
a bench with a litter bin (`pushDepartureBoard`, `pushTwoFacedClock`, `pushShelter`,
`pushBenchWithBin`, `pushHangers`). They take the free slots between a band's supports, clear of
its stairwells (`freeSlots`, `pickSlots`). Whatever hangs - a name board, a departure board, a
clock - hangs on two rods from the structure above it, and whatever stands on the deck stays
clear of the end ramps (`test/stationSet.test.ts`).

### The cantilever wings

Tapering masts 12 studs apart, each on a concrete footing with a stout lower shaft, a collar
and a slimmer upper shaft, stand on every band's centreline (on the level deck, clear of the
ramps) and carry a head beam; from it the wings reach out over the pairs, solid then glazed,
stopping short of the group's centre. Under each wing every mast carries a tapering arm - a web
over a foot flange, as deep at the mast as the gauge at the wing's tip allows - and a diagonal
tie. A light strip runs along every platform
edge, fixed to the wing's underside. The name boards hang under the wings at both ends, framed
top and bottom, on two rods each. Two masts carry a departure board and a two-faced clock on
brackets at eye level. The masts step aside for the stairwells on their line. The outer
platforms keep their glass windbreaks with a bench and a bin along the back, behind the masts;
the islands get a waiting shelter and benches with bins between the masts.

### The concourse

Two canopies over every band, either side of the footbridge: a solid white roof with a glazed
rooflight strip down the middle, a spine beam under it, edge fascias and light strips fixed to
the underside, on columns in the strip with footings, cross beams and braces. A framed name
board hangs at each canopy's far end on two rods; a departure board and a clock hang from cross
beams toward the stairs. Islands get a waiting shelter under each canopy, every wide band
benches with bins between the columns. The glazed footbridge crosses the whole station at 11.6
studs, landing in a stair tower on every band, with the name board and a clock either side of it
on both flanks. The tower stands in the band's strip, 3 studs across and 9.2 along the platform
(`TOWER_HALF`), its four flights running along it in pairs with a landing at each end, and a
passenger walks in at either end. Every tread has a yellow nosing and every flight a handrail,
and a red stringer on the tower's outside follows each flight, so the stair reads from across
the station; the glass is held by slim transoms round it, never a slab across the stair. The canopies stop 5.2 studs from the bridge's centreline.

### The heritage canopy

A gabled timber umbrella canopy over every band, its eaves stopping at the platform edges, on
one row of cast-iron posts 10 studs apart: each post has a moulded base, a capital and two
spandrel brackets, and a lantern hangs from a bracket on a rod; the posts step aside for the
stairwells on their line. Both eaves carry a fretted valance of dagger boards every 1.6 studs
(three-sided prisms, point down); a glazed lantern runs along the ridge. At each gable end a tie
beam crosses the canopy and the framed name board hangs from it on two rods. A clock and a train
indicator are fixed to two posts at eye level. Islands get a small timber waiting room on the
post line near each stairwell; benches with bins stand between the posts in every other bay, on
the level deck.

### The train sheds' vault

`arch_shed` and `grand_terminus` share one vault (`makeVault`): an elliptical arch of straight
slabs between two pier lines, risen to its type's proportion or higher, so that nothing hanging
below the arc dips into a track's gauge (checked one chord outside the ballast edge). The slab
count follows the arc's length - a chord of about 2.5 studs, 18 to 48 slabs - so a wide vault
does not show its facets. On it: the glazing (one slab per segment, the full shed length), a
glazing bar at every other joint, and ribs.

- **`arch_shed`** - one vault per track group, springing 4.8 studs above the deck from brick
  piers. Main ribs every 15 studs are lattices (an outer and an inner chord tied by a zigzag);
  a light rib runs halfway between them. A louvred ventilation lantern with a gabled cap runs
  along every crown. A pier line two vaults share carries a valley gutter and downpipes. Each
  vault's mouth is framed by a deep end arch and closed above the gauge only: a solid transom
  beam carrying the name board spans it just above the clearance line (with several vaults, a
  lattice girder across the whole station, on posts from every pier line, carries the name
  instead), and over it a fanlight of edge-to-edge glass fills the arch behind a sunburst of
  glazing bars radiating from a clock on the transom, crossed by a concentric ring. Below the
  transom the mouth is open.
- **`grand_terminus`** - up to two track groups share one great vault (springing at 9 studs).
  A wider station is a basilica: a nave over the middle group (or the middle two) and a lower
  aisle vault (springing at 7) over every other group, with a stone clerestory wall where an
  aisle meets the nave. Each vault ends in a stone screen with a fanlight, an archivolt and an
  entablature; the nave's carries the name board, the clock, a winged wheel on a plinth and a
  crown lantern, an aisle's a finial. The screen's stone rises in courses (`GRAND_COURSE`) that end
  inside the archivolt, which is as deep as the wall: the gable's edge is the arch, with no step
  and no gap. Along every pier line an iron arch with a ring in each spandrel joins neighbouring
  pilasters under the cornice. Statues stand on every pier line. Below the gauge line each
  platform end closes with a framed screen: a stone lintel, jambs either side of an open
  passage and mullioned glass round it (a narrow platform keeps a plain stone portal).

### The village depot

The house strip holds the station's buildings along the platform, as many as its length allows
(`depotPieces`), in this order of need: the stationmaster's two-storey stucco house (plinth,
string course, corner quoins, windows on both storeys and in the gables, chimneys, the name
board over the door), its single-storey waiting-room wing, a timber goods shed with battens, a
sliding door to the track and a loading apron, and a brick privy. A tiled awning runs along the
house and the wing on brackets from the wall (no posts on the platform), with a fretted valance
and lamps; benches stand against the wall, clear of the door. The barrow crossing (above)
leaves the house door over every track, so the far platform's passengers walk over the rails
to it; the far platform's name boards, fence and lamps stand along its back.

Past the buildings, in their own depth so the lanes stay clear, the platform is a **yard**
(`pushDepotYard`): a fence along the back, a water tower at one end and luggage barrows at the
other, then lamps, flower beds and benches in turn as far as the platform runs.

A window's pane stands 0.06 proud of its frame (`pushWallOpening`): the preview grows each
material by up to 0.08, and a pane nearly flush with its frame is buried in it.

The house is drawn in station boxes, not placed as a prop: the game places props only for sets
whose data names one (`cableCarStation`, `port`, `airport`; [props.md](props.md)), and a
station type has no such field yet.

## Walkways

`stationWalkways(type, length, layout)` tells the game's crowds where to walk and wait, by
layout row (`StationWalkways`):

- **`lanes`** (`StationWalkLane`: `row`, `x`, `z0`, `z1`) - a straight line along a deck at
  `PLATFORM_HEIGHT`, one along every edge that faces a track: one on a side platform (and on the
  depot's house strip), one either side of an island's furniture strip. It runs in the middle of
  the walking band, between the strip and the tactile strip, along the level deck (to 0.6 studs
  short of the ramps on an open-ended type, 3 studs short of the deck's end under a shed). A
  plain deck's narrow platform between two tracks has two, 0.94 studs either side of its middle,
  past its well (on the `-X` track's row; `stripLanes`).
- **`gaps`** (`StationStripGap`: `row`, `z`) - the z where a figure can walk straight across an
  island's strip from one lane to the other: the middle of every stretch where nothing standing
  in the strip comes within 0.3 studs of the crossing (between columns, benches and shelters,
  and at the head of every stairwell, whose way in is kept free). Only islands and the plain
  deck's narrow platforms between two tracks (across their wells' heads and ends) have them.
- **`zones`** (`StationWaitZone`: `row`, `minX`, `maxX`, `minZ`, `maxZ`) - the walking band
  beside each lane, from 0.35 studs off the strip to the tactile strip, in stretches of about 20
  studs, where waiting passengers stand; each contains its lane. On a plain deck's narrow
  platform between two tracks the zones lie down its middle, between its two lanes, broken
  round each well and the way in at its head.

Nothing standing on the deck (a box reaching above a kerb's height, 0.25 studs, and below head
height, 2 studs) and no stairwell opening comes within 0.3 studs of a lane, a gap's crossing or
a zone; a lane lies at least 0.9 studs inside its platform edge. The lanes and zones follow from
the strips (`stripOf`); the gaps are read off the furnished boxes. `test/stationSet.test.ts`
("station walkways and exits") holds every type to it at 1, 2, 3, 4 and 6 tracks and 40, 60,
120 and 240 studs, an island to at least two gaps and one per stairwell.

## Exits

`stationExits(type, length, layout)` lists every way off the platforms, for the game's crowds
(its passengers walk in from an exit, wait, board, and walk out to an exit after they get off).
Each `StationExit` is in the station frame: `row` (the layout row whose deck the passenger
stands on), `kind`, `at` (the spot on one of that deck's lanes a passenger walks to, at
`PLATFORM_HEIGHT`), `via` (the points they then pass in turn) and `to` (where they vanish).
Every way off a deck gives one exit from each lane of its row: a stairwell on an island is two
exits, one from either lane, with the same `via` and `to`.

| kind | where | `at` / `via` / `to` |
|---|---|---|
| `stairs` | every stairwell | the lane, 0.8 studs past the well's +Z end / across the strip to the well's middle there, the head of the flight, its foot / the passage floor (y = -0.9) 0.8 studs inside its mouth |
| `tower` | each end of the concourse's stair tower on every band | the lane, 5.4 studs from the bridge's centreline / across the strip to the tower's middle / 3.4 studs from the centreline inside the tower |
| `door` | the village depot's house door | from the house strip: its lane opposite the door / 0.3 studs out from the wall / just inside the door; from the far platform: its lane opposite the door / the top of the edge ramp, both ends of the crossing at the planks' level (1.52), the top of the house deck's ramp, the house lane, 0.3 studs out from the wall / just inside the door |

No platform is left by its end: every platform and island deck has its stairwells (the
concourse's its towers, the depot's the door), and so has every plain deck's narrow platform
between two tracks (two `stairs` exits per well, one from either lane, on the `-X` track's row). The list is sorted by row, then stairs, towers
and doors, then along the platform, then across it, so it is the same on every call. The
builders record each way off a deck while they draw it (`recordPortal`: a well's head in
`pushUnderpasses`, a tower's ends, the door) and the exits join them to the lanes. Exits and
walkways are pinned as cases of their own (`<type>.exits.<tracks>x120`,
`<type>.walkways.<tracks>x120`, [sets.md](sets.md) "Pins"). `test/stationSet.test.ts` checks
that every standing deck of every type at 1 - 6 tracks and 40 - 240 studs has an exit, that
every exit starts on a lane of its row, that the way from the lane across the strip to a stair
or a tower is clear, that a stair goes down below the deck and the far platform's door exit
crosses the tracks at rail level.

## Shapes

Besides the box (and the gable prism), a station box may be one of six **shapes**
(`StationBox.shape`). The set module meshes every one itself (`stationBoxMesh`: triangles in
the station frame, a normal per vertex - smooth round sides, flat caps), and the game and the
factory's preview both draw that mesh, so what the budget counts is what is drawn. A shape's
triangle count follows from its fields alone (`stationBoxTriangles`):

| shape | what it is | fields | triangles |
|---|---|---|---|
| `cylinder` | an N-sided prism inscribed in the box, sy tall, tilted like a box | `sides` 3-24 (8) | 4N - 4 |
| `sphere` | a low-poly ellipsoid inscribed in the box | `sides` 4-24, even (8) | N(N - 2) |
| `dome` | the upper half of an ellipsoid, its base at the box's bottom | `sides` 4-24, even (8) | 2N x round(N/4) - 2 |
| `bar` | a member from `from` to `to`, sx wide and sy deep | `sides` 4 or absent: square, else round | 12, or 4N - 4 |
| `arc` | a curved slab swept along Z: the elliptical arc `arc` (`rx`, `ry`, `a0`, `a1`, `thick`) about (cx, cy), sz long | `sides`: segments 1-64 | 8N + 4; thin glass 2N |
| `ring` | a flat piece in plan, sy thick, about (cx, cz): the ring sector `ring` (`rIn`, `rOut`, `a0`, `a1` from +X toward +Z, the whole turn by default) - an annulus, a disc (`rIn` 0) or a pie slice; with `fillet` the corner between the outer arc and its two end tangents (a paved inside corner) | `sides`: segments 1-64 (16) | annulus 8N, disc 4N, +4 when not a whole turn; fillet 4N + 4 |

Any box or shape but a bar may also be **turned in plan** by `rotY` (radians, three.js sense:
+X toward -Z), applied last about its centre: after rotZ and rotX, as the game's Euler order
YXZ does. A ring ignores rotZ and rotX.

A box is 12 triangles, a gable prism 8, and a **pane** - glass, or a fence's chain-link
`netting`, no thicker than 0.4 studs, box or arc - 2: the game draws it as one two-sided
surface. A round shape is turned so that no
flat faces along an axis (a box's face could lie in its plane); a three-sided prism keeps a
corner pointing down its local -X (the heritage canopy's dagger boards). Every check that
measures a box (`test/stationSet.test.ts`: the gauge, the name boards, the glass) measures a
shape by its mesh (`stationBoxBounds`).

## Passenger detail

Every type is drawn for the passenger standing on its platform as much as for the camera
above it. Over what its builder made, `furnish` adds the **passenger kit** to every platform and
island band (`pushPassengerKit`):

- **Surface and edges** - a pale tactile strip behind every safety line, a raised coping along
  the edge (nothing reaches out over the ballast), both broken at the depot's crossing, paving
  joints every 6 studs (broken at the stairwells), drainage gratings along the back of an outer
  platform.
- **Signs** - sector letters A-D on posts at the four sector centres of a platform at least 80
  studs long, and the numbers of the tracks a band serves (counted from -X) near its middle,
  lettered on both faces of their panels in a 3 x 5 block font.
- **Furniture and information** - clusters every 20 studs, in turn per band: a ticket machine
  (lit screen, keypad, ledge, hood, a plinth, a service door behind and vents in its ends) with a validator and a bin; an info pillar (round, lit panels, domed
  cap) with a bin; a timetable case (lit poster both sides) with a vending machine or a bin.
  Speaker and camera poles every 30 studs; lamps on posts with bracket arms on the open
  platforms of `platforms_only`.
- **Stairs, lifts and the underpass** - every flight has contrasting nosings on its treads and
  landing, a round handrail down each side wall (one in a narrow well) and a lit mouth to the
  passage at its foot; a glass lift (corner posts, panes, a door frame and call button away
  from the stair, a cab with a ceiling light) stands beside every full-width well: at its closed
  end, or the nearest free spot further along the strip (`pushLift`).

Every standing item looks for a free spot in its band's furniture strip on the level deck, clear
of the ramps, from its slot outward (`Floor`): nothing the type built may stand on its footprint
or hang below its top there, a stairwell and a crossing's notch count as taken, and the way in
at a stairwell's head and a tower's ends is kept free across the strip. A sign's post must stand
in the strip; its wider panel, above head height, may reach over the walking band. An item with
no free spot is left out. Each type also draws its own structure for the eye level: round columns and masts
with bases and capitals (`platforms_shared`, `concourse`, `cantilever_wings`, the heritage posts),
stone plinths and imposts on the arch shed's piers and the terminus' pilasters, domed pendant
lamps in the arch shed, globe lanterns on the village depot and the terminus' lamp standards,
round downpipes, and bench armrests.

**The preview's coplanar step.** The site draws every material a hair bigger than the one
registered before it ([previews.md](previews.md), "Drawing"); a marking that lies a few
hundredths above the deck could land in the deck's grown plane. The kit's deck markings and a
machine's panels therefore stand off by odd halves of that step (`MARK_*`, `PANEL_OUT`), and the
preview registers the materials drawn only on thin parts (letters, screens, posters) first, so
they take the smallest steps.

## No flicker in the game

The game draws a station's boxes exactly as given - unlike the site, it grows no material by a
coplanar step - so two faces of two colours lying in one plane and facing one way flicker as
the camera moves. `test/stationSet.test.ts` ("flicker") meshes every type as the game does (a
glass pane and a glazed arc from both sides) at 1 x 40, 2 x 60, 4 x 120, 3 x 240 and 8 x 60 and
holds it to none (`findCoplanarTriangles`, generator/coplanar.ts); a face looking down onto the
deck or the terrain is never seen and is let be. Parts that would end flush stand off instead:

- a deck slab's sides stop `DECK_INSET` (0.02) inside its band, behind the coping and the outer
  trim, which in turn run 0.02 past the slab's ends (the grand terminus' long side once
  flickered along its whole foot);
- a beam, board, gutter or fascia as long as its roof stops `FLUSH` (0.02) short of the roof's
  ends; a cornice or tie beam stands `FLUSH` proud of the wall or board it caps; a post stands
  `FLUSH` off the top it would share;
- a vault's arc springs `ARC_SPRING_LIFT` above its springing line, so its end faces do not lie
  in the cornice's or the pier's plane;
- a paving joint that would end in the plane of a part standing on it moves along;
- the coping, safety line and tactile strip broken at a notch stop `FLUSH` short of it, so
  their ends do not lie in the plane of the deck slab's cut.

## Glass in the game

The game draws `glass` see-through; the factory's previews draw it opaque. A pane is
therefore glass only where something should show through it - a shed's glazing, a
shelter's walls, a canopy's rooflight. A window in a solid wall (the village depot's house,
wing and gables, the heritage canopy's waiting room) is an opaque dark `steel` pane, since a
glass one would show its own frame and wall through it; and a glass roof sits on a steel rim,
not a plate. `test/stationSet.test.ts` holds every type to it: no thin flat glass pane may lie
on a solid face.

## Triangle budget

Every type is held to one budget: a fixed part for what a station has once - end facades,
boards, the depot's buildings - plus a part per stud of length per track, counting one more track
for the outer platforms:

`budget = 6,000 + 40 x length x (tracks + 1)` - **30,000 for 4 tracks of 120 studs**

A station grows with its size as the trains standing in it do, and stays far below them: a
coach is held to 16,000 triangles, so a 240-stud platform of coaches is about 140,000 a track.
`test/stationSet.test.ts` checks every type at 1, 2, 3, 4 and 8 tracks and 40 to 240 studs
(triangles / budget):

| type | 2 x 60 | 4 x 120 | 8 x 240 |
|---|---|---|---|
| `platforms_only` | 3,986 / 13,200 | 9,946 / 30,000 | 18,788 / 92,400 |
| `platforms_shared` | 5,692 / 13,200 | 16,382 / 30,000 | 45,696 / 92,400 |
| `arch_shed` | 7,342 / 13,200 | 25,242 / 30,000 | 78,154 / 92,400 |
| `cantilever_wings` | 6,476 / 13,200 | 20,178 / 30,000 | 63,084 / 92,400 |
| `concourse` | 7,462 / 13,200 | 20,160 / 30,000 | 55,620 / 92,400 |
| `village_depot` | 5,106 / 13,200 | 10,744 / 30,000 | 19,840 / 92,400 |
| `heritage_canopy` | 7,092 / 13,200 | 21,462 / 30,000 | 62,376 / 92,400 |
| `grand_terminus` | 8,568 / 13,200 | 22,888 / 30,000 | 75,022 / 92,400 |

The tightest cases are the arch shed at 8 x 60, 8 x 40 and 3 x 120 (about 180, 300 and 340
triangles under their budgets), the grand terminus at 1 x 240 (330) and the heritage canopy at
1 x 240 (440). The stairwells in every
platform cost about 400 triangles each, the lift about 140 more; the sheds' wells have no
canopy under their roofs. A change that redraws a type moves its pins (`pnpm sets:pins`,
[sets.md](sets.md)).

## Passenger view

`generator/renderPassengerView.ts` renders a design headlessly from a camera standing inside it
- an eye height of 2.55 studs over the deck, 70 degrees of view, over a pale sky - with the
triangles cut at the near plane:

    pnpm exec tsx generator/renderPassengerView.ts proc-preview-station-arch-shed out.png \
      --params tracks=4,length=120 --view island

A railway station page has four named views from its layout: `platform` (the first platform,
near one end, looking along it), `island` (the first island), `across` (from the island over the
tracks) and `up` (into the roof); `--eye x,y,z --look x,y,z` places any other camera. The site's
3D viewer offers the same view in the browser ([previews.md](previews.md)).
