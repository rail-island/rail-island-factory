# TRA TEMU1000 "Taroko"

**Covers** - `proc-vehicle-tra-temu1000`, Taiwan Railway's tilting express unit of 2007: its cars and trains, the measured nose, livery, roof, underfloor and bogies, the game figures and what differs from the real train.
**Code** - `generator/traTemu1000.ts` (series, parameters, game figures, `TRA_TEMU1000_DESIGNS`), `traTemu1000Nose.ts`, `traTemu1000Car.ts`, `traTemu1000Skin.ts`, the paint tools of `traTemu2000Skin.ts`, `test/face-tra-temu1000.test.ts`, `assets/tra-temu1000/`
**See also** - [tra-temu2000.md](tra-temu2000.md), [jp-emus.md](jp-emus.md), [recognisable-trains.md](recognisable-trains.md)

## Cars and trains

| `unit` | car | length | what it shows |
|---|---|---|---|
| `endCar` (default) | TED, driving trailer | 22.0 m | the nose, the green name, a window ahead of the first door, one behind it and a row of 7 |
| `middleCar` | TEM, motor car | 20.5 m | 11 windows, a blanked one behind the front door |
| `pantographCar` | TEP, pantograph trailer | 20.5 m | 10 windows, the pantograph and high-voltage gear at the end toward its cab |
| `train` | `cars` 3 - 8, default 4 | | 8 is the real train: two coupled units of TED-TEM-TEP-TEM, the second turned round |

Every car also has two narrow windows with an opening light. A shorter train keeps a pantograph car: 3 has
the TEP alone between its ends, 4 a TEM and the TEP. The cars wear the numbers of units 1012 and 1011, the
photographed ones: 40TED1012, 40TEM1023, 45TEP1012, 40TEM1024, 40TEM1022, 45TEP1011, 40TEM1021, 40TED1011.
The motor cars alone drive: 760 kW each, 3,040 kW the train.

## The nose

Metres behind the tip and above the rail. Cameras fitted to seven photographs of the end car gave it
(root mean square 1.3 - 2.9 px). One grid makes the skin: at every height a superellipse runs from the
middle to the coach's side, full and round at the cover, nearly flat with tight corners at the windscreen.

- **Coupler cover** (closed): fullest at y 1.06 (the tip), head d 0.36 at y 1.64, 1.93 m wide, its foot rolled back at y 0.38; a black seam round it, a thin one down the middle with a kink at the foot.
- **Stripe**: y 0.99 - 1.125 in the middle of the cover, 1.12 - 1.25 at its edge, then in an S up to y 1.71 - 1.95 at d 2.8.
- **Windscreen**: one pane 2.18 m wide, y 2.32 - 3.12, in a black mask from y 2.2 to a dome at y 3.47; the red number on a white plate, two wipers, the hood with its twin headlamps.
- **Lamps**: y 1.79 - 2.16, louvred, white outside and red toward the middle; the TRA badge between them.
- **Skirt**: tucked in under a crease at y 0.93, raked at the rear (d 2.5 at the foot, 3.0 at the crease), a lip in three pieces under it.
- **Cab window**: d 1.9 - 3.15, a slanted front edge; the name "Taroko" and two mountains under it, d 2.5 - 3.7.

## Paint, roof, underfloor, bogies

- **Sides**: the dark band y 1.95 - 2.605 from d 3.7, the orange stripe under it, the emblem and number in black; the hem stands out as an eave over each bogie. End walls white.
- **Air conditioners**: two a car under brown covers shaped like tents, narrow at one end; the wide part has a grille and a label panel in each slope. They face the other way on the TEP.
- **TEP**: a frame held off the tilting roof carries the pantograph, white insulators, a switch box and the breaker.
- **Bogie**: wheelbase 2.25 m, the tilting beam in a deep trough-shaped link, coil springs beside the axle boxes, a leaning yaw damper.

## What differs

- The crown's height, the wheels' diameter and the underfloor cases on the sides not photographed are estimates; both sides carry the same cases.
- The treads lie on the game's rails, not at 1,067 mm. The kit's coupling and gangway stand between the cars; the body does not tilt.
- The two kinds of motor car (M1, M2) look alike and are one unit. Advertising wraps and the rebuilt set's paint are left out.
