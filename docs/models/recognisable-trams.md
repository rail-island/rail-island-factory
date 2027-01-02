# Recognisable trams

**Covers** - what each confirmed tram shows that its neighbours do not: the features of its front, sides and tail taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/worldTramKit.ts` (`faces`), `test/tramFace.test.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [world-trams.md](world-trams.md) (the kit), [trams.md](trams.md) (the vlakosimdb trams), [bus-faces.md](bus-faces.md) (the face surface), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the tail,
the measurements they rest on and the known differences from the photographs.

## alstom-citadis

The Citadis 402 of three cities: the sides, roof and bogies are shared (`generator/tramCitadis402.ts`), each `livery` has its
own nose, paint and trim. Front and tail are the same (two cabs). Made to 37,000 triangles; 24,000 to 27,000 are used.
- **All**: seven sections of 7.55, 5.9, 4.4, 5.9, 4.4, 5.9 and 7.55 m; doors 1 + 2 + 1 + 2 + 1; skirts down to 0.22 m over every
  bogie, with the covers' seams; ribbed bellows; a deck of hatches and louvred units between low fairings on the roof.
- **Bordeaux** (`tramCitadisBordeaux.ts`; a true side view at 81 px/m, a head-on photograph at 268 px/m): one bowed windscreen from a
  smile-shaped dark bumper (foot 0.63 m) up into the roof, 2.6 m back at the crown; a single head lamp in a round boss at 0.86 m;
  a crescent cab window, the slate arch rising round it from the chin to the roof; silver below 1.1 m, black round the glass, a
  slate cove; wide grey-brown bellows nearly flush with the sides.
- **Dublin** (`tramCitadisDublin.ts`): a flat raked windscreen between lilac-silver pillars; a five-sided cab window; an arched intake
  and a camera pod over it; oval lamp units in a yellow swoop that runs on as the line under the windows; a grey bumper with round red
  lamps; doors of dark glass to the floor; stepped dark notches over the bogie covers.
- **Dubai** (`tramCitadisDubai.ts`; 2.65 m wide): a prow at 1.05 m; a black mask from the silver bumper over lamps and windscreen, folded
  back to a slanting edge behind the cab window; an anthracite hood; white over silver, a red mark behind the mask, grey dunes.
- **Differs**: no dark crest over Bordeaux's first door and no operator's lettering (coloured lines only); the roofs are laid out from
  oblique views; Dubai's cars take current from the ground, the model keeps its pantograph; from afar the doors take the body's paint.

## animal-tram-bobtail

`generator/animalTrams.ts`; the first car of Manchester, New Hampshire (1877), after its postcard.
- **Front**: a round straw-yellow dash turned back to the body, its iron rail, a red bulkhead of three windows, the roof drooping over it all.
- **Side**: a lower panel curved in to the sole bar, lettered MANCHESTER H.R.R.; red panels with the 1 in the middle; five windows;
  ELM ST. HOTELS DEPOT SQUARE over them; a short dark deck roof whose grey hoods run out over the ends.
- **Tail**: a small platform behind a dark dash with a yellow border, a step each side, a centre door.
- **Differs**: one picture shows this car, from the side: the bulkheads, the brake and the tail's plan are inferred from Stephenson's other cars.

## animal-tram-closed

`generator/animalTrams.ts`; the museum car 1 of Doebeln.
- **Front and tail** (alike): a claret dash with round corners, a gold lining and a gold 1; open platforms under a roof bowed out over them.
- **Side**: three wide windows between slim cream pillars, a claret belt with the town's crest, a cream line, the lower panel curved in and
  lettered in cream, a black guard board along the truck, a low iron gate; an olive roof, a dark lantern with louvred ends.
- **Differs**: the photographed car's advertising boards on the roof are left out; the lettering is plain capitals, the crest simplified.

## animal-tram-double-deck

`generator/animalTrams.ts`; Victor Harbor's car 4, green and yellow (199 px/m on its side view).
- **Front and tail** (alike): the green dash with the round emblem (a horseshoe, VICTOR HARBOR HORSE DRAWN, a blue TRAMWAY ribbon), a stair
  climbing across it to the car's left behind a cream mesh with black scrolls, yellow rails, a white arch under the deck, a silver bell.
- **Side**: eight windows in varnished frames, a yellow rocker panel with the line's name, lined green panels with scrolled wedges, a yellow
  cornice, the decency board with the 4 on yellow, a gate of yellow hairpins.
