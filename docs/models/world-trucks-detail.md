# World trucks in detail

**Covers** - the world trucks modelled from photographs beyond the kit (the detailed designs confirmed into the catalog as freight carriers): what each was measured from, its own cab or body module, its sizes, triangles and what still differs from the real truck.
**Code** - `generator/worldTrucks.ts` (the specs), `generator/volvoFh16.ts`, `generator/worldTruckVolvoFmx.ts`, `generator/ivecoSWay.ts`, `generator/kenworthW900.ts`, `generator/kenworthC500.ts`, `generator/peterbilt379.ts`, `generator/westernStar4900.ts`, `generator/truckGranite.ts`, `generator/ivecoDaily.ts`, `generator/fordTransitMk1.ts`, `generator/typeHVan.ts`, `assets/<references>/SOURCES.md`
**See also** - [world-trucks.md](world-trucks.md) (the kit, the hooks a design draws its own parts through, the table of every truck), [loads.md](loads.md), [traffic.md](traffic.md), [../../.agents/skills/detailed-vehicle/SKILL.md](../../.agents/skills/detailed-vehicle/SKILL.md)


**Kenworth W900** (`kenworthW900.ts`): the long-hood W900L with a 72 in raised-roof sleeper,
from the six photographs in `assets/kenworth-w900/` (its `SOURCES.md` gives each one's use, the
scales and the figures). Bumper to back of cab 3.31 m (130 in), the front axle 0.85 m behind the
bumper, wheelbase 6.6 m (260 in), the fifth wheel 7.15 m back. Of the 130 in, the hood takes
2.1 m from the grille face to the windscreen foot and the cab 0.95 m to the sleeper (the two
W900L photographs give a hood about 2.2 times the cab). Modelled: the chrome bumper with
its ends wrapped back, indicators, fog lamps and tow slots; the narrow grille (1.24 x 1.2 m) in
its chrome surround with 13 vertical bars and the emblem rising over the crown (front photos);
the flat-sided hood with a crowned top and its nameplate, widening back from 1.14 m at the
grille to 1.44 m at the cowl, so the grille stands narrower than the hood and over its crown;
the full swept fenders round the steered wheels from the hood's sides out to 2.44 m, starting
at the bumper's top, wrapping forward of the wheel and running back in a long tail to the step
box, a rolled outer edge, their inner arch widened rather than lifted for the clearance at full
lock, the twin rectangular lamps in chrome pods on their fronts and an amber marker on top; the
tall chrome air cleaners at the cab's front corners with their bands and intakes; the
cab 2.08 m wide with its split flat windscreen, drop visor with five cab lamps, air horns, door
seams, window and handle, chrome sill strip; the West Coast mirrors on two arms with a spot
mirror; chrome step boxes with two treads; the sleeper rising 0.5 m over the cab's roof, its
tall window with cut corners and luggage door; the twin stacks at the cab's back corners with
perforated heat shields, their tops cut back. The kit's chassis adds the frame, the round
chrome fuel tanks under the sleeper and the drive tandem. The **dry van** (default) is a 53 ft
sheet-and-post van: 25 logistic posts a side, top and bottom rails with DOT tape, side markers,
aero skirts in place of the side guards, the front wall's caps, two rear doors with hinges,
four locking bars and the ICC guard's posts. The **tank** is a 42 ft DOT 406 petroleum trailer
(the Loves and Haycock photographs): an elliptical barrel 2.44 x 1.9 m with dished heads and
four compartments, the walkway with a manhole a compartment, low rollover rails and the
fold-down hand rail, the rear ladder, side rails along the barrel's lower edge with their red and
white tape, hose tubes either side, the valve cabinet on the left, the belly's product
manifold, saddles front and rear. Triangles: dry van 6,584, tank 7,060 (the draft's 3,708 and
4,290); the low detail 196 each, the tank as three stacked masses. The livery stays the draft's
black; makers' lettering is left out.

