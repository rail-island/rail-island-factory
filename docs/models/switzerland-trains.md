# Switzerland's trains

**Covers** - the twenty Swiss designs of the eight-country plan: the RAe TEE II, the Roter Pfeil, the ICN, the Giruno, the FV-Dosto, SBB's FLIRT and KISS and the Rhaetian Railway's Allegra; the Re 460, Re 4/4 II, Re 6/6, Ae 6/6, Ce 6/8 II Krokodil and Ae 8/14 Landi; on the metre gauge the RhB Ge 4/4 III and Ge 6/6 I Krokodil and the MGB HGe 4/4 II; the EW IV, IC 2000 and Glacier Express coaches. Their kits, figures, deviations and tests.
**Code** - `generator/chUnits.ts` (`CH_UNITS`, `chLivery`), `generator/roterPfeil.ts`, `generator/chLocos.ts` (`CH_LOCOS`), `generator/chCe68.ts`, `generator/chGe66.ts`, `generator/mgbHge442.ts`, `generator/sbbRe420.ts`, `generator/sbbRe620.ts`, `generator/sbbAe66.ts`, `generator/sbbBoFace.ts`, `generator/sbbAe814.ts`, `generator/seriesHelpers.ts` (`flirt`, `kiss`), `generator/worldCoaches.ts`, `test/worldTrains.test.ts`, `test/giruno.test.ts`, `test/glacierExpress.test.ts`, `assets/sbb-*/`, `assets/rhb-*/`, `assets/mgb-hge442/`, `assets/glacier-express/`
**See also** - [shinkansen.md](shinkansen.md), [world-locos.md](world-locos.md), [world-coaches.md](world-coaches.md), [netherlands-trains.md](netherlands-trains.md) (the FLIRT's Dutch sister)

The catalog had no Swiss train before. Every design is filed under Switzerland.

## The designs

| id | title | kit | parameters | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-sbb-rae-tee` | SBB RAe TEE II | series, cab face, power car | `unit` (`endCar`, `middleCar`, `powerCar`), `cars` 3 - 6, `livery` (`tee`, `gottardo`) | 26.0 m driving cars, 24.43 m others; 2,310 kW; 160 km/h |
| `proc-vehicle-sbb-roter-pfeil` | SBB Roter Pfeil | series, single, pantograph on the car | - | 22.4 m; 125 km/h |
| `proc-vehicle-sbb-icn` | SBB ICN | series | `unit` (seven cars) | tilting; 200 km/h |
| `proc-vehicle-sbb-giruno` | SBB Giruno | series | `unit`, `cars` 2 - 8 | 250 km/h |
| `proc-vehicle-sbb-fv-dosto` | SBB FV-Dosto | series, double-deck | `unit`, `cars` 2 - 8 | 200 km/h |
| `proc-vehicle-sbb-flirt` | SBB FLIRT | series, Stadler FLIRT, cab face, Jacobs bogies | `unit`, `cars` 2 - 4 | RABe 523 021; 21.03 m end cars, 16.1 m middle cars; 160 km/h |
| `proc-vehicle-sbb-kiss` | SBB KISS | series, Stadler KISS | `unit`, `cars` 2 - 6 | double-deck; 160 km/h |
| `proc-vehicle-rhb-allegra` | RhB Allegra | series, metre gauge | `unit` (three cars) | 2.65 m wide; 120 km/h |
| `proc-vehicle-sbb-re460` | SBB Re 460 | box locomotive, its own profile (below) | - | Bo-Bo, 18.5 m, 6,100 kW, 230 km/h; 460 014-4 |
| `proc-vehicle-sbb-re420` | SBB Re 4/4 II | its own module, from photographs ([recognisable-locos.md](recognisable-locos.md)) | `livery` (`green`, `red`) | Bo-Bo, 15.41 m, 4,700 kW, 140 km/h |
| `proc-vehicle-sbb-re620` | SBB Re 6/6 | its own module, from photographs ([recognisable-locos.md](recognisable-locos.md)) | `livery` (`green`, `red`) | Bo-Bo-Bo, 19.31 m, 7,850 kW, 140 km/h |
| `proc-vehicle-sbb-ae66` | SBB Ae 6/6 | its own module, from photographs ([recognisable-locos.md](recognisable-locos.md)) | `livery` (`green`, `red`) | Co-Co, 18.4 m, 4,300 kW, 125 km/h |
| `proc-vehicle-sbb-ce68` | SBB Ce 6/8 II Krokodil | box locomotive centre body + own hoods and rod drive (`chCe68.ts`) | `livery` (`brown`, `green`) | 19.46 m, 2,700 kW, 65 km/h |
| `proc-vehicle-sbb-ae814` | SBB Ae 8/14 Landi | own module, two hinged halves | - | 34.0 m, 8,160 kW, 110 km/h |
| `proc-vehicle-rhb-ge443` | RhB Ge 4/4 III | its own module, from photographs (`rhbGe443.ts`, [recognisable-locos.md](recognisable-locos.md)), metre gauge | - | Bo-Bo, 16.0 m, 2,400 kW, 100 km/h |
| `proc-vehicle-rhb-ge66` | RhB Ge 6/6 I Krokodil | its own module, from photographs (`chGe66.ts`), metre gauge | `livery` (`brown`, `green`) | 13.3 m, 794 kW, 55 km/h |
| `proc-vehicle-mgb-hge442` | MGB HGe 4/4 II | box locomotive kit, its own profiles (`mgbHge442.ts`), metre gauge | - | Bo-Bo rack, 14.776 m, 64 t, 1,932 kW, 90 km/h |
| `proc-vehicle-sbb-ew4-coach` | SBB EW IV coach | coach | `unit` (`a`, `b`), `livery` (`redGrey`, `sbb`, `greenGrey`) | 26.4 m; 200 km/h |
| `proc-vehicle-sbb-ic2000` | SBB IC 2000 coach | coach, double-deck | `unit` (`a`, `b`) | 26.8 m; 200 km/h |
| `proc-vehicle-glacier-express` | Glacier Express coach | coach, metre gauge | `unit` (`first`, `second`) | 18.4 m, the panorama car: glass over the roof's curve; 90 km/h |

## The Re 460's body

The Re 460 (`re460Spec`, `generator/chLocos.ts`) keeps the box locomotive kit but
replaces the generic streamlined profile with its own, measured on the reference
photograph (`assets/sbb-re460/`):

- **Nose** - low and rounded, the lower nose leaning back into one large windscreen
  raked about 40 degrees, bowed in plan with the corners rounded 0.68 m back into the
  sides; a black surround behind the two screen halves, the SBB emblem under the screen.
- **Lights and apron** - rectangular lamps (the kit's `rect` lamp): at each lower corner
  a black housing with the headlight outboard and the red tail lamp inboard, a wide
  top headlight on the grey cap. Under each end a black apron (`re460Aprons`), bowed in
  plan like the nose and leaning back down to 0.35 m, replaces the kit's plough; the
  buffers have rectangular heads.
- **Section** - the sides upright from the dark skirt (1.55 m) to the windows' head
  (3.48 m), then the grey roof sloping in steeply to a narrow top at 4.15 m, with the
  louvres along each slope between the pantographs.
- **Sides** - the cab door and the cab window close behind the nose, the machine room
  ribbed over 8.4 m with the SBB emblem drawn in white between its ribs (the "arrows"
  of shorter bar pairs closing in, `re460EmblemBars`); no white line, no lettering.
- **Running gear** - bogie pivots 11 m apart, 2.8 m wheelbase, 1.1 m wheels, a dark
  skirt between the bogies.

## The HGe 4/4 II

Unlike the other Swiss locomotives, which state a few measures for the world
locomotive kit, the HGe 4/4 II has its own `LocoSpec` (`mgbHge442.ts`), measured
on the Commons photograph of FO 105 and a side view of the LGB model
(assets/mgb-hge442/SOURCES.md):

- **Profile.** A grey skirt (0.95 - 1.12 m) a little proud of the red; the cab
  front upright to 1.6 m, then leaning back 0.34 m to the eave at 3.08 m; the cab
  roof rounding down to the front, with the top headlight on the slope, to 3.38 m.
  The machine-room roof (the three aluminium roof elements) stands higher, to
  3.6 m, between |x| = 4.65 m, its sloped sides carrying four louvre panels a side;
  the single-arm pantographs stand on it at |x| = 3.75 m.
- **Sides.** Ribbed walls without machine-room openings; one cab door a side,
  diagonally opposite the other side's (left side at the front, right side at the
  rear), the cab windows at both ends. The FO logo's seven bars lie in the flats
  between the ribs on the half away from the door, F before O as read from the side.
- **Ends.** The asymmetric windscreen (the driver's pane, on the left, wider) in
  silver frames, two headlights and two tail lamps low, the number 105 painted
  under the driver's pane and below the cab side windows; a centre coupler at
  0.8 m instead of side buffers.
- **Running gear.** Bogie pivots 7.26 m apart, a 2.98 m bogie wheelbase, 0.94 m
  wheels, the transformer and tanks between the bogies.

## Deviations

- **RAe TEE II.** Drawn from eight photographs (assets/sbb-rae-tee/SOURCES.md) and de.wikipedia's
  figures: the driving car's own cab face (`TEE_FACE`): the full lower face with its tip at the
  big twin-lamp pods on the corners of the bulbous lower face (rounding down into the bumper and up
  into the chrome strip, its corners sweeping back 1.0 - 1.25 m in plan; it stands 0.66 m ahead of the
  windscreen's foot), the TEE emblem with its rings, the red coupler cover beside the pocket, the louvred grille,
  the chrome strip, four windscreen panes wrapping onto the cab sides, the rear-rounded quarter
  window, the domed roof end with its top lamp; the cab side window on the right only, the
  destination board ahead of the door on the left and behind it on the right; nine windows on the
  driving car, ten on the intermediate car, 1.3 m wide at a 2.05 m pitch. The machine car
  (`powerCar`, second in four and five cars, third in six) on two A1A bogies with its corridor
  windows, roof-edge louvres and the four diamond pantographs interlaced in pairs, the outer one
  over the +X bogie raised. The TEE livery's crimson to the window sills and beige to the roof;
  the RABe EC grey ("Graue Maus") with its white lines round the dark window band. The dining
  car is drawn as an intermediate car, the machine car's two sides alike (its compartment side
  not modelled), the side TEE emblem and the grey's "EuroCity" lettering are left out (the stroke
  font has no C or lower-case u and o).

- **Metre gauge.** The RhB and MGB stock keeps its real 2.65 m bodies on the game's
  standard-gauge wheelsets, as the KiHa 40 does; the HGe 4/4 II's rack pinions are
  not drawn.
- **Crocodiles.** Both are models of their own ([recognisable-locos.md](recognisable-locos.md)). The
  Ge 6/6 I's hoods, walkways and buffers belong to its two engine units and turn with them under the
  fixed centre body; its test is `test/face-rhb-ge66.test.ts`. The Ce 6/8 II is one rigid body whose four units (leading axle,
  three drivers with the shafts and rods, and the same behind) turn under it, where the real
  engine is hinged at the hoods; its test is `test/face-sbb-ce68.test.ts`.
- **Ae 8/14.** One 34 m body on its eight driving axles in four groups; the articulation
  between its two halves and the six idle guiding axles are left out.
- **Glacier Express.** The Stadler panorama car (datasheet: body 17.7 m, 2.68 m wide, 3.695 m
  high, pivots 12.83 m, 685 mm wheels) on the coach kit's `adapt` hook (`glacierCar`): the side glass
  from the 1.8 m sill to the 3.0 m shoulder and the roof glass as real panes over the roof's curve
  (`shapedCrownPane`) up to a white crown strip 0.84 m wide, one pane per side pane with dark pillars
  (six bays first class, seven second); red ends whose edge is one slanted line from the belly over
  the roof (side wedges and crown panes), the roof glass's ends slanted with it; a white body over a red lower
  band; one white entrance a side at one end with its narrow window, the white flags and the class
  digit. The photographs show one side; the other side is drawn the same (mirrored), not verified.
  The bogie wheelbase is 2.2 m (real 1.8 m): at the kit's 2.05 m minimum the brake cylinders' ends lay on the transoms' ends and flickered; 90 km/h (the datasheet's
  100 km/h adhesion speed is not taken over). The distant model has the red ends and a glazed roof
  band under the white crown (`lodBody`).
- **Roter Pfeil.** The RCe 2/4 604 of 1947 - 1956, measured on the SBB works drawing of the CLe
  2/4 203 - 206 (`assets/sbb-roter-pfeil/`): 21.5 m over the bonnets, 22.4 m over the buffers
  added in 1944, 16.3 m bogie centres. Its low bonnet is drawn apart from the cab face
  (`generator/roterPfeil.ts`, through the series' `fittings`): a half ellipse in plan 2.0 m long,
  the crease at 1.56 m, the dome above it rising to 2.14 m under the windscreens, the lamps
  under the crease, a grille on each side and the buffers' long red housings out of its lower
  front. The cab face behind it is a vee in plan (a `bulge` by height): two centre panes and a
  wide pane on each arm, the roof's brow jutting over them with the top lamp. One cab side
  window, as on the drawing; the lengthened RAe 2/4 1001 of the photographs has a second and
  is 25.2 m long. The roof carries the three resistor grids of the electric brake and the two
  fairings beside the diamond pantograph over cab I. The distant model keeps the bonnet's
  step in its profile (the face's `lod`) and gives up the cab's glass; like every distant
  model it draws no pantograph ([lod.md](lod.md)).
- **FLIRT.** A RABe 523 (assets/sbb-flirt/SOURCES.md) on its own spec, not the shared
  `flirt()` base (the NS Flirt has its own too, `nlFlirt.ts`): a cab face (`FLIRT_FACE`) with the upright bumper, the
  red lamp panel and pods, the windscreen raked about 43 degrees under a black dome, the
  red rising either side of it to the roof stripe every car carries; the rounded cab side
  window an `endSweeps` pane, the cab door's droplight and outline behind it. Its own
  paint (`FLIRT_SBB`, key `sbbRegio`): white over a grey foot, red doors, the windows'
  upper parts joined in a black band (1.5 - 2.72 m), white over it ahead of the
  passenger room. The face is round in plan (corner radii 0.75 - 0.95 m) with a rounded
  bumper; the red frames the windscreen as a band 0.2 - 0.35 m wide over the lamp panel.
  Each car's doors and windows are laid out from the Yverdon photograph (two double
  doors a car, tall windows from 1.05 m, the raised window behind the cab). The cars ride
  on Jacobs bogies under the joints (kit `jacobs`), the motor bogie 5.3 m behind the
  front; one pantograph on the second car over its leading bogie (`onePantograph`,
  `pantographAt`). An end or middle car shown alone stands on one axle of its own at
  each inner end, under its body (the joint bogie's half; the full train has the whole bogie). Not drawn: the side emblem, the grilles' slats; the distant model carries the black band over the cab too.
- **KISS (RABe 511).** Its own layout (`layout` with per-row `rows`) from the photographs, the
  RABe 512 profile corrected for perspective: on every car the double deck lies between the two
  doors (end car 9.0 - 10.6 and 18.95 - 20.55 m behind the tip), five lower windows between them
  (six on a middle car), the upper row from over the first door to over the second, and one narrow
  mid-floor window over each bogie section; the end car's locker, the SBB emblem and a dark roof
  fairing behind the cab. The red runs up each door to the upper window (`overDoors`, a navy class
  panel in it); the inter-deck stripe starts behind the locker. One single-arm pantograph on each
  end car's rear (both drawn raised); the bogies under the cab section and the cars' mid-floor ends.
  The face (head on from 511 120): a windscreen narrower at its foot, white wedges over the black
  lamp pods, the grilles in the navy apron. The locker is on both sides (the real one only on the
  left); the windscreen's rake (about 37 degrees) is estimated from three-quarter views, no true
  profile of a 511 being at hand.
- **IC 2000.** Its own layout on the coach kit (`ic2000Layout`, docs/models/world-coaches.md),
  measured on the four photographs in `assets/sbb-ic2000/`: the body's bottom (0.45 m between
  the bogies) steps up to 1.15 m over the 5.4 m end sections; the doors stand in the lower
  deck where it meets them, 7.0 m from the coupling planes, each in a coral strip from the
  bottom to the roof's edge with the lounge window over the door and three dashes across the
  roof, and a blue strip with the class numeral toward the middle. Upper deck: three windows
  over each end section, five (first class, 2.0 m pitch, 13 a side) or six (second class,
  1.75 m, 14 a side) between the doors; lower deck five windows between the doors and two
  stair slits in each end section. Paint: anthracite lower body to 1.43 m, a dark line between
  the decks (2.5-2.7 m), the roof's grey from 3.73 m over the upper windows' heads; the first
  class car's yellow length of that line across its door strips is read from the Siegershausen
  photograph. The ends have rounded corners, the gangway's seal round the outline and the upper
  deck's gangway door. Left out: the first class car's one side with four lower windows, the
  Bt control car, AD and dining cars, the windows' rounded corners. Numbers: A 50 85 16-94 073-3,
  B 50 85 26-94 101-0 (check digits per UIC).
- **FV-Dosto.** Measured from a near side view of the cab end and the upper windows' 1.5 m pitch: the
  black sweep's back edge one straight line from the white's point 1.4 m behind the tip to the shoulder
  at 6.75 m, the red over the roof's edge (livery `endRoofEdge`) to 7.7 m; on the cab's sides the dark
  band and the white's point are painted forward to the red. The doors stand at the low floor's ends
  inside the bogies (series `layout`): the end car's at 9.35 m and 17.6 m behind the tip with three lower
  windows between, the intermediate car's 5.2 m in from each end with seven; white service doors over the
  bogies, and behind the cab the destination display and the service door with its window and grille
  (series `sidePanels`). The pantograph stands on each end car's roof 5 m behind the tip (`pantographD`),
  the trailing one folded (`trailingLowered`). The sides are white up to the upper deck's window tops,
  the dark grey roof band starting at the shoulder just above them, as the photographs show. The distant model draws only the lower window
  row's span, now short on the end car.
- **Allegra.** Its own cab face (`ALLEGRA_FACE`) and livery (`ALLEGRA_RHB`, key `rhb`; the
  shared `chLivery("rhb")` is unchanged), read from four photographs (assets/rhb-allegra/):
  the upright glass-fibre front under the silver hood, tapering in plan (a flat face about
  1.35 m wide; elliptic corners 0.62 - 0.68 m across reach the full 2.65 m about 1.0 m behind
  the tip low down and 1.45 m at the windscreen's top, the kit's `cornerDepth`), the black
  mask (1.72 m wide) with the 1.2 m tall windscreen and destination display between the
  broad red corner panels, the lamps low in black pods on the corners, the
  Graubuenden arms, the camera box, sockets, coupler and snowplough; the white line low on
  the sides (12 cm lower on the face, a step at the corner where the real one ramps down);
  the cab side window behind the pillar, the cab door, the first class's yellow line, white
  door leaves; silver roof fairings over a dark equipment well. End cars 17.75 m and the
  middle car 14.0 m (49.5 m); the layout of each car comes from a projective fit along the
  photographed sides. Of the three pantographs each end car raises its DC one over the cab
  (the Bernina line, as photographed) and the middle car's AC one lies folded. The middle
  car's bogies stand near its ends with no underfloor box between them (the lowered floor),
  its low-floor bay has a double door and one window reaching down to the white line. The
  number 3502 stands under the cab door's window, lower than on the real car, because the
  kit puts it on every car at one height. The kit's single wheel radius (0.4 m) serves the
  middle car's smaller trailer wheels too.
- **ICN.** A cab face (`ICN_FACE`, four photographs in `assets/sbb-icn/`) in place of the lofted
  nose, tapering strongly in plan: its corners are elliptical (the cab face's `cornerDepth`, a kit
  option: 0.7 - 0.9 m across, up to 2.5 m deep), so the white cab sides curve in to a face much
  narrower than the body. A narrow, rounded black chin protruding under the face (`icnFittings`,
  drawn under the face's 0.95 m bottom so the leading bogie, 4.6 m behind the tip under the cab's
  side window, clears it); the white bumper wrapping the corners, the red lip and red lamp face with
  two upright lamp housings and the emblem, the black windscreen field (a rounded U over the
  lamps) raked about 40 degrees, the roof at full height 3.6 m behind the tip,
  running on as the roof cap, the red frame round it running on as the red lines along the roof's
  edges (face fields; sweeps over the cab roof, the kit's sweep `top` carrying paint above the
  shoulder on the face's sides). Its own livery (`ICN_SBB`, key `sbb`): white over a dark band below
  1.12 m, a thin red line at the roof's edge, the red flag beside every door (the livery's
  `doorFlags`). The narrow, strongly tucked-in tilting body (lean 0.85), tall single-leaf doors with
  a narrow window high in the leaf, a dark window band of wide windows. The lamp housings are
  rounded rectangles (slanted wedges on the real face), the cab side's vent grille and the
  pictograms are not drawn; the running number on the photographs is not legible, 500 001 is
  illustrative.
- **EW IV.** Measured on photographs of the B 50 85 21-95 149-3 and the A 50 85 10-95 031-6 (2021) and orthographic
  side views of models (assets/sbb-ew4-coach): 26.4 m over the buffers, the bogies 18.6 m apart (both painted on the
  car); the swing-plug doors 1.4-2.35 m in from each end with an end window (a louvred vent at its foot) and the class
  panel beside them; ten 1.36 m windows between the doors in first class, eleven 1.42 m in second; the window band
  2.03-3.1 m, the ribbed roof with rounded end caps and an air intake on one cap a side, UIC rubber-roll gangways.
  `redGrey` (titled "White and red") is the white-red-black livery of the 2000s (the window band red at the ends,
  grey skirt and end walls), `sbb` the 2021 repaint (red doors, black ends and skirt, a red line under the roof),
  `greenGrey` the 1981 fir green with stone-grey bands; first class adds its yellow strip. The windows' rounded
  corners are drawn square; the SBB emblem is simplified to a cross with two arrowheads.
- **Giruno.** Its own cab face (`GIRUNO_FACE`) and paint (`GIRUNO_SBB`, livery key `sbb`), read from
  four photographs in `assets/sbb-giruno/` (the near profile's perspective undone with the cars'
  lengths): a 4.6 m nose rounded to a point in plan (elliptic corners, the kit's `cornerRatio`); a
  bulbous white bumper upright to 1.85 m with a red cap rising from 1.4 m at the middle to 1.85 m at
  its corners; the red face behind its lip with the slanted lamp clusters, grille and emblem; the
  large light windscreen in a narrow black surround raked about 30 degrees to the roof, the red
  running up beside it into a stripe under the dark roof; white over a dark grey lower band, the windows in a black
  band, red doors. The cars are 22.25 m and 17.5 m over the joints (de.wikipedia's formation table)
  on Jacobs bogies (the kit's `jacobsInset`), the end car's leading bogie under the cab door, one door a
  side behind each car's middle. Left out: the cab door's step and the coupler flap's outline, the yellow first
  class band over the doors, the roof fairings, the low-floor (55 cm) doors of cars F and H, and the
  eleven-car formation (the kit offers 4 and 8 cars, two pantograph cars).

## Tests

`test/worldTrains.test.ts`, `test/giruno.test.ts` (the Giruno's cars and its Jacobs bogies) and, for each module's first design, the catalog sweep.
