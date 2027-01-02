# Lisbon Metro ML95

**Covers** - the Metropolitano de Lisboa series ML95 three-car metro unit (Sorefame-Siemens, 1997), on the series kit: the motor car, the trailer and the unit (`cars` 2 .. 3), its cab face, the published figures, the photo measurements and what still differs.
**Code** - `generator/lisbonMetroMl95.ts` (`ML95`, `ML95_FACE`, `ML95_DESIGNS`), `generator/lisbonMetroMl95Nose.ts` (the cab), `generator/lisbonMetroMl95Car.ts` (sides, end walls, underframe, bogies), registered in `generator/generate.ts`; `generator/factTable.ts`, `generator/linkTable.ts`, `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`, `generator/lodParams.json`; `test/lisbonMetroMl95.test.ts`, `test/face-lisbon-metro-ml95.test.ts`; `assets/lisbon-metro-ml95/`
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
parameter). It is **confirmed**: it is in `generator/catalogModels.json`.

| parameter | values | default |
|---|---|---|
| `unit` | `endCar` (the motor car with the cab), `middleCar` (the trailer), `train` | `endCar` |
| `cars` (with `train`) | 2 (the two motor cars, as the ML90 / ML95 may run without the trailer), 3 (the M-R-M unit) | 3 |

Built on the series kit like the HHA DT4: the kit draws the section, doors, windows and distant model, its
cab face is left open and the module's fittings draw the rest. The cab is one set of tables by half width, so
that windscreen, moulding, panel and chin share their points. The unit is M-316 with R-317 and M-318. In the
unit each gap between the cars holds only a short drawbar cover (`jointShroudProfile`). The loading gauge is the
default UIC one (the car is 2.70 m wide, 3.45 m high).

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
| doors | three double doors a side, 1.59 m | the photographs (fitted cameras) |
| bogies | centres 10.8 m, wheelbase 2.05 m, wheels 840 mm | the photographs; the wheels an estimate |

Game: 28.6 t and 780 kW the motor car, the trailer 23.2 t and unpowered, the unit 1,560 kW, 72 km/h;
capacity 162 / 178 a car (seated and standing, as the other metros), 502 the unit; OpenTTD presets the motor
car, the trailer and the three-car formation.

## Measurements

Cameras were fitted to three photographs together (Olaias M-316, Encarnacao 02, Baixa-Chiado 3; 2.9 px rms, a
pixel is 3 to 7 mm) and to R-311 alone; M-400 at Parque stands square to the camera. Heights over the rail.

- **Section**: foot 0.92 m, widest at 1.66 m, the side leaning in to 1.21 m at 3.16 m, a tight roof corner,
  crown 3.45 m.
- **Side**: doors 1.59 m wide and 5.1 m apart, centred 2.85, 7.95 and 13.05 m behind the bumper (trailer 2.675,
  7.775 and 12.875 m behind its end); windows 2.21 m, 1.88 - 2.925 m high, the opening lights over 2.66 m; ribs
  1.1 - 1.82 m, 72 mm apart; two louvre slots 2.985 - 3.10 m from door to door.
- **Cab door**: 0.734 - 1.237 m behind the bumper, its window 1.67 - 2.87 m high, a grab rail in a dark recess
  on both sides, a ladder under it.
- **Face**: upright, 0.09 m behind the bumper; the glass 2.43 m wide at the foot and 2.2 m at the head, from
  1.585 m (1.65 m at the corners) to 3.28 m; lamps at 1.363 m, white outboard and red inboard; the bumper's
  three ledges 0.92 - 1.115 m; the chin down to 0.755 m.
- **Running gear**: bogies 2.55 and 13.35 m behind the bumper; cases 181, 182 (four) and 183 on the motor car,
  two 363 on the trailer.

## Livery

Stainless steel, a duller solebar, light blue doors and a darker blue cab door; the red tile with the white
"metro" and M under each big window; the face vermilion to 0.34 m behind the bumper; the cars' numbers beside
both outer doors.

## Triangles

| build | full |
|---|---|
| motor car | 12,657 |
| trailer | 8,722 |
| three-car unit | 33,908 |

## What still differs

- The car length split, the weights, the power and the wheel are estimates; no works drawing was found.
- The roof and its two low ventilator covers are estimates: no photograph shows it from above.
- R-317 and M-318 are derived from the class's numbering in threes, not photographed.
- The side's fold at 1.66 m is a crease where the real side bends over a few centimetres.
- The distant model shows the side as one steel body with a window band; the blue doors are left out.