- **Volvo FMX Tipper** (`worldTruckVolvoFmx.ts`, detail pass): the current FMX (2013 on) day cab
  measured on `assets/volvo-fmx-tipper/` - the face (from the head-on photo, scaled on the 2.49 m
  cab): the shell from 1.30 m (over the front wheels' sweep) leaning 5 cm back to the windscreen's
  foot at 2.17 m, the screen raked 0.25 m to its head at 2.93 m, roof 3.15 m, plan corners 0.25 m;
  the black upper panel (1.74 m to the screen) with its chrome strip, the diagonal iron mark and the
  logo, the VOLVO grille band (1.40-1.66 m) with lettering and the FMX badge; the lower front of
  cab-coloured lamp corners (0.84-1.34 m) with the tall head lamps behind four-bar guards and the
  black lower grille, the three-piece steel bumper (0.53-0.88 m) with tow eye, fog lamps and the
  silver skid plate; the steps ahead of the front wheel under a cab-coloured door corner (the 2.Gen
  side photo), the thick black arch flares, the door and window outline (cab back 0.35 m behind
  the front axle), the black sun visor with its orange stripe, the main and wide-angle mirrors and
  the kerb mirror, two beacons. The chassis: two steered axles 1.9 m apart, the bogie 1.37 m (the
  460 8x4 photo), the fuel and AdBlue tanks on the left, the battery box on the right, the stack
  behind the cab's right corner; rims in the cab's blue (the 20200507 photo). The half-pipe bin
(the 420, 460 and gravel photos): a U section swept along the truck, 2.45 m over the top rails and
1.15 m deep (floor 1.45 m, rails 2.60 m), its 1.2 m flat bottom curving up into the sides, the rear
end raked 0.35 m; the straight top rail with a reflective strip, the headboard rising 0.5 m into a
cab protector, the tailgate following the U, the ram; its five bulk heaps are the kit tipper's load
parts (`heap`, coal, iron ore, grain, stone, sand) with a section fitted 3 cm inside the U. The
door window reaches back to the B-pillar, 0.12 m short of the cab's back. 4,098 triangles with the
largest heap (2,746 before); the low detail 98 (100).

- **`veh-iveco-s-way`** (`generator/ivecoSWay.ts`, `assets/iveco-s-way/`). The AS high-roof
  cab (2.30 m, roof 3.95 m) on a 3.80 m wheelbase, the fifth wheel 4.55 m back of the nose, so
  the curtainsider combination is 16.55 m (16.59 m over the grille and the rear door bars). Its
  face, measured on the Edeka head-on photo (107 px/m on the 2.49 m cab): the black inverted
  trapezoid grille from 0.44 m (1.20 m wide) up to 1.66 m (1.76 m wide) with five silver chevron
  bars rising to its sides (the Madrid, prototype and cropped head-on photos), the slim LED head
  lamps rising outward from beside the fourth bar round the lower corners with the indicators at
  their outer ends, the body-coloured bumper band and the black lip with the plate, the black
  band under the windscreen (2.00-2.72 m) and up its sides, and the black visor wedge over it
  (to 2.98 m) leaning out ahead of the roof cap (the IMG 2022 and Nufam three-quarters). The
  sides: the door window dipping toward the mirror, no rear quarter window, the cab-coloured
  step fairing with its two step recesses over the kit's steps, the side deflectors from the
  fairing up to the roof standing 0.30 m back of the cab (Nufam, Vilanova), and cab-coloured
  skirts with a black foot between the fairing and the drive wheels. Bodies: `curtain` a
  European curtainsider 13.6 m (white roof and front wall with its corner posts and clearance
  lamps, the blue curtains with 23 tensioning straps a side on their buckles, the rails, the
  marker lamps, the rear portal, two doors and four locking bars); `tank` a European
  multi-compartment aluminium fuel tank semi-trailer 12.4 m (Stokota, Pforzheim and Polizei
  photos: a flattened elliptical section 2.47 m wide from 1.27 to 3.20 m, raised to 1.52 m over
  the fifth wheel for its first 3.0 m and stepping down by 3.5 m, the front 0.25 m back of the
  trailer's front, five compartments with four bulkhead bands and a manhole dome each, the
  walkway and the folded rails on six posts, the loading cabinets ahead of the axles and two
  hose tubes a side over them, the rear valve box with the orange ADR plate and the outlets,
  the ladder up the rear head); 15.36 m over everything. Triangles: 4,766 with the curtain,
  4,940 with the tank (LOD 176 and 186; before the pass 3,018 and 3,302, LOD 166 and 176).

- **Volvo FH16** (`veh-volvo-fh16`, `generator/volvoFh16.ts`): the current FH (2021 on), FH16
  Globetrotter XL cab (2.49 x 2.3 m, roof 3.98 m, windscreen 2.22-3.12 m) on a 6x4 tractor
  (front axle 1.45 m back of the nose, drive axles at 4.5 and 5.82 m: 3.7 m to the bogie's centre,
  tyres 1.1 m, fifth wheel 1.2 m high at 4.85 m). Its face (`fh16Face`), from the IAA 2024 FH16 780
  and the 2024 FH16 photographs (heights scaled to the published roof): the lower front with the dark
  air dam (0.3-0.5 m) and the plate, the lower grille's chrome frame (1.6 m wide, 0.5-1.14 m)
  narrowing at its foot round two dark insets with their bars and its comb, the upper grille's
  vertical slats (1.2-1.52 m) in a dark surround, the tall V-shaped head lamps at the corners (lens,
  the running light down the inner edge and along the foot, fog lamp, the housing wrapping onto the
  side with its indicator), the iron mark (ring, dark centre, arrow) with its diagonal across the panel
  under the wiper cowl (1.98-2.2 m, two vents), the windscreen's black frame and wipers, the dark sign
  band with its light and the sun visor's lip over the windscreen, and the big mirrors (main and
  wide-angle glass) on arms from the door's top. Its fittings (`fh16Tractor`): the step casings behind
  the front wheels, the side deflectors back of the cab's rear corners, and side skirts over the tanks
  from the steps to the drive axles (the Globetrotter and the tow truck photographs). The
  `lowLoader` trailer (`fh16Trailer`; the Langendorf semi-low-loader photographed behind an FH) is a
  3-axle semi-low-loader of 15.5 m: the gooseneck rests on the fifth wheel (floor 1.21 m, top 1.66 m)
  with a wooden deck, the **well deck flat at 0.92 m**, 2.54 m wide, from 4.5 to 10.65 m back of the
  trailer's front (6.15 m, where the loads stand), the deck over the axles (1.43 m) with its wooden
  deck, lashing points, side marker lamps and cross-members along the well, and the red-and-white
  warning boards on the rear corners; the `curtain` trailer (the FH12 curtainsider photograph) has a
  light grey curtain with its straps and buckles along the foot. The low loader carries the flat
  loads (`load: "flat"`, [loads.md](loads.md)): the excavator as goods, logs, steel tubes, lumber
  and cement. 4,920 triangles (low loader with the excavator, counted before the flat loads) and
  5,856 (curtain), the low detail 144 and 114.


