# Recognisable steam locomotives

**Covers** - what makes each redrawn Czechoslovak, British and New York Central J-1 / J-3a steam locomotive, Taiwan's DT650 and CT270 and the Alishan Shay recognisable: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/steamLocos.ts`, `generator/worldSteamLocos.ts`, `generator/alishanShay*.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [recognisable-trains.md](recognisable-trains.md) (the other rail vehicles and the form of a section), [steam-locomotives.md](steam-locomotives.md), [world-steam.md](world-steam.md)

One section a model, by id, at most about 25 lines each.

## alishan-shay

The Alishan Forest Railway's 28-ton Shay No. 25 (Lima, 1914) as it runs from Chiayi since 2006: `generator/alishanShay.ts`,
`alishanShayGear.ts` (trucks, drive, clip), `alishanShayParts.ts` (measures, paints, plates). References in
`assets/alishan-shay/`, tests in `test/face-alishan-shay.test.ts`.

- **Measured** by solving the cameras of five photographs of No. 25 together over the Lima wheelbases (1.27 m a truck, 7.417 m
  over all) and the 762 mm rails; most points agree to 5 px of 1,280, the worst to 15 px. Beam to beam 8.46 m, beam 2.0 m wide, chimney top 2.94 m.
- **Front**: a flat riveted beam with a handrail bent over it, a link-and-pin pocket on a riveted plate, chains, a wooden footboard
  low over the rails, the brake hose with a red cock. The smokebox stands 0.2 m left of the middle, with the round red number plate
  in three white rings on its door and a small round lamp over it; a tall funnel chimney, behind it a drum across the boiler with
  pipes down from both ends, then two domes. The air reservoir lies beside the boiler on the right.
- **Right side**: air pump, three vertical cylinders under a sheet-iron shelter over a crankcase with three arches, red big ends
  and levers, copper pipes and brass boxes; the line shaft with universal joints and square slip shafts, pinion covers and bevel
  ring gears on the wheels. The cab side ends above the engine; the front windows' outer two are hinged up.
- **Left side**: a riveted girder over outside-framed trucks with coil springs, the lubricator, no machinery at all.
- **Rear**: a plain riveted tank with round corners and the bunker cut to a gable on its back. No photograph shows No. 25 from
  behind: this end is drawn from its sister No. 31.
- **Two trucks, one vehicle**: Lima's class B; the tank stands on the engine's own frame, so there is no `unit` parameter.
- **Gauge**: 762 mm drawn on the game's one track, as the OBB 1099. The tyres stand at |z| 0.70 to 0.81, and ring gears, line shaft
  and engine move out with them: the shaft to 0.97 m (0.69 on the real engine), the crankcase to 1.21 m.
- **Clip**: one turn of the crankshaft, by distance ([animation.md](animation.md), "The Alishan Shay's geared drive").
- **Derived or estimated**: the gearing 38 to 14 (2.71) comes from the Lima catalogue's tractive effort; power 110 kW and top speed
  20 km/h are estimates, no source states them. The weight is 28 short tons.
- **Simplified**: the link motion is still (its eccentrics turn), the pinion covers stand 0.1 m nearer their axles than measured, so that the
  pinions mesh; in a curve the slip shafts stay with the body and part a little from the trucks' joints.

## br-9f

The BR Standard 9F 2-10-0 and its BR1G tender, `generator/br9f.ts`, measured in side views of 92203 and 92220 with the
camera fitted to their wheels (references in `assets/br-9f/`; tests in `test/face-br-9f.test.ts`).

- **Boiler**: pitched so high that daylight shows between it and the frames over the coupled wheels: the running plate
  is two side strips at 2.32 m on brackets, with nothing across under the boiler. The barrel runs into a square-
  shouldered Belpaire firebox whose throat slants back from the crown to the plate. Oblong double chimney (both
  engines), very low dome, clacks with their pipes down both flanks.
- **Face**: flat smokebox door filling the smokebox, two short straps on the engine's left, number plate under the
  handrail, shed plate; a curved apron with two gussets under it, the red riveted beam.