- **Differs**: no photograph shows the tail: it is drawn as the front. The mesh is a plain sheet, the emblem's wheel a ring.

## animal-tram-toastrack

`generator/animalTrams.ts`; car 45 of the Douglas Bay Horse Tramway.
- **Front and tail** (alike): a flat red dash with gold lining, corner leaves and a large gold 45, a red iron rail, a slatted bulkhead behind.
- **Side**: no walls: white posts curving out round the ends of eight slatted benches, a white canopy with a scalloped edge and round corners,
  two white roof boards with scrolled ends, a grey skirt with the line's nameplate, a full-length step.
- **Differs**: the roof boards are blank (the real ones carry advertising); no photograph shows the tail; the wheels stand on standard gauge.

## blackpool-balloon

Car **717** as restored to its green and cream (`generator/blackpoolBalloon.ts`), measured on a side and front quarter, a
near head-on front and the tail, scaled by the published 2.29 m width and 4.75 m height. Both ends are alike: a shallow
vee (0.11 m) leaning back 1.0 m from the belt to the upper window heads, corners 0.37 m wide and 0.7 m deep; split silver
screens under a cream canopy; a tall curved glass on each lower corner and a teardrop one above it; the cream band under
the upper windows dropping round the corner to the front, the band between the decks running out in a point; two blinds,
head lamps over red ones in green shells, the badge on the vee, a black bumper rail over a green skirt. Side: the centre
door in a stepped-down well with a long pole and two handrails, three windows and a blind panel to its right, four windows
to its left, eight upper windows, three curved roof windows at each end of the cove, the PROMENADE box. The
pantograph is the diamond every photograph of 717 shows, not the pole of the 1930s. Simplified: the door is
central, where the real one stands about 0.35 m to its left; the name is on one end only.

## hong-kong-tram

Car **120**, the old teak-windowed pattern, as in 2018-19 (`generator/hongKongTram.ts`), measured on two front quarters and two
side views, 9 x 2 x 4.5 m on a 2.6 m wheelbase as published. Front: narrow and upright, bowed 0.2 m between sharp corner posts;
three windows on each deck, the upper middle one a two-light teak sash, the lower right one half height; a board between
the decks with the amber blind, a green hood under it, one head lamp in the dash board, lamp clusters at its corners, the
black fender and the wire tray; the white route box with louvred flanks and "120" on the roof. Side: seven bays and two
narrow ones above, five below, each a ventilator over a teak sash that is up or dropped to its rail; a blank panel
behind the front doorway, waist-high green gates to both platforms, a long board on each deck, four wheels with a slatted
guard between them, a trolley pole. `classic` leaves the boards green, `advertising` paints them in the colours
of the 2018 advertisements, without lettering. Inferred: the tail's face follows the sister car 80's, 120's own being
seen only from the side. Simplified: the doors open on the right alone, with dark glass over the gates.

## kvag-gt4

`generator/gt4Stuttgart.ts`; the Maschinenfabrik Esslingen GT4 as Stuttgart ran it, SSB 632 in yellow, black and white.
- **Front**: a round end under 1.7 m wide on a body tapering from 2.2 m over the first 3 m; three tall panes (heads
  2.66 m), the middle one shorter under the black destination strip; two head lamps one over the other (1.25 and
  0.98 m) and a red lamp; the route number box standing on the roof's edge; one mirror on a long arm, right.
- **Side**: skirts over the bogies, a black line at 1.42-1.53 m; right: a double door with a broad black post
  right behind the front, three windows, a narrow double door ahead of the joint; left: two narrow windows, then four.
- **Tail**: the same end with a full-height middle pane, one lamp over a red one, its own number box; a wide last
  window on the left, a door on the right. The joint is a hand-wide dark slit, 9.3 m behind the front.
- **Differs**: no photograph shows the rear right corner: its door mirrors the front one. The photographed car's
  flags, wreath and stickers are left out; the emblem is lettered in plain strokes.

## pcc-streamliner

`generator/pccStreamliner.ts`; a postwar all-electric car of Pittsburgh's 1700 series, as 1711 in red and cream.
- **Front**: the split screen leaning back under a hood that carries the route sign; the red of the sides
  ending in a half ellipse on the cream dash; one head lamp on a chrome triangle; the two-rib anticlimber
  (0.385-0.62 m over the rail) and the slatted lifeguard.
- **Side**: a small standee window over each side window (0.7 m pitch) in the red band, doors at the front and
  the middle, a driver's quarter light on the blind side only, the long shroud on the roof.
