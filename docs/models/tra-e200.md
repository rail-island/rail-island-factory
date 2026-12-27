# TRA E200, E300 and E400

**Covers** - `proc-vehicle-tra-e200`, Taiwan Railway's General Electric electrics of 1977: the three classes, the measured front with its V, sides, roof, bogies, the game figures and what differs from the real locomotives.
**Code** - `generator/traE200.ts` (classes, paint, distant model, game figures, `TRA_E200_DESIGNS`), `traE200Shape.ts` (every measurement), `traE200Face.ts`, `traE200Body.ts`, `traE200Roof.ts`, `traE200Under.ts`, `test/face-tra-e200.test.ts`, `assets/tra-e200/`
**See also** - [jnr-locos.md](jnr-locos.md), [tra-temu2000.md](tra-temu2000.md), [recognisable-trains.md](recognisable-trains.md)

## Classes

One body (GE type E42C, Co-Co, 25 kV 60 Hz), 97 built. `series` picks a class as one photographed unit wears it:

| `series` | unit | built | cab side window | jumpers | brow | weight, speed |
|---|---|---|---|---|---|---|
| `e200` (default) | E218 | 40, from 1978 | renewed: two flat panes in a white frame | three red three-phase cables, their sockets | plain | 96 t, 110 km/h |
| `e300` | E338 | 39, from 1977 | first form: sliding pane and a rounded quarter light | none: it has no motor-alternator set to feed coaches | plain | 96 t, 110 km/h |
| `e400` | E410 | 18, 1980 - 82 | first form | as the E200, white plugs | a raised rim, pale lamp bezels | 92 t, 130 km/h |

The windows are the units', not the classes': most E200 were renewed, and any unit may be. All have
2,800 kW from six GE761 motors. Many E400 were later geared to 110 km/h; the model keeps the speed as built.
The figures are Chinese Wikipedia's merged article on the E200 - E400.

## Measurements

Cameras fitted to three photographs (E218 from the side and the front, E338 head-on; root mean square 1.7 px of
1,280) on the published 17.049 m over the couplers and 2.972 m width. Metres above the rail and from the middle:

- **Heights**: skirt foot 1.155 at the cabs and 1.32 between, ledge 1.59, orange to 2.54, cream line to 2.695, thin orange line to 2.738, shoulder 3.44, crown 3.86.
- **Axles** at 6.233, 4.66 and 2.815: 1.57 and 1.85 m apart, the wider space inward. Wheels 0.914 m.
- **Seams** on the machine room: three double ones, |x| 4.87 - 5.04 and one off the middle at -0.37 to -0.20.

## The front

- **Plan**: two flat halves meeting in a crease, 0.285 m back per metre outward, 0.33 over the belt; tight corners (0.16 - 0.17 m).
- **Profile**: upright to the belt at y 2.738; the screens lean back 0.3 m in 0.5; the brow curls into the roof.
- **V**: cream, 0.25 m deep at its point (y 1.6), rising in a flattening curve to the side's cream line.
- **Screens**: two, |z| 0.09 - 1.30, y 2.97 - 3.44, the outer edge leaning in; two wipers each from the brow.
- **Lamps**: a pair in one box over the crease, a red marker over each screen; number plates 0.45 m wide hung under the belt.
- **Skirt**: uncoupling rod and slack cable, two hatches, grab irons, all orange.
- **Plough**: black with yellow stripes falling to the middle, a different spacing on E338; a stepped footboard before it.

## Sides, roof, bogies

- **Sides**: a door in a 0.09 m recess between long orange handrails, the railway's emblem (traced on E213) over
  the stencilled number, the boxed word for the front or rear end. The machine room is plain on both sides.
- **Roof**: an open well behind gutters. Two Faiveley single-arm pantographs, one by each cab, knees to the middle:
  the rear one raised, the front one folded, as on E218. An inclined three-part grille either side, busbars, breaker,
  an air conditioner, two horns and two small gratings on each cab.
- **Bogies**: plate pedestals and swan-necked equalizer beams; a ladder hangs from the body under each door.
  Between them a long box with louvres and two tanks across.

## What differs

- The wheels stand on the game's rails, wider than the real 1,067 mm ([vehicle-rig.md](vehicle-rig.md)).
- The far side of the roof well, the breaker's wiring and the bogies' inner parts are estimates.
- E410 wears E218's stripes on the plough. The small lettering on the skirt is reduced to MR.