- **Deflectors**: tall plates standing ahead of the smokebox on the front platform, rounded top corners, handrail and
  name plate. The valance slopes down before the cylinders with two steps behind it.
- **Gear**: slab-sided cylinder casings sloping to the rear, chests through their tops, one valve gear a side. The
  casing slopes; the kit's piston and slide bars stay level (really about 5 degrees). The kit's wheels have no
  flanges, so the flangeless middle drivers do not show. `noBuriedFaces` (`steamGear.ts`) saves the hidden faces of the 180 spokes.
- **Cab**: front sheets angled back in plan, each with a tall light; two panes a side; the injectors' bundle of pipes below.
- **Tender**: curved-under tank with rounded shoulders, coal plates set in from its sides between two arched ends,
  the ladder's two hoops, wedge-shaped spring brackets over roller bearing boxes.
- **Liveries**: `brBlack` is 92203 Black Prince, unlined, yellow bearing covers; `eveningStar` is 92220 in green lined
  orange and black, a copper chimney cap on a black foot, copper pipes, brass figures. Both carry the 1956 crest.

## csd-433-0

The branch line "Skaredy dablik", 1'D1' tank (`generator/csd433.ts`, `test/face-csd-433-0.test.ts`), measured on five
photographs whose cameras were solved together (`assets/steam-433-0/SOURCES.md`). Two preserved engines: `black` is
433.049 of the CD museum at Luzna, `redLining` is 433.001 of Brno.

- **Front**: a domed black door (radius 0.67 m) in a wide smokebox front, two flat hinge straps on the engine's left. 433.049
  wears a big orange star under a red hand wheel, its plate over the star's foot and no headlight above; 433.001 has a
  headlight and the plate over the door, a black wheel and no star. No deflectors. Two drum lamps stand on a sloping apron
  with a climbing hole each side; marker posts at the beam's corners.
- **Chimney**: 433.049's flat-sided one flares fore and aft to 4.34 m, 433.001's is round with a lip, 4.20 m.
- **Boiler**: three round domes of nearly one size at 3.18, 4.60 and 6.02 m, crowns at 4.1; two ribbed safety valves; the
  turbo generator behind the chimney on the left, the two-stage air pump below it, the lubricator on the right.
- **Side tanks**: 2.10 - 7.78 m with an upright front and a level top (2.73), the foot at 1.785 m over the motion and a
  rounded step down to 1.47 behind it. The red line runs round the front corner on 433.049 and stops before it on 433.001.
- **Cab**: two panes, an open door recess between long rails under a rain hood, a high front wall over the
  roof, and a round-topped window under a deep curved visor beside the boiler.
- **Rear**: a bunker undercut below 2.10 m, sloping shoulders to a narrow coal box with plank boards to 3.90, tool
  shelves; one great empty lamp hood, two small ones, the plate, a round bolted cover. No ladder: climbing holes in the sides.
- **Wheels**: 0.88 m and four of 1.15 m, red with red main rods on 433.049, black on 433.001, whose running
  board edge is bright red instead.
- **Simplified**: the brake rigging and pipework are a selection; the lettering under the plates is bars, not words;
  the rear lamp brackets are empty, as photographed.

## csd-456-0

The "Krasin", CKD's 27 engines of 1928-1932 (class 446.0 until 1930), all scrapped: 456.025 as it ran its last year at
Louny in 1971-72 (`generator/csd456.ts`, `test/face-csd-456-0.test.ts`). No photograph is free, so none is stored: a
dimensioned drawing and photographs were measured and are named in `assets/steam-456-0/SOURCES.md`.

- **Front** (456.025): a dished door (radius 0.82 m) with a pierced hand wheel and no dogs or white strap, two short
  hinge straps on the engine's left, the red plate under the wheel. A small red star on the empty headlight shelf.
  Below, a closed apron sweeps from the smokebox forward to the beam, with a box step on its slope; white bent rails on both
  sides, two lamps on the platform, black beam, round buffers, plates with two openings beside the wheel. No deflectors.
