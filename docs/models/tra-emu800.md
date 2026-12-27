# TRA EMU800

**Covers** - `proc-vehicle-tra-emu800`, Taiwan Railway's commuter unit of 2014 with the smiling face: its cars and trains, the measured nose, the paint, roof, underfloor and bogies, the figures and what differs from the real train.
**Code** - `generator/traEmu800.ts` (series, parameters, game figures, `TRA_EMU800_DESIGNS`), `traEmu800Nose.ts`, `traEmu800Car.ts`, `traEmu800Skin.ts`, `test/face-tra-emu800.test.ts`, `assets/tra-emu800/`
**See also** - [tra-temu2000.md](tra-temu2000.md), [shinkansen.md](shinkansen.md) (the series kit), [recognisable-trains.md](recognisable-trains.md)

## Cars and trains

| `unit` | car | length | what it shows |
|---|---|---|---|
| `endCar` (default) | ED, driving trailer | 21.2 m | the nose, the crew door, three double doors and five windows a side |
| `middleCar` | EMA / EMB, motor car | 20.3 m | three double doors, six windows a side, the inverter under the floor |
| `pantographCar` | EP, pantograph trailer | 20.3 m | a small frosted lavatory window, air tanks, the pantograph and its high-voltage gear |
| `train` | `cars` 3 - 8, default 4 | | 8 is the real train: ED-EMA-EP-EMB and the same turned round |

A shorter train keeps a pantograph car (`MIDDLES`): 3 has the EP alone between its ends, 4 the EMA and the EP, 5 adds the
EMB. The cars wear the numbers of EMU813, whose four cars were photographed one after another on 24 January 2014; the
second unit is numbered 814. EMA and EMB differ under the floor alone, so the lone motor car is one unit. The motor cars
alone drive: 880 kW each, 3,520 kW the train.

## The nose

Metres behind the tip (d), above the rail (y) and across (z). Cameras fitted to six photographs of the end cars gave it
(root mean square 0.95 px). One grid makes the skin: at every height a plan curve runs from the middle round the corner to
the coach's side, and the smile's two edges are column lines of the grid.

- **Middle line**: the tip at y 0.95, d 0.18 at y 1.49, then straight and raked to d 1.42 at y 3.16, rounding over the crown (y 3.78, d 2.22).
- **Smile**: the blue ends at y 1.49 in the middle, the yellow at y 1.17; both climb to the corner and run back along the roof's edge.
- **Coupler cover** (closed): y 0.465 - 1.655, 1.9 m wide, an outline seam and one down the middle, four slots a side.
- **Windscreen**: y 2.34 - 3.17, narrower at its foot, the white number at the viewer's left, both wipers parked toward it.
- **Lamps**: round ones at y 1.99 (outer, red) and 1.92 (inner, head lamps); two more beside the amber sign at y 3.38.
- **Cab window**: d 1.22 - 3.21, its front edge following the crescent, one pane across the joint with the coach.
- **Mark**: "800" with a cyclist riding the two noughts, "Taiwan Railways Administration" under it; it reads from the nose
  on the left side and from the coach on the right.

## Paint and sides

Bare steel, a yellow stripe (y 1.89 - 1.98) over a blue one (1.80 - 1.89), a yellow band under the roof (3.38 - 3.48). Each
door stands under a shallow steel arch; the opening windows have a pale rail; the round railway emblem over the car's
number is beside the middle door.

## Roof, underfloor, bogies

Two air conditioners a car with a mesh along each side and a sloped hood toward the car's end. The ND-741 bogie: wheelbase
2.3 m, wheels 0.86 m, no bolster; the motor cars' one has the deep plate, the trailers' has not.

## What differs

- The body is 3.0 m wide over its crew door handrails and gap shields (published: 2.89 m over the body, which the model keeps).
- The sign reads LOCAL in English; the real one shows Chinese destinations. The small notices are reduced to digits.
- The second batch (EMU881-892), whose blue and yellow are the other way round, and the advertising wraps are left out.
- Hidden underfloor cases, the far ends' roof gear and the number 814 are inferred.
