# Shinkansen 0 series

**Covers** - the JNR's first high-speed train (`veh-shinkansen-0`): its references, dimensions, the `unit` parameter (the end car, the motor car, the pantograph car, the Green car, the buffet car and the full articulated train with its `cars`), the three liveries, how the bodies are lofted (the shared slice body), the nose, the formation, the deviations and the tests.
**Code** - `generator/shinkansen0.ts`, `generator/shinkansen0Nose.ts` (the nose, cab and plough), `generator/shinkansen0Car.ts` (window layouts, roof, skirts, ends, bogies), `generator/sliceBody.ts`, `generator/sliceLoft.ts`, `generator/emuParts.ts` (`centreCoupler`), `generator/tramKit.ts` (`articulate`), `test/shinkansen0.test.ts`, `test/face-shinkansen-0.test.ts`, `assets/shinkansen-0/`
**See also** - [tgv-duplex.md](tgv-duplex.md), [dr-vt1816.md](dr-vt1816.md), [vehicles.md](vehicles.md), [parameters.md](parameters.md), [vehicle-rig.md](vehicle-rig.md), [lod.md](lod.md), [the source notes](../../assets/shinkansen-0/SOURCES.md)

## The design

| id | title | parameter | values (default first) | triangles |
|---|---|---|---|---|
| `veh-shinkansen-0` | Shinkansen 0 series | `unit` | `endCar`, `motorCar`, `pantographCar`, `greenCar`, `buffetCar`, `train` | 15,200 to 16,000 an end car, 10,000 to 12,400 an intermediate car |
| | | `cars` (with `train` only) | `4` (default), `2`, `3`, `5` .. `8` | the cars added up: about 30,300 (2) to 97,200 (8) |
| | | `livery` | `jnr`, `freshGreen`, `doctorYellow` | |

Every 0 series car is a motor car: there is no unpowered trailer, so the
intermediate cars are the unit's other motor cars and its special cars.

- `endCar` - the end car (types 21 and 22, the default and the train's
  "locomotive"): the round bullet nose, the cab standing on it, the blue plough.
  The nose is at +X; the inner end carries the gangway door and a centre coupler.
- `motorCar` - the intermediate motor car (type 25): a door at each end.
- `pantographCar` - its partner (type 26), with the diamond pantograph behind the
  wind shield at the car's end, raised to the game's contact wire (5.88 m,
  `RAIL_COLLECTOR_TOP`), not the prototype's 5.0 m line.
- `greenCar` - the first-class Green car, a window to two of its wide-spaced
  rows, the clover and its lettering by the doors (photographed: 16-1).
- `buffetCar` - the buffet car (type 35): one door, the saloon's and the
  buffet's four windows each, a service hatch (one side photographed, 35-1; the
  other repeats it).
- `train` - the whole train as one articulated vehicle of `cars` cars (below).

Each car is centred between its coupling planes (the nose tip of an end car, a
plane 0.25 m beyond each inner end wall), so the game can couple them in any
order. The catalog fields are `EMU_CATALOG` (rail vehicles, group `unit`).

## Liveries

A `livery` (`Livery`) holds the palette, the stripes' heights, the measured
curves of their front ends on the nose, and the **build** it was photographed on,
which picks the windows (`carLayout`):

- `jnr` - Ivory No. 1 and Blue No. 20 on the 1964 build: a large window to two
  seat rows; the blue window band with its long rounded front, a blue line at the
  roof's edge. 21-1, 16-1, 35-1.
- `freshGreen` - JR West's 2002 renewal on the later build with a small window a
  row: silver grey, a dark grey window band, the green line right under it, a
  dark plough with bright side plates. 22-7951 of the set R67.
