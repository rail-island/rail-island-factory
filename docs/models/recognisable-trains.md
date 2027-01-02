# Recognisable trains

**Covers** - what each redrawn rail vehicle shows that its neighbours do not: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/seriesCab.ts`, `generator/cabNose.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md) (the recognition pass), [bus-faces.md](bus-faces.md) (the face surface), [recognisable-trams.md](recognisable-trams.md), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the rear or roof,
the measurements they rest on and the known differences from the photographs. At most about 25 lines each; the
construction belongs in the model's own document.

## cd-380

`generator/cd380.ts`, measured in [cd-380.md](cd-380.md); photographs of 380 002-6, 005-9, 012-5, 018-2 and 381 001-7.

- **Front**: a bowed face leaning back 13 degrees in one line; a domed brow (0.39 m) with the top light in it, parted
  from the cab by a seam; one windscreen in a black surround, wider at its arched head (2.3 m) than at its foot (1.88 m),
  reaching round the corners, one tall wiper on the reader's right; framed lamp units (0.56 by 0.42 m) either side of a
  hatch that widens upward and carries the emblem and the number; curved rails at the corners.
- **Under the face**: a ledge with a tread, two box beams over buffers 0.58 by 0.34 m, a recess with red and yellow
  cocks between them, cheeks with three steps, a pale split plough (dark on the ZSSK 381).
- **Side**: 14 coarse louvres in a panel whose ends slant with the nose, the smooth emblem plate; the cab door with a
  high rounded window, a half-round handle well and two long rails in dark slots; the solebar falling to the cab skirt.
- **Roof**: glazed shoulders, 2 + 1 + a taller 5 + a hatch + 2, turned about on the other side; two horns behind each brow.
- **Running gear**: a pair of tall coil springs outside each bogie's middle.
- **Differs**: simplified roof gear, no small lettering, heights known to about 0.1 m.

## cd-640

`generator/regioPanterNose.ts` and `regioPanterCar.ts` (the 640, 650 and 660 alike), measured on nine photographs in
`assets/cd-640`, `cd-650`, `cd-660`; the document is [skoda-7ev.md](skoda-7ev.md).

- **Front**: two broad white wings bending smoothly into the sides and rolling over beside the roof at 3.92 m; between
  them a column of almost one width (1.16 m at its foot, 1.5 m at the hood): blue panel with the CD emblem and number,
  black-edged windscreen, navy hood with the upper lamp. Two round lamps, one above the other, flush in each wing.
- **Under the face**: ribbed black blocks either side of the coupler's recess, the grey coupler cover, a yellow plough.
- **Side**: a slanted cab window whose front edge is the wing's rear edge, the thin line falling from its lower corner;
  the emblem with "Ceske drahy" in Czech letters, the panther's head with "RegioPanter" / "InterPanter"; high windows
  over the bogies and low ones between; navy doors carried up to the gutter.
- **Roof**: the white slope sinking from the wings' crest to the eave; low navy units with a round fan behind the
  shoulder, reservoirs, the high-voltage deck; one big horn and a small one.
- **Differs**: no small print; the coupler cover ends 0.4 m short.

## cd-810

CD 810 (CSD M 152.0), `generator/dmu810.ts` and `cd810Cab.ts`; photographs in `assets/cd-810/PHOTOS.md`.

- **Front**: two big, nearly square windscreens (1.37 by 0.94 m) in rubber, 70 mm apart, under a deep arched roof
  peak; the peak carries twin lamps in a 0.5 m oval with a bright rim. A box at each corner of the lamp band, 0.14 m
  proud and running back round the corner, with two lamps in broad rims (outer red, inner white). A beam between
  wide flat-sided buffers, a screw coupling, two hoses with red cocks, the arm beside the coupling, and an apron with
  its lower corners cut away and (from CD's years) a yellow edge.
- **Side**: in profile the screens lean back and the peak stands out over them, a notch at both ends of the car.
  Six equal windows whose upper third is a light-rimmed hopper; one sliding leaf at each end with "2" on it, the long
  handrail beside it, a step on brackets below, its edge yellow (grey on 810 225); the narrow rounded cab window; the floor line cut up between the doors.
- **Below and on the roof**: two axles 8 m apart on long leaf springs; two leaning engine covers under windows 4 and
  5; toward the -X end a flat ventilator, then the round exhaust stack. Both ends are the same.
- **Measured**: side from `photo-810-cercany.jpg` (28.5 px/m; body 373 px): windows 2.04 to 11.06 m, pitch 1.52 m
  (drawn 1.536), door 0.93 to 1.83 m, covers 6.3 to 9.5 m, sill line 1.95 m, eave 3.04 m, roof 3.42 m. Face from
  `photo-810-545-front.jpg` (about 400 px/m at the near corner): lamps 0.29 m apart in rims of 0.25 m, box 0.34 m
  high, band 1.27 to 1.95 m, apron from 0.7 m down to 0.26 m, cut at about 36 degrees.
- **Liveries**, each its photographed car: M 152.0604 (`red`: red lamp boxes, black beam and apron, yellow
  lettering, CSD crest), 810 225-3 (yellow band, dark apron), 810 563-7 (white cab sides, yellow face, grey peak),
  810 545-4 (red doors), 810 290-7 (CD blue).
- **Differs or guessed**: the peak stands near upright over the screens, where the side photograph suggests it leans out; the mirrors are folded
  against the side (loading gauge); hopper lights are shut; the engine covers are drawn on both sides at the same
  place, one side only being documented; 810 225's apron edge is lost in shadow and drawn plain; the small inscriptions,
  the cab sun blinds and the red marker flags are left out.

## cd-y-coach

`cdYCoach.ts` (the four variants), `cdYCoachBody.ts` (the body). Photographs: [SOURCES.md](../../assets/cd-y-coach/SOURCES.md).

- **End:** two upright rubber rollers and a head roll (1.8 m over all, top 3.39 m); a double door with two
  tall rounded lights behind them; the bridge plate folded up; big round tail lamps low at the corners; the
  high Y arch with a soft rounded rim. Measured at 160 px/m on `photo-y-b-70-bc-me-stirnwand.jpg`: half width
  0.73 of the body at 0.44 of the rise, 0.48 at 0.70, 0.26 at 0.89; lamps 0.21 m. The WRRm's arch is
  4.0 m high, with full shoulders and a flat crown.
- **Side:** sunken windows in rounded alloy frames with a sash bar (a narrow toilet window at each end of ten
  1.3 m bays); folding doors with a tall rounded light; the foot cut 0.14 m higher over three hanging steps.
- **By variant:** Bcc red curtains and the blue band; Beer a red wedge across the door, dark blue and red carried
  over the roof ends; Bnb cream over red under a lower grey roof; WRRm five dining windows with net curtains,
  three kitchen windows, a blank panel and two more, knife-and-fork signs and no door at the closed end.
- **Roof and below:** torpedo ventilators, louvres, the WRRm's kitchen cowls; Goerlitz V bogies (a 4.0 m arched
  frame, paired coils, a hanging cradle; 379 px/m), battery and equipment boxes, air tanks.

**Differs or guessed:** the tail lamps stand at 1.03 m from the centre and 1.4 m up (the BMP; the photograph gives
0.93 and 1.3); small lettering is lines; on red ends the lamps show mainly by their dark rims. Bnb has no photograph
at all. The WRRm's red and white paint is photographed on a 24.5 m sister, its diagonal only on the BMP.

## cp-2500

`generator/cp2500Face.ts` (cab end), `generator/cp2500.ts` (the rest); photographs of 2504, 2514 and 2501 in
[SOURCES.md](../../assets/cp-2500/SOURCES.md), figures in [cp-2500.md](cp-2500.md).

- **Front**: two flat halves meeting in a shallow crease, 0.38 by 0.54 m elliptic corners filled by curved quarter
  windows; a bright sill rail running round to both cab doors; a full, rounded roof dome over a proud edge. Two windscreens
  1.0 by 0.63 m; a drum headlight (0.44 m) hung over the roof's edge with two horns above it. Lamps in teardrop
  housings: a big headlight (0.31 m) and a lower, smaller red lamp inside it. A ledge and hatch below them.
- **Stripes** (orange): 45 degrees, 0.355 m white every 0.69 m, one centred on the crease at the sill rail. They start
  on a vertical edge on the corner at the viewer's left and run on over the right corner to the cab door, at both ends.
- **Under the face**: an apron with rounded corners whose rear edge slants up over the bogie; buffers of 0.48 m on bolted
  plinths, the draw hook in a dark pocket, four hoses with red and yellow cocks and one thick ribbed hose.
- **Side**: two groups of pane - tall brown grille in four bays - pane tight under the eaves; the roof line falling 0.09 m over
  a dark door that ends 0.56 m above the side's foot, tall handrails beside it; CP's linked emblem (1.46 by 0.77 m) at the
  reader's right; small square covers, the works plate; the middle panel with cut corners between the bogies.
- **Roof and below**: tall ribbed red insulators, breaker, hood, a red drum behind each cab; bogie frames whose pedestals
  straddle the axle boxes, with pointed arches between.
- **Measured**: head-on 2501 (123 px/m); the side by a projective fit of eight point pairs on the near side-on 2514 (93 fitted
  units a metre, set by the 14.28 m body): door 4.68 to 5.36, panes 1.0 to 1.68 and 2.55 to 3.21, grille 1.76 to 2.47 and
  1.94 to 3.47 up, bogie centres +-3.66, wheelbase 3.2 m.