- **Cylinders** (446.001, 456.017): one casing over chest and cylinder, 1.52 m out below and waisted to 1.24 above, two
  round covers and a long tail rod tube; the lubricators' box and pipes stand on it.
- **Boiler**: axis 3.20 m, radius 0.945; flared chimney to 4.63, one long casing over sand boxes and dome (x 4.05 - 6.42,
  top 4.55) with four sand pipes a side, a cone with the safety valves at 8.36. Blue-black, smokebox duller.
- **Tanks**: 1.44 - 2.67 m, raised ahead of the second driver; the right one starts at 3.3 m, the left at 4.85 behind
  the compressor.
- **Cab**: side up to 3.55, roof bent in to a box with four slots a side; doorway with round shoulders, a small arched
  light ahead of it, hooded end windows beside boiler and bunker, plate and lettering low on the side.
- **Bunker** (456.025, 1971): overhangs the rear wall from 2.5 m, slopes in to a narrow box 0.95 m out with a raised rim to 4.3,
  fillers on the slopes, plate high on the rear, fire irons' rack under the overhang.
- **Paint**: black without lining. The wheels' red follows a report of a colour photograph of 456.021 and the HO
  models; on every view of 456.025 they are too dirty to tell.
- **Simplified**: rivet rows are thin lines; the compressor (hidden on most views), the backhead, the brake
  gear and the frames between the bogie wheels are assumed.

## csd-475-1

The "Slechticna" 475.179 of Decin with its tender 932.394, in the state of 2007 with the red star
(`generator/csd475.ts`, `generator/csd475Tender.ts`, `test/face-csd-475-1.test.ts`). No free dimensioned drawing was
found: measured on photographs whose cameras were solved together (`assets/steam-475-1/SOURCES.md`).

- **Front**: a wide domed door (radius 0.88 m) with a white ring in its middle; on it a red star 1.1 m from point to
  point with the locking wheel's five holes, below it the red plate with brass figures. A long white rail bent round the
  engine's right side of the door, two white hinge straps on its left. The headlight at 4.10 m with the number in its
  lit side windows, two white-ringed lamps between white hoop rails. On the engine's left only a tall box with
  two brass bands and the depot's badge, on its right the turbo generator.
- **Deflectors**: from a toe on the platform (x 1.5, y 1.22) along a slanting lower edge to the board, upright at 1.48 m
  out to a crease at 3.47 m, then leaning in over the boiler to 0.87 m out at 4.34 m, so that the chimney
  hardly shows. Black, red line inside the edges, Skoda's roundel, a red rail slanting down inside; ladders behind the toes.
- **Sides**: red wheels in grey tyres, drivers of 1.75 m 1.90 m apart, plain grey rods, the second driven. The white edge
  (2.57 - 2.68 m) under a red line from the deflectors to the cab, daylight between frames and boiler, four brass bands,
  three low round domes, the middle one with four sand pipes a side, red handrails in two lengths.
- **Cab**: panes on posts leaning in, two red rails in a slot, red-lined panel with state arms and plate, two long roof
  openings a side, a sheet standing across the roof's rear edge, a red bar and red-edged steps below.
- **Tender**: straight tank with rounded rear corners on two two-axle plate-framed bogies; the coal body rises to a
  bulkhead with the white-lettered plate, its sides sweeping down in a hollow curve and running on as fins. Rear with
  a hooped ladder, two maker's plates, two long red rails, three white-ringed lamps, red beam.
- **Simplified**: the units part at x 15.72; the real cab roof laps about 0.2 m further over the tender. The chimney's place
  (hidden on every photograph) and the crew's side of the backhead are assumed.

## csd-477-0

The "Papousek" 477.043 of the CD museum at Luzna (`generator/csd477.ts`, `test/face-csd-477-0.test.ts`),
measured on four photographs whose cameras were solved together (`assets/steam-477-0/SOURCES.md`).

- **Front**: a blue domed door (radius 0.88 m) in a black ring; the large headlight stands on its middle, not
  over it, with the red plate right below. No star: 477.043 wears none. White C-shaped strap on the engine's
  left, a white rail on its right. Two blue drum lamps with chromed rims on the platform, three ladders with
  white stiles, broad oval buffers and a red and white striped guard bowed forward under both beams.
