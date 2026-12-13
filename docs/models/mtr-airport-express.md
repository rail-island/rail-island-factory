# MTR Airport Express

**Covers** - the Adtranz-CAF electric units of Hong Kong's Airport Express (`proc-vehicle-mtr-airport-express`, a draft): references, published figures, the `unit` parameter (the E cab car, an intermediate car, the full train with its `cars`), the cab face, the livery, the game properties, what still differs, and the tests.
**Code** - `generator/mtrAirportExpress.ts`, `generator/shinkansen.ts` (the series kit), `generator/seriesCab.ts` (the cab face), `test/mtrAirportExpress.test.ts`, `assets/mtr-airport-express/`
**See also** - [mtr-m-train.md](mtr-m-train.md) (the same operator's urban stock), [china-units.md](china-units.md) (the series kit with cab faces), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/mtr-airport-express/SOURCES.md)

## The design

The Airport Express trains were built by Adtranz and CAF (Beasain, 1996-1997) for the Lantau Airport
Railway and have run since 1998. The model is a draft: it is not in `generator/catalogModels.json`.
It is one design on the series kit (shinkansen.ts), its `unit`:

| value | car |
|---|---|
| `endCar` (default) | the E car: the cab, a motor car with the pantograph near its inner end, 24.6 m |
| `middleCar` | an intermediate passenger car (F, G, H, J), 22.5 m |
| `train` | the full train, `cars` 2 .. 8 (default 4), an E car at each end, the rear one turned |

The line runs eight cars (seven until 2005). Every car of the full train is a section on its own
two bogies, joined by bellows.

## Figures

From the published data (assets/mtr-airport-express/SOURCES.md): the E car 24.6 m and the
intermediate cars 22.5 m over the couplers (184.2 m for eight), 3,096 mm wide (drawn 3.07 m in the
UIC gauge), 3.7 m high without the pantograph; 1,500 V DC overhead, one single-arm pantograph on the
E car; 24 traction motors of 265 kW (6.36 MW) in six of the eight cars, given to the game as each
car's share (795 kW); 140 km/h, 135 km/h in service. No car weights are published: 46 t for the E
car and 41 t for an intermediate car are estimates. Seats: 60 in the E car, 64 in the others.

## The cab face and the livery

The glass-fibre bonnet is a cab face (seriesCab.ts) 2.2 m deep from its tip to the roof: a rounded
blue bumper standing out at the bottom with its front 0.85 m up, the red band with the MTR emblem
between the lamp clusters (head lamp inboard, red tail lamp outboard), and above it the black mask
holding three windscreen panes - the centre pane and two side panes wrapping round the corners -
raked about 25 degrees back to the dark roof cap. A wiper stands upright on each side pane along its
inner edge by the pillar, and the white destination board sits halfway up the centre pane. The glass,
the windscreens and the side windows alike, is light blue (the second draft, photo-e101). The crew door with its tall window stands right
behind the bonnet.

The livery is the current one: the deep blue upper body with the windows in it, a white line and a
teal stripe under them, the light silver lower body and a dark grey roof; the E car's front is blue
down to the skirt, its blue ending about 6 m behind the tip in the white and teal chevrons that start
the stripe.

## What still differs

- The rear end car of a train is a second E car. On the line it is the K car, the luggage car with
  its own cab, no side windows and five doors a side; it is not drawn.
- The doors (two a side) are spaced evenly along each car by the kit's rule, not measured from a
  side-on photograph; the MTR emblem is a white disc with a simplified symbol.
- The underfloor equipment is the kit's plain box; the roof's flush air conditioning is not drawn.

## Tests

`test/mtrAirportExpress.test.ts`: the default unit, the light glass with its wipers and the board's
place on the centre pane, the train lengths and the published lengths
(184.2 m for eight), the width in the UIC gauge, the triangle budget, no coplanar faces on every car,
the train's length over the couplers and the distant model's budget. `test/pantographs.test.ts`
checks the pantograph folded and raised at the game's wire.
