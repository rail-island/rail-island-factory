# Recognisable buses

**Covers** - what each confirmed bus shows that its neighbours do not: the features of its front, sides and tail taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/busFace.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [bus-faces.md](bus-faces.md) (the curved ends), [world-buses-detail.md](world-buses-detail.md) (the first five and the kit), [buses.md](buses.md), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the tail,
the measurements they rest on and the known differences from the photographs.

## adl-enviro400

The original body of 2005-2014 (not the MMC or the City) with London's two doors (`generator/enviro400.ts`): Stagecoach
London's LX12 buses in red, MX58 FUP in Stagecoach's white, blue, orange and red. Side-on photograph at 109.5 px/m.

- **Front**: the windscreen's foot curves like a smile (1.12 m, 1.35 m at the pillars); one black field up to an upper
  windscreen that leans back 0.6 m into the roof; three small round lamps a side in a leaf; bright branch guards.
- **Side**: a round-nosed first upper window, a round-shouldered last one, the last lower one cut round at its rear foot;
  black doors at 0.41 and 5.09 m, axles at 2.74 and 7.95 m; a blank staircase panel and tall louvres on the driver's side.
- **Tail**: a black shield (1.76 m wide, foot at 1.63 m) with the route in it, a panel with three fans above (London only),
  two slots over the engine lid, round amber and red lamps, a second amber pair at 3.27 m.
- **Differs**: mirrored, so that the doors are on the game's kerb side. The length is the photographed bus's 10.1 m. The
  Stagecoach bus had one door. Adverts and route branding are left out.

## animal-bus-knifeboard-omnibus

The London knifeboard omnibus on Holborn Viaduct (1869), 207 px/m on the 1.45 m rear wheel; `generator/animalBuses.ts` on `coachKit.ts`.

- **Side**: five windows and a narrow one in the curved front quarter; a cream band of street names with the plate 6132 at
  1.55 m; the panel under it hollowed 14 cm and tucked in at the foot (1.13 m), over both axles; the lettered board 2.3 m of 3.15.
- **Front**: rounded quarters, the box seat on the roof's end, its leather apron falling over the footboard, a lamp a side.
- **Rear**: a door, a doorstep and iron rungs, no platform; the bench end-on between the two boards.
- **Inferred**: the whole rear and every colour (no photograph); street names stand where the photograph has advertising.

## animal-bus-paris-omnibus

The CGO omnibus La Villette - Saint-Sulpice in Atget's photograph of about 1898; `generator/animalBuses.ts` on `coachKit.ts`.

- **Side**: six tall windows, a waist moulding standing out 13 cm over a belly that curves in to its foot, the foot rising to the
  front over the wheels; cornice and route boards leaning out, lettered PLACE SAINT SULPICE and LA VILLETTE - ST SULPICE.
- **Rear**: the stair turns a quarter from the platform's middle round its left corner between curved strings, over a round dash;
  the canopy's rounded corner, the boarding step, the oval sign; the hand rail rises from 3.14 m at the driver to 3.6 m and curls down.
- **Differs**: a pair, not three horses; the front is after the tram card and partly inferred, as are the colours; no accents.

## animal-bus-stagecoach

The Concord coach No. 251 (about 310 px/m); `generator/concordCoach.ts`.

- **Side**: an egg: upright ends, a bottom curving from 1.42 m to 0.98 m, 16 cm of belly from foot to belt; a belt line sweeping up
  to both ends, curved window sills, rolled leather curtains, small framed panes in the pillars, gold scrolls and lining.
- **Front**: the leather boot behind a red toe board with its tip turned up, the red seat box, a square lantern a side.
- **Rear**: a strapped leather boot sloping from the roof to 1.3 m; layered thoroughbraces between jacks over three yellow reaches.
- **Differs**: STAGE LINE in place of the company's name; the door is shut (open in the photograph) and has no painting;
  the boot's back and straps are after a side view only; the coach draws a pair by default, not four or six.

## animal-bus-wagonette

An excursion charabanc of the late 19th century with the canopy of the 1890 break; `generator/animalBuses.ts` on `coachKit.ts`.

- **Side**: five varnished seat ends waisted by round cut-outs, each 9 cm higher than the one before, over a board climbing
  to the rear; looped arm irons, leaning back boards; a thin canopy with rounded corners and a scalloped fringe on slender posts.
- **Front**: the waisted box, a big lantern a side, the toe board and an upswept leather dash under its rail.
- **Rear**: the last row over a tail board curved in from a gold-lined panel, the folding step.
- **Differs**: no one photograph shows this vehicle: it joins the three carriages in its folder; the colours are chosen.

## blue-bird-vision

`generator/blueBirdVision.ts`; the second generation (2008 on) with the silver grille and the round badge, as
the 2020 buses 74 and 142 show it, painted as Randolph Township's no. 74 with its white roof.

- **Front**: hood and wings in one low piece, 1.3 m high at the nose and 1.67 m at the windscreen; a silver
  trapezoid grille 1.06 m wide on top with a blue badge on its head; clear lamps with amber ends round the
  corners; black bumper with the yellow crossing arm; oval mirrors on black tripods over both wings; a full-width
  windscreen under the cap: red and amber lamps in black panels, SCHOOL BUS between them.
- **Side**: twelve two-pane windows at 0.7 m; four raised black rails; the STOP octagon; the split door in a well.
- **Rear**: the same cap; the emergency door with a window above and below its handle, a window either side;
  amber, red and clear lamps in a row over the rail, one red under it; a black bumper 0.38 m deep.