- **Deflectors**: x 0.70 - 3.23, 1.49 m out up to a crease at 3.68, folded in twice to 1.18 at 4.10; a big rounding at
  the lower front, a notch over the air pump; blue with a red line and CKD's roundel outside, black inside.
- **Casing**: one flat blue ridge at 4.42 m from the chimney, which stands sunk between two plates, to the cab
  and on into the bunker, so the whole crown is one line. Black smokebox, blue barrel, no domes.
- **Sides**: side tanks (3.92 - 11.27 m) that stop behind the smokebox, over a white edge, with a red frame and
  three black slots; before them the white-edged board and its slanting ladder, the blue lined cylinder casing
  with light grey covers, the blue steam pipe and, on the left only, the grey air pump.
- **Cab**: panes on posts leaning in, a curved eave under a strip of vent flaps, a tall round-ended front window, a
  recessed door between long black rails; state arms over the number plate.
- **Rear**: the bunker is a box with round corners to 3.03 m, reaching lower than the tanks, and a steep hipped top to
  4.43 set back from it; plate, slot, two arched ladders, a double door, two blue lamps; an open bogie under it.
- **Paint**: one bright blue. No photograph shows the two-tone livery sometimes named for the class.
- **Simplified**: the inside cylinder shows only its covers, its eccentric rod from the third driver is left out;
  the pipework is a selection.

## csd-498-1

The "Albatros" 498.106 as the National Technical Museum shows it at Chomutov (`generator/csd498.ts`,
tender `generator/csd498Tender.ts`, `test/face-csd-498-1.test.ts`), measured on a dimensioned drawing of
that engine at 46.7 px/m and, across it, on a head-on photograph (`assets/steam-498-1/SOURCES.md`).

- **Front**: a gently domed black door (radius 0.80 m) in a bolted ring (0.96), its white C-shaped hinge
  strap on the engine's left and a white grab rail on its right; a folded red star 0.47 m across, half a
  metre below it the red plate with a large 498 and a small 106. The large headlight stands over the ring at
  4.05 m, two drum lamps on the platform between white hoop rails; a sheet apron sweeps up to the smokebox
  over a red beam with round buffers.
- **Deflectors**: broad plates hung high beside the smokebox (x 1.25 - 3.73, 2.86 - 4.10 m), 1.49 m out in the
  middle and curling in to 0.98 at the crown, the top front corner cut back; daylight under them. Blue with a
  red line and Skoda's winged arrow in a roundel outside, black inside.
- **Sides**: ladders from the platform up to the running board, whose silver-white edge (2.56 - 2.68 m) runs
  straight to the cab; a blue casing over chest and cylinder with a notched red line and the maker's plate; the
  steam pipe and air reservoir above it. Red spoked drivers of 1.83 m 1.93 m apart with red rods, the second
  driven. Five doubled red bands, two round domes with the angular sand box and its fan of pipes between them.
- **Cab**: slanting front walls, a light grey roof reaching forward over the firebox hood, two skylights a
  side, three panes, a slotted strip above a red-lined panel with the plate.
- **Tender**: 2 + 3 axles, a tank drawn in below, the high round-shouldered coal body falling in a hollow
  curve to the rear; there a middle ladder, two white-ringed lamps and a red beam.
- **Shared parts**: `generator/csdSteamParts.ts` holds the door, star, number plates, lamps, hoop rails,
  ladders, buffers, reservoirs, domes, sand box, roundel and maker's plate with parameters for the sister classes.
- **Simplified**: the inside cylinder is not shown; the rear is taken from a 556.0's tender of the same
  family, as no free photograph shows a 498.1's; the pipework is a selection.

## csd-556-0

The freight "Stokr" 556.0506 with tender 935.2532 as it runs today (`generator/csd556.ts`, tender
`generator/csd498Tender.ts`, `test/face-csd-556-0.test.ts`). No dimensioned drawing is free, so it is measured
on nine photographs whose cameras were solved together on the wheels (`assets/steam-556-0/SOURCES.md`).

