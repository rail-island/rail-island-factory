# Trucks

**Covers** - the procedural European trucks that replace the webapp's hand-authored truck GLBs: the
MAN cistern semi-truck, the 8x4 concrete mixer and the white reefer semi-truck - their references,
dimensions, datums, articulation, budget and deviations.
**Code** - `generator/trucks.ts`, `generator/manTgsMixer.ts`, `generator/manTgsCab.ts` (the mixer), `generator/manTgsTanker.ts`, `generator/manTgs2020Cab.ts` (the cistern), `generator/manTgaReefer.ts`, `generator/manTgaCab.ts` (the reefer), `generator/photoTrucks.ts`, `generator/pragaRv.ts`, `generator/vehicleParts.ts` (`steeredWheels`), `generator/rig.ts`, `generator/meshCore.ts` (`loft`, `sweep`, `slab`, `facets`, `part`), `test/referenceModels.test.ts`, `test/face-mixer-truck.test.ts`, `test/face-cistern-semi-truck.test.ts`, `test/face-reefer-semi-truck.test.ts`, `test/models.test.ts`, `.agents/skills/road-vehicle/SKILL.md`
**See also** - [world-trucks.md](world-trucks.md) (the 100 world trucks on the truck kit), [vehicles.md](vehicles.md) (the American truck, articulation, `sweep`), [vehicle-rig.md](vehicle-rig.md) (steered wheels and the trailer hinge), [skyscrapers.md](skyscrapers.md) (the mesh builder, "Flicker"), [export.md](export.md), [source-tree.md](source-tree.md)

## The designs

| id | title | reference GLB / photos | look | size (L x H x W) | triangles |
|---|---|---|---|---|---|
| `veh-cistern-semi-truck` | Cistern Semi-Truck | `cistern-semi-truck.glb` / `assets/cistern-semi-truck/` | articulated: a copper MAN TGS 18.480 of the 2020 generation and a polished stainless tank trailer on three axles ("The cistern" below) | 14.85 x 3.66 x 2.86 m | about 10,000 |
| `veh-mixer-truck` | Concrete Mixer Truck | `mixer-truck.glb` / `assets/mixer-truck/` | rigid: a white MAN TGS 32.430 8x4 of the 2013 to 2020 face ("The mixer" below) | 9.48 x 3.93 x 2.96 m | about 10,000 |
| `veh-reefer-semi-truck` | Reefer Semi-Truck | `reefer-semi-truck.glb` / `assets/reefer-semi-truck/` | articulated: a white, unbranded MAN TGA with the high roof and a white refrigerated box trailer on three axles ("The reefer" below) | 16.70 x 4.01 x 3.00 m | about 10,000 |

The reference GLBs live in the webapp at `db/trucks/glb/`, with their catalog entries (yaw 180,
articulation node names, speed, weight, power) in `db/trucks/trucks.meta.json`. `TRUCKS` lists the
designs with `TRUCK_CATALOG` (Road vehicles, group `truck`).

## Datums

As every factory vehicle: metres, **+X forward** (the nose at max X, which is what the webapp's
yaw 180 expects), +Y up, centred on z = 0, the wheels standing on y = 0 - a tyre is a 16-gon with a
flat side down, its axle at `r * cos(pi / 16)`. The sizes follow the photographs instead of the
GLBs, within 10% of them per axis; the widths include the mirrors.

| | front axle(s) | rear axle(s) | wheel radius | king pin (trailer pivot) |
|---|---|---|---|---|
| cistern | 6.20 | drive 2.60; trailer -1.95, -3.26, -4.57 | 0.508 | (3.10, 1.15, 0) |
| mixer | 3.23, 1.435 | -1.07, -2.47 | 0.538 | - |
| reefer | 6.78 | drive 3.18; trailer -2.66, -3.97, -5.28 | 0.50 | (3.73, 1.14, 0) |

## Articulation

The two semi-trucks are drawn as two parts, `truck` and `trailer`, the trailer's node translated to
the king pin on the fifth wheel's top (the road-vehicle skill's split). The trailer's underside
(saddle, gooseneck plate) starts 1 cm above the fifth wheel; nothing on the tractor between the fifth
wheel and the cab reaches above it. Swing
clearance, measured in plan from the pivot:

| | trailer front corners | nearest tractor part above the fifth wheel |
|---|---|---|
| cistern | 1.57 m (the valve on the vapour pipes) | 1.88 m (the air lines behind the cab) |
| reefer | 2.02 m (the box) | 2.05 m (the air lines behind the cab) |

What of a trailer hangs below the fifth wheel's top stays outside the circle the tractor's rear
corners sweep about the king pin (`SWING` 1.95 m for the cistern, 1.85 m for the reefer, whose mud flaps reach 1.72 m): the landing
gear of both and the front end of the cistern's side guards. `test/rig.test.ts` swings every semi's trailer to a third,
two thirds and all of its 75 degrees either way and finds no trailer triangle cutting a tractor or
wheel triangle. The webapp's current `articulation` entries name the reference GLBs' own nodes
(`kingpin`, `axle_0`...); a factory GLB has its part nodes and a `rig` naming them
([vehicle-rig.md](vehicle-rig.md)), which the import can read instead.

## Steering

