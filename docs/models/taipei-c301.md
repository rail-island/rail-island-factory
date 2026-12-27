# Taipei Metro C301

**Covers** - the Taipei Metro C301 (`proc-vehicle-taipei-c301`): its cars and trains, the front, the flat set end, the sides, the figures behind them, the deviations and the tests.
**Code** - `generator/taipeiC301.ts` (`TAIPEI_C301`), `generator/taipeiC301Body.ts`, `generator/taipeiC301Face.ts`, `test/face-taipei-c301.test.ts`
**See also** - [recognisable-trains.md](recognisable-trains.md) (the features), [mtr-m-train.md](mtr-m-train.md) (the metro it follows in structure), [bus-faces.md](bus-faces.md) (`drawFaceOn`), `assets/taipei-c301/SOURCES.md`

## The prototype

The first cars of Taipei's high-capacity metro: 22 six-car trains by Kawasaki and Union Rail Car, built 1992-1994 and in
service on the Tamsui line from 28 March 1997. Stainless steel, 1,435 mm gauge, 750 V DC from a third rail: no
pantograph. A train is two three-car sets, DM1-T-M2+M2-T-DM1; within a set the gangways are open, and the
intermediate motor car (M2) ends the set with a flat end of its own, so that a set could run alone on the Xinbeitou branch.

The model is car 1034 as photographed **before** the refurbishment of 2011-2019 (yellow-green set number, pale display).

## Units

| `unit` | car | number | body | mass, power |
|---|---|---|---|---|
| `endCar` (default) | DM1, the driving motor car | 1034 | 23.12 m | 39.5 t, 580 kW |
| `motorCar` | M2, the intermediate motor car, its flat set end leading | 3034 | 22.6 m | 39.5 t, 580 kW |
| `middleCar` | T, the trailer, a gangway at both ends | 2034 | 22.6 m | 34 t |
| `train` | `cars` 3 - 6, 3 by default | sets 034 and 033 | 70.7 m (3), 141.4 m (6) | |

Three cars (DM1-T-M2) and six (two sets, flat ends coupled) are the real trains; four leave out both trailers and five
one of them (`c301Formation`). A joint within a set is a bellows; between two sets only the couplers and a bundle of hoses
(`articulate`'s `others`: a joint of its own cross-section).

## The front

One surface (`drawFaceOn`) over the car's section: silver moulding round a dark mask, the mask's arched top, the blank
emergency door with two seams, its paint carried on across it, the destination over the left window only, amber lamps in the
upper corners, the blue band with lamps in capsules (clear inside, red outside), wipers that both lean the same way,
the ribbed black beam, the Tomlinson coupler, a box, a horn and the guard bar.

## The set end

`drawSetEnd`: a flat steel wall in three pieces, a dark field to the roof, a door with a round-cornered window a little to
the right, the band, lamps in two steel tubes, a jumper socket over each, amber lamps at the corners, the beam and coupler.

## The sides and roof

Four double doors a side, 5.58 m apart, whose leaves slide **outside** the body: they stand 55 mm off it, with black
rubber edges, a yellow notice over a tall pane, and a sill ledge under each door. Two windows between doors. The
band runs at 1.53-1.84 m and falls to 1.21-1.53 m behind the cab door. A plain fascia hides the door gear at the eaves; the roof has
24 lengthwise ribs, a joint along the crown and two grilles at either end, no equipment.

## How it was measured

Cameras were fitted to five photographs of the front and one of car 3014 (about 2 and 6 px rms) and scaled by the published
width of 3.18 m. The roof came out 3.61 m high against the published 3.585 m. The same cameras draw the overlays used to check the model.

## Deviations

- Wheels stand on the game's rails; the train is 141.4 m long, not 141 m.
- Seats and standing places are 319 a car, the published train figure over six.
- The underfloor cases follow the one lit stretch of car 3014 beside its bogie; the rest, the trailer's and the right sides are estimated.
- The collector shoes' shape is estimated: the photographs show the brown box on the bogie, the shoe behind the third rail's cover.
- The four cables beside a bellows hang on a lone car only. How the two sets are joined is inferred from the flat ends.
- The film of the text on the M2's field ("Xinbeitou train") is left out.
