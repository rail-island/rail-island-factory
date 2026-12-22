# Refined world buses

**Covers** - the twenty world buses refined to the confirmed buses' level of detail (two batches of ten): what `WorldBusSpec.detail` turns on, the kit's detailed ends (`EndFinish`), each design's own fittings (`extras`) and the shared toolkit (staircases, open platforms, roof racks, trolley gear, wheel covers, service flaps), the triangle counts, and the tests.
**Code** - `generator/worldBusDetail.ts`, `generator/worldBusRefined.ts`, `generator/neoplanSkyliner.ts`, `generator/worldBusKit.ts` (`detail`, `finish`, `extras`), `generator/worldBuses.ts`, `generator/worldBuses2.ts`, `generator/worldBuses3.ts`, `generator/worldBuses4.ts`, `generator/busAssembly.ts` (`DoorStyle.open`, `DoorStyle.lower`, `platformAlcove`), `test/rolling.test.ts`, `test/worldBuses2.test.ts`, `test/doorsSuite.ts`

**Code** - `generator/worldBusDetail.ts`, `generator/worldBusRefined.ts`, `generator/worldBusRto.ts`, `generator/worldBusKit.ts` (`detail`, `finish`, `extras`), `generator/worldBuses.ts`, `generator/worldBuses2.ts`, `generator/worldBuses3.ts`, `generator/worldBuses4.ts`, `generator/busAssembly.ts` (`DoorStyle.open`, `platformAlcove`), `test/rolling.test.ts`, `test/worldBuses2.test.ts`, `test/doorsSuite.ts`

