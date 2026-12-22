# Bus faces

**Covers** - the curved fronts and tails of buses: what a clipped shell cannot be, `WorldBusSpec.faces`, the join by height, paint, panes, bumpers and fittings on the skin, rounded side windows, displays and mirrors of the bus's age, the distant model, the checks, and what a bus must have to be told apart.
**Code** - `generator/busFace.ts`, `generator/worldBusKit.ts` (`faces`, `displays`, `tumble`, `roofEdge`), `generator/cityBuses.ts` (`CitySpec.cut`), `generator/busKit.ts` (`roundSideSlab`), `generator/seriesCab.ts`, `generator/cabNose.ts` (`joinBack`), `test/busFace.test.ts`
**See also** - [world-buses-detail.md](world-buses-detail.md) (the kit's plain ends), [buses.md](buses.md) (the shell), [czech-dmus.md](czech-dmus.md) (the cab nose surface), [../../.agents/skills/road-vehicle/SKILL.md](../../.agents/skills/road-vehicle/SKILL.md), [../../.agents/skills/detailed-vehicle/SKILL.md](../../.agents/skills/detailed-vehicle/SKILL.md)

## Why

`busBody.ts` clips a bus's shell from three outlines (section, side, plan), so it is always
a box with trimmed edges: no dome, no windscreen wrapping round a corner, no bowed grille.
A face replaces an end of that shell with the painted surface the trains' cabs use.

## Using it

`faces: { front, rear }` on a `WorldBusSpec`, each a `BusFace`: `face` (a `SeriesCabFace`),
`bands` (paint by height over the whole end, the same heights as the side's paint) and `roof`; `section` where the end closes more than the shell (a raised deck and the body under it).

- **Axes.** `d` is metres back from the tip, `lat` metres from the centre line, positive to the
  viewer's right. On the front +lat is the bus's left (-z); on the tail it is its right, the door side.
- **The join.** The shell stops `dJoin` behind the tip, or `joinBack` ([y, d] by height): keep it
  short at the height of a front door and long where the top leans back. It must be a convex curve
  (the shell stays one convex solid) and clear of doorways, side windows and wheel arches; the
  build throws otherwise. The corner's depth plus the profile must stay inside the join.
- **Shape.** `profile` (rake and dome), `corner` and `cornerDepth` (plan corners by height),
  `bulge` (a bowed face), `reshape` (a bumper or visor standing out of the skin).
- **Paint.** `masks`, `panes` ("glass" unless named), `fields` (polygons in [lat, y]), `decals`,
  and `layers` for any other outline, asymmetric ones too.
- **Fittings.** `lamps`, `pods` (display boxes, lamp housings), `texts`, `wipers`, and `fittings`
  for anything else, with the nose's own `plate`, `decal`, `lamp` and `frameAt`.
- `drawFaceOn` draws a face on any section and tip: the upper body over a bonnet, say. With
  `Bonnet.own` the kit ends the shell square at the bulkhead and the design draws all ahead of it
  (`generator/bristolLodekka.ts`).

`PaneStyle.round` rounds a side window's corners, `DoorStyle.lights` a door leaf's panes. `displays: false` leaves out the lit route
displays and `mirrors: "none"` the modern mirrors; `stalkMirrors` draws small ones on stalks.

The **distant model** keeps the whole clipped shell: `front`, `rear`, `screen` and `back` still
describe it and should follow the face's silhouette.

**Budget**: a face costs 1,000-2,500 triangles. Coarsen `cols` and `rows`, then raise `tolerance`.

## What a bus must show

Before modelling, list from the photographs at least three features of the front, two of the side
and two of the tail that tell this bus from its neighbours, and check each one in the renders.
Kit defaults (paired lamps, round badge, slatted grille, lamp columns) stay only where the
photograph shows them.