- **Inferred**: the right side's lettering, the roof. The length, 11.3 m, is read off the side photograph (published range: 7.8 to 12.7 m).

## bus-1

vlakosimdb's own invented coach (`generator/bus1.ts`): no real type and no photographs, so the native drawing
(`assets/bus-1/native/bus_1`, 10 px/m) is the only source; `u` runs from its nose at 0.1 m.

- **Front**: a blue roof edge, a black line, a screen (1.30 to 2.62 m) and a black panel under it (from 1.0 m), all
  wrapped round the corners; the blue foot stands 4 cm ahead of the panel; slim white lamps low in the corners.
- **Side**: the driver's pane drops to 1.18 m and the belt climbs in a curve to 1.5 m by u 2.8, behind the door
  too; dividers at u 3.55, 5.55, 6.75 and 8.95; one straight diagonal from (5.8, 1.5) to the floor at u 10.8, blue
  under mint; the roof mint from u 0.8, a hump over the engine (u 9.1 to 11.0).
- **Tail**: all mint, in steps: the window and louvres stand 12 cm out over a recess with the lamps stacked on the
  corners (amber, red, reversing), a small amber and red pair under the roof, the bumper out again.
- **Designed beyond it**: the rake and rounding, the two-leaf door, the driver's door, the rear window, louvres,
  luggage bays, roof hatches, wipers, plates. The lowest lamp is white (yellow in the drawing).

## bussing-d2u

`generator/bussingD2u.ts`; BVG bus 1629 (series D2U 64), beige all over with two black mouldings. Sizes are
from projective fits over the upper windows' equal pitch (1.07 m) in two photographs.

- **Front**: the upper deck stands 13 cm out over the windscreen like a visor; divided panes on both
  decks; nine chrome bars, 0.5-1.7 m long, spread from a dark mouth 0.82 m wide under the shield; three
  chrome rails round a deep bumper; the route box beside the centre, the destination under the moulding.
- **Side**: eight upper windows, the last 1.25 m long; a three-leaf door behind the rear axle (8.0-9.42 m)
  and a two-leaf one before the front axle, each leaf with two round-ended panes; axles at 1.82 and 6.47 m.
- **Tail**: upright, two divided windows, the route box on the right, round amber and red lamps, no grille.
- **Differs**: the lion is a plain shield, the blind has one line, the grille's top bar does not dip;
  no photograph is side-on, so lengths are good to about 5 cm.

## curitiba-biarticulado

`generator/biarticulado.ts`; the CAIO body on Volvo's B12M, bus GD349 in the express lines' red. Measured
at 130 px/m (front) and 158 to 167 px/m (rear).

- **Front**: a windscreen from 1.36 to 2.68 m under a black hood with the destination in amber; a black grille
  slot at 1 m between triangular lamp housings that rise outward; a slotted bumper; red mirrors on bent arms.
- **Side**: the black field round the cab window, cut off on a slant; five double doors with their sill at
  0.95 m on the right, narrow emergency doors on the left; round-cornered windows in black rubber;
  grey bellows as tall as the body; low red vents along the red roof.
- **Tail**: one wide window with rounded corners (2.05 to 3.03 m), the handle's bow under it, dark tapering lamp
  housings at the corners, the plate in a recess, a stepped bumper.
- **Differs**: only the fifth door's place is measured, the other four are inferred (people and the tube hide
  them), like the right side's cab window; the crest is a plain shield.

## gm-scenicruiser

`generator/gmScenicruiser.ts`; the PD-4501 of 1954-56 in Greyhound's colours, the preserved bus UAS 576. Its side
is a projective fit (79.5 px/m at the nose, 95 at the tail) over the published 12.2 m.

- **Front**: a blue domed roof with a white route box and three red lamps on it; two wide panes; a cast greyhound
  on a blue panel between slanting bars; five flutes; single round lamps; a plain bumper 0.43 m deep, two slots in it.
- **Side**: the deck rises at 3.3 m behind its own raked, divided windscreen; a three-cornered window, then four at
  1.9 m with leaning dividers; fluted aluminium under a blue stripe; the greyhound and wide-spaced name on white;
  the front saloon's one long window; tandem axles 1.31 m apart; nine engine louvres.
- **Rear**: a window round both corners; the greyhound over the name; twin round lamps on fluted corners; the engine
  door with two meshes; three lamps on the roof.
- **Simplified**: fewer flutes than the real sides, the rear hubs blue (white on the bus). **Inferred**: the roof's
  top, the right side's louvres. The axles moved from 2.3, 9.25, 10.45 m, which the photograph contradicts.

## ikarus-260

The city bus with three four-leaf doors (`generator/ikarus200.ts`, shared with the 280). Yellow is the preserved
260.02 at Naumburg (white window band, roof, doors and bumper), BKV the preserved 260.00 BPO-671 (navy and grey).

- **Front**: one deep windscreen, sill 1.62 m to 2.92 m, wrapped round the corners, bowed and raked 0.16 m, split by a
  light post; a black panel (0.79 to 1.08 m) with round lamps and two chrome bars; the bumper in three parts between
  black blocks, fog lamps in it; "Ikarus" in chrome over a line, a winged badge.
- **Side** (projective fits over the axles and ends): windows of unequal width (1.35 m ahead, 1.5 m behind, 1.85 m
  behind the driver), rail and sliding panes; doors at 0.4, 4.7 and 9.4 m; the engine's flap ahead of the rear axle.
- **Tail**: upright, a window of the full width (1.86 to 2.92 m), no grille, lamp rows amber, red, white over the
  bumper, two red lamps on the roof's edge.
- **Differs**: the Naumburg bus has plain side panes and no blocks on its bumper; its script is drawn in plain letters.

