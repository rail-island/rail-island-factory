# Passenger doors

**Covers** - how many passenger doors each vehicle has on each side: how the build counts them on its model (the leaves its `door` clips move, grouped along the body), the power-car rule, the `passengerDoors` field of the vehicle meta, and what the game does with it.
**Code** - `generator/passengerDoors.ts` (`passengerDoors`, `countDoors`, `DOOR_GAP`), `generator/generate.ts` (`vehiclePassengerDoors`, `generateModels`, `exportAll`), `generator/buildCache.ts` (`DesignFacts.passengerDoors`, `PASSENGER_DOORS_SOURCE`), `generator/catalog.ts` (`MetaEntry.passengerDoors`, `exportVehicleMeta`), `test/passengerDoors.test.ts`
**See also** - [doors.md](doors.md) (the door clips), [rider-seat.md](rider-seat.md) and [boarding-door.md](boarding-door.md) (measured the same way), [export.md](export.md), the game's `docs/gameplay/traffic.md` ("A vehicle at a stop")

## What it is for

The game times a train's, bus's or tram's stop by its passengers: the riders getting off
and then the passengers getting on pass through its doors, a second per passenger per door
(the game's `docs/gameplay/traffic.md`). The doors are already drawn - every opening door
is moved by a `door` clip of its side ([doors.md](doors.md)) - so the build counts them
rather than a design stating them.

## How they are counted

`passengerDoors(glb)` reads the built GLB: for every clip whose drive (the scene's
`extras.clipDrives`) is `door` with a `left` or `right` side, every mesh at or under the
nodes the clip animates is placed in the model's frame (the nodes' transforms from the scene
root), and its middle's x - along the body - is kept for that side. The xs of a side are
sorted and grouped: a leaf closer than `DOOR_GAP` (1.5 m) to the one before is the same door
(a double door's two leaves, a leaf and its lit strip). The groups are the side's doors.

`vehiclePassengerDoors` measures the design's default build. A design whose default build
opens no door but which has a `unit` parameter (the ICE 1, the TGVs: a power car by default,
the trailers carrying the passengers) is measured once per unit and keeps the unit with the
most doors.

Then the consist variants are measured: every variant the vehicle's capacity entry lists
(`generator/capacityTable.ts` - the parameters that change its seats, a unit or a car
count) is built with those parameters (the rest resolved to their defaults) and counted.
A variant is kept where its count differs from what the base and the variants kept before
it resolve to for its values - the order the game resolves them in, later winning - so a
whole Talgo III of 8 cars counts every car's doors instead of the end car's one. A
parameter no capacity variant lists (a livery) is not varied. The variants' parameters
are part of the vehicle's cache key.

## The export

Measured on every vehicle and cached with its build facts (`DesignFacts.passengerDoors`; the
measuring source is part of every vehicle's cache key), it is exported on every vehicle
entry of `vehicles.meta.json` as `passengerDoors: { left, right }`, 0 on a side without
doors, with `variants: [{ params, left, right }]` when a consist variant's count differs
(resolved by the game like `game.capacity`'s variants). A vehicle without opening doors (a locomotive, a wagon, an animal-drawn coach, a ship)
has `{ left: 0, right: 0 }`; the game counts at least one door.

## Tests

`test/passengerDoors.test.ts`: the grouping; a coach's two doors a side; a bus's doors on its
kerb side only; the ICE 1 measured on its trailer; a whole Talgo III counting every car's doors, more for 8 cars than for 4;
the door variants on the meta entry; none on an animal-drawn tram; the field on
the meta entry and absent when unmeasured.