- **Tail**: two windows, the cream band and the roof's edge sweeping down round it, quarter windows ending in
  an arc, high and low lamps, the trolley rope's catcher.
- **Differs**: the front door stands about 0.6 m further back than the real one, behind the face's join. The blind
  side's window count is read off Toronto 4500; the interurban cars' roof lamp is left out. Toronto and
  Philadelphia are colours on this body.

## lisbon-articulado

`generator/tramLisbonArticulado.ts`, `test/face-lisbon-articulado.test.ts`; Carris 502 on route 15E, in yellow, white and grey.

- **Front and tail** (one shape): a tall, nearly flat screen (0.83-2.62 m, leaning back 0.4 m) in a yellow frame, two framed lamp units (white inside, red outside) in the black panel at its foot; Carris's white and blue rings and "502" on the yellow under it; a jutting grey bumper in three parts; the pale roof rolled down over the yellow brow, two aerials in a V. The front adds "15 ALGES", two crossed-in wipers and one mirror on a yellow arm, on the doors' side only; the tail shows "15".
- **Side**: a cab window with a raked front edge and a foot falling toward the front; white cornice over the windows, starting behind the yellow cab; four yellow two-leaf doors with narrow lights on the right, five panes an end section on the blind left; a small side display in the cornice of the short middle section; the grey skirt covers the wheels.
- **Measured** on a true side view (0323) by a projective fit to the published 24.02 m, on 502 head-on (108 px/m), 509 and 501 for the doors.
- **Differs**: standard-gauge wheelsets under the real car's 900 mm gauge; the height (3.2 m) follows Valencia's sister class; the roof boxes are plain; the middle bogie turns, the real one hardly does; the certification marks are plain rings, and the maker's plate, the accent of Alges and all advertising are left out.

## porto-eurotram

`generator/tramPortoEurotram.ts`, `test/face-porto-eurotram.test.ts`; MP 006 in Metro do Porto's yellow, silver and black.

- **Front and tail** (two cabs, alike): one bowed windscreen (1.05-2.55 m, leaning back 1.1 m) in a black surround with rounded upper corners, under a silver hood with the display in a rounded black pane; a dark dash with "Metro do Porto" between clear lamp units, each a white and a red lamp; a jutting silver bumper with a coupler slot, two steel pads and red reflectors; the metro's blue mark and "MP 006" on the glass.
- **Side**: the yellow belt sweeps up beside the screen into the cornice, round a cab window with a curved front edge; a round yellow camera fairing at its top; the number on the grey pillar; half moons and a slotted lens cut in the bogie skirts; long modules of two flush one-leaf doors and two panes, short ones of one pane under a small green side sign; grey ribbed joints flush with the side.
- **Roof**: silver shoulders beside a flat dark deck, louvres at the hood's crown, the pantograph over the first long module.
- **Measured** on four photographs (MP 006, 019, 032, 050) whose cameras were solved together to 1.6 px, scaled to the published 35 x 2.65 m; the model laid through those cameras covers them.
- **Differs**: height (3.42 m), modules (3.18, 7.40, 1.94 m) and joints (0.43 m) are estimates from that fit; the roof deck's panels are simplified; both ends always show the same lamps and "E Aeroporto"; door stickers and the pillar's hatch are left out but for its seam.

## sf-cable-car

`generator/sfCableCar.ts`, `test/face-sf-cable-car.test.ts`; Powell car 24 (`powell`) and California Street car 58 (`california`).
- **Front**: three tall framed windows filling the end, Powell's under almost flat arches with two guard rods in the outer ones, California's square; Powell's white dash with lining, number, ringed lamp, yellow sign and poster, California's maroon one with its folded scrolls; a bowed black bumper, a cream fender plank with a tow hole.
- **Side**: outward-facing slatted benches between varnished posts, white poles on black brackets and iron scrolls; four tall saloon windows under flat arches, close together between narrow white posts; a maroon panel over the blue band with the railway's name.
- **Roof**: Powell's clerestory steps down at each end over a low arched hood with a purple light, the bell on the front one, POWELL & MASON STS. on boards at the sides; California's stands alone with rounded ends, its stops in gold on maroon letterboards.
- **Tail**: Powell's open platform behind a white dash with maroon banners (cars 14 and 23), a varnished rail, poles to the roof, a folding gate on the left side and steps; California repeats the front.
- **Differs**: car 24's own rear is not photographed; the advertisements are simplified shapes; the truck centres are estimates; "TWO STANDEES ONLY" on the risers is left out.

