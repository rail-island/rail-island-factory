# North American carbody locomotives and the Acela

**Covers** - the streamlined North American designs (`proc-vehicle-emd-f7`, `proc-vehicle-emd-f40ph`, `proc-vehicle-ge-p42dc`, `proc-vehicle-siemens-alc42`, `proc-vehicle-prr-gg1`, `proc-vehicle-amtrak-superliner`, `proc-vehicle-amtrak-acela`): measures, liveries, the carbody kit they are lofted with, the Acela's cars and train, deviations and tests.
**Code** - `generator/usCarbodies.ts` (`US_CARBODIES`), `generator/emdF7.ts`, `generator/emdF7Nose.ts`, `generator/usF40ph.ts`, `generator/usF40phNose.ts`, `generator/usF40phUnder.ts`, `generator/usAlc42.ts`, `generator/usAlc42Nose.ts`, `generator/usAlc42Under.ts`, `generator/carbodyKit.ts`, `generator/sliceBody.ts`, `generator/amtrakAcela.ts`, `generator/amtrakAcelaNose.ts`, `test/usCarbodies.test.ts`, `test/face-emd-f7.test.ts`, `test/face-emd-f40ph.test.ts`, `test/face-siemens-alc42.test.ts`, `test/face-amtrak-acela.test.ts`, `assets/emd-f7/`, `assets/emd-f40ph/`, `assets/ge-p42dc/`, `assets/siemens-alc42/`, `assets/prr-gg1/`, `assets/amtrak-superliner/`, `assets/amtrak-acela/`
**See also** - [us-diesels.md](us-diesels.md), [loading-gauge.md](loading-gauge.md), [shinkansen-0.md](shinkansen-0.md), [vehicles.md](vehicles.md), [openttd-figures.md](openttd-figures.md)

## The designs

| id | title | parameters (default first) | over couplers | triangles |
|---|---|---|---|---|
| `proc-vehicle-emd-f7` | EMD F7 | `livery`: `santaFe` (red warbonnet), `unionPacific`, `southernPacific` (Daylight); `unit`: `aUnit` (cab), `bUnit` (booster), `train` (`cars` 2 A-B, 3 A-B-A, 4 A-B-B-A) | 15.44 m A, 15.24 m B | about 15,000 the A unit, 8,300 - 8,500 the B unit |
| `proc-vehicle-emd-f40ph` | EMD F40PH (draft) | `livery`: `phaseIII`, `phaseII` | 17.12 m | about 15,100 |
| `proc-vehicle-ge-p42dc` | GE P42DC Genesis | `livery`: `phaseV`, `phaseIII`, `via` | 21.03 m | 12,400 - 13,600 |
| `proc-vehicle-siemens-alc42` | Siemens ALC-42 Charger | `livery`: `phaseVII`, `midwest` (an SC-44 in the Amtrak Midwest scheme) | 21.79 m | 14,800 - 16,000 |
| `proc-vehicle-prr-gg1` | PRR GG1 | `livery`: `brunswick`, `tuscan`, `pennCentral` | 24.23 m | 12,700 - 13,700 |
| `proc-vehicle-amtrak-superliner` | Amtrak Superliner | `unit`: `coach`, `sleeper` | 25.91 m | 11,500 - 11,600 |
| `proc-vehicle-amtrak-acela` | Acela Express | `unit`: `powerCar`, `businessClass`, `firstClass`, `cafe`, `train` (`cars` 3 - 8, default 4) | 21.22 m power car, 26.64 m coach | about 15,200 the power car, 9,800 - 10,300 a coach with its cabin |

