# Steam locomotives

**Covers** - the nine steam designs transferred from vlakosimdb (`db/train/loco/steam`): their ids, the `unit` parameter that makes a locomotive and its tender two variants of one design, the shared builder, measurements and deliberate deviations, the native comparison and the tests.
**Code** - `generator/steamLocos.ts` (the specs, `STEAM_DESIGNS`, `STEAM_LOCOS`, `UNIT_PARAM`, `steamSpec`), `generator/steamLoco.ts` (`buildLoco`, `LocoSpec`, `turningUnits`), `generator/steamParts.ts` (`Steam`: boiler, chimney, domes, cab, prisms, volumes, running board, deflectors, draw gear, lamps, plates), `generator/steamGear.ts` (running gear and its animation), `generator/steamComparison.ts`, `generator/steamReport.ts`, `generator/strokeFont.ts`, `test/steam.test.ts`, `test/steamOnCurve.test.ts`, `test/railCurve.ts`
**See also** - [animation.md](animation.md) (the running-gear animation), [vehicles.md](vehicles.md), [parameters.md](parameters.md), [wagons.md](wagons.md) (the comparison method), the sources under `assets/steam-<name>/` (`SOURCES.md`, `COMPARISON-<key>.md`)

## The designs

Sixteen vlakosimdb vehicles become nine designs, registered as their own family
(`STEAM_LOCOS` in `generate.ts`, source module `steamLocos.ts`), all
`category: "Rail vehicles"`, `group: "loco"`, `traction: "steam"`
(`STEAM_CATALOG`); the M 112.0 railcar is `group: "unit"` (`STEAM_RAILCAR_CATALOG`). A locomotive
that runs with a tender is **one design with a `unit` parameter** - `locomotive`
(the default, the exported GLB) or `tender` (built by the JS model,
[parameters.md](parameters.md)); the tender variant is +X toward the
locomotive, as coupled behind it.

| id | vlakosimdb | parameters | locomotive | tender | triangles |
|---|---|---|---|---|---|
| `veh-csd-433-0` | `csd_433_0`, `csd_433_0#2` (`csd_433`: same texture, simpler XML) | `livery`: `black`, `redLining` | 1'D1' tank, 12.12 m | - | 15,850 / 15,890 |
| `veh-csd-456-0` | `csd_456_0` | - | 1'D2' tank, 14.91 m | - | 15,990 |
| `veh-csd-475-1` | `csd_475_179#l`, `#t` | `unit` | 2'D1', 15.72 m | 4 axles on two bogies, 9.08 m | 15,800 / 8,050 |
| `veh-csd-477-0` | `csd_477_0` | - | 2'D2' tank, 17.49 m | - | 15,990 |
| `veh-csd-498-1` | `csd_498_1`, `csd_498_1#t` | `unit` | 2'D1', 16.56 m | 5 axles on two bogies, 9.0 m | 15,950 / 6,750 |
| `veh-csd-556-0` | `csd_556_0`, `csd_556_0#t` | `unit` | 1'E, 14.67 m | 5 axles on two bogies, 9.0 m | 15,950 / 7,400 |
| `veh-csd-636` | `csd_636`, `tender/csd_636tend` | `unit` | (1'C)C Mallet, 15.2 m | 4 axles on two bogies, 7.37 m | 15,950 / 6,350 |
| `veh-csd-386` | `csd_386`, `tender/csd_386tend` | `unit` | streamlined 2'C1', 15.22 m | streamlined, 4 axles, 8.59 m | 12,100 / 4,100 |
| `veh-csd-m112` | `csd_m112` | - | two-axle baggage locomotive with its van, 8.4 m | - | 15,850 |

Running numbers (`number` in each spec, on both cab sides and the smokebox
door): `433.049`, `456.025`, `475.179`, `477.043`, `498.106`,
`556.0506`, `636.001` (a real number, but no photograph of it was found), `386.001`
(the only one of its class) and `M 112.001` (photographed at Polna in 1938). Steam locomotives carry the pre-1988 class
number with a dot and no check digit; the stroke font gained `.` and `M`.

## Source and coordinates

Every source is a JT7 `simplemodel`: clip polygons in three views (`alongx`
section, `alongy` plan, `alongz` elevation) and BMP colorizes at 0.1 m a pixel,
`z_both.bmp` painting both sides. Source x runs from the front buffer rearward;
the model is **X = centre - x** (+X forward), centred between the buffer heads
(`heads` in the spec), y up from the rail, z across. The XML sets the volumes:
boiler (`kotel`, `boiler`, `base`), cab, tanks and bunkers (`cab`, `tendr`,
`pas`), smoke deflectors (`air`, `pas`, `gear`), chimney and domes (`k1`..`k4`,
`other`, `funnel`, `domes`), cylinders (`cylinder`, `steam`, `cyl`, `fore`);
wheel positions come from the XML's ground notches where it has them (556.0,
477.0, 636, 386) and from the BMP otherwise. Wheel diameters and strokes
are the classes' published dimensions where the texture allows them
(`SOURCES.md` in each folder).