## ikarus-280

The four-door city bus with single round lamps. Yellow is Volanbusz's CLV-112 (yellow all over, white doors, black
bumper and strips), BKV Budapest's blue and grey.

- **Front and tail**: the 260's, with "280" on the grille and no winged badge; the tail checked on a preserved 280.26.
- **Side**: doors at 0.4, 4.7, 10.6 and 14.9 m, one either side of the third axle; black bellows from 9.4 to 10.4 m
  with a hoop in their middle; the engine's flap and louvres between the second door and the second axle: nothing at the tail.
- **Axles** at 2.4, 7.8 and 14.0 m (the photograph's fit gives 14.06; the model had 13.6).
- **Differs**: the hoop between the two halves of the bellows is the body's colour on the real bus, black here (a joint
  has one material); BKV's later buses had doors of two wide leaves.

## irisbus-citelis

The Citybus's successor on the same body (`generator/irisbusCitelis.ts`, its side's helpers in `citybus.ts`). DPO is
Ostrava's No. 7015 (white, blue skirt and roof edge, yellow stripe).

- **Front**: one black field from 1.20 m to the roof's edge, the display inside it; silver leaf-shaped lamp housings
  climbing the corners from 0.63 to 1.15 m, each with three round lenses; a thin slot under the screen, round fog
  lamps, the ring badge on the bumper. No hood, no black bumper bars: that is the Citybus.
- **Side**: the Citybus's posts and doors, but deep sliding vents over a rail at 2.02 m, a silver gutter, the roof edge's
  colour down the tail's corners, twelve slanted louvres on the driver's side of the tail and slots behind its rear wheel.
- **Tail**: a black window up into the roof between coloured corners, two slots in the flap, three round lamps a side.
- **Roof**: the air conditioner; on CNG a ramp and the tanks' hood to 3.32 m (5.4 to 11 m, on the 18M 4.6 to 8.9 m).
- **Differs**: No. 7015 is a diesel, the default is CNG; no fleet number or operator's name; the 18M's fourth door is
  placed as the Citybus 18M's; RATP's and ATM's colours are the earlier approximations.

## irisbus-crossway-le

The Irisbus bus of 2007-2013, before the Iveco facelift (`generator/crosswayLe.ts`): Stenbus 1773 and Uher 1151 for
the shape, DPMB 7813 and 7823, DPP 4504 and Veolia 1254 for the paint and the three-door body.

- **Front:** a deep screen with rounded top corners, its black brow holding the display, in a body-coloured frame; a black
  slot under the bonnet sagging like a smile, a crease climbing from each end to the corner; oblong clear lamp units let into
  the coloured bumper with a round fog lamp under each; the round badge above the slot.
- **Side:** a level window line at 1.48 m under one black field to the roof, a black corner dropping under the driver's
  window; the double middle door just ahead of the rear axle; tall louvres behind it on the driver's side.
- **Tail:** a black window up into the roof with round lamps in its head and round lower corners, a lip over a sunken flap
  whose edges run in to its foot, five round lamps a side.
- **Roof:** a low rounded air conditioner over the front saloon (3.21 m), a flat hatch behind.
- **Measured:** 11.995 x 2.55 x 3.052 m, axles 2.673 and 8.703 m (published); doors at 0.47-1.88 and 5.96-7.31 m, the LE
  City's third at 9.62-10.6 m, windows from 1.48 m, black field to 2.89 m, skirt 0.72 m (photographs).
- **Differs:** the sagging bumper hollow is flat paint; the underside does not rise behind the rear axle; the lettering is
  the kit's; the Liberec paint is taken from that operator's Citelis, no Crossway LE of it being found.

## karosa-long

`generator/karosaFaces.ts`, `generator/karosa.ts`. Default the B 741 in white and red; the ends
are those of the short bus's series (below), measured at 150-315 px/m.

- **Front**: B 741 the 700's flat face; B 941 and B 941 E the 900's, with the pairs of slots;
  B 961 the 900's with two single slots, the badge and two high marker lamps.
- **Side**: the window rhythm of each section, four white doors (the first glazed to the knee), a
  brown-grey (B 741, B 961) or silver (B 941) bellows, the engine's grille behind the last door.
- **Rear**: B 741 the full-width window over a belt with an upright vent; B 941 the smaller window,
  two lamps over it, a plain belt with the hatch and tall corner lamps; B 961 louvres in the belt.
- Differs: the B 961's tail is a later B 941's (no photograph of its own).

## karosa-renault-citybus-12m

The Prague-built Renault Agora (`generator/citybus.ts`): Prague's No. 3223, white over red with a black window band.

- **Front**: a black destination hood standing proud of the screen's head like a cube; a bowed, raked screen (1.30 to
  2.40 m) round the corners, its black sill dipping between the wipers; clear lamps in a red bumper of three parts,
  black bars round its corners; the Renault diamond, the operator's mark, KAROSA.
- **Side** (projective fits over the axles of Nos. 3223 and 3261): doors at 0.42, 5.04 and 9.7 m, seven windows on the
  driver's side with thin vents over 2.27 m, a white roof rail, white corner modules 0.8 m long with a rising crease.
- **Tail**: a full-width curved window into the roof, three louvres on the door side, two grooves round the corner, a
  black lamp band round both corners, a red bumper.
- **Differs**: lettering is plain; the window line is level, as on the Prague buses, with no dropped front window.

## karosa-renault-citybus-18m

The 12M's ends and paint as Prague's No. 6519 (`generator/citybus.ts`), of the Irisbus years: the ring badge, IRISBUS
on the rear window, a white plate.

