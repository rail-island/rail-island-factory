# Czech electric locomotives from vlakosimdb

**Covers** - `veh-cd-110` (CD 110 / 111 / 210), `veh-cd-130` (CD 123 / 130), `veh-cd-140` (CD 140 004) and `veh-cd-169` (CD 169 001): what each design covers, the shared kit (the lofted shell, panels laid on it, bogies, buffers, both pantograph kinds), the native comparison, deviations, what was left out and the tests. The CD 242 is a livery of `veh-cd-230` ([cd-230.md](cd-230.md)).
**Code** - `generator/czElectrics.ts` (`CZ_ELECTRICS`), `generator/czElectricKit.ts`, `generator/cd110.ts`, `generator/cd130.ts`, `generator/cd130Body.ts`, `generator/cd130Under.ts`, `generator/cd140.ts`, `generator/cd140Body.ts`, `generator/cd140Under.ts`, `generator/cd140Roof.ts`, `generator/cd169.ts`, `generator/cd169Body.ts`, `generator/cd169Under.ts`, `generator/czElectricComparison.ts`, `generator/czElectricReport.ts`, `test/czElectrics.test.ts`, `test/face-cd-140.test.ts`, `test/face-cd-169.test.ts`, `assets/cd-110/`, `assets/cd-130/`, `assets/cd-140/`, `assets/cd-169/`
**See also** - [vehicles.md](vehicles.md), [parameters.md](parameters.md), [cd-230.md](cd-230.md), [loco-liveries.md](loco-liveries.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

All four are rigid Bo'Bo' rail vehicles in `ELECTRIC_LOCO_CATALOG` (group `loco`, traction `electric`),
registered as one family in `generate.ts` (`czElectrics.ts`, which also exports
their build functions for the JS models).

| id | `livery` | vlakosimdb model | number | look |
|---|---|---|---|---|
| `veh-cd-110` | `cd110` (default) | `cd_110 046-0` | 110 038-7 | red, cream upper cab, cream band and bars on the hoods only |
| | `cd111` | `cd_111` | 111 011-3 | all green (plates E 458.1011), cream upper cab, grey frame, orange pantograph |
| | `cd210` | `cd_210` | 210 021-2 | light blue, white hood band, pale green upper cab; the AC breaker on the cab roof |
| | `cd111Blue` | - (photograph) | 111 006-3 | CD's current blue (Najbrt): white, light blue, white and navy hood bands, navy upper cab and frame, emblems, "České dráhy" and the number on the frame |
| `veh-cd-130` | `cd130` (default) | `cd_130` | 130 036-7 | cream over green, yellow nose band; single-arm pantographs, 3.20 m bogies |
| | `cd123` | `cd_123` | 123 008-5 | pale and dark green, yellow lines; diamond pantographs, 3.33 m bogies |
| | `cd123No019` | `cd_123-019-2` | 123 019-2 | two greens, white stripe edged red; diamond pantographs, 3.33 m bogies |
| `veh-cd-140` | - | `cd_140_040` | 140 004-3 (plates E 499004) | blue and pale green with stripes, the silver "whiskers" on the noses |
| `veh-cd-169` | - | `cd_169` | 169 001-5 | red, white-blue-white stripe, ribbed sides |

| id | over buffers | body | pivots | wheelbase | wheels | collectors | triangles |
|---|---|---|---|---|---|---|---|
| `veh-cd-110` | 14.40 m | 13.16 m frame | 6.30 m | 2.80 m | 1.05 m | one half pantograph, raised to 5.88 m | 15,000 to 15,900 |
| `veh-cd-130` | 17.21 m | 15.97 m | 8.17 m | 3.20 / 3.33 m | 1.25 m | rear raised to 5.88 m, front folded | 15,700 to 15,850 |
| `veh-cd-140` | 15.74 m | 14.50 m | 8.17 m | 3.33 m | 1.25 m | diamond, rear raised, front folded | 15,900 |
| `veh-cd-169` | 18.00 m | 16.70 m | 8.70 m | 2.50 m | 1.25 m | single-arm, rear raised, front folded | 15,800 |

Dimensions are the published ones (atlaslokomotiv.net, cs.wikipedia; each
folder's `SOURCES.md`); where a vlakosimdb body disagrees (the 140 is 11 % and
the 169 3 % too long) its x is scaled to the published body and the scale is
part of the native mapping.

## The kit (`czElectricKit.ts`)

- **`shell(spec)`** lofts a body in plan, as the CD 230's shell does: at every
  height of the profile tables a ring whose sides stand `hw(y)` off the centre
  line and whose ends follow `endPlan(y)` from `tip(y)` - a flat face with
  chamfered corners (169, 110) or the 140's bowed nose.
  The XML's `alongz` gives `tip(y)` (the raked windscreens, the roofs rolling
  over), `alongx` gives `hw(y)` (tumblehome, roof curves) and `alongy` the end
  plan. Each strip between band edges is one leaf per region and band
  (`front`, `rear`, `side right|left`, `band <i>`); a design picks whether the
  corner segment takes the side's or the end's bands (the 140's stripes wrap
  round its nose). `ends`
  draws one end only (the 110's hoods, whose inner ends hide in the cab).
- **`surfacePanel(at, n, outline, d0, d1, uBreaks, vBreaks)`** lays a convex
  (u, v) outline on a surface - `onSide` (u = x) or `onEnd` (u = z) - cut into
  columns at the end plan's corners and into rows where the profile kinks, so a
  window on the raked or rounded face lies on the skin. `surfaceDecal` paints
  one-sided outlines (door seams, stripes); `numberOn` writes the running
  number with `lettering` from `cd163.ts`.
- **`bogie`**: two wheelsets with discs, hubs, axle boxes and coil pairs, plate
  side frames dipping between the axles, bolster coils, motors, brake
  cylinders; wheel radius, wheelbase and frame height per design.
- **`buffers`**: casings, plungers and round or rectangular heads at +-0.875 m,
  a hook and a hanging screw-coupling link.
- **`singleArm`** (from `cd163.ts`) and **`diamond`** (from `cd230.ts`): both keep
  their arm lengths in either pose; the single arm's knee is found by
  intersecting circles about the hinge and the head and points away from the
  hinge (the hinge toward the middle of the roof on two-pantograph locomotives).
  `armMat` paints the single arm's arms in another colour (default the base's
  `pantograph`; the Acela's red).
  Two collectors: the rear (-X) raised to the game's contact wire (5.88 m,
  [animation.md](animation.md)), the front folded, as on the
  CD 230 and 163. The 110 has one, raised.