## The Peterbilt 379 in detail

`generator/peterbilt379.ts` draws the 379 from four photographs and a flatbed's
(`assets/peterbilt-379/SOURCES.md`) and the published 127 in (3.23 m) bumper to back of cab
of the extended hood: the deep chrome bumper 0.42-0.84 m standing 0.28 m ahead of the
radiator shell; the tall chrome shell (1.14 m wide, 0.74-1.99 m) with its dark mesh, six
vertical bars and a cross bar, the red oval emblem on its top band (and on the hood's
sides); the square hood as tall as the shell, rising to 2.05 m at the cowl 2.03 m back of
the bumper, where the fender ends under the door; the fenders sweeping out of the hood's
sides over the set-forward axle (1.28 m back), a flat front face under the lamp housings,
2.54 m over them; the rectangular twin head lamps the 379 made standard, the turn signals
at the housings' outer ends (the earlier round lamps on brackets are not drawn); the
narrow cab (2.15 m) with the split flat windscreen 2.1-2.58 m under a chrome drop visor,
the five clearance lamps, the West Coast mirrors, the air cleaners and the amber lamp
strip on the cowl; the 63 in sleeper raised to 3.45 m with its rounded front over the cab's
roof, its window, baggage door and markers; the chrome stacks to 4.10 m between the cab
and the sleeper, with heat shields; the step box and the round chrome tanks. The hood's
sides carry no louvres: none of the photographs shows them. Its trailers add a dry van's
posts and red and white tape, and a flatbed's two tapered main beams under the deck
(0.5 m deep between the landing gear and the axles); the flatbed's deck is the kit's:
1.44 m, 2.50 m wide, its whole 16.15 m length. 4,968 triangles with the dry van, 4,584
with the flatbed and its loads hidden (the cement, its largest load, 3,840 more); its low
detail keeps 188 triangles so the flatbed's second load mass fits the 200.