- **Front**: a black door (radius 0.85 m) in a ring of 1.03, a red star at 3.09 m over the red plate (2.57), the
  white hinge strap on the engine's left; the headlight stands on the ring at 3.70 m. On the platform two black
  drums with gilt bands and the winged emblem, two lamps behind hoops on white legs with red arches, red marker rods.
- **Deflectors**: long flat plates hung high and well ahead of the smokebox (x 0.61 - 3.05, 2.60 - 3.84 m), leaning
  in to 1.31 m at the crown, black with a red line, Skoda's gilt roundel on them; daylight below.
- **Roof line**: one long low chimney for the double Kylchap (1.05 x 0.59 m, top 4.49), two low round domes with the
  square sand box and its fan of pipes between them, whistle, the hood running into the cab roof.
- **Sides**: a white-edged board under a red line (2.34 m) with a white ladder down to the platform; five coupled
  1.40 m drivers 1.65 m apart, red spokes under bare steel rods, the third driven; a red-lined cylinder casing;
  crosswise air reservoirs behind the motion girder, lagged pipes under the firebox.
- **Cab**: two large panes, a slotted strip over a red-lined panel with lion and plate, white foot, red grab rails.
- **Tender**: the 498.1's tank and 2 + 3 axles with the rear photographed on this engine: plate high on the coal
  body over a grille, a middle ladder, a red signal panel, two white-ringed lamps, a red beam with wide buffers.
- **Shared parts**: the door, star, plates, domes, sand box and roundel of `generator/csdSteamParts.ts`, which gains
  wide buffers, the winged emblem and the cross reservoir.
- **Simplified**: counterweights are chord segments, not crescents; the expansion link is shorter than the real
  one; the data lettering is left out; the pipework is a selection.

## csd-636

The Mallet 636.001 with tender 526.001: the Hungarian class 601 (MAVAG, 1914 - 1921), of which six stayed in
Czechoslovakia (`generator/csd636.ts`, `generator/csd636Tender.ts`, `test/face-csd-636.test.ts`). **No photograph of
one under its CSD number was found**: lengths are from the MAV type drawing, shapes from photographs of MAV 601 and
Yugoslav 32 engines, the red plates assumed after CSD practice (`assets/steam-636/SOURCES.md` lists each source).

- **Front** (MAV): a wide dished door (radius 0.84 m at 3.12 m) held by handled dogs all round, two riveted hinge
  straps on the engine's left; a low platform far ahead of the smokebox with two tall lamps standing on it.
- **Roof line**: chimney, sand dome and steam dome close together and equally high (4.65 m), then the twin drums of
  the Pecz-Rejto feed water purifier under one hood; the crown rises to a broad firebox and the cab roof.
- **Two engines** (MAV): 1.44 m drivers 1.70 m apart, 6.05 m between the engines; the front low-pressure cylinders
  (850 mm) stand far larger than the rear high-pressure ones (520), each cased with its valve chest, with peep holes
  and bolted covers. The front cylinders, motion and exhaust column to the smokebox turn with the front engine.
- **Sides**: the board high along the boiler (2.30 m) over open wheels, the thick steam pipe on it; two reservoirs on
  the right (MAV); the compressor and lagged pipes on the left (JZ 32-015).
- **Cab**: a low side with an open window under a deep round roof with a ventilator (JZ 32, Split).
- **Tender** (type S): a flat riveted tank with sloping shelves beside a narrow bunker, high coal walls behind; at the
  rear (JZ 32, Split) a tool chest, folded steps and two lamps at the upper corners.
- **Paint**: black throughout, bare rods: the photographs show no lining and no CSD paint is documented.
- **Simplified**: the tender's bogies and spokes are partly guessed (always in shadow); the pipework is a selection;
  the domes and barrel are faceted to stay in the budget.

## csd-386

The one-off 386.001 "Fricek" (Skoda 1927), cased in 1938, with its tender 923.003, as it ran from 1939 with the casing
over the motion cut away (`generator/csd386.ts`, `generator/csd386Tender.ts`, `test/face-csd-386.test.ts`). No free
photograph exists: measured on a side drawing and three photographs that are named, not stored
(`assets/steam-386/SOURCES.md`).

