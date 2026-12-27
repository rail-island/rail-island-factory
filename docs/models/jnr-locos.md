# JNR locomotives, the Blue Train, the DT650 and the CT270

**Covers** - the JNR C62, D51 and C57 steam locomotives (`proc-vehicle-jnr-c62`, `proc-vehicle-jnr-d51`, `proc-vehicle-jnr-c57`), the EF66 electric (`proc-vehicle-jnr-ef66`), the DD51 diesel (`proc-vehicle-jnr-dd51`) and the 24-series Blue Train coach (`proc-vehicle-blue-train-24`), and Taiwan's D51 and C57, the TRA DT650 (`proc-vehicle-tra-dt650`) and CT270 (`proc-vehicle-tra-ct270`): their kits, variants, deviations and tests.
**Code** - `generator/jpLocos.ts` (`JNR_LOCOS`), `generator/jnrD51.ts`, `generator/jnrD51Parts.ts`, `generator/jnrD51Tender.ts` (the D51), `generator/traDt650*.ts` (`TRA_STEAM`, the DT650), `generator/traCt270*.ts` (`TRA_CT270`, the CT270), `generator/jnrC62*.ts` (the C62), `generator/jnrC57*.ts` (the C57), `generator/jnrDd51.ts` (the DD51), `generator/steamLoco.ts`, `generator/carbodyKit.ts`, `generator/seriesCab.ts`, `generator/usHoodKit.ts`, `generator/usTransit.ts`, `test/jpLocos.test.ts`, `test/face-jnr-d51.test.ts`, `test/face-tra-dt650.test.ts`, `test/face-tra-ct270.test.ts`, `test/face-jnr-c62.test.ts`, `test/face-jnr-c57.test.ts`, `assets/jnr-c62/`, `assets/jnr-c57/`, `assets/jnr-d51/`, `assets/tra-dt650/`, `assets/tra-ct270/`, `assets/jnr-ef66/`, `assets/jnr-dd51/`, `assets/blue-train-24/`
**See also** - [jp-emus.md](jp-emus.md), [us-steam.md](us-steam.md), [us-diesels.md](us-diesels.md), [steam-locomotives.md](steam-locomotives.md)

## The designs

| id | title | parameters (default first) | length | notes |
|---|---|---|---|---|
| `proc-vehicle-jnr-c62` | JNR C62 | `unit` | 13.1 m + tender 8.375 m | C62 2: 4-6-4 (2C2), three 1,750 mm Boxpok drivers, the swallow deflectors, the six-axle 10-22 tender |
| `proc-vehicle-jnr-d51` | JNR D51 | `unit`, `variant` (`standard`, `namekuji`) | 12.4 m + tender 7.33 m | 2-8-2, four 1,400 mm Boxpok drivers; the standard's feedwater heater and dome casing, the namekuji's long casing |
| `proc-vehicle-jnr-c57` | JNR C57 | `unit`, `engine` (`c180`, `c1`) | 13.1 m + tender 7.18 m | 4-6-2, three 1,750 mm Boxpok drivers, the slim boiler, the 12-17 tender |
| `proc-vehicle-tra-dt650` | TRA DT650 | `unit` | 12.4 m + tender 7.33 m | DT668 of Changhua, Taiwan: the D51's frame and boiler with its own front, deflectors, cab and tender |
| `proc-vehicle-tra-ct270` | TRA CT270 | `unit` | 13.1 m + tender 7.18 m | CT273 of Changhua, Taiwan: the C57's frame, motion and barrel with its own front, casing, pipes, cab and tender |
| `proc-vehicle-jnr-ef66` | JNR EF66 | `livery` (`jnr`, `jrFreight`) | 18.2 m | Bo-Bo-Bo, the visored cab face at both ends, two diamond pantographs (the rear raised) |
| `proc-vehicle-jnr-dd51` | JNR DD51 | `livery` (`jnr`, `hokutosei`) | 18.0 m | the centre cab taller than the hoods, B-2-B: three bogies; DD51 842 / DD51 1093 |
| `proc-vehicle-blue-train-24` | Blue Train 24 series | `unit` (`sleeper`, `dining`) | 20.8 m | the OHaNe 25 sleeper (berth and corridor sides differ) or OShi 24 diner, two stainless lines |