All are drawn at their real size to the US loading gauge ([loading-gauge.md](loading-gauge.md)),
3.04 - 3.24 m wide. The F7, F40PH, P42DC and ALC-42 are diesel locomotives (`DIESEL_LOCO_CATALOG`),
the GG1 an electric locomotive (`ELECTRIC_LOCO_CATALOG`), the Superliner a coach (`COACH_CATALOG`), the Acela an electric trainset
(`EMU_CATALOG`). All have AAR knuckle couplers (`knuckleCoupler`, usHoodKit.ts) and US trucks
(the diesel toolkit's bogie; the F7 its own Blomberg truck); the GG1 has its own 2-C+C-2 running gear.

## The carbody kit (`carbodyKit.ts`)

A body is a `CarbodySpec`: the flat body's section (belly, shoulder, crown, the skirt and the
lower body's foot, the side's lean; with `roofPower` the roof arc is a superellipse, flatter with
tighter corners, instead of a quarter ellipse) and, at either end, a `NoseShape`: a plan that rounds from
a blunt tip to the full width over `len` (a superellipse of `power`), and tables over d (metres
from the tip) of the crown, shoulder, belly, skirt top and skirt bottom; past a table's last row
the body's own value holds. A double-ended body (the GG1) has a nose at both ends; a flat end
is a wall. `cuts` lift the skirt over the trucks; with `cutRadius` the skirt's edge rounds up
into an arch at each end of a cut that lies on the body (a quarter ellipse over that length,
four stations round it; default 0, a square drop); `stations` adds stations (a painted field's
edges). `carbody(spec)` turns it into a `SliceBody`
(sliceBody.ts) with stations dense in the noses, and `carbodyShell` lofts it with every face
painted by a `Painter` - a function of the face's d, its height and its region - so a livery is
horizontal bands (`bandPainter`), a nose field and decals laid on the lofted surface
(`sideDecal`, `stripDecal`: the warbonnet's band, the GG1's pinstripes). Windscreens are
`crownPane`s or shaped ones (`shapedCrownPane`),
cab windows and grilles `sidePanel`s, portholes `surfaceDisc`s; lamps on a nose's crown are turned
from the surface toward the front (`crownLamp`).

## The models