- **Differs or guessed**: bogie dimensions are estimates; 2501's sides are inferred from its face; the original's roof drums
  are not visible on its photograph; pipework, brake gear and roof wiring are simplified; no small lettering.

## ge-v8

`generator/geV8.ts`, nose `generator/geV8Nose.ts`; construction in [ge-v8.md](ge-v8.md); photographs in
`assets/ge-v8-paulista/`, units 371 and 382 (Companhia Paulista), 6387, 6371 and 6383 (FEPASA), 2111 (Central do Brasil), 2105 (RFFSA).

- **Front**: a long rounded nose under a low cab, its crown rising to two windscreen panes that wrap round the cab's
  corners; an upright fairing on the centre line with the door and twin lamps; slanted handrails; a striped beam and a
  pilot of flat bars.
- **Side**: a cab window behind the nose, a single louvre panel, a door with a roof ladder beside it, six louvre
  panels in the middle, mirrored toward the other cab.
- **Running gear**: a four-wheel guiding truck and three drivers in outside frames under each half.
- **Measured on**: an end exactly side-on at 153 px/m; the side by projective fits of two photographs.
- **Differs**: axle spacing estimated, simplified brake gear and roof, no buffers (as preserved).

## cp-2240

`generator/cp2240.ts`, face `generator/cp2240Face.ts`; construction in [cp-2240.md](cp-2240.md); photographs in
`assets/cp-2240/`, units 2278 (yellow) and 2257 (red and blue).

- **Front**: broad corner columns round an upright front; a wide windscreen of three panes sunk in a bevelled frame; a dark
  cap with the destination display rolling over the brow; a smile-shaped line over the lamp panel, three round lamps a
  side stepping down to the middle; a deep stainless bumper with the automatic coupler in its gap.
- **Side**: long window strips broken only by single-leaf doors in bright posts, ribbed stainless steel below, the corner
  column's tongue running back over the cab's shoulder.
- **Roof**: a wedge-fronted air conditioner on every car, a small one over the cab, the pantograph on the middle car.
- **Measured on**: a head-on view at 364 px/m; both sides by one projective fit of two photographs.
- **Differs**: bogies from the CP 2300, simplified underfloor, both sides alike.

## cp-3400

`generator/cp3400.ts`, construction in [cp-3400.md](cp-3400.md); photographs in `assets/cp-3400/`, unit 3412.

- **Front**: a black mask narrow at its foot and widening to the brow between the head lamps, its upper corners round;
  the display in it over a wide screen, one wiper lying to the reader's left, emblem and number under the glass and a
  tail lamp in each lower corner. Glazed teardrop lamp corners with a round lamp and a small amber one.
- **Under the face**: a yellow chin 0.1 m proud of the mask that arches over the coupler, grey louvres either side, a
  dark bumper tucked in under itself with a leaning rear edge, and a real opening 1.16 by 0.78 m with the automatic coupler in it.
- **Side**: the cab's black window field, raked and round ahead, its lower rear corner cut, a mirror housing standing
  off it; doors in full-height yellow modules with a red disc split in two halves half a metre apart; four panes between
  the doors, two of them narrow, a destination display over one.
- **Roof**: a trough between chunky raised grey edges, a visor rising out of the yellow brow, one long sloped air
  conditioning box a car (the two end cars' stand at different places), the pantograph on the second car.
- **Inner end**: a plain grey wall, bellows round nearly the whole section, a portal (guessed; no photograph of it).
- **Measured on**: a square side at 78.5 px/m, a head-on view at 214.5 px/m; the published length, bogie base, width, height.
- **Differs**: the two creases running back from the chin and the lamps are painted shade; the pictograms are plain
  figures; the large emblem of the 2010s on the grey is left out, because 3412 did not carry it in 2022.

## db-628

`generator/db628.ts`, face `generator/db628Face.ts`; construction in [foreign-units.md](foreign-units.md) "DB 628".

- **Front**: a smooth face raked back 0.3 m a metre from a crease at 1.68 m, its edges rounded into the sides
  and a long dome into the roof; one windscreen 2.34 m wide (2.23 to 3.37 m) with rounded corners in a dark
  (mint) or light grey (red) frame, the destination display behind its top strip, a thin bar in its middle; a
  round third lamp touching its lower edge, a round lamp 0.90 m each side of the middle at 1.48 m, two black horn grilles
  on the viewer's right; the lip ends at 1.25 m over an open hollow with 0.60 x 0.38 m rectangular buffers on
  tapering boxes, a white folding plate, the hanging cable on the left corner.
- **Paint**: red wears a grey mask from 1.80 m up into the roof between red corners, over a red and a white
  strip; mint a white field round the screen, and a pastel stripe that is a line on the front and widens to the door.
- **Sides**: a raked cab window, a black post and a gutter over the plug door behind it; one window, a gap, then eight
  at 1.70 m, every other one with a bright-framed tilting top light. The inner door is on the left side only;
  the right has a narrow frosted window there. The skirts drop to 0.57 m at the doors.
- **Roof and inner end**: a smooth dome over the cab, lengthwise corrugation behind it, flat round
  ventilators in a row, a black exhaust hood on the right of a motor car; folded bellows.
- **The cars**: 628 second class; its partner has the "1" and the yellow line. Mint: 928 289, a driving trailer
  without exhaust or engine. Red: 629 305, a second motor car.
- **Measured on**: 628 305 and 628 306 (front), 928 318 (side), 628 254, 628 289 and 928 288 (paint, windows), 628 928 (roof).
- **Differs**: a red segment shares each front lamp's glass (the game's tail light); tail lamps on the inner end; no handles, bicycle
  signs or warning stickers; ventilators behind the first three and underfloor boxes guessed.

## dr-vt1816

Module `generator/drVt1816Nose.ts` (the nose, the cab) on `drVt1816.ts`; construction in [dr-vt1816.md](dr-vt1816.md).

- **Front**: a full, round bonnet whose cream dome rises from a crease just over the red belt (2.25 m on the
  centre line, the crease at 2.33 m); a grey bulb under the black band down to 0.31 m, round in front and behind;
  a big headlight (0.51 by 0.42 m) under a small red lamp (0.31 by 0.24 m) each side in chrome housings turned
  about 40 degrees with the nose; the number and the winged emblem (0.92 m) between them; the coupler in a black
  opening under its cover; the raised trapezoid cab (2.30 m at its foot, 1.54 m at the roof) with two panes meeting
  at a post under one round lamp.
- **Side**: two creases falling to the nose with the flat sloped shoulder between them; two and three louvre panels
  lying on it over four portholes; two raked cab windows and the red fairing narrowing to 10.3 m behind the
  tip; tall narrow door windows; white, blue, white and black lines; white skirt plates over the bogies and the
  rounded belly between them, cut by the dark step wells.
- **Rear and joints**: the mansard section (upright to 3.25 m, shoulder to 3.72 m at 1.19 m, crown 4.05 m), the
  skin framing a dark recessed end wall, so the cars of a train meet at one narrow dark seam.
- **Roof**: light crown between cream shoulders, round cowl ventilators; the cab's light roof over its red sides.
- **Measured** on `photo-vt1816-03-side.jpg` (129.5 px/m, portholes 1.10 m apart), `photo-vt1816-03-front.jpg`
  (about 475 px/m at the lamps, enlarged three times), `photo-middle-car-end.jpg` (140 px/m) and the drawing (33.9 px/m).
- **Differs**: no handrail recesses, tow eyes and class numerals on the middle cars, wire mesh over the louvres
  (slats instead); the coupler's cover is a plain block; the hoses are simplified; the VMe's louvre is placed by guess.

## rah-tank-wagon

The CSD liquefied gas wagon Zagkks 33 56 7716 042-6 (Vagonka Studenka 1981), silver with an orange band;
`generator/rahTankWagon.ts`, construction and sources in [wagons.md](wagons.md) "The Rah".

- **Ends**: the full round dished end with the band running across it and a black belly; the sunshade's dark arch
  overhanging it; big red crash buffers on black stocks; the skirts curling up round the dish; at +x only, a black
  railing and hand brake, at -x the open frame's bare members.
- **Side**: the band above the vessel's middle with "CHLOR-CL2-KVAPALNY" beside the cranked ladder, its foot
  striped yellow and black; the sunshade's edge above the band; black number and maker's boards on
  slanted saddle plates, the orange 265/1017 plate; daylight over a deckless frame; yellow rope hooks.
- **Top**: the drum-shaped valve dome with its dark joint, gratings and rails on both sides, the hoop across at the ladder.
- **Running gear**: plate frames 2.00 m between axles, leaf springs on splayed double links.
- **Measured** (side photograph, camera fit, 95 px/m at the left bogie, 70 at the right): band 2.28-2.60 m, shade
  edge 2.72 m, dome x = -0.12 m and 1.04 m across to 4.04 m, ladder -1.24..-0.82 m, boards -4.62..-2.42 and
  1.98..4.18 m, solebar 0.94-1.25 m, rope hooks at +-4.92 m. Painted: 12.79 m, 7.20 m, 2.00 m, 39,000 l.
