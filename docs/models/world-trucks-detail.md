# World trucks in detail

**Covers** - the world trucks modelled from photographs beyond the kit (the detailed designs confirmed into the catalog as freight carriers): what each was measured from, its own cab or body module, its sizes, triangles and what still differs from the real truck.
**Code** - `generator/worldTrucks.ts` (the specs), `generator/volvoFh16.ts`, `generator/volvoFh16Cab.ts`, `generator/worldTruckVolvoFmx.ts`, `generator/volvoFmxTipper.ts`, `generator/truckSkin.ts`, `generator/ivecoSWay.ts`, `generator/ivecoSWayCab.ts`, `generator/kenworthW900.ts`, `generator/kenworthW900Cab.ts`, `generator/kenworthC500.ts`, `generator/kenworthC500Log.ts`, `generator/peterbilt379.ts`, `generator/westernStar4900.ts`, `generator/mackGranite.ts`, `generator/mackGraniteBody.ts`, `generator/ivecoDaily.ts`, `generator/ivecoDailySkin.ts`, `generator/fordTransitMk1.ts`, `generator/fordTransitMk1Skin.ts`, `generator/typeHVan.ts`, `assets/<references>/SOURCES.md`
**See also** - [world-trucks.md](world-trucks.md) (the kit, the hooks a design draws its own parts through, the table of every truck), [loads.md](loads.md), [traffic.md](traffic.md), [../../.agents/skills/detailed-vehicle/SKILL.md](../../.agents/skills/detailed-vehicle/SKILL.md)


- **Kenworth W900** (`kenworthW900Cab.ts` the tractor, `kenworthW900.ts` the trailers;
  `test/face-kenworth-w900.test.ts`): the black W900L no. 106 with the raised-roof studio sleeper
  (Bakersfield photographs), measured with cameras fitted to it and on the side view of a sister truck.
  A deep chrome grille frame with a peaked top under the KW emblem, seven vanes before the mesh, the hood
  level behind it, twin lamps in chrome pods, a door with the low-cornered window, ten-hole polished wheels
  that roll. The dry van is a 53 ft sheet-and-post van, the tank a 42 ft DOT 406 petroleum trailer.
  9,875 triangles with either, 196 far. Differs: 106's own front rims have oval slots, the round holes are
  the sister trucks'; the trailers are sister trailers, unlettered.
- **Volvo FMX Tipper** (`worldTruckVolvoFmx.ts` the cab, `volvoFmxTipper.ts` the bin, running gear
  and wheels, `truckSkin.ts` curved painted skins; `test/face-volvo-fmx-tipper.test.ts`): the 2013 to
  2020 face - lamps swept round the corners with an L-shaped light strip, the stepped V grille running
  into the bumper's hoop, black panel and visor with its orange stripe - on an 8x4 with two steered
  axles. The bin is 1.6 m tall with steep sides, sunk panels between leaning ribs and a canopy over the
  cab; five bulk heaps. The wheels roll (`ownWheel` on the spec). 9,927 triangles with the largest heap,
  98 far. Guessed: blue is photographed on an 8x4 with one steered front axle, this bin on a red one.

- **Iveco S-Way** (`veh-iveco-s-way`; `ivecoSWayCab.ts` the cab on `truckSkin.ts`, `ivecoSWay.ts` the 4x2 tractor and
  trailers; `test/face-iveco-s-way.test.ts`): the high-roof AS cab photographed at Vilanova de Arousa - deep windscreen, black
  visor wrapped round the corners into the roof, five silver-edged bars on black mesh, dark lamps swept back from the grille,
  camera arms instead of mirrors, blind quarter panels. `curtain` is a 13.6 m curtainsider, blue as on the Palletways photo;
  `tank` a 12.4 m five-compartment fuel tanker. The tractor's wheels roll. 9,488 triangles with the curtain, 9,934 with the
  tank (196 far with either). Guessed: the trailers' frames and brakes, and the tank behind this blue tractor.

- **Volvo FH16** (`veh-volvo-fh16`; `volvoFh16Cab.ts` the cab on `truckSkin.ts`, `volvoFh16.ts` the 6x4 tractor, wheels and
  trailers; `test/face-volvo-fh16.test.ts`): the 2013 to 2020 face under the Globetrotter XL roof (3.98 m) - silver honeycomb
  grilles with two chrome-framed inlets, L light strips, the iron mark on a dark panel, black visor and sign, tall mirrors.
  `lowLoader` is the blue Langendorf photographed behind a blue FH (cupboards and tank behind the cab; neck frame with wooden
  boards, plank well flat at 0.92 m where the flat loads stand, [loads.md](loads.md), two-beam deck at 1.43 m with its trough,
  arched sides); `curtain` a grey curtainsider behind the same tractor in skirts. 9,995 triangles with the largest load, 8,417
  with the curtain, LOD 174 and 144. Guessed: the blue tractor before a grey curtain, the well's height (published configuration).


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

**The Iveco Daily** (`generator/ivecoDaily.ts`) is the sixth generation (2014) 35S13 MWB with the 2014 face, drawn by its own
shell on the van cab's `dailyShell` hook: one painted skin (`generator/ivecoDailySkin.ts` on `truckSkin.ts`, whose `HOLE` field
opens the wheel arches) measured through the solved cameras of the photographs in `assets/iveco-daily/`. Front: the honeycomb smile
rising to both lamps under the metal letters, the white panel, the bumper's stepped brow. Side: the dropped sill and rounded rear
corner of the cab window, the black pillar running to the lamp's tip, the band stepping up behind the door, sides leaning in 0.18 m a
side to the high roof. Rear: tall lamps round the corners, stepped door gap, white hinges, step. The `dropside` is the chassis cab
(back wall 2.40 m behind the nose, 3.45 m wheelbase). The steel wheels roll.

## The Kenworth C500's cab

`veh-kenworth-c500-log` draws its own cab and front end (`kenworthC500.ts`) and, through `TruckSpec.logRig`,
`TrailerSpec.poleRig` and the wheel hooks, its rear, pole trailer, twelve logs and rolling wheels
(`kenworthC500Log.ts`); the measurements stand at the head of both modules, the photographs in
`assets/kenworth-c500-log/SOURCES.md`. The front end and the blue and yellow paint are a C500 mixer's in
the maker's photograph, the sides a C500 tractor's; no free photograph shows a C500 log truck, so the rack,
bunks, trailer and load follow log trucks of other makes. Deviation: the panels have small flat chamfers, not the pressed curves.


## The Mack Granite

`veh-mack-granite-dump` (`mackGranite.ts` the cab and hood, `mackGraniteBody.ts` the body, underframe and
wheels; `test/face-mack-granite-dump.test.ts`) is a GU813 6x4 with the 2008-on face: a hood falling forward
between round shoulders into wide fenders, lamp units wrapped round the fenders' corners in grey flares, the
waved chrome cap over the grille with its name, the split screen, the stack behind the cab on the right only,
and a smooth black body with cab shield, tarp arms and boxed tailgate posts. Measurements stand in the
modules' headers. The wheels roll; five bulk heaps; 9,962 triangles with the largest, 100 far.
Guessed: the rear (tailgate frame, lamps, plate), which no photograph shows; no lift axle is photographed.