- **EMD F7** - its own modules: `emdF7.ts` (units, sides, trucks, sets, liveries, distant model)
  and `emdF7Nose.ts` (the cab end); what names the type is in
  [recognisable-trains.md](recognisable-trains.md#emd-f7). The nose is a **depth map seen from the
  front** (`noseDepth(z, y)`): the bulb and the raked cab front as two solids blended where they
  meet and closed onto the lofted body 2.08 m behind the tip, drawn as one grid. Paint is given
  as outlines in (z, y) and cut along that grid's triangles (`paintNose`), so it follows the
  facets; lamps, number boards, anticlimber and pilot stand on the same map. The B unit
  (`bUnit`, 50 ft) is the engine room between two flat ends with diaphragms, three portholes a
  side and no cab. `train` is a set of units (`f7Set`): the A unit leading, B units behind, and
  with three or more units a second A unit turned at the rear; drawn as an articulated vehicle
  (`articulate`, tramKit.ts) hinged at the coupling planes with a diaphragm over each gap.
  **Santa Fe's warbonnet**: the yellow stripe up the nose, the oval herald with its wings and four
  red windows, the red bonnet back to its rounded tail behind the first porthole, the silver
  tongue's round tip just behind the cab door, all edged in yellow and black.
  **Union Pacific**: yellow with a red line at the foot and under the grey roof, the name either
  side of the lamp, the winged shield, the anti-glare green before the windscreen.
  **SP Daylight**: the orange band between white lines, the upper one sweeping down round the
  door lamp, the lower one down to the anticlimber.
- **EMD F40PH** - its own modules: `usF40ph.ts` (body, roof, rear, distant model), `usF40phNose.ts`
  (nose, cab front, lettering, plough), `usF40phUnder.ts` (trucks, tank). Flat plate throughout, each surface
  a `Flat` with its own coordinates, solved from four photographs at once: the raked vee nose with its recessed
  headlights, the nearly upright two-pane cab front, the bevelled roof with four fans, the rear platform; the
  trucks stand 0.52 m behind the middle. Phase III is unit 406 as in 2011 (silver roof, ditch lights, air
  conditioner; the anniversary lettering left out), Phase II unit 257 as in 1980 (black roof, white boards, horns,
  striped plough). A draft in the workshop.
- **GE P42DC** - measured from photographs (assets/ge-p42dc/SOURCES.md: 167's near-orthographic
  side at 51 px/m, 27 head-on at 136 px/m). Its own slice body (`p42Body`) on the slice kit with
  the section's top drawn by `arcProfile`: the side vertical from the frame to the crease at
  3.30 m, the upper band leaning in to 4.02 m (it holds the cab windows and the louvres), the
  roof's rounded edge to the 4.37 m crown. The face: vertical up to the knee at 2.15 m, then
  raked at 58.6 degrees (1.64 m up per metre back) to the roof 1.4 m behind the apex; in plan a
  shallow V (the corners 0.27 m behind the apex at 1.27 m half width) with 45-degree corner
  chamfers to the full width. On the face's planes: two windscreen panes (3.53 - 3.97 m, 1.13 m
  wide) with wipers, the number board standing out of the V, the twin headlights in their
  pocket, red markers; on the knee's V the ditch lights and the lamp boxes; the plow following
  the V. The sides (the left and right differ in the louvres behind the cab: two framed filters
  on the left, one fine grille on the right): the two-pane cab window with its mirror plate,
  the narrow cab door up through the band with its window, step well, handrails and ladder, the
  cabinet with its grille and the hatch by the nose, the engine room's louvres along the band
  (4.15 - 8.79 m), its hatch, the band louvre at 14.15 m, the four radiator intakes over the
  rear truck, the rear side door; the fairing between the trucks down to 0.72 m with the
  reservoirs and battery box under its tail. The rear end: the door left of centre, twin
  headlights above it, markers, the painted number. The roof: horn and antennas on the cab, the
  exhaust, the radiator hatch with two fans. The GE (Krupp-design) trucks: fish-belly side
  frames, coil springs either side of each axle box, dampers, traction rods. Liveries: **Phase V**
  (unit 78) silver over a thin red stripe and grey skirt, the blue face above a V under the
  headlights, the blue running down the cab side to the door and over the roof, the swoosh
  coming down the rear band, the side's AMTRAK and travel mark; **Phase III** (the 2011 heritage
  unit 145) the blue, white and red stripes round the face, the black cab, roof and underbody;
  **VIA** (915) teal over the cab and roof and along the top, the yellow wedge from the nose
  tapering back over the grey. Fields that cross the lofted facets are panes and decals laid on
  the shell (`p42Strip`, `shapedCrownPane`, the face planes' panels).
- **Siemens ALC-42** - on its own modules, no kit: one surface through rails measured with seven solved cameras
  (`usAlc42Nose.ts`), its paint cut on the same triangles, lamps, panes and letters draped over it. `phaseVII` is
  Amtrak 363, an ALC-42: the white vee, the bowed lower skin, slanted lamp housings, the swoosh to a lighter blue rear.
  `midwest` is IDTX 4610, an SC-44, with its own lower face: round lamps, the mask down round the display, the white
  band between mask and blue pillar, beacons, dots shrinking from both ends. The two sides differ as photographed.
  The truck is traced from a square-on photograph of an SC-44's. Phase VI and the special paints are not drawn. The
  features are listed in [recognisable-trains.md](recognisable-trains.md#siemens-alc42).
- **PRR GG1** - Loewy's welded body on its own slice body (`gg1Body`, the carbody kit's shell and
  painter with the GG1's own section, no kit change): the lower body upright and full width (10 ft 4 in)
  from its foot (1.22 m) to the shelf (2.85 m) along both hoods; over the shelf each hood's upper part
  leans in and narrows from nearly the body's width at the end to 2.0 m at the cab, its crown at 3.86 m,
  so the crew look forward past it through the rounded windows in the cab's front corners; the shelf
  sweeps up 0.45 m into those corners over the last 2.2 m; the raised centre cab (4.15 m, its front
  wall 5.9 m from each end, raked and rounded over at the top). The ends stand nearly upright, blunt and
  rounding to the full width over 1.15 m, the crown rounding over at the top; on each the door in its
  gaps, the arched opening with the headlight, the keystone (PRR schemes, with the number), grab irons
  and ladder rungs, and the marker housings on the hood's top corners (red and white lamps, a number
  board with its numerals). Ahead of each end the deck and the cast pilot with the MU sockets, corner
  steps and handrails, 0.75 m to the coupler face. On each side the crew window (red-framed on 4935),
  the doors (gaps, a narrow window, a grab iron, the ladder under them), the louvres, the keystone at the
  middle, and the long four-panel grille low on one hood (diagonally opposite). Two diamond pantographs
  on the hoods 3.4 m from the ends (the rear raised, the front folded, 4.5 m folded over the rail). The
  running gear: on each half three 57 in drivers (1.48, 3.56, 5.64 m from the centre) in the frame's
  side plates with pedestals and axle-box covers, one bogie node, and the two-axle guiding truck
  (8.05, 10.52 m) under its cast side frame, a bogie node of its own. **Brunswick green** (4935) and
  **Tuscan red** (4913): the five gold pinstripes (2.24 - 2.56 m) leave the level 1.8 - 2.7 m from each
  end and sweep down in quarter ellipses to meet at the end's lower corner (`gg1StripePath`), a fine
  line along the foot round both ends, the teardrops behind the marker housings, the spaced
  PENNSYLVANIA across the cab and the number on each hood. **Penn Central** (4879): black, the white
  logo on the cab with PENN CENTRAL under it and the large numbers on the hoods, no stripes.
  Measurements in assets/prr-gg1/SOURCES.md.
- **Amtrak Superliner** - the bi-level long-distance car, measured on photographs of coach 34515 and
  a sleeper side-on, the end of coach 34122 and the ends of sleepers 32112 and 32038
  (assets/amtrak-superliner/SOURCES.md has the measurements): 85 ft long and 16 ft 2 in high, the
  nearly flat roof with rounded corners (`roofPower` 3.2) and its flutes, the slightly leaning sides,
  the body ending 0.88 m over the trucks and its side carried down to 0.25 m over the low floor
  between them (u -7.25 to 6.6 m from the middle, clear of the trucks' inner wheels, the drop-centre underframe), the corner steps at
  the ends. Phase IVb paint: the red line under the lower windows, two red pinstripes over the blue
  band (2.40 - 2.60 m) under the upper windows, "SUPERLINER" in the band and the number over it near
  the right-hand end, the travel mark beside the door; the stainless end walls plain. The lower deck
  fluted under the blue band and on the low floor's skirt. Windows with rounded corners, the wide
  ones split by a mullion. The coach: 11 upper windows (1.62 m, 1.97 m pitch); below, a narrow
  window and two pairs under the 3rd to 5th, the plug door 2.1 m on (its narrow window), the big
  air-conditioning grille over the +X truck and six locker doors over the other. The sleeper: five
  roomette windows, the stairwell's narrow window and five bedroom windows upstairs; downstairs
  a narrow window and two pairs, the door, a small window and the grille. The left sides carry the
  windows at the same places (the sleeper's corridor beside the bedrooms narrower windows, assumed)
  and a narrow louvre with lockers at the end instead of the grille. The ends: the diaphragm's
  black face plate over the upper deck with the end door's window, collision posts, red markers,
  a grab iron, the end sill; grab irons beside the door and at the corners. The door opens onto
  the lower deck's cabin over the low floor (`slDoor`).
- **Acela Express** - its own modules, `generator/amtrakAcela.ts` and `generator/amtrakAcelaNose.ts`
  (tested in test/face-amtrak-acela.test.ts), measured on fourteen photographs. The power car: the
  two-pane windscreen raked about 34 degrees under the numbered navy cab roof, four lamps in the blue smile, the
  bulging nose cover down to the red line with the coupler hidden behind it, the leaf and wordmark,
  the louvre panel, the roof well with two red single-arm pantographs, the rear one raised. The
  coaches: the tilt profile, framed windows by class, plug doors at the vestibules, ribbed roof
  covers with round fans; the first class wears the leaf in blue. `train` is articulated
  (`acelaTrain`), first class behind the leading power car, the cafe in the middle of five or more.

## Liveries

Simplified schemes: colour fields, stripes and plain stroke letters, no heralds or logos
(but the F40PH's Amtrak wordmark, the F7's nose emblems and the Acela's simplified leaf and wordmarks).
Running numbers are illustrative, but for the F40PH's 406 and 257 and the GG1's 4935, 4913 and 4879 (photographed units).

## Deviations

- The trucks are the diesel toolkit's generic cast truck (the Superliner's is not modelled in detail); the Acela's tilt is not drawn. The cafe car's window layout
  and the first class car's left side are not confirmed by a photograph.
- The P42DC's front and rear offsets keep the model centred (the photo puts the trucks 0.17 m
  further back); its VIA logo, flags and the heritage unit's dates are not drawn.
- The Superliner's left sides were not photographed side-on: their layout follows the right sides
  and the sleeper's corridor windows are assumed. Places along the car are good to about 0.3 m.
- No free photograph shows the Charger's rear wall: its door, lamps and rails are assumed.
- The P42DC's and ALC-42's interiors and the Acela's driving cab are not drawn. The F7 set's units
  are hinged as one articulated vehicle, not coupled loose.
- The GG1's quill drive and cast frames are simplified to plates, pedestals and covers; the hoods' upper side screens on one side are not drawn.

## Checking

`pnpm exec vitest run test/usCarbodies.test.ts` (ids, references, short value titles; every
livery at its published length, inside the US gauge and 16,000 triangles, without coplanar
faces, its axles and two supports, the fixed parts under the gauge's height; the GG1's two
pantographs; the F7's B unit and sets (formations, lengths, sections, joints, supports, distant models); the Acela's formations, train lengths and sections, each car on two trucks;
deterministic bytes and the distant models) and `test/face-emd-f7.test.ts` (the F7's nose, lamps, number
boards, pilot, sides and nose paint). The pantographs are also in
`test/pantographs.test.ts`.