- **Nose**: a skirt round in plan from 0.27 m behind the buffer heads, a ledge at 2.36 m, on it a leaning cone with a
  door joint and a dome to 4.38 m. One headlight at 3.66 m, two glazed lamps in broad white rings at 1.5 m, buffers in
  cased sleeves.
- **Chimney**: sunk between two plates that lean in to the crown (4.66 m), black inside, open from 1.8 to 4.7 m.
- **Stripes**: five orange ones a side - a broad one at 3.27 - 3.46 m ending at the cab, three thin ones over casing and
  cab, one on the skirt run on along the tender - that bend down on the nose into an arrow on the centreline; red
  between them on the nose, ending in steps behind it.
- **Sides**: cut-out with round corners from 3.98 to 11.27 m up to 2.10 m over 1.85 m drivers 1.98 m apart, the second
  driven; an open louvre ahead of it; a black grille behind the nose, drop-shaped covers, a slot near the cab, long
  handrails. On the right only the compressor's sloping lid and the reversing rod with its box.
- **Cab**: front walls slanting out from the casing with a big oval window each, two side windows, a black vent box on
  the roof, the plate over the skirt's stripe.
- **Tender**: the same skirt with four openings, a cowl to the cab's height, two sliding covers and a fixed roof stepping
  down to a drawn-in rear.
- **Assumed**: the tender's rear fittings (no photograph), shades of the colours (text and vlakosimdb only), red wheels
  (sisters of class 387.0). **Simplified**: 3.05 m wide and 4.66 m high for the game's gauge (really about 3.3 and
  4.75 m); rivets are left out; the inside cylinder is not drawn.

## csd-m112

A baggage locomotive of 1880, half engine, half van (`generator/csdM112.ts`; M 112.001 at Polna, 1938).

- **Front**: a thin tall chimney on a flared foot with a ring, a smokebox whose door plate bellies forward and runs down
  to the beam, a dark nook before the side tanks, a tall bell of a dome with its spring balance behind it.
- **Body**: one low tank and cab side to 2.11 m, a wide open cab, the boarded van with a sliding door on rollers, one
  arched roof over both (0.12 m out at the sides, 0.2 m at the rear); two long footboards along the van only.
- **Running gear**: outside plate frames with a tie bar and a brace; the front axle driven by a fly crank outside two
  eccentrics, the cylinder behind it, the second axle only carrying.
- **Differs**: colours, ends, right side and the cab's fittings are guessed; the lower footboards stop at the buffers.

## proc-vehicle-tra-ct270

Taiwan's C57 as CT273 (`generator/traCt270*.ts`, `test/face-tra-ct270.test.ts`; "The CT270" in [jnr-locos.md](jnr-locos.md)): a red "CT273" plate
over a door in six uneven clamps, a small hooded lamp before a slim chimney, black deflectors folded in at the top, a barred pilot, cooler pipes
folded down both flanks, one wide cab window, tall lights over louvres, and a tender whose sides drop to a low back.

## proc-vehicle-tra-dt650

Taiwan's D51 as DT668, `generator/traDt650*.ts` (references in `assets/tra-dt650/`; tests in `test/face-tra-dt650.test.ts`);
the whole description is "The DT650" in [jnr-locos.md](jnr-locos.md). At a glance beside the JNR D51: a red "DT 668" plate
over a door held by six clamps, two red lamps under it, a barred pilot, unpierced deflectors edged white, white tyres,
an open cab with a mesh gable, and coal sides standing high along nearly the whole tender. The
cab roof is cut short at the 12.4 m unit's end.

## lms-coronation

`generator/lmsCoronation.ts`; photographs of 6229 at York (the cameras of four solved together from the axles, the buffers
and the 4.04 m height) and of 6220 in 1937, one of them from above.

- **Front**: a bulbous nose upright to 2 m, then rounding back to the crown at 2.5 m behind the buffers, a handle on the
  seam between its two doors; the wide lower body and the narrower boiler casing meet in a shoulder at 2.1 - 2.4 m that
  fades out toward the centre line.
