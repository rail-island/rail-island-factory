# JR KiHa 40

**Covers** - the JNR / JR KiHa 40 diesel railcar as JR Hokkaido runs it (`veh-jr-kiha40`): its references, dimensions, the `livery` parameter, how it is built, the gauge, the deviations and the tests.
**Code** - `generator/jrKiha40.ts`, `generator/kiha40Cab.ts`, `generator/kiha40Under.ts`, `generator/dmuKit.ts`, `generator/csdCoachParts.ts`, `generator/emuParts.ts` (`centreCoupler`), `test/jrKiha40.test.ts`, `test/face-jr-kiha40.test.ts`, `assets/jr-kiha40/`
**See also** - [czech-dmus.md](czech-dmus.md) (the railcar kit), [vehicles.md](vehicles.md), [parameters.md](parameters.md), [vehicle-rig.md](vehicle-rig.md), [the source notes](../../assets/jr-kiha40/SOURCES.md)

## The design

| id | title | parameter | values (default first) | triangles |
|---|---|---|---|---|
| `veh-jr-kiha40` | JR KiHa 40 | `livery` | `hokkaido`, `tarako`, `jnr` | about 14,500 to 15,800 |

The KiHa 40 is the 1977-82 JNR single-car railcar with a cab at each end; 888
cars of the KiHa 40 family were built. All three liveries are photographed
on the same body: JR Hokkaido's cold-climate cars (KiHa 40-100, rebuilt as 1700
and 1800) with one sliding door a side at each end and small, high windows.

- `hokkaido` - off-white, a green band over a thin blue line round the whole car,
  a blue stripe under the eaves that ends slanting behind each cab; `40 1800`.
- `tarako` - all vermilion with a grey roof and light grey end frames; `40 1807`
  (South Hokkaido Railway).
- `jnr` - the cream-and-red general diesel scheme: a cream window band, red below
  it and under the eaves, red foreheads, a cream gangway door with the rubber
  hood on the +X end; `40 1766`.

The livery is a finish parameter (`finishParams`): it changes the colours, the
painted number and small fittings of the photographed car. The catalog fields are the railcar kit's `DMU_CATALOG`
(rail vehicles, group `unit`, traction `diesel`).

## Dimensions

| quantity | model | source |
|---|---|---|
| over the couplers | 21.30 m | published (21.3 m) |
| body | 20.80 m | published |
| width | 2.90 m | published 2.9 m class body |
| roof | 3.59 m, exhaust pipes to 4.00 m | measured in the photographs |
| bogie centres | 14.3 m | estimated, confirmed in the photographs |
| wheelbase, wheels | 2.1 m, 860 mm | DT44 / TR227 class air-spring bogies |
| coupler height | 0.88 m | Japanese close coupler height |

All other sizes were measured in seven photographs through their solved cameras
(SOURCES.md) and stand as comments in the modules.

## Construction

- **Ends** (`kiha40Cab.ts`) - an upright face, one `CabNose` slice per paint band;
  wide windscreens round the corners, headlamps and destination box in the
  forehead, a raised door surround, the open frame, hoses and snow plough below.
- **Sides and roof** (`jrKiha40.ts`) - the measured window rows, single sliding
  doors (`pocket`), crew doors, six ventilators, the raised radiator, a pipe behind
  each cab (the front one smokes).
- **Running gear** (`kiha40Under.ts`) - bogies with coil springs and the machinery
  as each side shows it: cooler, duct, silencer, tanks, radiator.

## Deviations

- **Gauge.** The prototype runs on the 1,067 mm Cape gauge. The game has one
  track gauge, so the model uses the factory's standard-gauge wheelsets
  (`Coach.wheelset`) like every other rail vehicle; the body keeps its real width.
- The jumper cables, the maker's plates and the small lettering are left out, and
  so are the "kiha" kana before the number on the sides.
- The far side of the bogies and the machinery hidden by snow or shadow in the
  photographs are placed by eye.

## Checking

`pnpm exec vitest run test/jrKiha40.test.ts` (ids and parameters, the 16,000
triangle cap, the 4.7 m / 3.1 m envelope, the length over the couplers, no
coplanar faces, the two bogies and their axles, doors, headlights, the exhaust
emitter, deterministic bytes, the distant model) and `test/face-jr-kiha40.test.ts`
(the photographed face, windows, paint and running gear). Views:
`pnpm exec tsx generator/orthoViews.ts proc-vehicle-jr-kiha40 <dir> livery=<value>`.
