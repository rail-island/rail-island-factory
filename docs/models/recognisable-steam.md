# Recognisable steam locomotives

**Covers** - what makes each redrawn Czechoslovak and British steam locomotive recognisable: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/steamLocos.ts`, `generator/worldSteamLocos.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [recognisable-trains.md](recognisable-trains.md) (the other rail vehicles and the form of a section), [steam-locomotives.md](steam-locomotives.md), [world-steam.md](world-steam.md)

One section a model, by id, at most about 25 lines each.

## br-9f

Not redrawn yet.

## csd-433-0

Not redrawn yet.

## csd-456-0

Not redrawn yet.

## csd-475-1

Not redrawn yet.

## csd-477-0

Not redrawn yet.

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

Not redrawn yet.

## csd-386

Not redrawn yet.