- **Paint**: four bands, broad, fine, fine, broad, fan out from a point at 1.55 m on the centre line and run level along
  the engine and its tender (2.74 - 2.86, 2.57 - 2.6, 2.39 - 2.42 and 2.08 - 2.23 m); the fine ones stop at the number and at L M S.
- **Below**: large oval buffer heads (0.6 m wide) out of tapered fairings, a winged lamp on each, a dark recess for the hook.
- **Side**: one deep skirt cut open over the drivers only (4.1 - 12 m), edged with polished beading; long handrails high on
  the casing; the nameplate in the upper band; the casing spreads into the cab with a slanting roof over a small peaked window.
- **Tender**: the turned-in tops line up with the cab's roof; the side sheets run on 0.45 m past the tank, their rear edge
  swept forward below the bands; the tank's rear plate cut down between them, a ladder, a red buffer beam.
- **Differs**: rivets, the tender's rear steps and the bands' thin black edging are left out; the engine's length behind the
  drivers is known to about 0.1 m; 6220 is drawn on 6229's casing.
- **Without the casing** (`generator/lmsDuchess.ts`; photographs of 6233, two of them in green, and of 6229 in 2006): a smokebox
  wider than the barrel, its broad ring round a shallow door; smoke deflectors rounded back at the top; a low oblong double
  chimney; the top feed's pipes over the barrel and a flat long dome; a barrel rising to a square-shouldered firebox. The
  board drops in a curve to the front platform, a curved apron with bright edges between them; large oval buffers. The
  cab's lower front corner is swept into the board. The tender's side falls in a hollow curve to a low rear, two vent pipes over it.
- **Liveries, without the casing**: the maroon engine wears the crest of 1956 (a ring between two bars of name) and the yellow
  stripe across the cab; the lined black has a broad maroon line between two straw ones.
- **Differs, without the casing**: rivets and the inside cylinders are left out; lengths are known to about 0.15 m.

## nyc-hudson-j1

`generator/nycHudsonJ1.ts`, `generator/nycPtTender.ts`; photographs of 5249 (side elevation), 5271 (head-on), 5296, 5350, 5332 and 5211, and one of 5344.

- **Front**: a wide smokebox with a rivet ring, a dished door ringed with dogs, the headlight in its middle over the number
  board, two marker lamps on top; a broad beam over a slatted pilot; handrails bent down from the boiler to the deck.
- **Side**: a long level boiler of one height, a short stack, a straight board with slanted stairs down to the deck; the
  upright cylinder block; a wider jacket ahead of a short cab; the four-wheel trailing truck in one long cast frame.
- **Versions**: `j1b` has two flat mushroom domes and white lining; `j1d` one long sloping sand dome, the board stepped up
  over a reservoir, shields on the deck. `commodore` is a smooth upright half-round front with the headlight over the oval
  herald, a dark seam over a flared apron, an open recess behind the front, a skirt with bright edges arched over the drivers.
- **Tender**: a riveted tank low at the rear, the bunker's sides curled in over the coal, two six-wheel trucks.
- **Long tender** (`j1c`): fourteen wheels, a four-wheel truck and five close axles in one rigid bed; a tall tank tucked in
  over the wheels; a rounded cap behind the coal that drops to a low water deck; looped ladders at the rear corners.
- **Differs**: the piping is thinned out; the front has no coupler on `commodore`, whose cab and tender are guessed; `j1c` is 5296's engine renumbered.
- **5344 unstreamlined** (`j1e`): disc drivers with a ring of round holes, a plain straight stack, the running board stepped up
  only behind the middle of the boiler, the long tender. `commodore` carries its name on the skirt over the drivers.
- **J-3a** (`j3a`, `j3late`): two low wide domes with rounded shoulders, cast drivers with a ring of oval openings, the
  lead truck longer. `j3a` has a second small stack ahead of the first, an unbroken bright board, white tyres and a tall
  smooth tender on six-wheel trucks; `j3late` the feedwater heater's box ahead of the stack, the raised board, the long tender.