## siemens-combino

`generator/tramCombinoBasel.ts` (`baselCombinoSpec`), `test/face-ulf.test.ts`; Basel's BVB cars 324, 325 and 307 in their first livery.

- **Front**: one great raked screen, 1.8 m wide, between broad body-coloured pillars; the black display box over it (2.8 to 3.2 m); the panel below arched up into the glass; round head lamps in bezels 1.5 m apart, small red lamps lower and nearer the middle; the grooved black coupler cover on the bumper seam; the yellow BVB curl, the car number on the corners; great mirrors on arms from the roof's corners.
- **Side**: the tall quarter window leaning with the pillar, a door right behind it; long floating modules with two double doors between short ones on bogies behind skirts; a deep coved cant rail in the body's green; the white line under the windows; doors on the right only, unbroken windows on the left.
- **Tail**: the same face without mirrors, the line number alone in its display, one wiper from the other side, two reflectors low in the bumper, the dark container on the roof.
- **Measured** on 325 and 324 (front), 325 and 307 (rear), heights scaled to the 3.4 m on record.
- **Differs**: opaque dark glass; Basel's car has 7 modules (`length`: 7), is 42.9 m long and about 3.7 m high; the module lengths are estimates. Amsterdam and Freiburg change the colours only: they keep Basel's face, car numbers and display.

## siemens-ulf

`generator/tramUlfVienna.ts` (`viennaUlfCarSpec`), `test/face-ulf.test.ts`; Wiener Linien's type A, cars 25 (front) and 44 (rear).

- **Front**: narrower than the body (1.7 m of face on a 2.4 m car); one tall bowed screen in a light grey frame that runs up into the domed roof, the yellow-green display inside the glass; black lamp recesses at the outer edges, the Wiener Linien arrows between them, the red band with the white number, the dark bumper standing out below; one mirror on long arms, on the platform side.
- **Side**: an upright light grey portal at every joint, full height and 0.94 m long, a pair of wheels under each; short modules with a double door in the middle; the dark glass ribbon over the red band, the skirt 0.16 m over the rail; orange door handles; the end modules tapering in plan behind a leaning cab window; doors on the right only.
- **Tail**: the same shape without mirror and wiper; three red lamps in each recess, a reflector under each in the band.
- **Measured** on the maker's type drawing (135 px/m) and on cars 25, 44, 21, 45 and 78.
- **Differs**: opaque dark glass; the red band stops at the doors' rounded panes and does not dip under them; no roof cable ducts.

## skoda-15t

The **Prague** car (`generator/tramSkoda15t.ts`), 156 px/m on the front of 9203. Front: a tall, nearly upright bowed
windscreen (0.45 m of rake over 2.3 m) wrapped round the corners in a thin red frame, the display inside its head and
the red dashboard cover behind the glass; a black sill with spaced figures; the silver band (0.74-1.17 m) with slanted
lamp units; the red bumper with its black slot; hanging mirrors. Side: one black glass ribbon under a white line and a
dark coved roof, red bogie covers turning with the bogies, red-framed doors on the right only. Tail: the front's shape
in a black frame, red lamps, no display, no mirrors. Three sections (10.8, 9.0, 10.8 m), a bogie under each end and a
Jacobs bogie under each joint. **Riga** is the photographed blue, white and black; its number and route are painted out,
and its own rounder lamp units and curved white band are not drawn. Simplified: no emblems on the sides.

## strasbourg-eurotram

`generator/tramEurotram.ts`, `test/face-eurotram-cobra.test.ts`; the seven-section cars of 1994 (1003, 1004) in CTS silver, white and green.

- **Front and tail** (two cabs): one glass from the green lamp panel (foot 1.13 m) 2.1 m back into the roof, a thin light arch round it, the green desk seen through it; oval lamp units, a round lamp between them; the white rim (0.35-0.76 m) cut by a black slash at each corner.
- **Side**: the sail-shaped cab window behind the arch, a camera pod behind its head; long sections of four tall rounded bays, the outer two one-leaf doors 1.5 m wide, between short sections of one bay; a dark gutter under the roof, the wheels behind the skirt.
- **Roof**: vents behind the glass, flat grilles, the pantograph at the back of the first long section.
- **Measured** on 1004's side view (163 px/m of the model), 1005 and a head-on front, 1037, and a view from above.
- **Differs**: the size is the published 33.1 x 2.4 x 3.0 m, but section lengths are read off perspective photographs; the CTS emblem, the turquoise door strips and the bellows' light middle ring are left out; the tail's red lamps are inferred.

