# Lisbon Metro ML95

**Covers** - the Metropolitano de Lisboa series ML95 three-car metro unit (Sorefame-Siemens, 1997), a draft on the series kit: the motor car, the trailer and the unit (`cars` 2 .. 3), its cab face, the published figures, the photo measurements and what still differs.
**Code** - `generator/lisbonMetroMl95.ts` (`ML95`, `ML95_FACE`, `ML95_DESIGNS`), registered in `generator/generate.ts`; `generator/factTable.ts`, `generator/linkTable.ts`, `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`, `generator/lodParams.json`; `test/lisbonMetroMl95.test.ts`; `assets/lisbon-metro-ml95/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [cp-2300.md](cp-2300.md) (the Lisbon suburban unit of the same makers), [hha-dt3.md](hha-dt3.md) (another three-car metro on the kit), [prague-metro-m1.md](prague-metro-m1.md), [loading-gauge.md](loading-gauge.md)

The ML95 is the fourth generation of the Lisbon metro's trains: 114 cars (M-301 to M-414) built by
Sorefame with Siemens equipment, half of them delivered in 1997 and the rest in 1998. Outwardly it is the
ML90 again - the same brushed stainless steel body, light blue doors and vermilion glass-fibre cab front -
with new traction equipment and electric door control in place of the ML90's pneumatic one. The cars form
three-car units, motor car - trailer - motor car (M-R-M), with no gangway between them (the ML97 was the
first Lisbon stock with one); two units run coupled as a six-car train. The motor cars collect 750 V DC
from a third rail: no pantograph.

## The design

`proc-vehicle-lisbon-metro-ml95` is one series design (`seriesDesign`) with one livery (no `livery`
parameter). It is a **draft**: it is not in `generator/catalogModels.json`.

| parameter | values | default |
|---|---|---|
| `unit` | `endCar` (the motor car with the cab), `middleCar` (the trailer), `train` | `endCar` |
| `cars` (with `train`) | 2 (the two motor cars, as the ML90 / ML95 may run without the trailer), 3 (the M-R-M unit) | 3 |

Built on the series kit with its own cab face (`seriesCab.ts`), like the CP 2300: an explicit door and
window layout for the motor car and the trailer, the stainless ribs as paint bands, the louvres under the
roof's edge as side panels, the livery's `endSweeps` for the red front corner and the blue cab door, the
module's own fittings (roof ventilator covers, underfloor cases, a third-rail collector shoe on both sides
of every bogie, the bumper blocks, the coupler and the cab door's window). In the unit each gap between the
cars holds only a short drawbar shroud (`jointShroudProfile`), not a gangway's bellows. No kit file is
changed. The loading gauge is the default UIC one (the car is 2.70 m wide, 3.45 m high).

## Figures

| figure | value | source |
|---|---|---|
| top speed | 72 km/h | pt.wikipedia |
| places | 162 a motor car, 178 a trailer, 502 a unit | pt.wikipedia (the unit's 502 also in the listing below) |
| formation | M-R-M, two units coupled; may run as M-M | pt.wikipedia, en.wikipedia |
| supply | 750 V DC, third rail | en.wikipedia |
| width, height | 2.70 m, 3.45 m | the Lisbon cars' (the ML7's published table), estimate for the ML95 |
| length | 48.57 m a unit; split 16.26 m motor car, 16.05 m trailer | an unsourced secondary listing; the split an estimate |
| weight | 80.4 t a unit; 28.6 t a motor car, 23.2 t the trailer | the listing; the split an estimate |
| power | 1,560 kW a unit, 780 kW a motor car | the listing (estimate) |
| doors | three double doors a side, 1.75 m | the photographs (projective fit) |
| bogies | centres 10.9 m, wheelbase 2.1 m, wheels 840 mm | estimates (the kit's shortest wheelbase is 2.05 m) |

Game: 28.6 t and 780 kW the motor car, the trailer 23.2 t and unpowered, the unit 1,560 kW, 72 km/h;
capacity 162 / 178 a car (seated and standing, as the other metros), 502 the unit; OpenTTD presets the motor
car, the trailer and the three-car formation.

## Measurements

- **Side, motor car** (`photo-metro-de-lisboa-estacao-olaias`, M-316): a 1-D projective fit along the side
  over the three doors (equal widths) and the body's length gives the doors 1.75 m wide and 5.1 m apart,
  centred 2.95, 8.05 and 13.15 m behind the tip; the cab's single-leaf door 0.68 - 1.3 m behind the tip, a
  blank panel between it and the first door; one big window in each bay between the doors, a shorter one at
  the inner end.
- **Side, trailer** (`photo-ml-carruagem-r-374`, `photo-encarnacao-metro-station-lisbon-01`): the same
  bays, a shorter window at both ends, the doors 2.675, 7.775 and 12.875 m behind its end.
- **Heights** (Olaias, by the 1.9 m doors; the floor at 1.1 m): the ribs up to 1.76 m, the windows
  1.81 - 2.82 m, the door leaves' windows 1.83 - 2.79 m, the door head 3.0 m, the louvres 2.98 - 3.1 m,
  the shoulder 3.22 m.
- **Face** (the Olaias photo cropped, about 141 px/m): the red skirt from 0.66 m, the black bumper blocks
  0.8 - 1.08 m either side of the coupler, the rectangular lamp units at 1.27 m near the corners, the one
  windscreen 1.62 - 3.3 m leaning back about 0.15 m and wrapping round the corners, the destination display
  3.02 - 3.25 m behind its head, the red cap rolling over into the roof 0.42 m behind the tip.

## Livery

Brushed stainless steel, ribbed (paint bands of two greys) from the skirt up to under the windows and
plain above; the light blue door leaves, each with a tall round-ended window; the red metro emblem square
under the first bay's window and the number (M-316) on the pillar beside it. The motor car's face is
vermilion all over, carried about 0.12 m onto the sides round the corner; its cab door is light blue.

## Triangles

| build | full |
|---|---|
| motor car | 12,161 |
| trailer | 10,300 |
| three-car unit | 34,350 |

## What still differs

- The car length split, the weights, the power, the bogie centres and the wheel are estimates; no works
  drawing or official data sheet was found.
- The windows' upper hopper bar and the metro emblem's white M are not drawn; the emblem is a plain red
  square.
- The trailer's and the motor car's inner end walls show the kit's gangway frame outline where the real end
  wall has a narrow end door with a window.
- The bumper blocks are boxes with three pale ribs; the coupler is a simple box.
- Every car carries the motor car's number M-316 (the series kit has one number per livery).
- The distant model shows the side as one steel body with a window band; the blue doors are left out.