## The bodies

- **CD 110 / 111 / 210** (`cd110.ts`, the body in `cd110Body.ts`, frame and bogies
  in `cd110Under.ts`, roof in `cd110Roof.ts`, `test/face-cd-110.test.ts`): drawn from
  photographs (`assets/cd-110/PHOTOS.md`), one half turned end for end. Adjoining
  louvred doors along the narrow hoods, the ramped cabinets, the recessed cab door, the
  ribbed sill, the split plough. The 111 has two round lamps over each other each side
  of the hood end, the 110 and 210 one upright lamp. `cd111Blue` is 111 006-3 in CD's
  blue of 2008: white to 1.89 m, light blue to 2.64 m, white to 2.78 m, navy above.
- **CD 123 / 130**: drawn from photographs in modules of its own (`cd130Body.ts`,
  `cd130Under.ts`): the bowed end (the series' cab nose), its lamp moulding, headlamp hood,
  wide buffers and sprung bogies. The 130 has four windows, roof grilles that reach into the
  left wall, single-arm pantographs and a low apron; the 123 three windows and a hatch, planks
  on the roof, diamonds, a winged plough and longer bogies. test/face-cd-130.test.ts guards these.
- **CD 140** (`cd140.ts`, `cd140Body.ts`, `cd140Under.ts`, `cd140Roof.ts`; features checked by
  `test/face-cd-140.test.ts`): drawn from photographs of 140 004. The cab rounded in plan with bent
  screens, the silver whiskers falling in two curves from the waist band, a red rim over the cab;
  one side drawing turned end for end (six portholes, a door at the left, a window at the right);
  the louvred resistor box under both diamonds, spoked wheels, coil and leaf springs.
- **CD 169** (`cd169.ts` with the roof, `cd169Body.ts`, `cd169Under.ts`; features checked by
  `test/face-cd-169.test.ts`): drawn from its type drawing and photographs, not the native. One screen in a
  thin white frame on the long raked nose, a ribbed dark band with four lamps, "ŠKODA", buffer plates with a
  cut corner, an open plough edged in white; the cabs taper to the nose; the skirt rises in arches over the
  bogies; a trapezoid window on every cab side, a door on each driver's left only, the maker's roundel on the
  right; three roof-edge grilles, the resistor box; spoked wheels with white tyres, tall bolster springs.

## Comparison

`czElectricComparison.ts` measures the default build of each design (actual GLB
vertices of named scopes, orthographically projected) against 14 to 16 boxes
per design annotated on the native BMPs (`assets/<folder>/native/landmarks.json`;
the front at the +X end and the +Z side). `pnpm exec tsx
generator/czElectricReport.ts` writes each folder's `COMPARISON.md`; the first
run recorded `native/baseline.json`. Mean absolute errors at this revision:
110 3.1 (its photographs differ from the drawing), 130 1.28, 140 2.03, 169 2.16 percentage points (the 169 follows its type drawing where that contradicts the native); every box is within
its stated tolerance.

## Deviations

- The 110 follows its photographs where the native drawing differs: hoods 1.90 m wide
  (native 2.2 m), the cab roof at 4.02 m (4.4 to 4.5 m), the windows lower to match.
- Standard buffers (0.4 m heads at 1.75 m) where the natives draw them wider
  (not on the 130, whose photographs show 0.67 m plates).
- The 130 and the 140 follow their photographs where they contradict the native drawing (nose band,
  screens, lamps, grilles); the widened tolerances give the reason.
- Not modelled: emblems and lettering other than the running number (except
  on the CD 110 family, the 140 and the 169), cab interiors, cables and hoses (the 140 has its hoses).

## Left out

Archived in the game (`rail-island-webapp/db/archived.json`) and not
converted on request: `cd_110`, `cd_140`, `cd_141`, `cd_141_017` and `csd_131`.

## Tests

`test/czElectrics.test.ts`: the ids, parameters and defaults; for every
parameter combination the length over the buffers, the axle positions, wheel
contact and gauge, the 3.1 m x 4.7 m envelope and 6.5 m operating height, the
triangle budget, and the collectors (two: the rear raised to 5.88 m and the
front folded, level strips; one: raised); constant single-arm arm lengths in
both poses; every native landmark within its tolerance; valid running numbers;
diamond pantographs on the 123 liveries and the breaker on the 210.
The catalog sweep (`test/catalogSweep.ts`) covers the designs with the
others (determinism, flicker, the JS model).