## The builder

`buildLoco(spec)` draws a static part `body` - boiler with smokebox, door and
bands, chimney, domes, safety valves, handrails, plate frames, running board
with valance, cab (the XML section swept along x, a roof overhanging it, glass
on its sloped sides), tanks, bunkers and coal, streamlined `volumes` (the
coaches' loft: section scaled by the plan and clamped by the elevation, in paint
bands), smoke deflectors, bogie side frames, buffer beams with buffers and
coupling (4 mm proud of the body end, a shorter draw gear between a locomotive
and its tender), lamps and number plates, cylinders with valve chests, slide
bars, motion brackets and expansion-link brackets - and then the moving parts
of `RunningGear` and the `running` clip ([animation.md](animation.md)). A long
wheelbase is split into turning units, each drawn as a rail bogie the game turns
on the track (below). An engine whose expansion link hangs further back than the
kit's place close behind the slide bars states its `trunnion` (the LNER A3).
The SNCF 241 P also states its `valve` position, draws its `ownCylinders` and saves unseen faces (`outerFacesOnly`).
The Big Boy draws its wheels itself (`ownWheel`).
The DHR B class moves the whole gear across the engine (`planes`: every layer's inner and outer z, `GearPlanes`)
and hangs its valve linkage lower (`linkage` on the engine: the drop arm, the lever's top, the die).

## On curves

The game lays a rail vehicle's body on the chord between its two outermost
supports and turns each bogie on the track at its own centre
([vehicle-rig.md](vehicle-rig.md)). A rigid steam frame laid on that chord leaves
its middle wheels beside the rails: on a curve of 40 studs the Big Boy's rear
drivers stood 2.1 studs off the track centre line (the gauge is about 2.15), a
Pacific's or Mikado's middle drivers 0.6 - 1.4. So `turningUnits(spec)`
(`steamLoco.ts`) splits the running gear of every vehicle whose wheelbase
reaches `UNIT_WHEELBASE` (5.5 m) into **turning units**, front first, `bogie0`,
`bogie1`, ...:

- every **carrying truck** - the carrying wheels inside one of the spec's truck
  frames (`bogies`, black unless `bogieFrameMat` names another paint, as the DRG 01's red), with that
  frame and whatever `drawOnTruckFrame` draws on it (the DR 52's pressed tender side frames and springs), or a run of neighbouring carrying axles (a pony truck, a trailing axle);
- every **engine** - its coupled wheels with its cylinders, slide bars, rods and
  valve gear, and the plate frames from its cylinders to its last driver (two
  engines meet in the middle of the frame between them: the Big Boy, the 636);
- a tender's **trucks**.

The body - boiler, cab, running board, the rest of the plate frames, the pilot
and draw gear - rests on the outermost units, so no wheel stays on it. A unit
whose wheels are its only ones (a short tank engine, the Rocket, a tender on
rigid axles) is not split. It is not how a real rigid locomotive rides, whose
frame carries its coupled wheels and whose trucks swing beneath it: here the body
swings over the coupled wheels instead (half a stud on a 40-stud curve) and the
cylinders, riding their engine, swing out from under the smokebox as an
articulated locomotive's do. In exchange every wheelset stands within 0.35 studs
of the track centre line on that curve (`test/steamOnCurve.test.ts`, with the
game's placement copied in `test/railCurve.ts`). The motion animates within each
unit's bogie exactly as on a rigid frame (`test/usSteam.test.ts`); a turning unit
is `RunningGear`'s `units` (steamGear.ts), and `buildLoco(spec, [])` draws the
whole gear on a rigid frame. Plate and truck frames are drawn without their
undersides (`Steam.sideFrame`), never seen from above the rails.

## Deliberate deviations

- **475.1**: redrawn from photographs of 475.179, which overrule vlakosimdb (an engine 2.7 m
  too short with 1.45 m drivers, a tender 1.7 m too short, box-shaped deflectors); its
  landmark tolerances are widened with the reason beside each
  ([recognisable-steam.md](recognisable-steam.md#csd-475-1)).
- **386**: redrawn from a side drawing and photographs of 386.001, which overrule vlakosimdb
  (shutters closed, no plates beside the chimney); the casing is lowered to 4.66 m for the 4.7 m
  envelope; its landmark tolerances are widened with the reason beside each
  ([recognisable-steam.md](recognisable-steam.md#csd-386)).
- **433.0**: redrawn from photographs of 433.049 and 433.001, which overrule vlakosimdb (its
  cab and trailing axle stand 0.35 - 0.5 m too far forward); tolerances widened with the reason
  ([recognisable-steam.md](recognisable-steam.md#csd-433-0)).
- **498.1**: redrawn from a dimensioned drawing and photographs, which overrule
  vlakosimdb (an engine 1.5 m too long, a 5.0 m chimney, box-shaped deflectors, a
  four-axle tender); its landmark tolerances are widened with the reason beside
  each ([recognisable-steam.md](recognisable-steam.md#csd-498-1)).
- **477.0**: redrawn from photographs of 477.043, which overrule vlakosimdb (0.6 m too
  short, upright deflectors); its landmark tolerances are widened with the reason beside
  each ([recognisable-steam.md](recognisable-steam.md#csd-477-0)).
- **556.0**: redrawn from photographs of 556.0506, which overrule vlakosimdb (an
  engine 0.3 m too long, a short round chimney, a coal body ending at 5.4 m); its
  landmark tolerances are widened in the same way
  ([recognisable-steam.md](recognisable-steam.md#csd-556-0)).
- **456.0**: redrawn from a dimensioned drawing and photographs of 456.025 and its sisters,
  which overrule vlakosimdb (0.8 m too low, 1.32 m coupled wheels instead of 1.625); its
  landmark tolerances are widened with the reason beside each
  ([recognisable-steam.md](recognisable-steam.md#csd-456-0)).
- **636**: redrawn from the MAV type drawing and photographs of the class in Hungary and
  Yugoslavia, which overrule vlakosimdb (1.3 m drivers, a tender 0.7 m too long); its
  landmark tolerances are widened in the same way
  ([recognisable-steam.md](recognisable-steam.md#csd-636)).
- **Articulation**: the 636's leading axle and both its engines are turning units
  ("On curves"), each turning about its own axles' mean rather than the real
  Mallet's hinge, where the rear engine is fixed to the boiler. Three-cylinder
  classes (386, 477.0, 498.1) show only their outside cylinders.
- The M 112.0 follows the photographs, not the drawing: both axles and the chimney 0.2 m further back, 1,015 mm
  wheels, no second stack. Its link motion (two eccentrics, link, hanger, valve rod) is the module's own, moved by
  the gear kit's `moreMotion` hook.
- Smoke deflector plates that lean inward in the XML are drawn upright; a
  concave plate is drawn as two convex slabs.

## Measured comparison

`STEAM_TRANSFERS` (`steamComparison.ts`) lists the fifteen vlakosimdb vehicles
with the design and parameters that build them. Each `native/<key>/` folder holds
the unchanged `vehicle.xml`, model `index.xml`, the original BMPs (never the
`_4x` remasters) and `landmarks.json`: native pixel boxes on `z_both.bmp` -
wheels, boiler, chimney, domes, tanks, cab, bunker, deflectors, buffers - with
the source-tree scopes they compare against, a tolerance and the uncertainty.
`pnpm exec tsx generator/steamReport.ts [key ...]` rewrites
`COMPARISON-<key>.md` (percent-of-canvas boxes, deltas, mean absolute error).
Most boxes follow the XML clips the model was built from, so they match to the
pixel; the residuals are the roof overhangs the BMPs do not paint, dome and
chimney feet buried in the boiler, and the deviations above.

| vehicle | boxes | MAE (pp) |
|---|---:|---:|
| 433.0 / 433.0#2 | 9 / 9 | 1.491 / 1.487 |
| 456.0 | 8 | 3.785 |
| 475.179 L / T | 7 / 3 | 5.657 / 4.130 |
| 477.0 | 8 | 1.985 |
| 498.1 / T | 7 / 3 | 2.647 / 3.894 |
| 556.0 / T | 7 / 3 | 1.518 / 3.819 |
| 636 / tender | 6 / 3 | 1.284 / 3.725 |
| 386 / tender | 4 / 2 | 3.200 / 3.856 |
| M112 | 6 | 1.617 |

These are the first authored geometry's measurements; no landmark was moved to
improve a score. Three annotations were corrected after the first run because
their bottom edges had been guessed where a chimney or dome foot is hidden in the
boiler (636 chimney and domes, M112 dome); the uncertainty column says so.

## Tests

`test/steam.test.ts`: the ids and catalog fields; the `unit` parameter on the
five tender locomotives (default locomotive, the tender has no boiler); every
wheel standing on the rail with flat-topped tyres at standard back-to-back;
every landmark within its tolerance; the running numbers; and the animation
([animation.md](animation.md)). The catalog sweep (`test/catalogSweep.ts`)
covers determinism, flicker, the 3.1 m by 4.7 m envelope
and the 16,000-triangle budget for the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)), and the
JS model's triangles and clips.