No list row was replaced; the titles and years are the list's. Two hold an approximation
the list does not state: `veh-lohr-car-transporter` is a generic Lohr-style car carrier
semi-trailer behind a European day-cab tractor, and `veh-magirus-ladder` is a Magirus
M32-class ladder on a generic crew cab.

**The Iveco Daily** (`generator/ivecoDaily.ts`) is the sixth generation (2014) 35S13 MWB and
is drawn by its own shell on the van cab's `dailyShell` hook, not the generic `vanCab`. The
`van` (default, the parcel and post van: 5.99 m, 3.52 m wheelbase, the H2 high roof at
2.65 m, single 225/65 R16 rear tyres) is lofted between levels of a plan with big rounded
front corners: the upright face, the bonnet's front edge at 1.32 m, its slope to the
windscreen's foot (1.52 m, 0.92 m behind the nose), the windscreen raked 0.55 m to 2.06 m and
the high roof's cap rising another 0.6 m behind it. Laid on that surface a centimetre proud
(`skin`): the black upper grille with its smile and its ends under the lamps, the swept head
lamps (chrome reflectors, two lamp units, the indicator at the tip running back along the
wing), the badge, the windscreen wrapping into the corners in its black surround. Below: the
white panel under the grille and the black bumper wrapping round to the arches with its
lower grille, fog lamp pods and day-running strips. The sides carry the black lower band to
0.86 m, wide black arch flares, the cab door's window with its black frame and front
quarter, the tall black mirrors on two arms, the sliding door (to 3.5 m) and its rail cover,
the pressed panels' beads; the rear the two doors with their pressings, the tall pillar lamp
clusters, the third brake lamp and the stepped bumper. The `dropside` is the single-cab
chassis cab (back wall 2.40 m behind the nose, roof 2.30 m, a small rear window), 3.45 m
wheelbase, the frame rails behind the cab and an aluminium dropside body 3.7 m long with a
headboard to 2.02 m (3,354 triangles). Modelled from the four photographs in
`assets/iveco-daily/` (the 35S13 side three-quarter and the Mk6 front for the face and sides,
a facelift van's rear for the doors and lamps, the 35-150 chassis cab for the dropside's cab).


## The Kenworth C500's cab

