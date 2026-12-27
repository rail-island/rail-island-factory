# TRA EMU500

**Covers** - Taiwan Railway's EMU500 (`proc-vehicle-tra-emu500`): its formation and units, the front, the cars, the figures behind them, the deviations and the tests.
**Code** - `generator/traEmu500.ts` (`TRA_EMU500`), `generator/traEmu500Nose.ts`, `generator/traEmu500Car.ts`, `test/face-tra-emu500.test.ts`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features), [shinkansen.md](shinkansen.md) (the series kit), [tra-emu100.md](tra-emu100.md), `assets/tra-emu500/SOURCES.md`

## The prototype

The first stainless steel trains of Taiwan Railway: 86 commuter sets of four cars built by Daewoo Heavy Industries, in service
from 1995. A car is 20.33 m over the couplers and 2.853 m wide, its air conditioners 3.964 m above the rail; 2,000 kW, 110 km/h.
From 2017 the doors were rebuilt level with the platforms, with electric drive and yellow notices at their heads.

| car | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| type | EMC | EP | ET | EM |
| | motor car, cab | trailer, pantograph, transformer | trailer | motor car, cab |

The model is set 551 after the door rebuild, photographed car by car at Changhua. EMC and EM share one body here.

## Units

| `unit` | car drawn | marks | seats |
|---|---|---|---|
| `endCar` (default) | 1, 45EMC551 | cab, crew door on the left alone, two louvres a side, two resistor boxes | 60 |
| `pantographCar` | 2, 45EP551 | oval window at its leading end, pantograph and high-voltage gear | 60 |
| `middleCar` | 3, 45ET551 | oval window at its rear end, displays over the windows, wheelchair notice | 60 |
| `train` | `cars` 3 or 4, 4 by default | the EM closes it | |

Three cars leave out the ET (`MIDDLES`); two are not offered, since the set cannot run without the pantograph car. Longer real
trains are sets coupled cab to cab: the player couples two trains. There is one livery; the advertising wraps are not drawn.

## The front

`drawEmu500Front` draws it: a face flat behind the gangway and swept back 0.14 m toward its rounded corners (`FACE_PLAN`), the
gangway frame 0.385 m ahead of it on three folds with blue struts, the door with the white field and the builder's plate, the
white bands (`WHITE`) carried round the corner onto the cab's sides, tail lamp and headlamp on one raised plate, twin headlamps in
a box on the dome, and the plough whose side plates fold back (`PLOUGH_PLAN`). `drawFrontNumber` writes the car on the card
behind the windscreen.

## The cars

`CARS` holds each car's windows about the middle of its body, the oval window, louvres, emblem, displays, air conditioners,
resistors and underfloor cases by side. The three two-leaf doors a side stand 5.87 m apart (`DOORS`), slide into the wall
(`saloonDoor`) and stand over a boxed sill with two dark mouths. The windows next to the end doors have a bar across their top
light. The bogies stand 13.95 m apart.

## Game figures

Each motor car has 1,000 kW and weighs 42 t, the trailers have none and weigh 40 and 37 t; acceleration 0.8 m/s2. Seats are those
of the cars as built, 60 each: the rebuilt cars have 42 and 27, but the published standing figures of those disagree.

## Deviations

- The game's standard gauge in place of 1,067 mm.
- The left sides of the EP and ET are drawn like their right sides: no photograph of them was found.
- The wheelbase, 2.6 m, is measured, not published; bogie details under the ladders are simplified.
- The left underfloor cases of the motor car are EMU515's, the right ones EMC551's.
- The pantograph rises to the game's wire, higher than Taiwan's.
- The red bars and jumper cables across the car joints are drawn as each car's half.

## Tests

`test/face-tra-emu500.test.ts`: the gangway's standing frame, the white bands' turn, lamps and plough, the doors and windows of
each car, the crew door's side, the pantograph's place and the trains' order.