Every truck's steered wheels are parts of their own inside the tractor's (or the mixer's) node,
each turning about its centre ([vehicle-rig.md](vehicle-rig.md)): the semis' front axle, and both
front axles of the 8x4 mixer, whose wheels aim at one turning centre on the line midway along the
rear tandem (wheelbases 5.00 and 3.205 m), the second axle turning less. The mixer is therefore
a `body` part with its four steered wheels inside, no longer a single node. Whatever this file's
comments call +Z, the steered nodes are named as on every road vehicle, in the factory's frame:
`wheel-front-left` at -Z (which the rig lists first), and a positive steering angle turns the
wheels toward -Z, counter-clockwise from above. Each inner wheel locks at 40 degrees, the tyre
clearing the engine block, which stands between the front wheels (1.04 m wide); the semis' trailers swing 75 degrees either way.

## The mixer

`manTgsMixer.ts` (body, chassis, wheels, distant model) and `manTgsCab.ts` draw the truck of
`mixer-1.png`: the raked, rounded screen, the window sill stepping down to the tall black mirrors,
the grille with its chrome wing between slotted corners, the three-part grey bumper with guarded
lamps, the blunt drum rising 11 degrees to its roller ring and mouth, the SEMIX water tank, hopper,
discharge V, folded chute, ladder and platform. The measurements are in the modules' comments; the
cab is painted skins ([world-trucks-detail.md](world-trucks-detail.md)). `test/face-mixer-truck.test.ts`.

## The cistern

`manTgsTanker.ts` (tractor chassis, trailer, wheels, distant model) and `manTgs2020Cab.ts` draw the
truck of `cistern-truck-1.png`: the full-width screen under a navy visor, camera arms instead of
mirrors, the wide grille under a chrome bow, lamps wrapped round the bumper's corners, copper skirts;
the ringed tank mirroring sky and ground, five dome boxes, vapour pipes, hose tubes, placard frames.
Sizes come from that photograph's solved camera (in the modules' comments). The rear, which it does
not show, follows two other tankers. `test/face-cistern-semi-truck.test.ts`.

## The reefer

`manTgaReefer.ts` (tractor chassis, trailer, wheels, distant model) and `manTgaCab.ts` draw a white
MAN TGA 4x2 with the high roof: the visor standing off the screen, the wide slatted grille with its
dipped top edge, the stepped bumper with two intakes and framed corner lamps, three open steps, the
air flaps behind the cab and the deflector; the box with a refrigerating unit, pallet box, spare
wheels and barred doors. Sizes come from three photographs' solved cameras (in the modules'
comments); the trailer follows others of its kind. `test/face-reefer-semi-truck.test.ts`.

## Deviations

- **Cistern**: 0.9 m shorter and 0.4 m lower than its GLB, as measured on the photograph; the door
  reads TGS without its 18.480; the placard frames are blank, as on the photograph. The tank is a 24-gon.
- **Mixer**: smaller than its GLB (4.57 m high, 3.40 m wide), as measured on the photographs.
- **Reefer**: no maker's letters, blank number plates; the lines between cab and trailer end behind
  the cab (they would cross the swing); the mirrors stand 5 cm further in and the deflector ends
  0.2 m further forward than on the photographs.

## Checks

`test/referenceModels.test.ts` holds each truck to its reference's bounding box (10% per axis) and to
the truck budget of **12,000 triangles**; the catalog sweep (`test/catalogSweep.ts`) checks the scopes, the source tree and
z-fighting. Look at a design with a compare render (reference left, procedural right) and at the
trailer swung, per the road-vehicle skill.

## Photo-based rigid trucks

`PHOTO_TRUCKS` in `generator/photoTrucks.ts` adds three original procedural
models to the factory catalog; these are not replacements for shipped IDs.

| id | appearance | triangles | axles |
|---|---|---|---|
| `proc-vehicle-tatra-815-tipper` | faded red Tatra 815, open ribbed tipper bed, tall headboard, spare wheel, round lights and TATRA lettering | 3,658 | 3 |
| `proc-vehicle-praga-rv` | olive three-axle army truck of 1935 with a bonnet and a canvas tilt ("The Praga RV" below) | about 10,000 | 3 |
| `proc-vehicle-mercedes-atego-1224` | blue Atego 1224, light grey curtain body, buckles, rear door hardware, silver cab stripe and front badge | 3,540 | 2 |

All use metres, +X forward, +Y up, +Z right, with 16-sided tyres standing on
y = 0. Each has a rigid `body` and two child front wheel nodes, a 40-degree
inner steering lock, and a wheelbase measured to the centre of the rear axle(s).
The existing truck LOD
recipe is registered for all three. The tipper bed is fixed, not animated.
The wheel nuts roll: every wheel's rim, hub and eight nuts are a `spin` part
(`wheel-rear-<n>-<left|right>` in the body, `wheel-front-<left|right>-spin`
inside each steered wheel), turned by the `rolling` clip by distance travelled;
the plain tyre stays put ([animation.md](animation.md#rolling-wheels)).

The user supplied one three-quarter photograph per model (the Praga RV has its own photographs, below). Reference provenance,
missing photo files and limitations are recorded in each `assets/<name>/SOURCES.md`.
The saved PNGs are explicitly named `model-preview-*`, including a back-face
culled steering-lock render; they are not presented as source photographs.
Additional reference downloads were blocked by the environment proxy. Dimensions
are visual estimates, especially unseen rear details. Materials are solid colour;
fine rust, cloth wrinkles, tyre tread and interiors are simplified or omitted.

## The Praga RV

`generator/pragaRv.ts` draws the truck 4.171 of the museum at Lesany to the maker's dimensioned drawing
(5.68 x 2.00 x 2.50 m, wheelbase 3.10 + 0.92 m; `assets/praga-rv/SOURCES.md`): six round radiator elements in a
painted surround, a bonnet widening to the cab with its louvres, lamps standing free beside it, the tubular bumper
with feelers, a split screen, right-hand steering behind open door windows, a boarded bed with lockers and cans, and
a canvas that sags between its four bows. Twin rear tyres, six holes and six nuts a wheel. Guessed, for want of a
free rear photograph: the rolled-up rear opening, the tail lamps and the rear plate. `test/face-praga-rv.test.ts`.