- **Differs**: rust and small print left out, the sunshade's sheets are perfectly even, the frames'
  curved edges are straight, only the last digits of the number stand on the solebar and bogies.

## tgv

`generator/tgvFace.ts` (nose, sides, hood), `generator/tgv.ts`; photographs in `assets/tgv/`. Metres behind the
nose tip (d) and over the rail (y).

- **Front.** The low wedge: the tip at y 1.3, the bonnet rising at 30 degrees to the cowl's lip (d 2.24, y 2.74),
  its edges creased from the coupler cover's corners (1.04 m off the centre) to the cab windows' sill (1.29 m).
  The hinged **coupler cover** (y 0.88 to 1.59) with its middle seam. Two **lamp panels** (0.27 to 1.16 m off the
  centre, y 1.67 to 1.95), red lamp inside and white outside, either side of a ribbed intake, under an arched seam.
  The raked two-pane **windscreen** (d 2.5 to 3.2) in a grey frame, a slanted pane round each corner, the
  bonnet's rim as a visor along its foot. The chin curving in under the cover (y 0.88 to 0.72) and running out into the
  flared **lip** that wraps it back along the skirt; the skirt down to y 0.3, its end slanting up ahead of the bogie.
- **PSE and Atlantique.** PSE: a dark grille with SNCF across the cover, light lamp frames, the white band from the
  cover's edge, an orange strip over the grey cab windows, a hood stepping up behind the cab (y 3.6 to 4.1, d 5 to 6).
  Atlantique: a plain cover, the grey cab roof running into the hood in one line and slanting down to the sill.
- **Side.** The cab door between two grab-rail slots (d 5.5 to 6.2); the band's slanted front behind it with its
  white line; the ribbed machine-room panel (PSE d 8.2 to 17.2, Atlantique 7.1 to 19.6); the big TGV at the rear.
- **Trailers.** The end coach: a fairing 3.89 m high by the power car, two doors, a narrow window and five wide ones
  (1.47 m at 2.13 m); an intermediate coach: a door at its front end and six wide windows; dark skirt louvres.
- **Roof and rear.** Ten grille bays in the hood's sides (d 6.6 to 13.1), the lamp behind its pane on the hood's front,
  the pantograph's well between low walls (PSE from d 13.2, Atlantique d 17 to 20.3), a flat dark rear wall with a door.
- **Not as the real one.** One pantograph instead of two; no clear covers standing off the lamps; the letters are
  drawn in one stroke width; no bar car, and every trailer has the same windows. The skirt is drawn 5 cm lower than set 47's photograph measures,
  to meet the body's skirts.

## tgv-duplex

`generator/tgvDuplexFace.ts` (the nose), `generator/tgvDuplex.ts`; [tgv-duplex.md](tgv-duplex.md), `assets/tgv-duplex/`.

- **Front**: a tall blunt beak, the coupler hatch 1.0 m high (0.58 .. 1.57 m), upright in its middle, round in plan, with its
  D-shaped seam (2.0 m wide) and centre split, over a short set-back plough; the bonnet's seam an arc from under the sill to the foot; slanting lamp glasses 1.66 .. 1.89 m high, 0.37 .. 0.95 m from the centre, round at the outer end, joined by the
  slatted grille; one flat windscreen (1.3 m wide, 2.54 .. 3.2 m) in a dark trapezoid over a louvred sill; a roof lamp above it.
- **Side**: one rise of about 38 degrees from the beak to the 4.10 m roof, 6 m long, the windscreen hardly breaking it; a small
  cab window with its point forward (3.3 .. 4.0 m back); the blue swoosh under a white line (0.84 .. 1.01 m at the tip), or the dark canopy, its foot a third of the way down the hatch;
  the 15 m machine-room panel (1.8 .. 2.66 m) and eight shoulder louvres (6.55 .. 14.65 m).
- **Trailers**: two rows of windows 1.46 m wide at a 1.92 m pitch, seven over five on the end trailer, five over five on the
  others; the door in a leaning red or green field; the bar car without doors; dark skirt and roof.
- **Rear and roof**: the end trailer's roof falls 0.22 m to the power car's over its first 2.1 m; two pantographs 3.8 m apart at
  the rear of the power car, the slots beside them; the black sealing ring round the end door (the rear wall is guessed).
- **Measured** on the 3840 px original of the Cize-Bolozon photograph (13.96 px/m, scaled by the 200.19 m train) and, for
  front heights and widths, on the telephoto view of Ouigo 767; the beak's height and bluntness on the eye-level views of 240 and 225.
- **Differences**: the beak is faceted; the SNCF tile has no gradient; `original`'s lettering and number are guessed; the
  lamps show headlamp and tail lamp side by side behind a grey glass, not a clear one.

## vectron

`generator/vectronFace.ts`, `generator/vectronBody.ts`; [vectron.md](vectron.md). Five photographs were fitted with
their cameras (`assets/vectron/SOURCES.md`) and the model compared with them from the same standpoint.

- **Front**: a waisted face, its foremost line a crease at 2.36 m; the lower face leans in 0.085 m to its foot at
  1.4 m, the windscreen back 0.39 m between 2.6 and 3.575 m.
- **Front**: one black windscreen surround 2.3 m wide, two panes, a 0.11 m pillar, a wiper folded up each side of it;
  under it a three-part rail and two camera boxes on the ledge.
- **Front**: the grille - three raised louvres between four black bars either side of a centre panel 0.4 m wide at
  the foot and 0.58 m at the top - with the seamed hatch above it, which carries the emblem and the number.
- **Front**: lamp units in a black frame at the corners (lat 1.085 - 1.44 m, 1.49 - 2.14 m high), a round lamp over a
  round lamp; the top headlight in a glazed panel (0.57 x 0.26 m) in the dome.
- **Front**: tread plates over square blocks, rectangular buffer heads (0.62 x 0.36 m at 1.05 m), a step box with two
  recesses at each corner and a separate vee plough (0.15 - 0.44 m) with a notch either side of its point.
- **Side**: smooth walls with one narrow cab door a cab (x 6.28 - 6.92 m, window 2.53 - 3.21 m, rails either side)
  and nothing but paint between; the seam of the cab module at x 7.86 m.
- **Side**: the paint's sweeps run on round the corner to the lamp units (Eurocity, RegioJet).
- **Roof**: cab roofs raised over the bolted fairings (foot 3.28 m), their rear edges leaning; double louvres at both
  ends of one side, a single one at each end of the other.
- **Roof**: four pantographs on red carriers, the outer pair's knees over the cabs, the inner pair's to the middle.
- **Rear**: the same face; the two ends of a Vectron differ only in the cab number (1, 2) beside the door.

Known differences: the lamps are plain discs, not reflectors behind a glass; the skylines and the promotion artwork are
not drawn; the raised collector is the rear outer one, where the photographs raise various ones.

## lner-a4

`generator/lnerA4.ts`; photographs of 4468, 60022 (the same engine later), 60009, 60007, 4489 and 4464.

- **Front**: a wedge in one convex curve from the buffers (y 1.27 m at 0.6 m) to the crest (3.8 m at 4.6 m), its flat
  panel 1.3 m wide up to the top joint; the cod's-mouth joint across it at 1.74 m with its hinges; rounded cheeks beside
  it that the buffers come out of, a white lamp on each. 4468 has its number on the lower door, 60022 a number plate.
- **Chimney**: a fairing with an upright front, drawn out to the rear until it meets the crest, the chime whistle before it.
- **Side**: flat upright flanks 2 m apart flaring out to the footplate's edge, which arches from the cheeks over the
  first driver (1.92 m) down to the cab (1.17 m); the black front ends in a swept, lined edge behind the wedge.
- **Valance**: whole in `garterBlue`, 0.74 m above the rail as far as the cylinders and then sweeping up to 1.12 m;
  in `brGreen` cut to an arched opening before the cylinder, one panel over it and a rim, the wheels and rods in sight.
- **Cab**: the casing spreads into the cab's sides, a slanting window in the wedge between; two side lights in wood.
- **Tender**: 4468's is plain at the rear with a ladder; 60022's has the corridor's grey faceplate, a round window beside
  it, the lined panel and the crest. Four axles in one rigid frame.
- **Differs**: the plain tender's rear is partly guessed (no photograph); rivets and access doors are left out; the crest
  is simplified; heights known to about 0.05 m.

## nyc-hudson

`generator/nycHudson.ts`; photographs of the ten Dreyfuss engines of 1938, 5453 among them.

- **Nose**: a half ball 2.08 m across on the boiler's axis (3.05 m), the headlight on a drum before it; a fin 0.4 - 0.6 m
  deep over it from the headlight to the top, a short one below; behind the ball the fin widens into a wedge with a dark
  grille of seven slots each side and runs on as the low casing along the round boiler.
- **Shroud**: 2 m wide, leaning back, the oval herald and three slots a side; at 0.92 - 1.17 m two ears flare to the full
  width over the lead wheels, and open ladders climb from them to the running board (2.6 m).
- **Side**: two polished covers stacked before each cylinder block, the valve gear's arched frame and hangers in the open;
  a skirt from behind the second driver, arched down behind the third; the collar and the slanted front window ahead of the cab.
- **Differs**: cab and collar shorter than the photographs (the length is fixed), simplified pipes and pumps, an assumed tender rear.

## lner-a2-raven