`veh-kenworth-c500-log` draws its own cab (`kenworthC500Cab` on `CabSpec.cabDrawer`, `generator/kenworthC500.ts`),
modelled on the photographs in `assets/kenworth-c500-log/`: a C500 mixer of the 1970s in a
maker's photograph (front three-quarter: the hood, grille, fenders, lamps, bumper and air
cleaner), a C500 dump truck abandoned in British Columbia (the fenders, the air cleaner on the
cowl, the cab), an oilfield C500 side-on (hood to cab proportions, the stacks behind the cab)
and an Oregon log truck with its pole trailer (a T800, the trade's equipment: the headache rack,
bunks and stakes, the load's height). Measured in the side photo at about 27 px/m (1,280 px wide; the cab's
3.2 m roof and the bumper's 0.55 m bottom): the hood's top level with the windscreen's foot,
bumper to back of cab 3.75 m. The parts:

- the **square hood**, 1.32 m wide, flat-topped at 2.12 m, from the grille's face 0.28 m behind
  the bumper's to the cab; below it the radiator's face ahead of the front wheels and a narrow
  core between them (inside the steered tyres' sweep);
- the **grille** over the whole face, a dark field with eleven vertical bars and a cross bar,
  the emblem on the surround, the badge and the hinge seam on the hood's sides;
- the **square fenders**: flat steel tops at 1.46 m from the aprons to the cab, the aprons
  down to the bumper ahead of the wheels' sweep with the **twin round lamps** in a dark
  housing, the indicators and clearance lamps, a deep outer lip over the tyre, the side
  skirt ahead of the wheel and the splash plate behind it;
- the **deep box bumper** (0.37 m deep, 0.47 m tall), its tow pin and hooks;
- the **air cleaners**: drums 0.46 m across standing on the fenders at the cowl, to 2.66 m,
  with their bands, caps and elbows into the hood;
- the square upright **day cab** (1.6 m, roof 3.2 m) with its split windscreen, door, back
  window, handles and grab rails, the two-tread steps, the West Coast mirrors, the roof's
  clearance lamps;
- the **twin exhaust stacks** behind the cab to 4.0 m, in their shields and sleeves; the
  headache rack (posts, top beam, two rails and seven bars, to 3.95 m) stands behind them.

The kit draws the log truck's bunks (a beam, two stakes standing 0.3 m over the load and
their chain hooks), the swivel bunk's bolster on the truck, the pole and the pole trailer's
frame, its lamp bar and mud flaps behind the tandem. The logs lie close-packed, each upper row
in the grooves of the one below (6, 5, 6, 5, 6: 28 logs, two a step) to 3.54 m. Deviations:
the cab and hood are boxes with small radii, not the real panels' curves; the grille's bars
and the lamps are painted on; the wheels are discs where many C500 loggers run spoke wheels.


## The Mack Granite

`veh-mack-granite-dump` is drawn from its photographs rather than from the kit's
generic shapes (`truckGranite.ts`, switched on by `CabSpec.granite` and `BodySpec.usDumpBin`;
every other design builds byte-identical). It is a Granite GU 6x4 dump truck with the 2008
face, measured on the left-side photograph in `assets/mack-granite-dump/` at about 170 px/m
(tyres 1.07 m, tandem spread 1.33 m), the face and fittings from the head-on and three-quarter
photographs:

- the **set-forward front axle** 1.05 m behind the bumper; the cowl 2.11 m and the cab's back
  3.45 m back; the tandem 5.80 and 7.13 m back (5.46 m to its centre);
- the **square hood** 2.12-2.22 m high, its face narrower than the hood with chamfered cheeks,
  a crest along its top, the bulldog on the nose, three vents on each side ahead of the cowl;
- the **tall grille**: a chrome surround with its dipped top on a dark shadow line, the black
  insert with six chrome bars and the MACK band; the head lamps (two lenses) in dark housings on
  the fascia's corners, the indicators on the cheeks;
- the black **fender flares** round the front arches (clear of the tyres' sweep at lock) down to
  a mud flap; the polished **steel bumper** with the plate and tow eyes;
- the **day cab**: floor 1.34 m, roof 2.93 m, a raked split windscreen (2.25-2.80 m), the door
  window and seams, the grab handle, the back window, five roof lamps, air horns, West Coast
  mirrors on two chrome arms, spot mirrors on stalks on the hood;
- under the cab the **step box** with chrome treads and a hanging step, behind it the fuel tank
  and the DPF on the right, the battery box and a round tank on the left; the **exhaust stack**
  behind the cab's left corner; mud flaps behind the tandem and no blades over it;
- the **US dump body** (3.71-7.93 m, floor 1.37 m, rim 2.53 m): a smooth bin whose lower edge
  is rounded in, boxed top rails and a rub rail, the headboard and the **cab protector** reaching
  0.62 m forward over the roof to 3.27 m, the tailgate between tall posts (2.73 m) with the tail
  lamps, its apron, the hoist ahead of the bin, the **tarp arms** from pivots on the sides to the
  tarp roll on the protector. The bulk heaps are the kit's five load parts (`load-coal-truck`, ...),
  shaped to the bin's section and heaped 8 cm over the rim.

It counts 3,604 triangles with a heap shown (3,972 with all five); the low detail keeps the
cab, the hood from the bumper's top, the flares as one black band, the bumper, the body and the
protector within its 100 triangles (no heap: the body's box stands to the rim). The front axle,
cab and body positions differ from the earlier draft (which put the axle 1.0 m back and the body
higher and longer); the face is the GU's, not the 2002 CV713's body-coloured grille surround.
