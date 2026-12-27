# TRA TEMU2000 "Puyuma"

**Covers** - `proc-vehicle-tra-temu2000`, Taiwan Railway's tilting express unit of 2013: its cars and trains, the measured nose, livery and script, roof, underfloor and bogies, the game figures and what differs from the real train.
**Code** - `generator/traTemu2000.ts` (series, parameters, game figures, `TRA_TEMU2000_DESIGNS`), `traTemu2000Nose.ts`, `traTemu2000Car.ts`, `traTemu2000Script.ts`, `traTemu2000Skin.ts`, `test/face-tra-temu2000.test.ts`, `assets/tra-temu2000/`
**See also** - [jp-emus.md](jp-emus.md), [shinkansen.md](shinkansen.md), [recognisable-trains.md](recognisable-trains.md)

## Cars and trains

| `unit` | car | length | what it shows |
|---|---|---|---|
| `endCar` (default) | TED, driving trailer | 22.1 m | the nose, the script, 9 windows on the right side and 10 on the left |
| `middleCar` | TEMA / TEMB, motor car | 20.7 m | 13 windows, a small high one at the end toward its cab |
| `pantographCar` | TEP, pantograph trailer | 20.7 m | 12 windows, the pantograph and high-voltage gear at the end toward its cab |
| `train` | `cars` 3 - 8, default 4 | | 8 is the real train: TED-TEMA-TEP-TEMB and the same turned round |

A shorter train keeps a pantograph car: 3 has the TEP alone between its ends, 4 the TEMA and the TEP.
The cars wear the numbers of units 37 and 38 as photographed: 40TED2037, 40TEMA2073, 45TEP2037,
40TEMB2074, 40TEMB2076, 45TEP2038, 40TEMA2075, 40TED2038 (the A and B written small). TEMA and TEMB
differ under the floor alone (the static inverter's fan grilles on the TEMB's left side), so the lone
motor car is one unit. The motor cars alone drive: 880 kW each, 3,520 kW the train.

## The nose

Metres behind the tip and above the rail. Cameras fitted to five photographs gave it
(root mean square 1.8 - 3.7 px). One grid makes the skin: at every height a plan curve runs over the red
face, nearly flat, round the white corner to the coach's side.

- **Red face**: 2.6 m wide at the windscreen, 1.0 m on the coupler's cover, from y 0.70 over the crown to d 3.0.
- **Coupler cover** (closed): head d 0.43 at y 1.78, fullest at y 1.0 (the tip), the red's lower end d 0.03 at y 0.70;
  the grey underside rolls back from there to the lower edge, d 0.39 at y 0.42. A smooth outline seam and one down the middle.
- **Windscreen**: y 2.55 - 3.26, its lower corners cut; the white number at the viewer's left, two wipers.
- **Lamps**: upper units y 3.33 - 3.64 beside the amber display; lower ones y 1.82 - 2.27, the red lamp toward the middle.
- **Skirt**: its lip d 0.45, flared forward under the cover; a raked rear edge (d 1.6 at the foot, 2.2 at the hem), six slots each longer than the one above.
- **Cab window**: d 1.47 - 2.84, a slanted front edge.

## Paint

- **Stripes**: y 1.39 - 1.66 and 1.19 - 1.345, slanted at the front, broken for the emblem and the number,
  the upper one rounding down to the gap.
- **Script**: "TRA" in red brush strokes, traced from the rectified sides, d 2.4 - 9.0. It reads from the
  left on both sides, so each has its own drawing. Over glass it is darker; on the first door it moves with the leaf.

## Roof, underfloor, bogies

Two silver air conditioners (y 4.05) and two white vent housings a car; the TEP's brown insulators, circuit
breaker, copper leads, arresters and switch box. The ND-742 bogie: wheelbase 2.2 m, wheels 0.86 m, a deep
bolster plate, rubber springs beside the axle boxes, a long yaw damper; a yellow bracket over it.

## What differs

- The bogies' centres, the far roof units and the hidden underfloor cases are estimates.
- The kit's coupling and gangway stand between the cars; the body does not tilt.
- The zodiac mark beside the script on the photographed 2016 cars is left out, as are the advertising wraps.
