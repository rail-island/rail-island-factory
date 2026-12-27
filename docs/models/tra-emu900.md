# TRA EMU900

**Covers** - Taiwan Railway's commuter EMU900 (`proc-vehicle-tra-emu900`): its formation and units, the measured nose, the cars, the game figures, what differs from the real train and the tests.
**Code** - `generator/traEmu900.ts` (`TRA_EMU900`), `generator/traEmu900Skin.ts`, `generator/traEmu900Nose.ts`, `generator/traEmu900Car.ts`, `test/face-tra-emu900.test.ts`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features), [shinkansen.md](shinkansen.md) (the series kit), [tra-emu3000.md](tra-emu3000.md), `assets/tra-emu900/SOURCES.md`

## The prototype

52 sets of ten cars by Hyundai Rotem, in service since April 2021, nicknamed the Smile for its light strip. Bare silver cars with one
green stripe; end cars 21.58 m and intermediate cars 20.30 m over the couplers, 2.89 m wide, 3.99 m high, 130 km/h.

| car | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| type | ED | EM | EP | EM | EM | EP | EM | EP | EM | ED |
| | cab, bicycles | motor, toilet | pantograph | motor | motor | pantograph, toilet | motor | pantograph | motor, toilet | cab, bicycles |

## Units

| `unit` | car drawn | seats |
|---|---|---|
| `endCar` | 1, 40ED 902 1 | 30 |
| `middleCar` | 2, 40EM 902 1 | 44 |
| `pantographCar` | 3, 40EP 902 1 | 54 |
| `train` | `cars` 3 - 8, 4 by default | |

A short train keeps cars of set EMU902 in their order, each with its own number, plates and equipment (`CARS`, `MIDDLES`): 3 cars
1-3-10, 4 cars 1-2-3-10, and one more of cars 4, 5, 6 and 7 for each further car. Car 3 raises its pantograph, from seven cars car 6 too.

The set looks the same turned by half a turn, so a car's left side is the right side of its opposite number: car 2's left is the
photograph of car 9 (`UNDER`, `sides`). Places there are measured from the viewer's left end.

## The nose

Measured with cameras fitted to three photographs (`cam` fits, residuals under 5 cm). `DEPTH` (traEmu900Skin.ts) is the shell's distance
behind the tip by height and share of the half width; the skirt under it is a patch between the coupler recess and the join, 1.76 m behind the tip.
The paint is laid on the shell's triangles:

- a black **mask** in two parts: a round-shouldered windscreen, 2.2 m wide, drawn in to 1.85 m at its foot, and a bonnet spreading again to
  the **horns** of the lamp panels at 2.0 m, closing in a shallow bowl at 1.34 m;
- the **light strip**, a white smile 1.1 m wide at 1.44 - 1.56 m, in a housing of its own;
- two round LED lamps in each lamp panel, a head lamp of four lights each side of the green display (local train, in Chinese);
- the letters TR on the bonnet, two wipers parked to the viewer's left;
- the **green stripe** turning up from the side to the horns;
- the open recess with the knuckle coupler, hoses, the skirt's joint at 0.93 m and the flat plough.

## The light strip

It is white in daylight on a leading cab. On a trailing cab only its two ends are lit, red, the middle dark (photograph of ED903). So
`stripWhite` has the `head` role and `stripTail`, the outer quarter at each end, the same white paint with the `tail` role ([lamps.md](lamps.md)).

## Game figures

Each car has the set's 4,000 kW shared by ten (400 kW), because the motor cars never run alone; weights are the published ones of each car.

## Deviations

- The game's standard gauge in place of 1,067 mm.
- The left sides of cars 5 and 6 follow the photographs of cars 6 and 5 and carry the same windows as their right sides: unproved.
- The numbers' prefixes 40ED and 35EM are derived from the weights: they are unreadable in the photographs.
- The display shows one line for all trains; the cab behind the windscreen is not drawn.
- Roof gear, pipes and underfloor equipment are simplified; the mesh grilles are painted.

## Tests

`test/face-tra-emu900.test.ts`: the mask's waist and horns, the light strip and its lamp roles, the stripe's rise, the recess, the doors,
the toilet window, the pantographs and their order in the trains, the wheels' flats and the distant model.
