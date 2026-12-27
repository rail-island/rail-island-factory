# TRA EMU3000

**Covers** - Taiwan Railway's EMU3000 (`proc-vehicle-tra-emu3000`): its formation and units, the nose, the cars, the liveries, the figures behind them, the deviations and the tests.
**Code** - `generator/traEmu3000.ts` (`TRA_EMU3000`), `generator/traEmu3000Nose.ts`, `generator/traEmu3000Car.ts`, `generator/jrE259Car.ts` (the bogie), `test/face-tra-emu3000.test.ts`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features), [shinkansen.md](shinkansen.md) (the series kit), [jp-emus.md](jp-emus.md), `assets/tra-emu3000/SOURCES.md`

## The prototype

The new Tze-Chiang limited express: 50 sets of twelve cars built by Hitachi, in service since 29 December 2021. End cars
21.35 m and intermediate cars 20.30 m over the couplers, 2.91 m wide, the roof 3.49 m and the cab's dome 3.75 m above the
rail; 24 motors of 190 kW, 130 km/h.

| car | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| type | ED | EM | EP | EM | ET | EM | EP | EM | EM | EP | EM | ED |
| | cab | motor | pantograph | motor | trailer | motor, business | pantograph | motor | motor | pantograph | motor | cab |

## Units

| `unit` | car drawn | windows | seats |
|---|---|---|---|
| `endCar` | 1, 45ED3011 | 10 | 40 |
| `middleCar` | 2, 45EM3011 | 13 | 52 |
| `pantographCar` | 3, 45EP3011 | 12 | 38 |
| `businessClass` | 6, 45EM3013 | 12, wider apart | 30 |
| `train` | `cars` 3 - 8, 4 by default | | |

A short train keeps cars of the set in their order, with their own numbers: 3 cars 1-3-12, 4 cars 1-2-3-12, 5 cars
1-2-3-6-12, 6 cars 1-2-3-5-6-12, 7 cars 1-2-3-4-5-6-12, 8 cars 1-2-3-4-5-6-7-12 (`MIDDLES`). The kit has one intermediate
car, so each lone one is a series of its own with that car's layout (`seriesOf`, `inKit`).

`livery` is the colour of the strips under the roof's edge: `red` (the first sets) or `blue`. All keep the numbers
of set 3011. From either side the short strip is on the viewer's left and the long one on the right (`strips`, `stripsRight`).

## The nose

Two grids share the line where the canopy meets the white body. The white one stands on one plan curve moved back by
height (`FRONT`, `PLAN`, `HULL`); the canopy is a sheet of arches from that line up to the middle line (`CROWN`,
`archPoint`). Everything on it (screen, lamps, seams, windows) is a polygon measured from ahead or from the side and laid on
the grid's triangles (`lay`). Behind the join at 4.3 m a tail sinks into the coach's roof.

## Game figures

Each car has the set's 4,560 kW shared by twelve (380 kW), because the motor cars never run alone; weights are the
published ones of each car.

## Deviations

- The game's standard gauge in place of 1,067 mm; the bogie is the E259's (same wheelbase and axle boxes on arms).
- Car 5 has no photograph: it is drawn as a motor car with less equipment. Car 7 is drawn as car 3.
- The green sets and the four sets with a strip in four colours are not drawn: no usable photograph of a green set was found.
- The distant model shows the left side's strips on both sides.
- Both sides of a car carry the same fittings; the roof gear and underfloor equipment are simplified.

## Tests

`test/face-tra-emu3000.test.ts`: the canopy and dome, the screen's taper, lamps, bumper, cab window, window counts, the cars'
own equipment, strips by livery and side, the air conditioners' length, and the trains' pantographs and order.
