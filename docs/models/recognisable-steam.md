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
  orange and black, copper chimney and pipes, brass figures. Both carry the 1956 crest.

## csd-433-0

Not redrawn yet.

## csd-456-0

Not redrawn yet.

## csd-475-1

Not redrawn yet.

## csd-477-0

Not redrawn yet.

## csd-498-1

Not redrawn yet.

## csd-556-0

Not redrawn yet.

## csd-636

Not redrawn yet.

## csd-386

Not redrawn yet.