`generator/lnerA2Raven.ts`, held by `test/face-lner-a2-raven.test.ts`; the photographs are in `assets/lner-a2-raven/SOURCES.md`. A camera fitted to
each of two three-quarter photographs from the published wheelbases gave the lengths; the model was then drawn through both cameras over the photographs.

- **Front**: a flat round door on two short straps, the handrail that rises over it, the frame plates curved down to the beam with
  the sloping cover of the middle cylinder between them.
- **Top**: a very long boiler of one diameter, a short chimney with a wide rim (4.04 m, 13 ft 3 in: over the W6a gauge, so the design keeps the default
  loading gauge), a low dome, four safety valves in a row before the cab.
- **Side**: round cylinders between the bogie wheels that drive the **first** coupled axle, no outside valve gear, a big plate carrying the slide
  bars, flat splashers, a cab with two round-headed windows whose side sheet runs on under the firebox.
- **Tender**: the North Eastern six-wheeler with a plated coal guard, its front slanting.

`lner` is 2402 City of York as new in 1924 (number on the tender, brass plate on the cab, trailing axle in outside boxes); `lner1930` is 2400 City
of Newcastle with the number on the cab and the inside trailing bearings of the first two engines. `ner` is 2400 in the North Eastern's Saxony green as it ran in 1923, still without a name: NORTH, the arms and
EASTERN on the tender, the number on an oval brass plate on the cab. `worksGrey` is the same engine in the flat grey it was delivered in, its
smokebox black. Both take the lettering, the plate and the grey from the works photograph of the railway's class Z No. 717. The class was scrapped by
1937, so it never wore the LNER's wartime black or a British Railways livery, and has neither.

