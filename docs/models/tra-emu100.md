# TRA EMU100

**Covers** - Taiwan Railway's EMU100 (`proc-vehicle-tra-emu100`): its formation and units, the front, the cars, the figures behind them, the deviations and the tests.
**Code** - `generator/traEmu100.ts` (`TRA_EMU100`), `generator/traEmu100Nose.ts`, `generator/traEmu100Car.ts`, `test/face-tra-emu100.test.ts`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features), [shinkansen.md](shinkansen.md) (the series kit), [tra-emu3000.md](tra-emu3000.md), `assets/tra-emu100/SOURCES.md`

## The prototype

The first electric Tzu-Chiang express, called the British lady: 13 sets of five cars built by BREL at York on the basis of
the BR Mark 2 coach, with GEC electric equipment, in service from 15 August 1978 to 4 July 2010. A car is 20.09 m over the
couplers and 2.802 m wide, its roof 3.80 m above the rail; 1,275 kW, 120 km/h, BX1 bolsterless bogies.

| car | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| type | EP | EM | ET | ET | ED |
| | cab, pantograph, no motors | the only motor car, no pantograph | trailer | trailer | cab |

The two driving cars have the same front and different roofs: the EP's roof is lowered behind the cab for the pantograph.

## Units

| `unit` | car drawn | saloon windows | seats |
|---|---|---|---|
| `endCar` (default) | 1, 50EP101 | 5 | 40 |
| `motorCar` | 2, 55EM101 | 6 | 48 |
| `middleCar` | 3, 40ET126 | 6 | 48 |
| `drivingTrailer` | 5, 40ED111 | 5 | 40 |
| `train` | `cars` 3 - 5, 4 by default | | |

A short train keeps cars of the set in their order: 3 cars 1-2-5, 4 cars 1-2-3-5, 5 cars 1-2-3-4-5 (`MIDDLES`). It never
grows past the real set of five and always keeps the motor car. The cars' numbers are those of the four photographed
cars, so a train mixes sets, as the photographed one did; car 4 carries 40ET102.

One livery: ash grey roof, cream over caramel, beige end fields with a swept edge, and the orange and yellow warning front
worn since 1981.

## The front

`drawEmu100Front` draws the whole front, a flat one with rounded corners, from the car's own section: skin, the gangway's
frame 0.225 m proud with the door inside it, the two stripes falling to it (`VEE`, carried on along the cab's sides by
`frontBand`), twin headlamps in a hood over the roof's edge, marker lamps, coupler, hoses and the slotted plough.

## The cars

`CARS` holds each car's windows, doors, louvres, small windows and underfloor cases, each side its own (`SideSpec`): the
kit's one layout gives the saloon windows and the folding end door, everything else is laid on the section by `paint`.
`reshaped` rounds the roof down at the inner ends and lowers the EP's behind the cab (`DECK`).

## Game figures

A lone car other than the motor car has a fifth of the set's power (255 kW); the motor car and the trains have all 1,275 kW.
Weights are the first figures of the cars' numbers (50, 55, 40, 40 t).

## Deviations

- The game's standard gauge in place of 1,067 mm.
- Photographs square on exist for the EP's, EM's and ET's left side and the ED's right side. The EP's right side is taken from
  the three-quarter views; the ED's left is drawn like the EP's, the EM's and ET's right sides like the EP's behind the cab.
- The underfloor cases are the same on both sides of a car.
- The jumper cables between the cars are short hanging ends.
- The first, cream paint without the warning front is not drawn.

## Tests

`test/face-tra-emu100.test.ts`: the gangway, stripes, lamps and plough, the window counts, the two sides of the end car, the
lowered deck, the pantograph's place and the trains' order.