**Code** - `generator/worldBusDetail.ts`, `generator/worldBusRefined.ts`, `generator/worldBusKit.ts` (`detail`, `finish`, `extras`), `generator/worldBuses.ts`, `generator/worldBuses2.ts`, `generator/worldBuses3.ts`, `generator/worldBuses4.ts`, `generator/bristolLodekka.ts`, `generator/busAssembly.ts` (`DoorStyle.open`, `platformAlcove`), `test/rolling.test.ts`, `test/worldBuses2.test.ts`, `test/doorsSuite.ts`
**See also** - [world-buses.md](world-buses.md) (the kit), [world-buses-2.md](world-buses-2.md), [buses.md](buses.md) (the detail layer of the confirmed buses: `busDetail.ts`, the end kit in `busKit.ts`), [doors.md](doors.md), [interiors.md](interiors.md), [animation.md](animation.md#rolling-wheels), [../../.agents/skills/road-vehicle/SKILL.md](../../.agents/skills/road-vehicle/SKILL.md)

## What `detail` turns on

A world bus whose spec sets `detail: true` is built like the confirmed buses
([buses.md](buses.md), "The detail"): the lathe-turned wheels with ten nuts whose rims,
hubs and nuts roll (`wheel-front-<side>-spin`, `wheel-rear-<axle>-<side>`), the arch trims,
mudflaps, amber side markers, the route displays in the first right-hand window and the
rear window, the roof and plan corners rounded in five pieces, the end fittings wrapped
round the plan's corners, and for an articulated bus the detailed bellows with their frames
and the turntable. The kit then draws the ends from `worldBusDetail.ts` instead of its
plain slabs:

- **the nose** (`detailedGlazing`, `detailedNose`): the windscreen in its frame, the display
  with the route number and the destination, two wipers at rest (`finish.wipers`), an upper
  deck's front windows split by a pillar; corner clusters with two round lenses in chrome
  rings and the indicator outside, or round lamps in chrome rings on a dark bezel; the grille
  as slats in a surround; the badge (`finish.badge`); the bumper (`finish.bumper`,
  `finish.bumperMat`) with its rubber strip, the plate, the tow eye's cover and fog lamps
  (`finish.fog`). A bonneted bus keeps its bonnet's lamps and grille.
- **the tail** (`detailedRear`): the rear window with a third brake lamp over it, the engine
  flap's seam, louvres and latches, the lamp columns in housings, the maker's name
  (`finish.name`), the bumper with the plate, its lamp and two red reflectors.
- **a design's own ends**: `finish.nose: false` leaves the nose to the design's `extras` (the
  kit keeps the windscreen, its display and wipers), `finish.tail: false` the whole tail (the
  SOR NS, whose face and tail are drawn from the photographs).

A design's own fittings are its `extras` (`worldBusRefined.ts`), drawn after the kit's,
with a small toolkit: roof hatches, rain gutters, louvres, hinged flaps with handles, side
strips cut round the arches and doors, names read from afar, flat outlines on a side, and:

- `staircase` - a double-decker's glazed staircase, a band of glass rising diagonally from
  the lower deck's windows to the upper deck's;
- `platformPole` - the chrome pole in an open rear platform. The platform itself is the door
  style's `open` (busAssembly.ts): the doorway and its frame with no leaves, and behind it a
  fixed alcove (floor, back wall, ends, ceiling) in place of the cabin, since no door clip
  can reveal one ([doors.md](doors.md), [interiors.md](interiors.md));
- `rearRouteBox`, `noseName` (with the dark band the head lamps sit in);
- `roofRack` - two rails on posts and a ladder up the tail;
- `trolleyGear` - a trolleybus's converter box with grilles, the two rope retrievers' reels
  and the hooks the lowered poles rest in. The ropes themselves are not drawn: the poles'
  `trolleypole` clip moves rigid pieces only (liftable.ts), and a rope from a fixed reel to
  a moving pole tip changes length;
- `spats` - covers over the rear wheels' arches, their backs 5 mm into the shell, clear of
  the tyres and hub caps; the steered wheels stay open;
- `serviceFlaps` - two flaps low on the left between the axles and the fuel filler's cap.

Proud of the shell: housings 8 mm, lamps and slats 1.6-2 cm, round lenses 3 cm, the bumper
3 cm, what sits on it 3.8-4.5 cm, so no two faces share a plane (no flicker).

## The designs

Exterior triangles at the defaults (budget: 10,000 rigid, 15,000 with one joint, 20,000
with two; [buses.md](buses.md)).

| id | was | now | its own fittings |
|---|---|---|---|
| `veh-new-routemaster` | 3,174 | 9,436 | LT7 with curved ends of its own ([bus-faces.md](bus-faces.md)), described below |
| `veh-aec-routemaster` | 2,706 | 5,924 | solid front wings and an apron under the bonnet (the kit's bonnet on a detailed bus), the lower saloon's front window over the bonnet, the chrome radiator surround and the maker's triangle, the route number box over the cab, the split upper front windows with their vents, the roof dome's vents, the rear route box, the open rear platform with its pole |
| `veh-neoplan-skyliner` | 3,663 | 9,919 | curved ends of its own, the "sharp cut" glazing, the doors and the louvres (below) |
| `veh-ikarus-280` | 4,498 | 10,260 | rain gutters, three hatches, the underfloor engine's grille on the left, the dark lamp panel and the name on the nose |
| `veh-skoda-15tr` | 4,520 | 10,312 | the trolley gear (converter box, rope reels, pole hooks), hatches, gutters, the traction motor's grille |
| `veh-van-hool-exquicity` | 4,346 | 10,470 | the roof fairings ramped at their ends, a light strip across the nose, the chin spoiler, the rear wheels behind covers, the nose's plan rounded wide (0.95 m along the side, 0.55 m across), the driver's door and window on the left |
| `veh-blue-bird-vision` | 2,938 | 8,646 | solid black front wings and an apron, the eight-way warning lamps (amber, red) and the SCHOOL BUS sign on both caps (the windscreen lowered under the front one), the stop arm folded on the left, the crossing arm on the bumper, cross-view mirrors on stalks, the rear emergency door, the district's name, clearance lamps, hatches |
| `veh-gm-scenicruiser` | 3,686 | 9,190 | the fluted aluminium sides (chrome strips cut round the arches and the door), the windscreen's pillar, clearance lamps front and rear, a hatch |
| `veh-skoda-706-rto` | 3,520 | 9,958 | curved ends of its own (`worldBusRto.ts`, below), rounded side windows with vents, chrome mouldings, pale arch lips, side indicators, the roof rack between two long hatches |
| `veh-curitiba-biarticulado` | 5,797 | 13,240 | the boarding flaps folded under the doors' high sills (the tube stations), three air-conditioning units, hatches, gutters, the name on the nose |
| `veh-ikarus-260` | 3,118 | 7,290 | gutters, hatches, the rear engine's grille on the left, the dark lamp band and the name, service flaps |
| `veh-leyland-national` | 3,088 | 9,663 | curved ends of its own (below), the louvred roof pod, the rail under the cove, riveted panel joints, hoppers, the driver's sliding window, the emergency door, stalk mirrors |
| `veh-mb-o305` | 2,994 | 7,326 | the dark lamp band, the star on the nose and the tail, hatches in the red roof, gutters, the engine's louvres, service flaps |
| `veh-skoda-14tr` | 3,152 | 7,356 | the trolley gear (converter box, rope reels, pole hooks), hatches, gutters, the motor's grille, service flaps |
| `veh-adl-enviro400` | 3,020 | 7,292 | the staircase window behind the driver, the engine bay's louvres at both rear corners, the rear route box, hatches, gutters |
| `veh-karosa-sm11` | 3,000 | 7,184 | the dark lamp band and the name, three hatches, gutters, the engine's grille behind the rear axle, service flaps |
| `veh-liaz-677` | 2,908 | 7,552 | the glazed roof edge (skylights over every window, both sides), a chrome bar across the nose, hatches, the engine's louvres, service flaps; the rear door moved 10 cm back, clear of the rear arch's trim |
| `veh-bristol-lodekka` | 3,030 | 9,908 | a body of its own (below) |
| `veh-bussing-d2u` | 3,246 | 7,350 | the staircase window behind the driver, the engine's louvres, the rear route box, hatches, gutters |
| `veh-tatra-500-hb` | 2,736 | 7,476 | chrome strips at the skirt, the rear engine's air intakes both sides, the roof rack and ladder, chrome bars across the nose, a hatch, service flaps |

### The Skoda 706 RTO

The intercity bus of the photographs (not the city MEX, whose display box stands on the roof): axles
at 1.6 and 7.05 m (the published 5.45 m wheelbase) and one door at 2.66-3.7 m, right behind the front
wheel. Both ends are bus faces ([bus-faces.md](bus-faces.md)) in `generator/worldBusRto.ts`, and what
must stay recognisable is:

- **front** - the domed cream forehead over two curved panes that wrap far round the corners, a slim
  post between them; the colour band dipping in a V to the grille, leaving pale cheeks; the wide barrel
  grille of chrome bars across and down in a heavy chrome frame; single round lamps in the cheeks, oval
  amber indicators at the corners, the winged badge, the wrapping bumper with its chrome strips;
- **side** - windows with well rounded corners, a vent in every other one, chrome mouldings under the
  windows and over the solebar, the pale lips of the wheel arches, the open rack between two long hatches;
- **rear** - two curved panes in a tail that leans forward to the roof over a swollen boot, the boot
  lid's two seams, small upright lamps in chrome frames, the wrapping bumper.

The door's leaves carry the livery's bands (`DoorStyle.bands`, busAssembly.ts: paint by height on
sliding leaves, none by default).

The school bus's warning lamps are their own colours (`warnAmber`, `warnRed`) with no lamp
role, so the game never blinks them as indicators.

### New Routemaster

One of the first eight (LT7, route 38), `newRoutemasterFaces` and `newRoutemaster`. The doors are on the
right as on every bus of the kit and on the left of the real one, so every asymmetric feature is mirrored
with them: a flipped photograph is the reference. What must stay recognisable:

- **front**: the lower windscreen's edge and the black wedge under it falling diagonally to the door side,
  the upper windscreen wrapped round both corners under a domed roof, the wide black display in the red
  band, round head lamps with a ring of eight LEDs, the roundel, the branch guard over the door side;
- **sides**: the off side's glazed staircase rising forward from deck to deck, parallel to the raked ends
  of the upper row and of the driver's black field; the door side's long upper row ending in a curved
  pane, three doors in one black band, short windows with a metre of red between the decks;
- **rear**: the domed red tail, the glass sweep climbing from the rear door's corner to the opposite upper
  corner and on into the off side's upper row, the black skirt with its column of round lamps, the
  slatted vents on the tail and over the rear door.

### Neoplan Skyliner

`generator/neoplanSkyliner.ts`: the current body (the coaches photographed from 2011 to 2023), measured on
the photographs with a projective fit over the three axles. What tells it from other coaches:

- **front** - a dark upper windscreen leaning back about half a metre a metre into the roof, over an
  upright lower one, a body-coloured band between them; a bowed bumper whose top edge dips in the middle
  and rises into a wing at each corner; almond lamps sweeping up round the corners over black slits with
  the fog lamps; the trapezoid emblem over the chrome name bar; mirrors hanging from the band;
- **sides** - black glazing on both decks round two body-coloured ribbons climbing forward (`LOW_RIBBON`,
  `HIGH_RIBBON`: edges as [y, u]), the lower glass ending in a slant, 0.7 m further back on the right,
  where the middle door stands under it; closed panels over the two rear axles, louvres at the tail;
- **rear** - a window field tapering down into the engine flap, five louvres, lamps wrapping the corners.

The front door stands 0.84-1.74 m behind the nose and the middle one at 7.44-8.34 m, as on the
photographs. The face's paint is a few panels laid on its skin along its own grid (`skin`), far cheaper
than `layers`; a door's body-coloured lower part under its glass is `DoorStyle.lower` (busAssembly.ts).

### Leyland National

An 11.3 m single-door bus (11351/1R) in National Bus Company poppy red, roof, dome
and pod too, with the single white band under the windows, its ends drawn as faces ([bus-faces.md](bus-faces.md); `leylandNationalFront`,
`leylandNationalRear`). The doors are on the kit's right, so everything one-sided is mirrored from
the photographs: the driver's window and emergency door are on the left, the engine's mesh on the left of the tail.

- **Front**: one deep windscreen (1.47-2.52 m, 2.3 m across, 0.2 m corners) wrapping towards the
  sides with a slim centre bar; three dark panes in the dome, the wide destination box and a small
  pane slanting back round each corner; bezels with the headlamp inside and the clear and amber lamps outside; the
  round badge; the pale bumper 5 cm proud with two overriders, two fog lamps and the plate.
- **Sides**: the door (0.47-1.6 m from the nose) opposite the driver's sliding window, six alike
  windows with rounded corners in 1.415 m bays, a narrow one at the tail; joints at every bay, the
  skirt's creases; the roof edge a 0.42 m wide cove above a rail at 2.6 m.
- **Rear**: the pod from 9.0 m back, its wide top almost level (3.22 m at the edges, 3.25 m in the middle) with
  short sloping sides, louvres across its forward slope, its sloping end flush with the tail at 2.95 m; one wide rounded window in its own panel; a nearly flat tail with
  soft corners; the engine door with the square mesh; amber, white and red lamps stacked; a
  pale bumper with a grille; the yellow plate over the window.

### Bristol Lodekka

`generator/bristolLodekka.ts` draws the rear-platform LD with its 8.23 m body: the kit supplies only the shell
behind the bulkhead (`Bonnet.own`), the wheels and the arches. Everything is mirrored, for the game boards on
the right: the platform and the recess beside the bonnet are on the right, the driver's cab on the left.

- **Front** - three faces (`drawFaceOn`): the upper deck, 20 cm behind the nose, over both the cab and the
  recess, with two panes, the blind boxes and the cream band; the cab, moved off the centre line, its windscreen
  in a silver rim whose foot rises over the bonnet; the bowed panel and the bonnet with the framed grille of
  upright bars. The panel is 24 cm deep below the bonnet, clear of the steered wheels under their mudguards.
- **Tail** - a curved face whose lower right corner is a `NOSE_HOLE`: the platform's floor, stairs and poles
  stand behind it. There are no `doors`, so no doorway is cut in the shell.
- **Windows** - `laid` puts the round panes on a face along the skin's own grid, a tenth of the triangles that
  masks and panes cut into the skin would take.
- Its axles are at 0.76 and 5.73 m (the 4.98 m wheelbase, the front wheels under the cab), not under the saloon.

## Tests

`test/busFace.test.ts` checks the Skyliner's outline and paint. `test/rolling.test.ts` lists the twenty with their rolling nodes; the door suite lists the two open-platform buses with the jeepney among those with no doors to open; the world bus suites check the
budget, the size (a refined bus's bumpers, plates, displays and badges stand proud of its
ends, so they are left out of the length) and the rest as for every world bus; the shared
flicker, rig and catalog suites cover the rest.