- **Side** (fit over No. 6515's and 6519's axles): windows 2.03 to 8.85 m and 10.87 to 16.75 m, black bellows from 8.95
  to 10.72 m, louvres right down the tail's corner on the driver's side.
- **Roof**: a rounded air conditioner behind the hood; a white hood rising from 6 m to 3.185 m at 8 m and ending in a
  lip over the joint, on the front section only.
- **Differs**: the door side's windows and last two doors are laid out from the published door count and an oblique
  photograph; its tail corner is the 12M's; no square rear photograph was found.

## karosa-short

`generator/karosaFaces.ts`, `generator/karosa.ts`. Default the B 731 in Prague's white and red.

- **700 front** (305 px/m): flat, a one-piece screen (sill 1.6 m) with quarter lights in black, a red
  panel (0.98-1.42 m) with its louvre on the door side and amber lamps at its ends, a dark mask with
  round lamps, a bar bumper with two rubber blocks. LC 735: rectangular lamps, black under the screen.
- **900 front** (199 px/m): the screen wraps the corners under a domed cap; a white lid with pairs of
  slots (B 931) or two single ones (B 931 E, B 951 E); a moulded bumper with a trapezoid mouth.
- **Side** (130-150 px/m): each type's own rhythm of full and vented panes and its doors; the 900
  leans in above the belt; the B 951 E and the interurbans have one dark window band.
- **Rear**: 700 (309 px/m) an arched window almost the full width, a red belt, a flap with a hooded
  plate, four-lamp columns; 900 a smaller window and tall lamps round the corners.
- Differs: no photograph of a solo 900's tail; it follows the B 941's and the native drawing.

## karosa-sm11

`generator/karosaLiaz.ts` (`SM11_*`), DPP 7135 in cream and red; measured at 232 px/m (front), 76-81 (tail), 52 (side).

- Both ends alike: two panes 1.60-2.52 m wrapped round the corners with a slim post between, a blind
  box between two lids over them, a chrome moulding at 1.47, a lipped housing for each lamp pair
  (lamps at 0.84 and 1.08 m off centre, 0.81 high) and a red bumper 0.37-0.60 with rubber blocks.
- Front: the hood panel, the slatted chrome grille (1.2 x 0.35 m), the badge. Tail: red outer and
  white inner lamps, the crease from housing to housing, the plate under its chrome lamp.
- Side: bays of 1.46 m, tinted roof lights over the windows only (5 left, 4 right), red bands at
  1.27-1.62 and under 0.90 carried over the 3-, 4- and 4-leaf folding doors with wide rubbers.
- Differences: the wheels' see-through arches are the kit's; the lids sit in one facet of the brow
  and are 3 cm lower than the real ones; the speed badge, the city's arms and the
  front door's low window are left out.

## liaz-677

`generator/karosaLiaz.ts` (`LIAZ_*`), the 1967 form in cream and maroon: the Moscow transport museum's bus.

- Front: two panes 1.66-2.48 m raked 0.25 m back, three white blinds under a roof cap with a maroon
  lip, the maroon belt, mesh cheeks round lamps in cream bowls (0.86 m off centre, 0.76 high), fog lamps.
- Tail: a wide middle window and two wrapped round the corners (1.77-2.60 m), two round lamp pods a
  side, the chrome belt moulding, the tow recess.