Known differences: no colour is sampled (the photographs are black and white; the green is the A3's, the lining follows a scale model; the
North Eastern green is set by descriptions, paler and yellower than the A3's; whether 2400 was lettered while grey is not known); the middle
cylinder and the inside valve gear are not drawn; 2400's later state has no photograph of its own.

## lner-a3

`generator/lnerA3.ts`, held by `test/face-lner-a3.test.ts`. 60103 side-on gives 84 px/m by its axles (1.29, 3.195, 4.871,
7.081, 9.291, 12.187 m from the front buffers); 4472's works photograph gives the state of the 1920s. One livery, one state; first the two
of `appleGreen` and `brGreen`:

- **Front**: a round door 1.6 m wide in its rim on a smokebox of 1.86 m, two straps from the hinge on the engine's left;
  4472's straps and centre plate are bright, 60103 has its number plate over the upper one and the 34A shed plate.
- **Front**: a flat red beam between low side strips of the running board, two curved frame plates and a well behind it;
  "No 4472" on 4472's white-edged beam, plain on 60103; two white lamps.
- **Front**: steam pipes leaning from the smokebox out to the cylinders; German-type deflectors on 60103 only.
- **Top**: the chimney at 2.6 m, single (4472) or long and double (60103); a round dome at 6.45 m (4472) or the long
  low one from 7.1 to 8.9 m (60103); all below 3.99 m, on a boiler that grows from 1.83 to 2.0 m across.
- **Side**: the running board rises from 1.36 m at the beam to 1.72 over the cylinders and 1.9 over the drivers, then
  drops to 1.28 m before the cab; three low splashers, the curved FLYING SCOTSMAN plate on the middle one.
- **Side**: the firebox sheet's leaning front edge; a cab 1.66 m long and 2.6 m tall, two windows a side at 2.6 - 3.2 m,
  its rear edge cut in an S, the number on a lined panel below.
- **Tender**: four axles, plain high sides turned in at the top (black on 4472), L N E R in gold shaded red or the lion
  crest, arched plates over the coal.
- **Rear**: the corridor connection 1.2 m wide to 3.45 m between green plates, a round window on the right.

The later liveries are the same engine at another date, each from its own photograph (`assets/lner-a3/SOURCES.md`):

- **`usTour`** (4472, 1969): the long low dome with a single chimney and no deflectors; a red pilot of leaning bars under
  the beam, a knuckle coupler, a bell on the platform at the engine's right, red name plates, a green panel on each
  cylinder and the railway's arms on the cab where the number was.
- **`preserved`** (4472, 2004): apple green with the double chimney and the deflectors, which carry the works plate.
- **`wartimeBlack`** (502, 2012): unlined black, yellow figures shaded red, a red beam edged white. `NE` on the tender is
  the wartime practice, not read from a photograph.
- **`headboard`**: a waisted plate on the lamp iron, 0.86 m wide; red on the black engine (2012), black on the others (1989).
- **`tender`**: `corridor`; `coalRails`, the Great Northern type of 1922 with sides upright to 2.86 m, a flared coping and three
  open rails, no corridor; `water`, the second tender of 1966 with a plated roof, lettered with the number (the arms or crest
  stays on `brGreen`, which never had one).

Known differences: the third cylinder and its valve gear are not drawn; the crest is a few flat shapes; the bogie has no
frame of its own; the tender's front plate and the backhead are simplified.

## gnr-a1

`generator/gnrA1.ts` gives the A3's builder (`gresleySpec`, `lnerA3.ts`) three looks of the class it grew out of, and
`generator/thompsonA1.ts` draws the first engine as rebuilt in 1945; all held by
`test/face-gnr-a1.test.ts`; the photographs are in `assets/gnr-a1/SOURCES.md`.

- **Front**: the A3's round door, bright straps, curved frame plates and well; the number on the red beam.
- **Top**: a single chimney and a round dome. On `gnr` both, and the safety valves, stand 75 mm taller (4.06 m, 13 ft 4 in):
  over the W6a gauge, so the design keeps the default loading gauge. `lner1470` stands as tall, `lner` is cut down to the A3's height.
- **Side**: the curved GREAT NORTHERN or VICTOR WILD plate; `gnr` has brown valances and frames, a green panel on each
  cylinder and the number on the cab; `lner1470` and `lner` black valances and a brass plate on the cab.
- **Tender**: the Great Northern type with coal rails; G N R widely spaced, or L N E R over a larger 1470N or 4474.

`thompson` is 4470 of 1945, measured on its side-on works photograph and seen with deflectors on a later one:

- **Front**: the A3's door and beam between flat deflectors 2 m long, down to the running board, each with a straight red
  GREAT NORTHERN plate.
- **Top**: a double chimney, header covers on a smokebox 2.93 m long, the low teardrop dome.
- **Side**: the cylinders stand behind the bogie (wheelbase 11.71 m, the A1's 10.90); the board steps from 1.87 to 2.17 m
  over the drivers, which have no splashers, and falls in an S to the cab.
- **Paint**: blue lined red and black; 4470 over an oval plate on the cab, N E on a flush tender without a corridor (the
  A3's tender body, kind `highSided`).

Known differences: those of the A3; no colour is sampled (the photographs are black and white; the blue follows the written
"Prussian blue with double red lining"); the numbers on 1470N's and 4470's red beam and 4470's red name plate are not
confirmed by a photograph; the cab is the A3's.

## gwr-castle

4079 Pendennis Castle as preserved (`generator/gwrCastle.ts`), after five photographs in `assets/gwr-castle/`.

- **Front.** The tall chimney with its copper cap (3.995 m) over a black smokebox; the dished door 1.47 m across in
  its ring, two bright strap hinges on the viewer's right and the two handles; the handrail arched over the door. The
  platform drops in a curve from 1.69 to 1.21 m round the inside cylinders' casing and its two round covers. Red beam
  with "4079" in shaded yellow on the viewer's right of the hook, bright buffers, red lamps, vacuum hose, guard irons.
- **Side.** No dome: the brass safety valve bonnet at 6.42 m with the top feed behind it. The barrel tapers from 0.81
  to 0.95 m radius into the square-shouldered Belpaire firebox. Steam pipes curve from the smokebox to outside
  cylinders in a flat-sided, lined black box over the bogie's rear wheels; outside there are only the rods, crosshead
  and slide bars (the valve gear is inside). Three green splashers beaded in brass, the curved PENDENNIS CASTLE plate
  over the middle one. The cab has one window, a cut-away rear edge and the brass-rimmed number plate.
- **Tender.** Three axles in outside frames with springs and axle boxes, a flared top stepped down at the rear, GREAT
  WESTERN in shaded yellow either side of the two shields, the lined rear panel with its steps and lamps.
- **Roof.** Arched cab roof with a ventilator, two brass whistles, the lined boiler bands; coal and filler on the tender.
- **Rear.** The open cab with the backhead's gauges, regulator, pipes and firehole; the tender's red beam.

Measured: 19.86 m over the buffers (engine 12.42 m), wheels at 1.48, 3.61, 5.29, 7.42 and 9.79 m from the front, the
cab 10.47 - 12.09 m. Brunswick green `#38512a`, black, orange lining.
Known differences: rivets, sanding gear, injectors and brake rigging are left out; the letters are straight strokes with
slab serifs, the shields plain; tyres are lighter than in the photographs; the firebox radii and the backhead's
layout are estimated, no drawing was used.

## br-class-378

Code `generator/brClass378.ts`; paint of 378 204 as refreshed. Measured on 378 146 head-on (310 px/m), 378 229 from
the side (14.2 px/m) and by perspective fits of 378 204 and car 38117.

- **Front**: a black glass field from the sill at 1.89 m to the orange cantrail line at 3.2 m; one tall screen on either
  side of the 0.84 m wide emergency door (dark seams up into the dome), the face swept back from the door's edges.
- **Front**: angular dark lamp clusters at the corners (0.57 - 1.16 m from the centre, 1.27 - 1.67 m high) with a white
  and a red lamp, one marker light over the viewer's left one, the headlight in its housing in the dome (3.4 - 3.65 m).
- **Front**: yellow only below the sill, orange line and white hairline under it, then blue; the valance reaches down to
  0.28 m round a 1 m wide pocket with the Dellner head, its electric head and yellow label.
- **Side**: the front's orange line sweeps up the cab side to the cantrail; cab seam 1.72 m behind the tip, the running
  number on the blue.
- **Side**: two pairs of orange pocket doors 1.5 m wide, 9.0 m apart; between them narrow, hopper, fixed, hopper, narrow
  windows (1.95 - 2.77 m), two narrow ones and a hopper at the inner ends, the roundel under the middle one.
- **Side**: blue to 1.40 m, orange to 1.465 m, white to the sill, black to the cantrail; light grey cases under the floor.
- **Roof**: the black cab dome, light grey behind it, two low air conditioning units a car with louvres along both edges.
- **Rear**: grey end wall and bellows almost as wide as the car (one open saloon); a train's rear is a second cab.

Known differences: the third-rail shoes and the cab side's door handles are not drawn; the bogies are the series kit's;
the orange board over the end car's windows and the inner end's window widths are read from one oblique photograph.

## cd-742

CD 740 / 742 / 743, `cd742.ts` (versions, paint), `cd742Body.ts`, `cd742Under.ts`; photographs in
[PHOTOS.md](../../assets/cd-742/PHOTOS.md) (740 534, 550, 658; 742 516; 743 002, 004, 007, 010).

- **Ends**: a hood as high as the cab and without a window, its corners cut off in wide chamfers (face 1.32 m of
  1.96 m) and its roof edge sloped; one big lamp at the top; lamp pairs in boxes at the corners. The short end has
  double doors, the long one a narrow louvre down its middle. A folded plate over the coupling, wide buffer plates
  with the inner corner cut, a deep end box and a flared plough.
- **Cab**: 1.8 m long, standing 0.5 m out of the hood on each side under one sheet sloping down from the hood's roof
  and overhanging it; three wide panes side by side; the door in the front wall beside the hood, a window behind.
- **Hood side**: pairs of doors with louvres high up, two big shutters at the radiator, seams at full height.
- **Below**: steps cut in behind the end box, their rails running down to the treads; trough-shaped bogie plates
  with a pale line along the lower edge.
- **740** (740 550): plain cab side, eight equal louvres, the lamp in a square plate, a flat fan, the sill cut away over an air reservoir.
  **742** (742 516): ribbed cab and sill, a fan cover and a tall stack. **743** (743 002): twin lamps behind one glass, boxes on
  the bogies, a slab-sided tank, no tall stack.
- **Measured** on `photo-743-007-side.jpg` (81 px/m at the hood, 86 at the cab): hood 11.96 m, eave 4.04 m, roof 4.26 m,
  cab 2.80 to 4.60 m, panes 2.89 to 3.70 m, shutters -2.71 to -4.55 m.
- **Differs or guessed**: no photograph of 742 507, of 740 627 or of any 742 in Viamont paint; the 743's right side
  repeats its left; the 742.7 rebuild (another body) is not included. More: [SOURCES.md](../../assets/cd-742/SOURCES.md).

## db-dosto

DB Regio "Dosto 94": the driving trailer DABpbzfa 762, the coaches DBpza 751 and DABpza 756
(`dbDoubleDeck.ts`, `dbDostoFace.ts`, `dbDostoParts.ts`; [german-coaches.md](german-coaches.md)).

- Front: one smooth nose with round corners, creased 1.69 m up, leaning back 0.98 m to the screen's
  head and 2.3 m to the crown; a two-pane windscreen (2.36 - 3.43 m, 2.2 m wide) in one black field with
  a white display ("S3 Schkeuditz", 3.50 - 3.85 m) over its whole width, reaching the grey roof; red
  pillars beside it; a grey apron with crossed wipers and a spot lamp in a black plate; the DB logo.
- Front, low: square lamp units (0.57 x 0.26 m, two round lamps each), boxed buffers 0.64 x 0.40 m on
  tapering grey shrouds, a dark recess with hook and hoses, a deep plough 0.24 - 0.61 m.
- Side: ten upper windows bent round the wall (3.24 - 4.07 m), six lower ones (1.10 - 2.03 m), single
  windows in the raised ends, black rubbers with a light rim and a hopper bar; light grey plug doors
  with two round-ended lights; the floor dropping from 0.96 to 0.52 m with the white band stepping
  down; a light line 3.04 - 3.20 m, yellow along the 1st class; the cab's side window a trapezium.
- End: round corners and rim, black rollers round a light grey door with one long light, big round
  tail lamps, square buffer heads. Roof: grey and low arched, red hatches in the shoulder, louvres on
  the 1st class coach. Bogies: Goerlitz VIII, frame dropped between the axles, yaw damper, track brake.
- Measured by projective fits of the 762's and 751's sides, 342 px/m on the bogie; 2.78 x 4.61 m.
- Differs or guessed: the driving trailer is 27.2 m long (published 26.8); the intake grille under its
  window is a 761's; the 1st class coach follows its sisters, its number illustrative; the outer lamps
  stay white (behind a train they show red); no small inscriptions; the 761's eight-window side is
  not drawn.

## emd-f7

Metres behind the nose tip (0.32 behind the coupler's face) and above the rail; `emdF7Nose.ts`, `emdF7.ts`.

- **Front**: a short, tall, nearly upright bulldog nose: plumb to y 2.3, 0.15 back at y 2.7, 0.44 at y 3.28, then an
  almost level crown to the windscreen's foot (1.55 back, y 3.56). Body 3.0 wide, crown y 4.28, no hump over the cab.
- **Front**: a two-pane V windscreen under the cab roof's brow, y 3.5 - 4.04, z 0.08 - 1.23 a pane, raked and swept back.
- **Front**: two large lamps in ringed cases in the nose: the upper (0.5 across, y 3.2) in a housing running back into
  the crown, the lower (0.43, y 2.34, twin bulbs) in the nose door's outline (z 0.36, y 1.58 - 2.7).
- **Front**: number boards in rounded housings on the shoulders, y 2.62, 0.84 x 0.36, turned about 50 degrees out,
  white figures on black; class lights above them at y 2.95.
- **Front**: a ribbed anticlimber (y 1.22 - 1.46) wrapping 1.2 back, a box over the coupler, a riveted strip, and a
  curved pilot flaring to 0.24 ahead of the tip at y 0.17, open round the coupler, its lower corners cut away.
- **Side**: cab window with a slanting front edge (2.11 - 2.97), door (3.17 - 3.74) with toe holes and full-height rails;
  portholes at 5.05 and 11.38, y 2.73; bright-barred grille 3.88 - 14.42, y 3.13 - 3.74; louvres, hairline seams.
- **Side**: Blomberg trucks 9.14 apart, the front one 3.0 back: arched frame, coils by each box, springs outside.
- **Roof**: four low fans in a row and two stacks, air horns and brow rails over the cab.
- **Rear and B unit**: a flat end with diaphragm, door, lamp and markers; three portholes a side on the B unit.
- **Paint**: Santa Fe after 49, 309 and 315; Union Pacific after E9 960; SP Daylight after E9 6051 (the same nose).

Known differences: panes, louvres and grille mesh are flat; the emblems' lettering is plain strokes; no steam
generator fittings or winterization hatch; the pilot's multiple-unit hoses are simplified.

## siemens-alc42

Held by `test/face-siemens-alc42.test.ts`; measured in `generator/usAlc42Nose.ts` (seven solved cameras).

- **Front**: a black mask raked about 45 degrees from the vee over the lamps to the cab roof, two panes with the number in
  their upper outer corners, two lamps under them; pillars curving round into the roof in one sweep. ALC-42: a white vee,
  slanted lamp housings rising outward, a skin that bows forward. SC-44: round lamps, the mask down round the display.
- **Side**: the arch of the cab's paint from the lamps to the crease at the joint 3.4 m back; a raked window, a tall
  mirror, a door between long rails; the crossed radiator intake 13.5 - 15.8 m back. The left side alone has the tall
  screen behind the wordmark and the barred filter window.
- **Paint**: Phase VII, red pillars over a white sweep, the white swoosh, a lighter blue rear, red and white at the foot;
  Midwest, silver over red and grey, a white band inside the blue pillars, dots shrinking from both ends.
- **Roof**: open wells for the air conditioner and four horns, pale covers round the exhaust, two fans under mesh.
- **Differs**: the rear wall is assumed; hoses are few; the number plates' lights are not drawn.

## iryo-s109

`iryoNose.ts` (the nose), `esIryoS109.ts` (the cars), `test/face-iryo-s109.test.ts`. Measured in
`photo-iryo-109-manzanares-03.jpg`; d is metres behind the tip.

- **One curve.** The top rises from the cap (1.95 m at d 1) through hood, windscreen and brow to the
  4.08 m roof at d 7 (`TOP`). The nose is a loft of its own from the tip to behind the cab door
  (d 9.35); the kit's cab face stays only for the join and the distant model.
- **Paint in the skin.** Every facet is cut along the paint's edges (`REGIONS`): the broad silver line
  round the cap and up over the cab, the black window band falling to a point at d 1.5, and silver
  below the lower red band round the whole nose, arching up to 1.74 m over the skirt box.
- **Lamp units.** A swept dark pane on each shoulder of the hood, d 1.1 to 2.9, standing on the silver
  line: a round lamp behind, red bars in front. One round lamp stands on the centre line at the
  windscreen's foot, marker lamps in the cap's red band.
- **Windscreen.** A trapezoid pane in a round black surround that ends in a tongue at the round lamp.
- **Cap and seams.** The cap's rim and its centre seam, the slanting joint from the skirt box to the
  black band, the box itself over the leading bogie with its notch.
- **Cars.** "iryo" on hood and flanks, "FRECCIAROSSA" amidships, white rounded door outlines, a red
  roof edge round a dark roof with two rows of panels, grilles in the silver skirt, full-height
  bellows.
- **Distant model.** The same nose line; an eight-car set keeps only red, glass and dark roof.
- **Guessed.** The roof panels' count and size and the far side's grilles.

## br-hst

InterCity 125, `generator/brHst.ts`; photographs of 43002 and of coaches M12043 and 42210 in `assets/br-hst/`.

- **Front**: a short wedge creased 1.52 m up, raked back about 43 degrees over the crease and sloping back under it to a
  bare valance without buffers; one flat windscreen (1.74 by 0.68 m) in rubber with rounded corners, a ledge and one wiper
  under it; a black band across the nose with two lamps a side and the ribbed horn grille between them; a flush hatch;
  a full dome over the cab.
- **Power car's side**: the five-cornered cab window, the narrow cab door between two long white rails, five rows of
  cantrail louvres, the tall louvred radiator 10.5 to 12.9 m behind the tip, then the guard's door and window.
- **Mark 3's side**: eight wide windows between a narrow one at each end, a slam door with its own window at each
  corner, orange lamps above, a skirted underframe.
- **Roof and rear**: exhaust cowl, roof plates and round fan on the power car; long shallow ribs on the van and the
  coaches; a flat black end with a gangway and a drop-head coupler.
- **Liveries**: `blueGrey` is 43002 as built: blue round windscreen and cab, yellow under the waist to a slanted edge
  ahead of the radiator and on the dome, a grey panel on the van, the double arrow with "Inter-City 125", 253 001 on the
  nose. `swallow`: yellow on the nose's front alone, red and white stripes, INTERCITY and the swallow.
- **Measured** by solving the cameras of four photographs of 43002 together: windscreen foot 0.87 m and head 1.42 m behind the tip,
  waist 2.04 m, cantrail 3.23 m, crown 3.86 m, cab door 2.31 to 2.86 m, dome ending 3.15 m behind the tip.
- **Number**: both paints wear 43002, the power car photographed in each.
- **Differs**: the nameplate of 2016 and the small inscriptions are left out; the bogies are the kit's, slimmer than the BP10; lettering is in the stroke font.

## br-ic225

`generator/brIc225.ts`, ends in `generator/brIc225Nose.ts`; measured on both cab ends of 91 120 (145 px/m) and 91 008
(192 px/m); paint from 91 119 (InterCity), 91 114 and a Mark 4 buffet (LNER); the trailer from 82 201, 82 203, 82 219, 82 222 and 82 224.

- **Front**: one flat wedge at about 45 degrees from the windscreen's head (3.35 m) to the lamp band (1.88 m), sharp edges
  half a metre back to the sides, the chin cut back 0.37 m below; two flat panes; a full-width band (1.57 - 1.88 m) of
  rectangular lamp units and a wide slatted grille; a rounded cab roof over an orange cantrail line; wide cut-cornered buffers.
- **Side**: the cab window's front edge follows the wedge; the door between two tall handrails in dark recesses; louvred
  panels, differently spaced on the two sides (right 5.0, 9.3, 10.0 and 14.1 m behind the tip); the panel's slanted front edge.
- **Running gear**: bogies 10.5 m apart (wheelbase 3.35 m), cranked frames with a pair of 0.6 m coil springs in the middle,
  coils at each axle box; a slatted case between them, 7.4 - 12.2 m behind the tip, down to 0.4 m.
- **Blunt end**: an upright windscreen under a brow, the lamps in a yellow housing standing 0.34 m off the face; a well in
  the roof with the raised pantograph beside this end.
- **Mark 4**: sides leaning in from the waist (1.365 to 1.15 m half width), flush rounded windows, plug doors, slotted end
  skirts and a closed underfloor case.
- **Driving van trailer** (18.83 m): the same wedge with two hatches, narrower grille, round buffers, a two-part cab window,
  two luggage doors a side, a pale roof housing, coach bogies.
- **Changed**: the kit's upright nose, round lamps, square cab window, thin bogies and turned end car are gone; the LNER
  paint is the oxblood scheme (it was red below white, which no photograph shows).
- **Numbers**: 91 119 (InterCity) and 91 114 (LNER), the locomotives photographed in these paints.
- **Differs**: no trailer is photographed in these paints; its bogie positions and the
  coach's window rhythm are read from oblique views; no nameplates or small lettering.

## br-class-800

`generator/brClass800Nose.ts`, `generator/brClass800Car.ts`; photographs of 800 011, 022, 106, 108, 207 and others in
[SOURCES.md](../../assets/br-class-800/SOURCES.md), measured with cameras fitted to them.

- **Front**: one line rising from a tall blunt coupler cover (upright to 1.3 m, a dark joint round it) to the roof 3.4 m
  back; the yellow panel through both; the screen 2.3 - 3.0 m up in a dark surround, one wiper, the lamp over it; slanted
  four-cornered lamp units from the joint up to the screen's foot, two round lights in each; the grey valance below.
- **Side**: the crew door between two long handrail recesses; GWR's small tapered window in a sheen of lighter green;
  the Azuma's black window drawn out to a point in the red sweep, a white and a grey line arching under it, the red
  cheek round the white flank's rounded front; the red window band between dark doors.
- **Roof**: louvred silver covers level with the dome, the pantograph in fairings at the inner end; the Azuma's dark cap.
- **Running gear**: cranked frames between the wheels, the white bracket, a level yaw damper, yellow steps.
- **Differs**: the intermediate car's roof and the louvres' places are guessed; the lamps show no single diodes.

## ice-1

`generator/ice1Face.ts` (nose), `generator/ice1Cars.ts` (cars), `generator/ice1.ts`; photographs in `assets/ice-1/`.
Metres behind the nose tip (d) and over the rail (y).

- **Nose.** One smooth curve from the roof (y 3.8, d 4.02) to a round tip at y 0.8 to 0.9, no edge in it, round in plan
  too: the flank reaches the full width 2.3 m back at y 1, 3.35 m at the windscreen's head. The apron ends at d 2.43.
- **Front.** The dark one-piece **windscreen** (y 2.41 to 3.14, 2.3 to 2.4 m wide) with a black centre pillar and two
  double-armed wipers; a small trapezoid lamp under it. **Lamp units** 0.55 to 1.07 m off the centre (y 1.25 to 1.48):
  white lamp outside, grey reflector with the tail lamp inside; three short slots beside each and three long ones
  in the middle. The nose cover's seam arches round them at d 0.47; the coupler hatch reaches down to y 0.51.
- **Stripe.** Red, 0.31 m wide at y 1.355 along the train, dipping and narrowing from d 3.3 to 0.155 m at y 0.945 under
  the lamps, a gap for the DB logo in its middle; the light grey line over it tapers in at d 2.6. A dark scoop at
  d 1.4 to 1.85 on the left side only.
- **Cab side window.** A large triangle on the windscreen's slope (d 2.06 to 2.96, y 2.47 to 3.10) with one mullion.
- **Power car.** Two pairs of ribbed grilles (d 4.07 and 15.37), a round-cornered door between two grab rails over two
  step boxes, the big slanted grey ICE, sill panels; the grey roof deck, the well at the rear with one raised pantograph.
- **Coaches.** A flush dark band (y 2.04 to 2.83) of 1.58 m panes and lighter blanks, a plug door with a tall oval pane
  at each end, round-bellied skirts. **Restaurant car**: the roof raised to 4.3 m with seven lights a side, two window
  groups, red BordRestaurant, a kitchen door and no passenger doors. Ribbed bellows of nearly the body's outline.
- **Not as the real one.** The makers' plates and small stencils are left out; both sides of a car carry the same
  windows; the lettering is drawn in one stroke width; the far model has no pantograph and no roof lights.

## cr-crh380a

`generator/cnCrh380aNose.ts` and `cnCrh380a.ts`; cameras fitted to seven photographs together (2849, 2785, 2670, an
unnumbered set, 6068L, a viaduct side view, the Expo mock-up for the nose alone), agreeing to about 5 cm. d is behind the tip.

- **Front**: a full bullet, the blunt coupler cover 1.6 by 1.05 m parted by a flush oval seam 0.6 m back and a split
  line; the top 1.65 m high at 0.9 m, 2.5 m at 3.8 m, the roof at 10.4 m; 1.3 m half width at 3.1 m.
- **Canopy**: a dark oval 3.8 m long and 2.1 m wide on top of the nose (d 3.7 - 7.5), closed at both ends, 2.5 m high at
  its foot: a windscreen 1.7 m wide, a pillar, a small side window; the wipers from one pivot at the foot's middle.
- **Lamps**: almond covers from d 2.55, 0.46 m off the centre line, out to d 4.9 on the flank, dark dotted outer end.
- **Paint**: a silver-grey field from cover to roof, running on as a strip along the roof; its edge falls down the flank
  between white sides; the train's name in three characters ahead of the lamps, the number at d 8.6.
- **Side**: the window band (1.9 - 2.69 m) ends in a point at d 4.7, three windows in it ahead of the door; one unbroken
  blue stripe (1.64 - 1.765 m) curves down to its own point at d 3.2; the CRH mark with its four-feather bird behind
  the door; doors with a narrow round-ended window reaching over the band.
- **Skirts**: an apron from d 0.8 to 0.17 m over the rail, hollow under the cover; deep grey skirts (0.28 - 0.78 m) with
  louvres; over each bogie only their lower half is open.
- **Roof and joints**: 4.8 m raked fairings either side of the pantograph with drain slots, red insulators between them;
  pale bellows closing the whole section between the cars.
- **Differs**: drawn 3.26 m wide (3.38 m real, the gauge); small lettering left out; doors with square corners; the
  skirts' foot and the roof gear's places known to about 0.1 m; the lamps' insides simplified.

## Eurostar e300 (`eurostar-373`)

`eurostar373Nose.ts`, held by `test/face-eurostar-373.test.ts`; measured and listed in
[uk-trains.md](uk-trains.md#the-eurostar-e300). A short, tall nose: the bulging coupler hatch over a recess and a flaring
plough, tall slanted lamps well above it with a punched grille between them, a small windscreen inside a dark oval cap.

## NS VIRM (`ns-virm`)

`nlVirmNose.ts`, `nlVirmCar.ts`, held by `test/face-ns-virm.test.ts`; listed in [netherlands-trains.md](netherlands-trains.md).
A broad, full front with a wide windscreen in a grey hood whose edge runs from under the round headlight up to the roof, two
low grey fairings on the hood's rim; sides folding at 2.4 m, door leaves with one narrow rounded window each.

## sbb-re460

`generator/re460Body.ts`, `generator/re460.ts`; photographs of 460 014-4, 023, 025, 036, 010 and others in
`assets/sbb-re460/`. Metres from the middle (x) and over the rail (y).

- **Front**: a rounded bumper (tip x 8.88, y 1.45) under a face leaning back 32 degrees; one trapezoid windscreen in a black
  rim (y 2.32 - 3.30, 2.3 m wide at the foot, 2.2 at the head), a red strip over it; flat lamp units set wide with the
  red lamp outside, the white number between them; the mesh step over the hook, 0.6 by 0.36 m rectangular buffers.
- **Black band**: y 2.49 - 3.18, from the windscreen round the corner over the side windows and the door to x 6.45.
- **Side**: 13 ribs (y 1.40 - 3.09) with the white hexagon emblem over all of them (x 1.6 - 5.0) close behind the cab,
  SBB CFF FFS across the lowest three; two long handrails and three black step openings at each door.
- **Roof**: the grey hipped cap with a trapezoid top light and grilles, a leaning joint behind it, 19 dark louvres, a
  ridged cover split along its middle for the pantographs, whose knees point to the middle.
- **Differs**: the cover's inside and the bogies' hidden parts are simplified; the small signs are plain marks.

## bmo-double-deck-coach

`generator/bmoCoach.ts`, `generator/bmoGear.ts`; photographs of 134, 141, 109, 146 in `assets/bmo-double-deck/`. Metres from the coupling plane.

- **Shape**: one curve from the eave (3.2) to a narrow top; the end's removable cover over a gangway of two rubber tubes under a
  roller, one red lamp a side at 1.9, square buffers; roof panels with latched feet over both ends, no ventilators.
- **Side**: foot 1.05 over the bogies, a slope down to the doors, six windows a deck, the upper ones on the eave under a rain strip.
  To the reader: grille, flap and one window at the left; label box, flap, window and the frosted toilet window at the right.
- **Bogie** (Goerlitz VI K): a drooping pressed beam, two coils at each axle box, a swing plank with two springs and dampers.
- **Differs**: the original livery's yellow trim is the vlakosimdb raster's; no usable photograph of it was found.

## DJJ1 Blue Arrow (`cr-blue-arrow`)

Held by `test/face-cr-blue-arrow.test.ts`; listed in [china-units-3.md](china-units-3.md#the-djj1-blue-arrows-body).

## THSR 700T (`proc-vehicle-thsr-700t`)

`generator/thsr700t.ts`, `thsr700tNose.ts`, `thsr700tCar.ts`; photographs in `assets/thsr-700t/`; held by
`test/face-thsr-700t.test.ts`. Metres behind the tip (d) and over the rail (y).

- **Front**: one black canopy, d 1.5 - 4.9, holding the centre glass, a lens-shaped side pane each side and, at its foot,
  two lamp panes: two square headlamps outside a narrow red tail lamp. A white bill in an orange rim over a grey chin.
- **Side**: the orange climbs from the tip to the band's top (y 1.85, d about 4) and fills the side to the skirt; behind the
  front door (centre d 8.08, no crew door) it narrows over a black wedge (d 8.7 - 12.2) to the band, y 1.495 - 1.845, under a
  dark line to 2.01 that starts in a point at d 10.9. Fourteen windows in car 12, thirteen in car 1.
- **Cars**: twenty windows in car 10, eighteen in car 9, seventeen farther apart and one door a side in car 6.
- **Roof**: two dark walkways; on cars 4 and 9 a single-arm pantograph between tall shields, long covers before and behind.
- **Differs**: 3.25 m wide, not 3.38 (the gauge); car 6's side is inferred from its published seat pitch.

## Shinkansen 100 series (`proc-vehicle-shinkansen-100`)

`generator/shinkansen100.ts` and its `Shape`, `Nose` and `Car`; photographs in `assets/shinkansen-100/`; held by
`test/face-shinkansen-100.test.ts`. Metres behind the tip (d) and over the rail (y).

- **Front**: a full rounded cone, its tip at y 1.40; a round cap 1.4 m wide, centred at 1.50; long slanted lamps facing
  ahead (d 0.78 - 1.69), head in front, tail behind under one dark pane; a deep skirt with a bolted box on each corner.
- **Cab**: two flat screens and a trapezoid side window, nearly level at foot and head (y 3.2, 3.78), on thin posts; the
  set's number in the screen, a wiper lying along each foot, a radio fin.
- **Side**: a crew door with long handrails and the passenger door side by side; one narrow and six wide windows; the
  bands end ahead of the doors in a slant; a shallow apron with a deeper panel, grey equipment covers under it.
- **Roof**: low covers, a diamond pantograph between two trapezoid shields next to the joint.

## Shinkansen N700S (`proc-vehicle-shinkansen-n700s`)

`generator/shinkansenN700s.ts` and its `Shape`, `Nose` and `Car`; photographs in `assets/shinkansen-n700s/`; held by
`test/face-shinkansen-n700s.test.ts`. Metres behind the tip (d) and over the rail (y).

- **Front**: a ridge over each lamp, a hollow between it and the centre bonnet, a wide blunt tip; short pointed lamps with
  two round headlamps; a windscreen of a centre pane and two D-shaped side panes, one wiper, the set's number in it.
- **J30**: a blue blade on the flank ahead of the crew door, a wide band over a thin one, a grey skirt.
- **Y4**: a gloss black canopy lettered in gold, a shield badge, a red skirt, a thin red line falling along the nose, the
  emblem of three rings and a gull, the name in brush strokes ahead of car 1's windows.
- **Side**: tall rounded windows, fifteen, thirteen, eleven or twenty a car; round-topped doors; covers low over the bogies.
- **Roof**: a pale strip, a fin near the end car's rear, the pantograph on a sloped cover between two long shields.

## TRA TEMU1000 Taroko (`tra-temu1000`)

Held by `test/face-tra-temu1000.test.ts`; listed in [tra-temu1000.md](tra-temu1000.md#the-nose).

## TRA TEMU2000 Puyuma (`tra-temu2000`)

Held by `test/face-tra-temu2000.test.ts`; listed in [tra-temu2000.md](tra-temu2000.md#the-nose).

## Taipei Metro C301 (`taipei-c301`)

A dark arched mask with a blank door in a silver front, the blue band falling behind the cab door, doors standing off the stainless side;
the motor car's flat end with lamps in tubes. Detail in [taipei-c301.md](taipei-c301.md), held by `test/face-taipei-c301.test.ts`.

## TRA EMU100 (`tra-emu100`)

A yellow gangway door framed proud of an orange and yellow front with stripes falling to it, twin lamps in a hood, a slotted yellow
plough; cream over caramel, beige sweeps at the ends. Detail in [tra-emu100.md](tra-emu100.md), held by `test/face-tra-emu100.test.ts`.

## TRA E1000 (`tra-e1000`)

Held by `test/face-tra-e1000.test.ts`; listed in [tra-e1000.md](tra-e1000.md#the-nose).

## TRA DR2700 (`tra-dr2700`)

Held by `test/face-tra-dr2700.test.ts`; listed in [tra-dr2700.md](tra-dr2700.md#the-front).

## TRA blue coach (`tra-blue-coach`)

Held by `test/face-tra-blue-coach.test.ts`; listed in [tra-blue-coach.md](tra-blue-coach.md#what-makes-them-recognisable).

## TRA Chu-Kuang coach (`tra-chu-kuang`)

Held by `test/face-tra-chu-kuang.test.ts`; listed in [tra-chu-kuang.md](tra-chu-kuang.md#paint).

## TRA R20 and R100 (`tra-r20`, `tra-r100`)

Held by `test/face-tra-r20.test.ts` and `test/face-tra-r100.test.ts`; listed in [tra-emd.md](tra-emd.md#what-tells-them-apart).

## TRA EMU500 (`tra-emu500`)

A flat blue front behind a brown gangway frame standing on its bellows, white bands turned down at it, twin lamps on the roof, a striped plough;
bare steel with a blue belt and yellow door heads. Detail in [tra-emu500.md](tra-emu500.md), held by `test/face-tra-emu500.test.ts`.

## FS E.656 Caimano (`fs-e656`)

Held by `test/face-fs-e656.test.ts`; listed in [fs-e656.md](fs-e656.md#measurements).

## FS ETR 300 Settebello (`fs-etr300`)

Held by `test/face-fs-etr300.test.ts`; listed in [fs-etr300.md](fs-etr300.md#the-end).

## TRA E200, E300, E400 (`tra-e200`)

Held by `test/face-tra-e200.test.ts`; listed in [tra-e200.md](tra-e200.md#the-front).

## TRA DR1000 (`tra-dr1000`)

Held by `test/face-tra-dr1000.test.ts`; listed in [tra-dr1000.md](tra-dr1000.md#the-ends).

## TRA EMU900 (`tra-emu900`)

Held by `test/face-tra-emu900.test.ts`; listed in [tra-emu900.md](tra-emu900.md#the-nose).

## TRA EMU3000 (`tra-emu3000`)

`generator/traEmu3000Nose.ts` and `traEmu3000Car.ts`, measured on nine photographs in `assets/tra-emu3000` (set 3011
square on, cameras fitted to three three-quarter views); the document is [tra-emu3000.md](tra-emu3000.md).

- **Front**: a gloss black canopy pulled down over a white bumper, its foot a shallow U at 1.26 m, its edge climbing to the
  roof 4.3 m behind the tip; a raked windscreen wider at its head (1.75 m) than at its foot (1.2 m); a window with twin
  lamps in the dome above it; slanted lamp units with a big lamp over a small one; the TR monogram on the apron; the
  number in the screen's corner; a cut round the bumper 0.53 m behind the tip; a black plough under a rising hem.
- **Side**: a fin-shaped cab window under the canopy's edge; the crew door between long grips; doors with a tall rounded
  window; separate windows 0.76 by 0.67 m (10, 13 or 12 a car); red and white displays above the first and last of them.
- **Roof**: dark, a coloured strip under its edge toward the car joints alone (red, blue, green or yellow by set); two
  long pale air conditioners a car, sloped ahead; the dome 0.26 m above the roof, sinking into it.
- **Rear**: pale shields beside the gangway, louvred at their feet; a small toilet window and the round TRA emblem.
- **Differs**: the bogie is the E259's with lighter paint; the roof gear and the underfloor equipment are simplified.

## TRA EMU800 (`tra-emu800`)

Held by `test/face-tra-emu800.test.ts`; listed in [tra-emu800.md](tra-emu800.md#the-nose).

## SBB FV-Dosto (`sbb-fv-dosto`)

`generator/sbbFvDosto.ts`, `sbbFvDostoNose.ts` and `sbbFvDostoCar.ts`; held by `test/face-sbb-fv-dosto.test.ts`.

- **Front**: a long nose raked about 45 degrees under a black dome; a silver rim from the panel with the SBB emblem up
  beside the screen; clear lamp wedges tucked under the screen's corners, a big round lamp over a field of LEDs; a lamp
  window, a camera's pane and a fin in the dome; the red's lower edge rising from the black chin to the white's point.
- **Side**: a black sweep under the red, its back edge one straight line, with a raked quarter-arch cab window; tall
  rounded upper windows leaning into the roof; red doors with blue heads inside the bogies, rain rails over them.
- **Roof**: dark; lowered behind the cab for the pantograph on every end car; the red's slanted end at the step.
- **Running gear**: coil springs outboard of the axle boxes, a long bright yaw damper on an arm hanging from the body.

## DB ICE 4 (`db-ice4`)

`generator/deIce4Shape.ts`, `deIce4Nose.ts` and `deIce4Car.ts`; held by `test/face-db-ice4.test.ts`.

- **Front**: a blunt hatch 1.7 m wide, its ridge at 1.46 m, the stripe across it and the drawbar's slot off the middle;
  a dark framed panel each side with a clear lamp over a lit one, five slats over them; the mask between grey-blue bands
  ending 3.4 m behind the tip; a white dome above it to 3.87 m; one wiper parked at the screen's edge.
- **Side**: a pointed window band; the joint slanting from the roof down to the skirt; the stripe climbing 0.55 m to the
  grey "ICE"; an arched grey fairing over both of the end car's bogies, none on the other cars.
- **Roof**: rising 0.23 m over the end car's rear third; lowered for the pantograph on the second car.
- **Differs**: the wifi sign, the names and the small inscriptions are left out; the seat signs are plain bars.

## DB 423 (`db-423`)

`generator/deBr423.ts`, `deBr423Nose.ts` and `deBr423Car.ts`; held by `test/face-db-423.test.ts`.

- **Front**: nearly flat, leaning back about 22 degrees; a grey mask, wider at its head, sunk between two red corner
  pillars; the display over the screen in one thin black frame; big clear ovals with a black ring lying round the
  corners; the DB emblem over an open recess with the Scharfenberg coupler; the third headlight on the grey cab roof.
- **Side**: three wide light grey double doors with tall narrow windows, reaching from the sill into the light line
  under the roof; windows single by the car ends, paired between the doors; a dark grey sill, deeper under the first
  door, below the light band; the green round S and "Bahn Rhein-Main"; a yellow line and a 1 behind the cab.
- **Roof**: red flanks, a flat grey top; one louvred air-conditioning unit a car; one pantograph by the middle joint.
- **Running gear**: Jacobs bogies on 2.7 m with two long dampers meeting at a bracket in the middle.

## CSD T 499.0 Kyklop (`csd-t499`)

`csdT499.ts` (paint, far level), `csdT499Body.ts`, `csdT499Under.ts`; measured through the solved cameras of four
photographs ([SOURCES.md](../../assets/csd-t499/SOURCES.md)).

- **Face**: two upright halves in a blunt vee under a smooth arched roof with a thin dark edge; panes 0.77 m deep, 0.2 m
  over the one big headlight; lamp pairs in the blue band; oblong white-edged buffer heads; a plough cut up at its sides.
- **Sides**: yellow running back from each cab to a point; two doors of open louvres behind the -X cab, three closed
  shutters behind the +X cab; pressed ribs along the blue; a tall door window beside a large cab window, the round plate.
- **Roof**: sloped flanks with four scoops (-X), dark grilles and finned covers; low hips down to the cab roofs.
- **Below**: grey plate bogies with a white lower edge; an eight-sided tank, a domed air drum and a second box.

## CD 814 Regionova (`cd-814`)

`generator/cd814.ts` and `cd814Cab.ts` (the cab); held by `test/face-cd-814.test.ts`. A deep raked screen under a silver cap,
the silver mask with four lamps and the regionova sign, a front panel set back between cheeks, a narrow round-cornered cab
window beside the door; the 814's green hump over a bulged apron, the 914's yellow bowl between two green points.

## Uaaikk low loader (`legacy-heavy-wagon`)

`generator/uaaiLowLoader.ts`; held by `test/face-legacy-heavy-wagon.test.ts`. A well deck between two S-shaped goosenecks, five-axle
bogies with leaf springs and arched frames, a turntable ring, an arched pale booth with railings at each end, eight stakes, the red
and white change-over plate. See [remaining-models.md](remaining-models.md).

## CSD Bi20 (`csd-bi20`)

`generator/csdBi20.ts`; held by `test/face-csd-bi20.test.ts`. A composite ([SOURCES.md](../../assets/csd-bi20/SOURCES.md)):
six flush doors a side with brass drop lights, lever handles and hinges; a lid over the slot above each; a low arched roof with
cover strips, a green arched fascia with deep shoulders and a step board over each platform; rails, a gate with bowed grips,
a folded bridge plate and three treads; a hand brake at the rear end alone; long leaf springs, a truss rod with one post.

## CSD Be31 (`csd-be31`)

`generator/csdBe31.ts`; the coach Ce 3-2252, measurements at the head of the module, photographs in
[SOURCES.md](../../assets/csd-be31/SOURCES.md); held by `test/face-csd-be31.test.ts`.

- **Ends**: vestibules 2.4 m wide, the roof standing 0.3 m out over their doors with a dark underside; an end door
  behind two gate wings and a bridge plate; a ladder on one side, a step board on the other; a step stage on the roof.
- **Sides**: beaded panels of 0.81 m; seven metal-framed windows, the last pair closer; shaded white lettering.
- **Below**: 2.5 m leaf springs on shackles, W-shaped axle guards, a truss with one post, battery box, dynamo, pipes.