- `doctorYellow` - the 922 series test train, set T3 (922-26): yellow with a
  yellow cap (set T2's was cream), the blue stripe under the windows drooping
  toward the lamp, the crew door alone, three windows and fourteen.

## Dimensions

| quantity | end car | intermediate car |
|---|---|---|
| over the couplers | 25.15 m (nose tip to the plane) | 25.00 m |
| between two bodies | 0.50 m | 0.50 m |
| bogie centres | 17.5 m, 3.5 m in from the inner end | 17.5 m |
| bogies | DT200, 2.5 m wheelbase, 910 mm wheels, traction motors | the same |
| width, roof | 3.06 m (the real 3.383 m narrowed to the envelope), 3.975 m | the same |
| coupler height | 1.0 m | 1.0 m |

## Construction

Measured with cameras fitted to five photographs at once; the figures stand at
the head of the two modules.

- **Nose** (`shinkansen0Nose.ts`, tip to 5.2 m) - its own loft: a bullet 1.75 m
  high at the tip, the cap's seam a circle of 0.68 m radius 0.47 m back, the
  section growing from round to full-shouldered at the cab. The paint's edge is
  level at 1.02 m all round. The cab stands on the bonnet: framed panes between
  leaning posts, two in front and two on each side, under its own roof. A lamp is
  a chrome ring on the skin with two head lamps one over the other and the tail
  lamp's filter ahead of them.
- **Plough** - a concave sheet carried round under the nose to a foot 0.17 m over
  the rail, going over into the skirts; the V-shaped vane stands out of it, with
  swept side plates and rail guards.
- **Cars** (`shinkansen0Car.ts`) - the straight section is the shared slice body
  (`sliceBody.ts`), its paint edges slice vertices; panes with rounded corners,
  plug doors, the grey cowl with its louvre groups along both roof edges.
- **Below** - skirts hung to 0.62 m along the whole car, also over the bogies as on
  the prototype (sheets, so the bogies turn behind them), a closed equipment bay
  between the bogies, and the DT200 with its deep frame, coil springs either side
  of the axle boxes and big air springs (`drawBogie`).

## The full train

`shinkansen0Train(n)` lays the cars out front to back, the train centred on x =
0: an end car at each end (the rear one drawn facing +X about its centre, then
turned), between them pairs of motor cars - every pair has one pantograph car
(the end cars pair with the pantograph car next to them). A train has two to
eight cars (the skill's limit for full trains; the default is four), odd counts
included: an odd train's last pantograph car feeds both its partner and the
trailing end car, a group of three (the prototype ran only even formations).
The two-car train is the two end cars alone, without a pantograph. The
eight-car train's buffet car takes the middle. The longer Hikari formations (10
to 16 cars) are retired values that a saved map resolves to the eight-car train.
The Green car is offered as a single car only.

Each car is a section (`articulate` from the tram kit) hinged at the coupling
plane ahead of it, one bellows joint over the 0.50 m between two bodies, a 10
degree bend. As in the VT 18.16, every car keeps its own two bogies, so the rig
has two supports per section; the joint only skins the gap. Inside the train the
cars leave out their gangway frames and keep their end doors and couplers.

## Distant model

`shinkansen0Lod` builds a `UnitBody` for `fitUnit` (lodUnits.ts): the section,
the skirt, body colour and stripes (without the thin line at the roof's edge); the
end car's nose as the upright bullet, the bonnet from the band's foot to its top
and the windscreen, its cab painted without the band; the windows and the bogies
(no pantograph, [lod.md](lod.md)). A single car has 100 triangles; the train keeps the full
model's sections and joints within 100 triangles a car and 500 at most
(`lodTriangles: 500`, so the eight-car train keeps 500), the intermediate cars'
bogies given up first.

## Game properties

Every car 740 kW (four 185 kW motors), 220 km/h. Weights are estimates: end car
60 t, pantograph and Green car 58 t, motor car 57 t, buffet car 56 t. The train
adds its cars up (`cars` x 740 kW). The liveries do not change the figures.

## Deviations

- The body is 3.06 m wide, not 3.383 m: the repository's 3.1 m rail envelope.
  The nose keeps its true width at the cap and narrows to the body's by 3.2 m.
- The parameter's title says Green car 15; the photographed car is 16-1.
- No clear photograph shows an ivory type 25 or 26 from the side: their windows
  follow the seat rows, and they carry no number.
- The green and the yellow train never had a Green or a buffet car (type 35):
  those values show the later build's layouts (37-2523's for the buffet).

## Checking

`pnpm exec vitest run test/shinkansen0.test.ts` (ids and parameters, every car in
every livery: the 16,000 triangle cap, the 3.1 m and 4.7 m envelope, the length
over the couplers, no coplanar faces; the bogies 17.5 m apart; the nose's
fittings and the pantograph's height; `test/face-shinkansen-0.test.ts` the round cap, the level paint, the vane, the cab's panes and each livery's windows; the formation of every train size; the
articulated trains' sections, hinges, joints and two supports a car; deterministic
bytes, the distant models). Views: `pnpm exec tsx generator/orthoViews.ts proc-vehicle-shinkansen-0 <dir> unit=<value> [cars=<n>] [livery=<value>]`.
