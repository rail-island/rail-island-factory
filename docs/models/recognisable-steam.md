# Recognisable steam locomotives

**Covers** - what makes each redrawn Czechoslovak and British steam locomotive recognisable: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/steamLocos.ts`, `generator/worldSteamLocos.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [recognisable-trains.md](recognisable-trains.md) (the other rail vehicles and the form of a section), [steam-locomotives.md](steam-locomotives.md), [world-steam.md](world-steam.md)

One section a model, by id, at most about 25 lines each.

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

Not redrawn yet.

## csd-456-0

Not redrawn yet.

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

Not redrawn yet.