- Side: the doors behind the axles (3.18 and 8.76 m from the nose; the front overhang holds the
  engine and the driver's door), six windows with sliding vents, the chrome strip at 0.96 m, low
  ahead of the front wheel; three roof hatches, oval mirrors on bent stalks.
- Differences: the mesh is a plain colour, the door leaves have no pressed panels, the museum bus has
  black wheels and no rear plate.

## mb-citaro

The first generation (1997-2006), in Arriva's cream and aquamarine at Groningen; `generator/mercedesCity.ts`.

- **Front** (407 px/m, Arriva 531): a black mask from the display (to 2.77 m) to a foot that dips under each wiper
  (0.99 m) and rises between; clear lamps drawn out to a point (0.55-0.72 m, inward to 0.70 m); a star of 0.27 m on
  pressed grooves; lid edges running from the screen's corners to 0.6 m at the bumper; square fog lamps.
- **Side**: a flush black glass band, 1.30-2.70 m; the driver's window drops to 0.98 m and climbs back aslant 0.9-1.2 m
  from the nose; the band's lower rear corner is cut aslant on the road side; doors at 0.66 and 6.4 m; the big
  slatted engine grille behind the rear wheel on the kerb side.
- **Tail** (371 px/m, Riga 72691): one black window 1.65-2.77 m between narrow posts, CITARO and Mercedes-Benz in its foot;
  five-sided lamps on the corners (1.04-1.40 m), amber over red; a red fog lamp left, a reversing lamp right.
- **Differs**: lettering is plain; the fleet's own number plates are blank; the aquamarine on the door side is taken from
  the other side (no photograph); the glass is opaque.

## mb-citaro-blue

The same first-generation body as `mb-citaro` in SuedbadenBus's dark blue.

- **Front**: SBG in white with a red and a yellow stroke over the star, no yellow line, a white plate, large grey mirror heads.
- **Side**: blue all over under the black glass band; the photographed bus's advertising is left out.
- **Tail**: blue to the roof; no photograph of an SBG Citaro's tail was found, the shape is Riga's and Transdev's.
- **Roof**: a long cover with sloping ends, 1.7-5.4 m from the nose and to 3.1 m, where `mb-citaro` has low hatches.

## mb-o305

The first VOV standard body with two double doors (`generator/mbO305.ts`), painted as the preserved Heppenheim bus
HP-WM 110 (ivory, dark red); the tail and the door side are from a Wuppertal bus.

- **Front**: a tall two-pane windscreen (1.40 to 2.38 m) with round upper corners under a projecting red visor that holds
  the blind; single round lamps at 0.86 m, fog lamps in the red bumper, the star between slats and a recessed coupling.
- **Side**: doors at 0.31 and 6.12 m with black centre strips, axles at 2.6 and 8.2 m; round-cornered windows, seven on
  the driver's side; a chrome-edged rub rail, a red band; a wedge-shaped route box on the roof's edge at the kerb.
- **Tail**: the window in three, the outer panes wrapped round the corners; a flat engine flap between two black joints,
  a column of an amber and round red lamps on each corner, a small route window in the roof.
- **Differs**: the red of the tail is inferred from the sides (no photograph shows that bus's tail); the Transperth bus
  among the references has another body and was not used.

## mb-o345-g

The articulated Conecto of 2002 in MPK Lodz's yellow and red; `generator/mercedesCity.ts`.

- **Front** (357 px/m, Bialystok 660): one windscreen wrapped round both corners to 2.88 m, its upper corners rounded, the
  display behind the glass, a ledge at 1.26 m over a black foot; the yellow panel hangs into the red bumper between
  three-lens lamps (0.65-0.80 m); round fog lamps; the star at 0.89 m; CONECTO on a black plate.
- **Side**: separate round-cornered windows (1.66-2.66 m), sliders over a bar at 2.27 m; the driver's window drops in one
  slope from 1.60 to 1.26 m; a dark rub strip at 0.8 m; four double doors, the last at 15.6-16.9 m with a window over a
  tall black grille behind it (it stood at the very tail before).
- **Tail**: a round-cornered window 1.80-2.89 m wide as the body; four-part lamp blocks (0.84-1.45 m) round the corners; a
  plain flap with the star and a dark handle; a hump on the roof over it.
- **Differs**: the tail is measured on rigid O 345s and Riga's G; the mirrors stand closer in than the real arms (the
  road's half width); the roof edge's thin yellow and pale lines are one red band.

## skoda-14tr

The Czechoslovak trolleybus (`generator/skodaTr.ts`, shared with the 15Tr), cream and red with a grey roof as Plzen's 416
and Zlin's 151. Measured on the side elevation (311 px/m) and the Zlin front (410 px/m).

- **Front**: a flat two-pane windscreen (1.475 to 2.71 m), a narrow quarter light turned back at each corner; over them a
  square-cornered arched header with the framed blind and two markers; under a red strip the folded lamp panel, eight-sided
  lamps (0.785 to 0.965 m), the SKODA plate between them; a straight black bumper with fog lamps.
- **Side**: rounded windows (1.735 to 2.75 m), a rail and sliders at the top, but under the rail in the driver's; the red band
  under them and the red skirt; doors of two leaves with one tall light; the long roof fairing with its lidded box ahead of the poles.
- **Tail**: a split window of the full width, two rope retrievers (1.55 m) with ropes up to a bar, lamps in pairs of two rows,
  the grey bumper over a dark underrun plate, two cane hooks on the roof.
- **Differs**: no free photograph of a 14Tr's tail was found, so it is the 15Tr's (same body) under the elevation's outline;
  the ropes end at the bar, since the poles' clip moves rigid pieces; no fleet number, no heater louvres on the left.

## skoda-15tr

The 14Tr made articulated (`generator/skodaTr.ts`), in Plzen 465's cream and red. The side was measured on Usti's car
(57 px/m), the tail on Usti's 542 (350 px/m).

- **Front**: the 14Tr's: two flat panes and quarter lights, the header with its blind, the folded lamp panel, the black bumper.
- **Side**: doors at 0.5, 4.8, 11.0 and 15.1 m, the last two behind the joint; grey bellows from 9.2 to 10.8 m; six windows ahead
  of the joint on the left and five behind it; the fairing and lidded box on the front section, the poles just behind the joint.
- **Tail**: the 14Tr's: the split window, two retrievers with their ropes, paired lamps, cane hooks.
- **Differs**: car 542 wears an advertisement, so the tail's paint follows the sides' bands; the light hoop in the middle of
  the bellows is left out (a joint has one material).

## skoda-24tr

`generator/skoda24tr.ts` on the Citybus 12M's body (`citybus.ts`). Front head-on from Zlin No. 203 (98 px/m), the roof's
layout by a projective fit over the axles of Marianske Lazne No. 52.

- **Front**: the Citybus's, with the Skoda badge on a bumper without a registration plate (its bare recess stays), fog
  lamps under the black corner bars, the operator's mark and number.
- **Roof**: a white air conditioner behind the display; the traction container's bevelled hood, 1.3-6.0 m from the nose, with
  a raised lid; the poles in the well at its end, silver below and yellow above; side boards over the rear half with the
  brake resistors open between them.
- **Side**: louvres down both rear corners, short under the roof and slanted below; Plzen's green roof rail.
- **Differs**: no free photograph of the tail was found, so it is the Citybus's, and No. 52's white is carried across it;
  the advertisements on the side boards and the small lettering are left out.

## skoda-24tr-citelis

`generator/skoda24trCitelis.ts` on the Citelis 12M's body (`irisbusCitelis.ts`, through its `CitelisDress`): the 24Tr built from the
end of 2005, as Zlin No. 220, Plzen No. 511 and Teplice No. 171 (1B), 214, 509 and 167 (1A). 11.99 m, axles at 2.71 and 8.83 m
(published); the hoods' ends by a projective fit over the axles of Plzen No. 511.

- **Front**: the Citelis's, with the Skoda badge on a bumper without a registration plate; the mark and the number under the
  windscreen, Plzen's on a yellow plate.
- **1B's roof**: a hood from a dome over the windscreen to 3.46 m, rounded along both sides, the poles in a well between its side
  boards; a gap right across (0.5 m; 1.5 m on Plzen's early ones, the brake resistor showing in it); a second hood to the tail.
- **1A's roof**: the air conditioner's white dome, then the Citybus 24Tr's traction container with its lid, side boards and
  resistors (`skoda24tr.ts` `roof`).
- **Side and tail**: two groups of louvres in the door side's corner with a rising crease between, two grilles in the flap; Teplice's
  tail and its corners yellow; Plzen's number on a yellow plate by the front wheel.
- **Differs**: no free photograph of a 1A in these three liveries was found, so they wear the 1B's colours; Teplice's tail is
  yellow by its corner alone; the blind slats of the driver's side corner are drawn as open louvres, the gear on the tail's roof,
  crests, operators' lettering and advertisements are left out.

## skoda-25tr

`generator/skoda25tr.ts` on the Citelis 18M's body (`irisbusCitelis.ts`, through its `CitelisDress`): the version of 2007 on
as Brno No. 3615, Plzen No. 523 and Zlin No. 400. 17.9 m, axles at 2.71, 8.065 and 14.74 m (published).

- **Front**: the Citelis's, with the Skoda badge on a bumper without a registration plate (its bare recess stays); the city's
  name or mark and the number under the windscreen, Plzen's on a yellow plate; green route display.
- **Roof**: a hood over the whole front section, its dome rising from over the windscreen to 3.47 m in 1.8 m, rounded along
  both sides, with seams across; the poles in a well between its side boards just ahead of the joint; a second hood over the rear
  section, sloping down to the tail, the brake resistor sunk in it.
- **Side and tail**: Plzen's green rail under the hood; on the door side nine louvres in the corner under the roof over a
  rising crease, two grilles in the flap; the Citelis's slanted louvres on the driver's side.
- **Differs**: no free photograph of this version's tail was found, so it is the older one's (Usti); the operator's lettering
  on the skirt and the advertisements are left out. The prototype on the Citybus body and the 2005-2007 version with a flat
  container (Zlin 401-406) are not modelled.

## karosa-axer

`generator/karosaAxer.ts`, the Karosa C 956 Axer 12M of 2002-2006 (type C 956.1074): CSAD Uherske Hradiste as photographed at
Zlin's bus station, VYDOS BUS (Boskovice), DP Decin No. 303 and KAD. 11.99 x 2.5 m, axles at 2.355 and 8.625 m (published). The left
side was measured on a photograph in Jilemnice, the door side on another there and on Olomouc's, each by a projective fit over the axles.

- **Front**: a windscreen wrapped round the corners between a black brow with two clear lamps and a black band whose foot lifts
  to the corners; a plain lid with a pressed slot each side of the K; a smooth bumper standing out of it, its wide mouth
  narrowing down, a second mouth under the plate, two round lamps a side (the outer higher) over two small ones.
- **Side**: black windows from 1.79 to 2.91 m, the band's front corner dropping under the driver's window; two lockers under it;
  a belt line at 1.13 m; a front door with a low light at the knee, a middle door ahead of the rear axle (two leaves, one on
  VYDOS's); a tall louvre behind the rear axle on the door side, a short one over the belt line on the left.
- **Roof**: a long air conditioner over the middle, one hatch ahead of it and two behind.
- **Tail**: a black window field with the makers' names at its foot, four louvres parted in the middle, a lid, lamps of five
  lights round the corners, a small upright pair of lamps high beside the window.
- **Differs**: the skirt is level where the real one rises behind the rear axle; the tails of CSAD Uherske Hradiste, Decin and KAD
  and VYDOS's left side were not photographed and follow the sides seen; the names are in the stroke font, without
  their accents; on the door side they stand ahead of the middle door. The 12.8M is not modelled.

## skoda-30tr

`generator/skoda30tr.ts`, the whole body of the SOR NB 12 as a trolleybus: Zlin No. 223 and 227, Hradec Kralove No. 22, Teplice
No. 179. 12.18 x 2.55 m, axles at 2.47 and 8.65 m (published). The side was measured on a near-orthographic photograph of
Banska Bystrica's No. 3006 (163 px/m), the front on Teplice's (439 px/m), the tail on Marianske Lazne's No. 58 (470 px/m).

- **Front**: one tall windscreen in a black surround nearly as wide as the bus, under a brow in the body's colour with two marker
  lamps; a line across the lid; the bowl between the lamps with a slot each side of a V, the SOR badge in it and the Skoda badge
  over it (on the black in Teplice); wide lamps with the amber at the outer end, a day light and a round fog lamp under each;
  a bare field where a bus has its plate.
- **Side**: black from 0.98 to 2.42 m, four double doors (0.43, 3.49, 6.17 and 9.6 m, the last behind the axle), a stripe at
  0.77-0.98 m that arches over the wheels; the pane behind the last door ends higher, at 1.28 m.
- **Roof**: an air conditioner off the middle behind the brow; the traction container between two curved side boards (3.7-7.35 m),
  its front box ahead of them; the poles between the boards' rear ends; a vent, the resistors' rack and the rail for the poles.
- **Tail**: a wide black window, three rows of slots each side of the box with the ropes' two reels, a flap with a stepped top
  edge, lamps in columns of four squares, a tall bumper in the skirt's colour, round lamps at the roof's corners.
- **Differs**: the tail of these three cities' cars was not photographed, so it wears their sides' bands; the ropes, notices,
  crests and advertisements are left out; the upper lamp of each tail column is amber where the real lens is clear.

## solaris-urbino-15

`generator/solarisUrbino15.ts`; the third generation (2005 on) as PMDP Plzen No. 501. Front fitted at about
330 px/m, the right side at 64 px/m (Chlumec), the tail at 125 px/m (Sosnowiec No. 309).

- **Front**: the windscreen's foot at 0.99 m by the kerb, sweeping up over the lid to 1.20 m at the driver's side; a silver
  strip with the name that widens into an almond cluster of round lamps at each corner; a dark rounded cap with the display
  over the roof's edge; wipers parked like a roof; the red bumper rising to the corners.
- **Side**: the driver's window carries the drop on; three axles (2.70, 9.50, 11.19 m), doors at 0.5, 5.73 and 12.31 m; the
  louvred engine panel as tall as the windows in the left rear corner; red skirt, arches and cant rail.
- **Tail**: one black glass from side to side with rounded top corners, a seam off its middle and lamp pairs in it; a white
  lid with URBINO 15; the silver lamp strip across the foot.
- **Differs**: Plzen's own tail was photographed only in an advertisement, so its red frame is Sosnowiec's; the lamps'
  reflectors and the glass cover of the cluster are flat lenses.

## solaris-urbino-iv

`generator/solarisUrbinoIv.ts`; the fourth generation (2014 on) as the Urbino 12 and the articulated Urbino 18, with three
drives. Front, side and plan from Solaris's dimensioned views (333 px/m), the 12's right side at 145 px/m (Czestochowa), the
tail from Creteil's 9532.

- **Front**: a creased panel whose head climbs from 0.95 m by the kerb to 1.15 m at the driver's side; angular lamp housings
  with a blade of the body's colour through each; black corner pillars to the floor; the display in a black cap under the
  faceted roof.
- **Side**: angular surrounds over the window line round every wheel, black inside; a black cove leaning in over the windows,
  with a slanted colour field in Ostrava's and Czestochowa's paint; the black dropping under the driver's window. Doors at 0.42,
  4.76 and 9.64 m; the 18's at 0.42, 6.17, 12.18 and 15.6 m, the joint from 9.55 to 11.18 m.
- **Roof**: tells the drives apart. Diesel: raised behind the nose, a step down, up again at the tail. CNG: a hump over the tanks to
  3.33 m. Electric: a tall fairing with the batteries standing in it, and no louvres in the left rear corner.
- **Tail**: black, a coloured lid with cut upper corners, a black strip of four round lamps a side, the bumper rising between them.
- **Differs**: the lid's colour is estimated on all three liveries (the photographed tail is Ile-de-France's, its lid behind an advertisement's frame); the
  diesel and electric buses wear liveries some of these cities run with another drive; pantograph rails are left out.

## sor-cn12

`generator/sorBuses.ts`; the CN 12 in Arriva's teal and cream. Side at 38 px/m, front at 86 px/m, tail at 114 px/m.

- **Front**: a flat windscreen raked 0.5 m over its height under a long sloping brow with two small markers; the
  bonnet's lid as a U with a thin slot dipping under the badge; clear corner lamps, amber outside; hung mirrors.
- **Side**: the roof, the window heads and (on the left) the sills climb over the middle door to the raised rear;
  the driver's window and the front door's light are cut on a slope; a thin black line at 1.0 m; the engine's
  grille low on the left only. The CNG bus carries one rounded fairing 0.6 m high.
- **Tail**: a wide window up under the roof, three louvres right across under it, stacked lamps round the corners,
  a plain flap, red markers in the roof's corners.
- **Differs**: the front door stays upright and 0.17 m further back (its real edge follows the pillar); the
  Semily livery has no photograph.

## sor-cn85

`generator/sorBuses.ts` (`sorCn85`); the CN 12's body and ends through its optional `dress` (`CnDress`: type name, routes,
bonnet lettering, panes, roof, side signs), on the maker's 8.4 m plan. Without a dress the CN 12 is unchanged.

- **Front**: the CN 12's raked face; in the IDOL livery the bonnet's U-shaped lid is black under the windscreen, with
  the operator's name in white over the slot.
- **Side**: only two panes between the doors; the windows climb over the middle door, which stands midway between the
  close axles; three panes behind it, two vented on the left and one on the right.
- **Tail**: the CN 12's, with its own type name.
- **Liveries**: IDOL (white, the red ring-and-square sign and "Liberecky kraj"), Arriva (red over grey), KAD (white, blue
  lettering).
- **Differs**: the raised rear is 3.12 m high like the CN 12's (published 2.95 m, 3.15 m over the air conditioning); the
  IDOL signs are placed after a Crossway in the same paint, no photograph of a CN 8.5 carrying them was found.

## sor-ns

`generator/sorBuses.ts`; the NS 12 in Liberec's colours (approx.; Plzen's follow the photographs). Front and tail
at 120 px/m, sides from Alba Iulia and Bratislava.

- **Front**: a tall bowed windscreen to 1.2 m running into a black visor; a V across the nose between lamp pods
  with a row of day lamps; the bowl under it on two legs; trunk-like mirrors from the roof's edge.
- **Side**: a coloured hoop up the front pillars and over the roof's hump; the black glass band dropping to the
  floor ahead of the front axle, an arch over the wheel; engine louvres on the left at the tail; the tail's cap.
- **Tail**: the black window band dipping in a V over the flap, its louvre left and window right; three ringed
  lamps a side in silver panels; black bumper corners; a camera hood under the cap.
- **Differs**: the visor's and the mirrors' curves are faceted; the cab side's displays are left out.

## tatra-500-hb

`generator/tatra500.ts`; CSAD's restored bus in ivory over olive grey. Side at 207 px/m, front at 152 px/m.

- **Front**: a domed brow over two panes whose outer corners are far rounder (30 cm) than the inner; the T
  badge with red shields; three ivory slats a side of an upright oval; a yellow fog lamp; an orange line
  round the bumper; cream disc mirrors.
- **Side**: three axles (2.71, 6.47, 7.72 m), the rear pair single-tyred; seven windows of 1.255 m pitch, the
  last raked at the tail; the ribbed orange band; one door before the front axle; an air scoop behind the bogie.
- **Tail**: the roof slopes down from a forward-facing scoop to a half-round divided window with two vents
  under it, then steps out 7 cm over the swollen engine cover; a black plate and one reversing lamp on the left.
- **Differs**: the scoop blends into the tail in the real roof, here it stands on it; the engine cover's double
  curve is flatter; the badge's lettering is a red field.

## tedom-c12

`generator/tedomC12.ts`; DPMLJ Liberec No. 512, the C 12 G. Front from Nos. 612 and 512, tail head-on from Trebic
(150 px/m) and No. 613.

- **Front**: a white lid shaped like a smile in the graphite bumper, three separate round lenses climbing each corner of it;
  the name with the blue sign; a tall windscreen with round upper corners under a dark cap; slit marker lamps.
- **Side**: deep cream cant panels with joints over the window band, orange over green below; a long green hood with a white
  one on it over the front half and a green cooler hood at the tail; the louvred engine tower, left rear.
- **Tail**: a graphite panel narrowing downward with the display, a louvred door on the left and the window beside it; four
  round lamps in a column at each corner and one high up; a flap with louvres; slanted red reflectors.
- **Differs**: No. 512's tail shows only at its corner, so its green is carried across; no photograph of a C 12 D was found:
  its short conditioner hood is inferred; advertisements are left out.

## tedom-kronos-123

`generator/tedomKronos.ts`; the Kronos 123 G, DPMLJ No. 610 by default. Tail head-on from the Pardubice demonstrator (298 px/m),
front from the same bus and the Autotec pair, the door side from BusLine's (131 px/m).

- **Front**: all in the body's colour: the display in a black trapezoid box over a windscreen of its own with round lower
  corners; a smiling seam under it, a seam curving down each side of the lamps; three small round lamps rising outwards and
  a fog lamp under them; a black wedge under each corner.
- **Side**: the C 12's doors and windows; the yellow gas hood with a white upper step starts at the face, a slot in its slope;
  the "cng" swirl round the last windows, dark below the sill; the engine's louvres and vents, left rear. The diesel's
  roof is bare up to the cooler's hood.
- **Tail**: a grey panel with the display, the louvred door on the left and the window beside it; a lid under a shadow line;
  three round lamps a side in dark housings; a dark bumper; a black mesh across the cooler's hood.
- **Differs**: the slogans over the windows and the advertisements are left out, and on the door side the swirl stops at the
  third door; No. 506 was photographed at night, so its sides' orange is estimated; no photograph of the Lucenec buses was found.

## van-hool-exquicity

`generator/exquiCity.ts`; the hybrid Exqui.City 18 as Belfast's Glider, purple, black and silver. Rear measured at
240 px/m; the axles at 2.2, 9.0 and 15.3 m and the joint from the side-on photographs.

- **Front**: a tram's nose raked 2.2 m from bumper to roof in one curve; a black screen field between silver lines
  that arch back over the cab window; purple in the arch and behind the lamps; four round lamps in a column on each
  corner, the ringed G, a bowed seam, a twin-arm wiper.
- **Side**: covered wheels, the front covers turning with the wheels (`wheelCover`); black glazing between two
  silver lines; the roof fairing flush with the sides, with grille panels, GLIDER and two slashes at the joint;
  three double doors, none ahead of the front axle; light grey bellows up to the fairing's top.
- **Tail**: a tall window narrowing downward between purple and silver stripes, G2 in its head, GLIDER over a
  yellow plate and a red bar, four round lamps a corner.
- **Differs**: the doors are on the right as the kit has them (Belfast's are on the left); no fleet numbers.

## yutong-u10

`generator/yutongU10.ts`; the 10.57 m low-floor battery bus on the maker's three-door plan (4.4 m wheelbase), in the colours of
MobiCascais, Carris and Monbus. Photographs of Barreiro's and Salzburg's U10s, `assets/yutong-u10/`.

- **Front**: one black mask from the panel under the windscreen to the roof, its upper corners round, in a hoop of the
  body's colour; its foot a shallow boat with a bright lip under the spaced YUTONG; an upright pod at each corner, two round
  lamps in a lit rim that is the indicator too.
- **Side**: black from the waist to 2.84 m; the coloured roof edge above it comes down in a slant at both ends; the driver's
  window reaches lower than the others; camera pods in place of mirrors. Carris's yellow line rides over the wheel arches.
- **Tail**: a black mask with round upper corners, dipping in the middle over the maker's name; tall wedge lamps narrowing
  upwards at the corners.
- **Roof**: three covers, five fans in the middle one.
- **Differs**: Carris and Monbus run the 12 m U12, whose paint is laid on the U10 here. No photograph of MobiCascais's U10
  was found: its paint follows the network's Scania buses. Monbus's door side is not in the photograph found. The roof's
  open wells between the covers are drawn shut.