The prototypes run on the 1,067 mm gauge; the models keep their real bodies (2.8 - 2.97 m wide)
on the factory's standard-gauge wheelsets, inside the UIC gauge.

- **C62** - C62 2, the "Swallow Angel" of the Kyoto Railway Museum, drawn by its own modules (`generator/jnrC62.ts`
  and `jnrC62Parts.ts`, the measures, `jnrC62Front.ts`, `jnrC62Body.ts`, `jnrC62Motion.ts`, `jnrC62Tender.ts`; test
  `test/face-jnr-c62.test.ts`), measured with the solved cameras of six photographs. The deflectors' foot follows the
  white-edged running board down to the beam and leaves the clad cylinder block open; behind it the guide bar, tall
  crosshead, red fluted rods and Walschaerts link in its cast bracket, over dark Boxpok drivers with round openings;
  drums, pumps and pipe loops fill the space under the board (the two sides differ). Deviations: the real engine is
  14.2 m to its drawbar and its tender 7.3 m (the firebox gives up the difference), and the real tender has four
  axles where the model keeps its six.
- **D51** - a `LocoSpec` on the steam kit with its tender (`unit`), its body drawn by its own modules;
  `variant` picks the standard engine or the early "namekuji" (slug) casing ("The D51" below).
- **C57** - a `LocoSpec` like the D51, with its tender (`unit`); `engine` picks C57 180 or C57 1 ("The C57" below).
- **EF66** - a square-ended carbody with a cab face (seriesCab.ts) at both ends; see "The EF66".
- **DD51** - its own builder (`jnrDd51.ts`); see the DD51 entry below.
- **Blue Train** - the car builder's shell, doors, bellows, couplers and TR217 bogies, with the
  sides laid out from photographs (assets/blue-train-24/SOURCES.md, measured in a projective fit
  along each side). `sleeper` is the 25-type two-tier B sleeper OHaNe 25 118 (1976), `dining` the
  OShi 24 101 dining car (the plain 24-series diner, not the rebuilt SuShi 24 "Grand Chariot").
  JNR blue with the 25 type's **two stainless lines** (1.12-1.17 m along the foot, 1.94-2.0 m under
  the windows), wrapping round the ends and stopping at the doors; a stainless roof and a grey air
  conditioner housing over each end (to 4.085 m). The sleeper's two sides differ: the berth side
  has eight wide, low windows (1.15 x 0.69 m) and two small toilet windows, the corridor side seven
  tall ones (1.07 x 0.94 m), a deck window, the frosted washroom window and two toilet ovals; one
  folding vestibule door at the door end on both sides (two narrow windows). The dining car has the
  kitchen's sliding door with its rail, four and five windows set high (2.38-3.0 m) with a vent
  between. Both ends: rounded corners, the gangway door in its bellows, two tail lamps, grab rails;
  underfloor boxes and tanks between the bogies. Deviations: the ends are the intermediate cars'
  (no OHaNeFu tail end with its conductor's windows and tail sign); the dining car's other side is
  drawn like the photographed one (no photo of it); the 24 type's three white lines and the later
  JR gold lines are not offered.

## The D51

Drawn from D51 200 and D51 51 through cameras solved over eight photographs (`assets/jnr-d51/SOURCES.md`, the
measurements). `jnrD51.ts` holds the body, `jnrD51Parts.ts` the paints, motion and trucks, `jnrD51Tender.ts` the
8-20 tender; the engine is 12.4 m to the drawbar, 19.73 m with the tender.

- **Standard** (D51 200, red plates, dark tyres and rods) - the feedwater heater across the smokebox ahead of the
  chimney, one 2.5 m loaf over sand box and steam dome, the framed opening low in the deflectors, brass boiler
  bands, the reach rod's cover on the left.
- **Namekuji** (D51 51, white tyres and rods with red flutes) - the long casing from the chimney back, the shorter
  cab with its roof carried on over the footplate, white lever and pipe through the board, copper pipes.
- **Both** - cast drivers pierced by eight openings (`box` with `ovals`), the domed smokebox door with its
  handwheel, treads sloping from the beam to the board, whose white edge rises over the pumps (feedwater right,
  compressor left) and comes down again before the cab; cooler pipes and reservoirs under it, the link in a
  cast bracket, the ash pan and its pipes over the trailing truck.
- **Deviations** - the tyres have 16 facets (two per opening); no plough, as on D51 200, 1 and 95; the cab is
  closed behind its panes; both types pull D51 200's tender, each with
  its own number and paint. The distant model has a 120-triangle budget
  (`lodTriangles: 200`) so that the casing, which tells the types apart, survives as a dome block (`d51Lod`).

## The C57

Drawn from C57 180 through one solved camera, its right side and front after five other engines
(`assets/jnr-c57/SOURCES.md`). `jnrC57.ts` holds the body, `jnrC57Parts.ts` the measures, paints, cylinder blocks and
leading truck, `jnrC57Tender.ts` the 12-17 tender. It shares the D51's cast rods (`castRods`), trailing truck, lamps, plates
and the tender's trucks and rear end; `shifted` sets those at the C57's own places.

- **Body** - a slim boiler (1.6 m over the cladding) whose smokebox edge is rolled over, one casing over sand box and
  steam dome sloping off at the rear, the tall lipped chimney, the feedwater heater's drum in brass straps on the
  front deck under the apron, deflectors with a framed opening low at the rear, the roof carried back to the tender.
- **Board** - white-edged from the beam up the slope to 2.07 m, broken off for the pump (feedwater on the right,
  compressor on the left) that stands up through it.
- **`c180`** (C57 180, the Ban'etsu line's) has black plates and copper pipes, **`c1`** (C57 1, the Yamaguchi line's)
  red plates, white corner posts and dark pipes.
- **Deviations** - no head mark, snow plough or second lamp; both engines share one body and tender; the drivers have
  eight equal openings and no drawn counterweight difference; lengths along the engine are known to about 0.15 m.

## The DT650

Taiwan's D51: DT668, the engine Changhua roundhouse keeps in steam. It shares `jnrD51.ts`'s frame, motion, boiler barrel,
board and pipes (their functions take the differences as parameters; the D51's own output is unchanged), measured in three
solved cameras (`assets/tra-dt650/SOURCES.md`). What tells it from D51 200:

- **Front** - six clamps round the smokebox door, two long hinge straps on the engine's left, a black handwheel, the red
  plate "DT 668"; a small headlamp in a broad black rim under a hood, before a plain black heater with rounded ends, the chimney standing 0.39 m clear of it (4.11 m); two red
  lamps on the box under the smokebox; a barred pilot leaning out to a point; a brake hose with red ends to the middle.
- **Deflectors** - 2.6 m over both, inside the narrower board's edge; unpierced, edged white all round, each with a yellow warning label.
- **Sides** - white tyres, red flutes in the rods, copper bands, three sand pipes fanning out from the dome casing each
  side; the lubricator on the right board, the two-stage compressor and the open reach rod on the left; the leaf spring
  of the trailing truck; brass whistle and safety valves.
- **Cab** - one window a side in a wooden sash, the plate under it; open behind: half-height sheets, a mesh gable with a label.
- **Tender** (`traDt650Tender.ts`) - coal sides 0.6 m high running nearly to the rear, a rolled foot and rounded corners over
  a deep channel sill, a ribbed cover at each front corner, long leaf springs, red tail discs, the lamp on the white line.
- **Deviations** - the engine keeps 12.4 m, so the cab roof ends there (the real one reaches about 13.1 m, over the
  tender); no crew or cab fittings beyond the back plate; the distant model has the D51's 120-triangle budget.

## The CT270

Taiwan's C57: CT273 (Kawasaki, 1943), back in steam since 2014. It shares `jnrC57Parts.ts`'s wheels, motion, cylinder blocks and trucks (the
blocks' half width and the rail guards are parameters), DT668's pilot and tender trucks, and the C57's boiler barrel; the outputs of the C57 and
the DT650 are unchanged. Measured in five cameras solved together (`assets/tra-ct270/SOURCES.md`). What tells it from C57 180:

- **Front** - a flat-faced door in six short clamps at uneven places, two short hinge straps, a black handwheel, the red plate "CT273" in a pale
  frame; a small headlamp deep in a hooded case close before a slim chimney with a hollow flare; a plain black heater, domed on one end and studded
  on the other; step pockets on the apron; a barred pilot; a brake hose with red ends.
- **Deflectors** - plain black, 2.6 m over both and inside the white edge, their upper 0.15 m folded inward, a hole in each top corner, a yellow label inside.
- **Boiler** - a longer casing (5.4 - 7.68 m) with a steep rear; a brass-bodied valve ahead of it feeding a steam pipe down each flank; three sand
  valves, two handrails and a cooler pipe folded to and fro on either side; brass safety valves in line, the generator on the ridge behind them.
- **Sides** - right: a tall can up through the board's gap and a thick pipe from it over the reservoir; left: the slimmer compressor, copper
  pipes with red cocks, the reach rod and a brass valve. No white below the board; brick-red flutes in dark rods.
- **Paint** - neutral blacks in steps, sampled from the photographs: frame, smokebox, boiler and cab, deflectors, the tender's side the greyest; the
  board's edge is a weathered line 64 mm deep, narrower on the slope.
- **Cab** - one wide window, the plate under it, a round light and a tall one under an arched hood over three louvres in front.
- **Tender** (`traCt270Tender.ts`) - flat sides falling in an S to a 2.5 m back, a flat locker at each front corner, a deep black sill.
- **Deviations** - the tender's back is assumed (no photograph), its lamp and plate after DT668's; the headboard and flags of the special trains, the
  tread pattern and the rivets are left out; weight and power are the C57's.

## The EF66

Measured from EF66 11, 27, 35 and 20 (assets/jnr-ef66/SOURCES.md: the photographs, scales and
measurements) and the published figures: body 17.1 m (18.2 m over couplers), 2.8 m wide, roof
3.67 m, the cab roof 3.87 m, bogie centres 5.3 m, wheelbase 2.8 m, wheels 1,120 mm.

- **Body** - the carbody kit (`EF66_SPEC`), square-ended between the two faces' joins 0.95 m
  behind each tip; its `front`/`rear` tables only raise the crown and shoulder over the cab
  (`EF66_CAB`: 3.87 m back to 1.65 m behind the tip, then the body's 3.67 m roof). d_f in the code
  is metres behind the front face's tip, as the photographs were measured.
- **Cab face** (`ef66Face`, drawn with `drawCabFace`) - upright from the skirt to the brow (2.72 m),
  a shelf sloping back 0.38 m to the windscreen's foot (3.05 m), the windscreen leaning back to
  0.6 m at 3.62 m under the visor's lip (0.44 m, 3.71 m), the cab roof rounding up behind it;
  chamfered corners (0.22 m at the lamps, 0.36 - 0.4 m at the windscreen). One pane runs across the
  windscreen and round its corners with the stainless pillars as decals over it, the frame is a band.
  JNR: cream between the brow and the lamp housings' top, narrowing between the housings down to
  1.69 m; the grille's opening (mask) and five chromed slats (decals); the number plate (mask) on the
  gold vee (four convex decals round it); the lamp housings at the corners as two stacked pods, the
  headlight over the tail light; the side's cream stripe carried on to the housings.
- **Sides** - the cab side window, the door with its narrow window and handrails, seven windows over
  seven louvres (slats as flat strips over the opening), both sides alike, both ends mirrored.
- **Ends** - the grey skirt with chamfered corners, the dark plough under it, the knuckle coupler in
  a black pocket. **Roof** - two diamond pantographs right behind the cab roofs (5.65 m from the
  centre; the photographs show the lower-frame-crossed PS22 type, drawn with the diamond kit), the
  rear raised; three hatches and the roof line on its insulators.
- **Liveries** - `jnr` (blue No. 15, cream No. 1; EF66 27) and `jrFreight` (EF66 20's JR Freight
  colours: light grey, the blue vee over the front down under the grille, a blue band along the
  sides falling behind the cab, black lamp housings, a light blue skirt). The distant model's face
  and sides carry the vee and the band as level bands (`lodFace`, `lodSide`).
- **Deviations** - the plate reads "EF6627" without spaces (the face's `number`; spaced lettering
  costs 600 triangles a face); the bogies are the shared kit's (secondary springs at the pivot only);
  the later JR Freight roof air conditioners and the 100-number body are not modelled. Triangles:
  about 14,400 (jnr) and 15,600 (jrFreight).

- **DD51** - its own builder (`jnrDd51.ts`, measured from the photographs in
  `assets/jnr-dd51/`, figures in its SOURCES.md), on czElectricKit's lofted `shell`: the cab 3.0 m
  long, full width (2.95 m), its eaves at 3.64 m and its roof crowned at 3.82 m, two windscreens
  at each end either side of a round column (0.48 m, silver in JNR red, blue on the Hokutosei)
  that rises from the hood roof, a sun visor over them; on each side a door at one end and two
  windows at the other, point-symmetric, the number under the line. The hoods, 2.3 m wide and
  3.25 m high from the 1.25 m walkway (the windscreens sit on them, 3.28 - 3.56 m), roll their roof edges (0.2 m); the radiator section at each
  end (1.55 m) stands 0.03 m proud and 0.05 m higher, meshed above and below the line, its fan
  on the roof; the flat end, its corners and top rounded (0.13 / 0.12 m), carries the two
  sealed-beam lamps in housings at +-0.76 m in the grey cap, the cut-out number between them and
  the two-leaf end hatch 0.9 m wide off the centre line. Louvre groups over the side doors
  straddle the line, a louvred intake at the cab end, the low grille box beside each hood at the
  cab, the exhaust over each engine. Paint: JNR red (#c9412b) with the light grey (#c2c4c3)
  roofs and hood tops, the white line under them at the same height on hoods and cab
  (2.79 - 2.91 m), the white running-board edge, black frame, light grey end beams; Hokutosei:
  blue with dark grey roofs, a gold band and a thin gold line under it, gold lamp surrounds, a
  grey beam and the round headboard. The end beams (0.45 - 1.25 m) carry the walkway frames, the
  chain, the tail lamps, the knuckle coupler and the hoses; two DT113 bogies at +-5.9 m (2.2 m
  wheelbase) and the idle TR106 in the middle, drawn with 1.46 m instead of 1.6 m so its brake
  cylinders clear the shared bogie's transoms. Not modelled: side handrails along the walkways
  (the photographed units have only grab handles on the hoods and cab), the steam generator
  details, the JR Freight renewal livery. The distant model is the five shells with the frame,
  the beams, the columns and the tanks. The hood unit kit's `trucks.middle` option it once used
  stays in the kit.

## Checking

`test/face-jnr-d51.test.ts`, `test/face-jnr-c57.test.ts`, `test/face-tra-dt650.test.ts` and `test/face-tra-ct270.test.ts` hold the D51's, the C57's, the DT650's and the CT270's features to their photographs. `pnpm exec vitest run test/jpLocos.test.ts` (ids and tractions; every combination inside the
UIC gauge, in budget, without coplanar faces; the steam engines' drivers, the D51's driver pitch, 19.73 m length and its casing per type; the C62's Boxpok drivers, six-axle tender and 21.475 m;
the EF66 and DD51 on three bogies, the EF66's raised pantograph, bogie centres and body length; the Blue Train's cars).