## tatra-k2

`generator/tatraK2.ts`; Brno's 1123 (K2YU): `classic` as preserved, `modern` its later red, white and grey.
- **Front**: one wide bowed screen (1.68-2.6 m) wrapping round the corners, two thin inclined posts; a gutter over
  it, the line number's box standing on the hood; round lamps at +-0.68 m; the bumper rail round the corners over
  a skirt open in the middle round the coupler.
- **Side**: four folding doors, each leaf with a tall lower and upper rounded pane; one door directly behind each
  end; between them three windows and one, mirrored about the joint. Six windows a section on the blind side.
- **Tail**: the front's shape and glass without head lamps, a lamp box on each corner, a low row of three lamps,
  round reflectors on the skirts.
- **Differs**: the ribs of 1123's side panels are left out; the rear section's blind side has six equal bays, where the
  photographs show five and a longer corner pane; the roof covers behind the pantograph are inferred.

## tatra-kt4

`generator/tatraKt4.ts`; Goerlitz car 6 as in 1992, ivory with the red belt.
- **Front**: a flat, upright dash and one raked screen (1.68-2.90 m, leaning back 0.25 m) in a black surround with a
  raked quarter pane each side, under the ivory lip of the roof; round lamps in the belt (0.76-1.36 m), an amber
  over white lamp on each corner, a grey bumper, the skirt slanting away under it; "3 TIERPARK" behind the glass.
- **Side**: four four-leaf doors with two lights a leaf under grey ventilation panels, pairs of wide windows with
  split upper lights, a narrow one either side of the bellows, louvres low on the left behind the cab.
- **Tail**: the front's shape with an unbroken window and two three-lamp clusters; the resistor box on the rear roof.
- **Differs**: car 6's own tail is on no photograph: its paint and number follow the front, its lamps Tallinn 170;
  the advertising panel between the doors is left out; the belt runs on under it.

## tatra-kt8

`KT8_END`, `tatraKt8` in `generator/trams.ts` on `generator/tatraAngularFace.ts` (`AngularEnd`), `test/face-t6-kt8.test.ts`; both ends alike.

- **Front and tail**: the flat windscreen (1.66 to 2.87 m) leaning 0.30 m back from a crease at 1.42 m, corner posts and raked cab side windows; the lit route box on the roof at the viewer's left; round lamps in the red with the number between; the bumper in two halves with reflectors, open at the coupler hook; an amber, clear and red column behind each corner.
- **Side**: three sections, five folding doors a side with two stacked lights a leaf (three or four leaves), eight windows with top lights, black ribbed bellows.
- **Roof**: two diamond pantographs (one raised), smooth covers on the outer sections, a ribbed one on the middle section.
- **Liveries**: `redWhite` Ostrava's cream and red 1512 of 1992, `modern` Prague's grey window band (9009), `red` after its drawing only.
- **Measured** on 9048, 9009, 9003, 9090 and 1512.
- **Differs**: opaque dark glass, no advertising or crests, the door lights' corners are square.

## tatra-t2

`generator/tatraT2.ts`, `test/face-tatra-t2.test.ts`. One body, seven photographed cars: the T2 of Prague (`prague`), Plzen's 133, Brno's 1435 and
Moscow's 378, and the T2R, the same car rebuilt from 1976: Liberec's 18 as overhauled in 2001-2006 (`liberec`), 21 of the late 1990s (`liberec90`), Brno's 4122 (`brnoT2r`).

- **Front**: a screen of two panes leaning 0.36 m back under a brow that stands out over it, a leaning quarter window round each corner; the
  bumper over a skirt open in the middle. The T2 has one head lamp in a chrome ring between two tapering wings, round mirrors on stalks, Prague's a cream vee and
  bright bumper mouldings; the T2R two round lamps 1.04 m apart, 18 the LED box and the great mirror on an ochre arm, 21 the green running down the dash to a point.
- **Side**: the body narrows toward both ends (`taper`); a four-leaf front door 1.54 m wide, two-leaf doors amidships and at the tail; eight even windows on the blind side.
- **Tail**: upright, a wide pane, a narrow one and a great corner window each side, a blank sign over them on the T2.
- **Corner and side lamps**, by car. Tail: a slim upright pill, 8 by 23 cm, amber over dark red over red, parted by two chrome bars in a chrome rim
  (681, and in front on the T2Rs 23 and 21); Liberec's 18 three separate squares; 4122 an amber oval on either cheek; the T2 none in front.
  On the pillar behind the front door: a tall amber oval in a chrome rim (133, the Liberec cars), a small round lamp white over red (Prague, 1435), a red dome (378).
