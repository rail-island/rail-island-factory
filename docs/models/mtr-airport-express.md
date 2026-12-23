# MTR Airport Express

**Covers** - the Adtranz-CAF electric units of Hong Kong's Airport Express (`proc-vehicle-mtr-airport-express`): the `unit` parameter (the K luggage car, an intermediate car, the full train with its `cars`), the cab bonnet, the sides and livery, published figures, the game properties, what still differs, and the tests.
**Code** - `generator/mtrAirportExpress.ts` (the design, the train, the distant model), `generator/mtrAirportExpressBody.ts` (measures, sides, doors, roof, running gear), `generator/mtrAirportExpressFace.ts` (the cab bonnet), `test/mtrAirportExpress.test.ts`, `test/face-mtr-airport-express.test.ts`, `assets/mtr-airport-express/`
**See also** - [mtr-m-train.md](mtr-m-train.md) (the same operator's urban stock), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/mtr-airport-express/SOURCES.md)

## The design

The Airport Express trains were built by Adtranz and CAF (Beasain, 1996-1997) for the Lantau Airport
Railway and have run since 1998. One design, its `unit`:

| value | car |
|---|---|
| `endCar` (default) | the K luggage car, K401: the cab, blank sides, five wide door pairs, 24.6 m |
| `middleCar` | an intermediate passenger car (F, G, H, J), 22.5 m |
| `train` | the full train, `cars` 2 .. 8 (default 4): K401 ahead, the E car E101 - the same cab, with windows - turned at the rear |

The line runs eight cars (seven until 2005). Every car of the full train is a section on its own
two bogies, joined by bellows. Both end cars carry a pantograph near the inner end.

## What makes it recognisable

- **The bonnet** is one painted surface (cabNose.ts) 2.8 m deep: a bulging blue bumper panel, the red
  band with the MTR's red boss, a dark mask raked back to a brown roof dome, two black pillars from the
  dome to under the band, a centre pane taller than the side panes, a wiper pair on each side pane.
- **The lamps** are wide dark glasses at the band's ends: a square head lamp inboard, a round tail lamp outboard.
- **The cab side** has a big dark window with a slanted foot right behind the mask, the cab door under
  its rear half, two louvres and two wing-shaped steps.
- **The livery**: blue over a teal stripe over silver. The stripe starts in a fan: a teal field
  sweeping down to the skirt, four white rays over it and a white triangle ahead of a blue gap - behind
  the K car's first door, ahead of the E car's.
- **The passenger cars** have a dark window band, two door pairs, three, four and three panes.

The measurements are in the headers of the two modules.

## Figures

From the published data (assets/mtr-airport-express/SOURCES.md): the end cars 24.6 m and the
intermediate cars 22.5 m over the couplers (184.2 m for eight), 3,096 mm wide (drawn 3.08 m in the
UIC gauge), 3.7 m high without the pantograph; 1,500 V DC overhead; 24 traction motors of 265 kW
(6.36 MW) in six of the eight cars, given to the game as each car's share (795 kW); 140 km/h, 135 km/h
in service. No car weights are published: 46 t for an end car and 41 t for an intermediate car are
estimates. Seats: 60 in an end car, 64 in the others; the real K car carries luggage only.

## What still differs

- The luggage car's 60 seats are the E car's, and a train coupled by hand from `endCar` has a K car at both ends.
- An intermediate car's number is not legible on any photograph: it carries a plain white mark.
- The underfloor equipment, mostly hidden by the skirt, is guessed; so are the car's inner ends.

## Tests

`test/mtrAirportExpress.test.ts`: the default unit, the lengths, the width in the UIC gauge, the
triangle budget, no coplanar faces, the train's length and the distant model's budget.
`test/face-mtr-airport-express.test.ts`: the luggage car's doors and blank side, the fan, the mask and
panes, the lamp units, the side window, the train's order. `test/pantographs.test.ts` checks the
pantograph folded and raised at the game's wire.