- **Measured** through five cameras solved together on the photographs, scaled by the 6.4 m between the bogies; the tail on Ostrava's T2 681, the lamps on 681 and 23.
- **Differs**: standard-gauge wheelsets under Liberec's metre-gauge cars; the tails of all cars but 681 are inferred from it, 18's square tail lamps from its front; opaque dark glass; no advertising or crests.

## tatra-t3

`generator/tatraT3Face.ts` (`T3End`), `test/face-tatra-t3.test.ts`; body, variants, liveries: [trams.md](trams.md).

- **Front**: one bowed windscreen running round both corners, 1.69 to 2.66 m, leaning back into the roof dome; the blue route plate (0.52 x 0.28 m) on the dome, or the 1.36 m LED display of the T3M.04 and T3R.PV; round lamps 1.2 m apart in the belt, the number between them; the bumper strip (0.70 to 0.86 m) round to the doors; the apron open for the coupler; amber over clear indicators behind the corners.
- **Side**: the wide windows with sliding upper lights, four-leaf folding doors with two lights a leaf; Prague's belt steps up from the face (1.49 m) to the side (1.61 m) behind the windscreen, and its cream runs onto both ends of the grey roof.
- **Tail**: as round as the front, its large window as bowed; oval amber-red-amber lamps (first cars) or low red blocks and upright clusters (later cars), two reflectors in the apron.
- **Measured** on 7145 (151 px/m), 67 head-on (226 px/m), 8029 (170 px/m) and 20's rear (234 px/m); the plan on the type drawing.
- **Differs**: opaque dark glass; no advertising, crests or side ventilation grilles; one plain drawbar for the folding coupler. The Vario LF's ends follow the Liberec type drawing (Ostrava's, Olomouc's and Brno's cars have another front); the prototype's rest on its vlakosimdb drawing alone.

## tatra-t6

`T6_END`, `tatraT6` in `generator/trams.ts` on `generator/tatraAngularFace.ts` (`AngularEnd`), `test/face-t6-kt8.test.ts`; Prague's 8745.

- **Front**: one large flat windscreen (1.67 to 2.90 m) leaning 0.30 m back from a crease at 1.43 m, sharp corner posts and big raked cab side windows with a round upper corner; the LED display behind its head, one wiper; round lamps 1.14 m apart in the red, the gold number between them, a white line with the maker's mark; one straight bumper with the drum and the square coupler box before it.
- **Side**: two-leaf plug doors in dark grey with a tall rounded light a leaf, on the right side only; six wide windows with top lights on the left; a dark window band under a white cornice; the belt line steps up behind the cab.
- **Tail**: the same raked window without display or wiper, oblong lamps, two reflectors on the bumper.
- **Roof**: the dark flared vent over the cab, the single-arm pantograph, the long ribbed cover.
- **Measured** on 8601, 8652, 8745 (front), 8607 and 8737 (left side), 8626 (rear).
- **Differs**: opaque dark glass, no advertising or crests; the folding coupler is a box and a drum; the rear grab rail behind the glass is left out.

## zurich-cobra

`generator/tramCobra.ts`, `test/face-eurotram-cobra.test.ts`; VBZ's blue and white, as 3082 on route 3.

- **Front**: a slanted screen (1.4 to 2.8 m, 0.6 m of rake) 0.4 m behind the tip of a black hood with slanted lamps in its lower corners and the city's crest; the display in a white arch under the blue cap; the slatted grille in the blue jaw; one long white mirror on the door side.
- **Side**: the hood's black runs back under the cab window, the white band rises behind it and the cap runs down into the blue stripe (2.81-3.1 m); one-way: seven black doors on the right (1, 2, 1, 2, 1 a module), 4, 3, 3, 3, 4 rounded windows on the left.
- **Tail**: the front's shape with red lamp units, an unlit display, no wipers, crest or mirror.
- **Roof**: the pantograph on the first module, grey vents on all.
- **Measured** on 3082 (96 px/m), 3030's left side (135 px/m) and its tail; 3002's right side.
- **Differs**: the six single axles follow the class name (Be 5/6) and the doors' places, no photograph shows them; no VBZ logos, panel joints or yellow rail in the tail window.
