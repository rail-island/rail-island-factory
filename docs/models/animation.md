# Animation

**Covers** - animated models: the mesh builder's animation clips and how they reach the GLB and the JS model, what plays each clip (`clipDrives`: a time loop, the distance travelled, a state, a door or a chosen motion), the wind turbine's `wind` clip, the oil pumpjack's `pumping` mechanism, the mine head's `winding` clip, the steam locomotives' `running` clip (wheelsets, rods, Walschaerts valve gear), the `rolling` clip of the wheels with spokes or wheel nuts (`spin` parts), the animal-drawn vehicles' team `gait`, the pantographs as `liftable` mechanisms (`state` clips) and the `rod` primitive they are drawn with, the collector heights they reach (`collector.ts`), the timing contract for consumers, the aircraft's `flaps` and `droop` clips, the site's Start/Stop, Up/Down, gear, flaps and nose buttons and a character's motion buttons, and the tests.
**Code** - `generator/meshCore.ts` (`animate`, `AnimationClipSpec`, `ClipDrive`, `clipDrives`, `tube`, `rod`, `sampleDraw`, `movingPart`, `drawRouted`), `generator/liftable.ts`, `generator/collector.ts`, `generator/cd163.ts` (`pushRod`), `generator/alishanShayGear.ts`, the pantograph builders (`czElectricKit.ts` `singleArm`/`diamond`, `cd150.ts`, `cd163.ts`, `cd230.ts`, `emuParts.ts`, `shinkansen0.ts`, `tramKit.ts`), `test/liftable.test.ts`, `test/pantographs.test.ts`, `generator/industry.ts` (`industrialWind`), `generator/oilWell.ts` (`industrialOilPump`), `generator/pumpjack.ts`, `generator/primaryIndustry.ts` (`windingGear`, `windingRun`), `generator/meshBuilder.ts` (`toGlb`), `generator/threeBuilder.ts` (`toGroup`), `generator/steamGear.ts` (`RunningGear`, `N_SAMPLES`, `RUNNING_SPEED`, `RUNNING_CLIP`), `generator/rolling.ts` (`rollWheels`, `ROLLING_CLIP`, `ROLLING_SPEED`, `ROLLING_SAMPLES`), `MeshCore.spin`, `generator/hullKit.ts` (the `paddle` item, `worldShip`), `generator/cd150.ts`, `generator/photoTrucks.ts`, `generator/busDetail.ts` and `generator/busAssembly.ts` (their rolling wheels), `generator/draftAnimals.ts` (`GAIT_CLIP`, `gaitPose`, `addGait`), `generator/animalTrams.ts` (its wheels), `generator/glbPose.ts`, `generator/propellers.ts`, `src/ModelViewer.tsx`, `src/viewerMotions.ts`, `test/animation.test.ts`, `test/steam.test.ts`, `test/rolling.test.ts`, `test/obb1189.test.ts`, `test/animalDrawn.test.ts`, `test/pumpjack.test.ts`, `test/jsModel.test.ts`
**See also** - [../site/train-parade.md](../site/train-parade.md) (the distance clips drawn as sprites for railisland.com), [steam-locomotives.md](steam-locomotives.md), [doors.md](doors.md) (the `door` clips), [characters.md](characters.md) (the `motion` clips), [lamps.md](lamps.md), [vehicles.md](vehicles.md) (parts), [export.md](export.md), [js-format.md](js-format.md), [industry.md](industry.md), [../site/catalog-site.md](../site/catalog-site.md)

## Clips in the mesh builder

A model with parts (`MeshCore.part`: a node per part, translated to its pivot)
may add **animation clips** with `animate({ name, times, tracks, drive })`: shared
sample times from 0, and per track a part (`node`), a `path` - `rotation`
(x, y, z, w quaternions about the part's pivot), `translation` (the node's
position; at rest, the pivot) or `scale` (x, y, z factors about the pivot; at rest
1, 1, 1: a blur disc growing in) - and one value per time. The call refuses an
unknown part, a part name three.js cannot bind (spaces, dots, colons, slashes,
brackets), a values count that does not match the times and times that do not
start at 0 and rise, and a clip without a valid `drive`.

## What plays a clip

Every clip states what advances it in a consumer, so the game plays any clip without
knowing any model or clip by name:

```ts
type ClipDrive = { drive: "time" } | { drive: "distance"; speed: number } | { drive: "state" } | { drive: "door"; side: "left" | "right" } | { drive: "motion" } | { drive: "flaps" } | { drive: "droop" } | { drive: "spin" };
```

- **`time`** - loop at the clip's own duration, whatever the model does: the wind
  turbine's `wind`, the pumpjack's `pumping`. A consumer may vary phase and rate
  per instance so neighbours do not move in lockstep.
- **`distance`** - one loop covers `speed` x duration metres: play it at
  `timeScale = v / speed` for the model's signed speed `v` in m/s, so it runs
  backwards in reverse and stands still with the vehicle. The steam `running`
  clip is `distance` at `RUNNING_SPEED`.
- **`state`** - a pose between two states, not a loop: time 0 is one state, the
  clip's end the other (a pantograph folded at 0, raised at 1). The consumer
  scrubs the clip to a value it eases itself; the clip says nothing about how fast.
- **`door`** - a state clip of a vehicle's passenger doors on one `side`, shut at
  0 (the rest pose) and open at 1; a drive of its own so that a consumer that moves
  every `state` clip as a pantograph leaves the doors alone
  ([doors.md](doors.md)).
- **`motion`** - a clip a character plays by name when it chooses that motion: the
  avatar's `jump`, `fall` and `sit` ([characters.md](characters.md)). Nothing in the
  model's own movement advances it - not time, distance or a state of the model - so
  a consumer that does not know the clip names, or the drive, must ignore the clip
  (the game's clip controller leaves every unknown drive alone). What the clip's
  samples are says how it plays: one whose last sample repeats its first loops (the
  fall), one that ends near its start plays once (the jump, back to the idle loop),
  one that ends in another pose eases into that end and holds it (sitting down). A
  drive of its own, not `state`, so that a consumer moving every `state` clip as a
  pantograph leaves a character's limbs alone.

- **`flaps`** and **`droop`** - state clips of an aircraft: its flaps from retracted
  (0, the rest pose) to the landing setting (1), and Concorde's nose from raised for
  flight (0, the rest pose) to drooped for the airport (1)
  ([world-aircraft.md](world-aircraft.md)). The consumer scrubs them as a state; drives of
  their own so that a consumer moving every `state` clip as a pantograph leaves them
  alone. The aircraft's propellers turn on a `time` clip, `propellers`.
- **`spin`** - a state clip of everything that turns in the air: a helicopter's
  rotors and every propeller, from stopped (0) to full speed (1, **the rest pose**).
  See "Spin" below.

`animate` refuses any other drive kind. A consumer that does not know a drive must
leave its clip alone, so a new kind never moves a model in an old consumer.

three.js keeps no extras on an `AnimationClip`, so the drives travel beside the
clips by clip name, as **`clipDrives`**: the GLB's scene `extras.clipDrives`
(GLTFLoader: `scene.userData.clipDrives`) and the JS model's `group.userData.clipDrives`.
A model without clips has neither.

- `toGlb` writes each clip as a glTF animation: one SCALAR time accessor (with
  its min and max) shared by a LINEAR sampler per track, channels targeting the
  part nodes. A model without clips has no `animations` key, so every existing
  GLB is byte-identical.
- `toGroup` (the JS model) puts the same clips in the group's `animations` as
  `THREE.AnimationClip`s of `QuaternionKeyframeTrack` and `VectorKeyframeTrack`
  bound to `<part>.quaternion`, `<part>.position` and `<part>.scale` - what GLTFLoader returns
  for the GLB. The three.js namespace handed to an animated model's `build`
  therefore needs those three classes.
- `poseGlb(glb, k)` (`glbPose.ts`) returns the GLB with a clip applied at sample
  `k`, so the tools that read a GLB at rest (coplanar check, stats, renderers)
  can check any frame. The thumbnail, the source tree and the coplanar check of
  the build use the rest pose, sample 0.

## Spin

Every rotor and propeller has a **blur disc**: a thin see-through plate of the blades'
radius, square to the axis they turn about, a few centimetres off the blades' plane
(`blurDisc` in `propellers.ts`, the child node `<part>-disc` of the turning part, pivoted on
its hub; material `blur`, `seeThrough` at opacity 0.22 - transparent and writing no depth in the JS
model, `alphaMode` BLEND in the GLB, [js-format.md](js-format.md)). A helicopter's main rotor draws each blade as
its own child node `rotor-blade-<n>` on the hub.

The clip **`spin`** (drive `spin`, times 0 to 1, `SPIN_SAMPLES` = 8 steps; `spinClip`)
scales every disc from `BLUR_HIDDEN` (0.001: hidden) at and below `BLUR_FROM` = 0.75 up to
full size at 1, and turns each main-rotor blade `BLADE_DROOP` = 3 degrees down at its tip at
0, level at 1. **Time 1 is the rest pose**: a consumer that does not know the drive leaves
the clip alone and shows full speed - the disc over blades turning on their time clip, as
before. A consumer that drives `spin` (the game; the site's Spin up / Spin down buttons)
scrubs it to the speed it eases itself and plays the time clips (`propellers`, `rotor`) at
the same fraction of their rate, so a stopped rotor stands still with its blades drooping
and no disc. The distant levels draw the disc too, standing still (`lodBlurDisc`).
`test/worldAircraft.test.ts` and `test/aircraft.test.ts` check every rotor and propeller has
its disc on the clip, full size at rest and hidden stopped, the droop, and no z-fighting at
rest or stopped.

## The wind turbine

`industry-wind-turbine` is two parts: `tower` and `rotor` (pivot on the hub's
axis, +Z). The `wind` clip turns the rotor one revolution in 6 s, clockwise seen
from the front, sampled at thirds of a turn; drive `time`.

## The oil pumpjack

`industry-oil-pump` (`oilWell.ts`, its mechanism in `pumpjack.ts`) is a conventional beam pump on its well site: the parts
`frame` (the pad, samson post, saddle, gear reducer with its belt guard and motor, ladder,
crank guard, wellhead, power pole and the tank battery), `cranks`
(axle, a crank disc, crank pin and counterweight each side, pivot on the crank
axle above the reducer), `beam` (walking beam, horsehead and the equalizer bar,
pivot on the saddle bearing), `pitman-arms` (both arms, pivot on the crank pin)
`polished-rod` (rod and carrier bar, pivot at its top under the horsehead) and `bridle`
(its two wire lines, pivot where they leave the horsehead's face).

- The clip **`pumping`** is one crank revolution in `PUMP_STROKE` = 6 s,
  `PUMP_SAMPLES` = 48 steps plus the closing sample; drive `time`.
- The rest pose is mid-stroke: the crank pin level ahead of the axle, under the
  equalizer, and the beam level. Per sample the beam's tilt is solved by Newton's
  method so the pitman arm keeps its rest length; the arm is translated with the
  pin and turned to the equalizer, and the polished rod rises and falls by the
  horsehead's arc (its radius times the tilt). The horsehead's face is an arc about
  the saddle, so the bridle always leaves it at the same point, level with the
  saddle: the `bridle` is scaled along y about that point to reach the carrier bar.
- The low-detail build stays one static mesh.

## The mine head's winder

`industry-mine` and `industry-iron-mine` (`primaryIndustry.ts`, `mineHead`, `windingGear`) each draw their fixed site as the part
`site` and the winder as `sheave-a` and `sheave-b` (the two spoked sheave wheels, pivot on
their axles, turning about x), `cage` (the cage at bank, pivot on its floor) and `rope`
(its winding rope, pivot where it leaves the sheave).

- The clip **`winding`** (`WINDING_CLIP`) is one winding cycle in `WINDING_CYCLE` = 40 s,
  sampled every 0.25 s; drive `time`. `windingRun(t)` is the rope's run from bank: 6 s at
  bank, 12 s down `WIND_DEPTH` = 90 m (easing in and out), 6 s at the bottom, 12 s up, 4 s
  at bank.
- The sheaves turn the run over their radius, the second against the first (two cages
  in balance: as one sinks the other, unseen in the shaft, rises); at most about 1.8
  rad between samples, so the interpolation never takes the short way round.
- The cage sinks `CAGE_SINK` = 4.6 m - into the shaft collar, out of sight - and stays
  there while the sheaves run on; the rope's scale along y lengthens it to the cage.
- The low-detail build stays one static mesh.

## The steam locomotives' running gear

`RunningGear` (`steamGear.ts`) turns a spec - wheels (source x, diameter,
spokes), engines (coupled wheels, the main driver, the cylinder, crank radius,
rest phase, Walschaerts or not) - into parts and the clip **`running`**: one
revolution of the reference wheel (the main driver; a tender's first axle) in
`N_SAMPLES` = 48 steps plus the closing sample.

- **Wheelsets** (`wheelset-1`, ...): axle, both wheels (tyre as a `tube`,
  hub, spokes or disc), and on a coupled wheel its crank pin and counterweight;
  the main driver also carries the return crank. Each turns about its axle,
  clockwise seen from the right (rolling forward). A smaller wheel turns
  `d_ref / d` times per cycle, rounded to a whole number of spoke pitches, and its
  tyre has twice the spokes in facets, so the loop closes on an identical pose.
  A wheel with `box` (the JNR C62's Boxpok drivers) draws its spokes broad and
  waisted at mid radius, the openings between them ovals, on a tyre of four facets
  per spoke; with `ovals` (the SNCF 141 R) it is a cast disc pierced by `spokes` oval openings over a dark ground,
  its tyre of two facets per opening; `couplingMat` on the gear paints the coupling rods (C62 2's red ones) and `mainMat` the main rods (the DR 52.80's, red too).
  `leanWheels` on the gear (the Big Boy's sixteen drivers) draws a disc wheel's centre as its two faces only,
  its rim hidden inside the tyre, and hubs and crank pin bosses with 8 sides; off by default. `discOpenings`
  (the Big Boy's 6) draws that many dark lozenges round the hub on each coupled disc wheel's face, a Boxpok
  centre read from afar, 2 triangles each; none by default. `cylinderMat` paints the cylinders, valve chests
  and their block (the body paint by default) and `cylinderCoverMat` the cylinder covers
  (bright steel by default). `discOpeningSides` (the Dreyfuss Hudson's 8)
  draws each opening as a round hole of that many sides at mid radius instead (a Scullin disc's lightening
  holes). `driverMaterial` paints the coupled wheels' centres, counterweights and crank bosses apart from
  the carrying wheels' `wheelMaterial` and `carryingTyreMat` (the Hudson's aluminium drivers behind black truck wheels); the
  steam distant model then draws the drivers' blocks in it too. Both unset by default. `cylinderDressing` (the 4-4-0's brass
  cylinders and steam chests) draws more parts in each horizontal cylinder's scope, so they ride its
  turning unit; none by default.
- **Per engine side** (`-right`, `-left`, plus `-front`/`-rear` on the Mallet):
  `coupling-rod` (translated round the crank circle), `crosshead` (sliding),
  `main-rod`, and with valve gear `eccentric-rod`, `expansion-link` (turning on
  its trunnion), `radius-rod`, `combination-lever`, `union-link` and
  `valve-spindle`. Each rigid link is a part pivoted at one joint, translated and
  turned about Z each sample.
- **Kinematics**: the crank pin runs on its circle (the left side a quarter turn
  behind the right); the crosshead sits a main rod's length from it on the
  cylinder axis (an inclined cylinder's, `cylinder.incline`, runs through the
  driving axle: the Rocket's, without valve gear, its feed pump's ram drawn into
  the crosshead's part by the spec's `crossheadParts`); the expansion-link foot is where a circle about the trunnion
  meets one about the return crank; the combination lever's lean and the spindle's
  position are solved by Newton's method so the radius rod and union link keep
  the lengths they have in mid gear. Every link keeps its length at every sample
  (`solvedPoses`, tested).
- The planes of the motion are fixed outward from the wheel (`Z` in
  `steamGear.ts`): tyre, spokes, counterweights, crank boss, coupling rod, main
  rod and crosshead, return crank, eccentric rod, link, radius rod, lever, union
  link - so no two moving faces share a plane in any frame.
- **Turning units** (`turningUnits`, steamLoco.ts; every long wheelbase,
  [steam-locomotives.md](steam-locomotives.md) "On curves"): each carrying truck
  and each engine with its coupled wheels is drawn by `buildLoco` as a rail bogie
  (`bogie0`, `bogie1`, ...) beside the body. Its wheelsets and rods are drawn by
  `drawUnit` as moving child parts of that bogie (`MeshCore.spin`), and their
  translation tracks are written relative to its pivot, so the game can turn the
  unit on the track and the motion turns with it. The poses are the same as on a
  rigid frame (tested in `test/usSteam.test.ts`).

## The Alishan Shay's geared drive

`proc-vehicle-alishan-shay` ([recognisable-steam.md](recognisable-steam.md), "alishan-shay") has no side rods: `generator/alishanShayGear.ts`
adds the "running" clip itself. One cycle is one turn of the **crankshaft**, 24 samples. The shafts (`crankshaft`, two `slip-shaft-*` on
the body, a `line-shaft-*` in each truck) turn once about x; the four `wheelset-*` turn 14/38 of a turn about z, so the wheels'
geometry repeats 38 or 19 times round and the loop closes; the duration is that part of the circumference at `RUNNING_SPEED`. The
pinions lie behind their axles, where a wheel rolling forward rises, which gives the shafts' direction. Three
`crosshead-*` parts move up and down and three `connecting-rod-*` parts follow them and swing.

## The OBB 1189's rod drive

The rod-driven electric crocodile `proc-vehicle-obb-1189` ([austria-locos.md](austria-locos.md))
plays the steam locomotives' clip name, `running`, by distance at `ROLLING_SPEED`: its wheelsets
and jackshafts turn on their axles, and each side's coupling rod with its bearings
moves as one part round the crank circle without turning, since every pin it hangs on has
the same radius and phase (parallel motion). It is drawn in `generator/atObb1189Gear.ts`, not by `RunningGear`
(tested in `test/obb1189.test.ts`). The SBB Ce 6/8 II (`generator/chCe68.ts`,
`test/face-sbb-ce68.test.ts`) moves the same way: its triangular rod and coupling rods are one part
a side, and its front shaft with the balance weight turns like the jackshaft. So do the slanted and coupling rods of
the RhB Ge 6/6 I (`generator/chGe66.ts`, `test/face-rhb-ge66.test.ts`).

## Rolling wheels

A wheel that is only rings about its axle - a tyre, a disc, a centred hub -
looks the same at any angle, so it is drawn static. A wheel that carries
something the eye can follow round - spokes, wheel nuts - rolls, outside the
steam locomotives (whose `running` clip turns their wheels with the rods):

| Model | What rolls | Nodes |
| --- | --- | --- |
| `proc-vehicle-cd-150` | each wheelset: the axle and both spoked wheels | `wheelset-1` .. `wheelset-4`, children of `bogie0` and `bogie1` |
| `proc-vehicle-tatra-815-tipper`, `proc-vehicle-praga-rv` | each wheel's rim, hub and eight nuts (the Praga's six, with its tread blocks) | `wheel-front-left-spin`, `wheel-front-right-spin`, `wheel-rear-<1, 2>-<left, right>` |
| `proc-vehicle-mercedes-atego-1224` | the same, one rear axle | `wheel-front-<left, right>-spin`, `wheel-rear-1-<left, right>` |
| `proc-vehicle-iveco-daily` | each wheel's rim with its ring of holes and the hub cap | the same |
| the confirmed buses ([buses.md](buses.md)) | each outer wheel's rim, hub and ten nuts (an inner twin is a plain tyre) | `wheel-front-<left, right>-spin`, `wheel-rear-<1, 2>-<left, right>` (the axles behind the steered one, front first; on an articulated bus in its section's node) |
| `proc-vehicle-animal-tram-double-deck` and the other animal-drawn vehicles | each wheelset or carriage wheel: spoked | `wheelset-1`, `wheelset-2` (the double-deck car's single truck, no bogie); each design's own wheel nodes |
| every ship with a `paddle` item (`proc-vehicle-ship-swiss-paddle`, `proc-vehicle-ship-elbe-paddle`, the sternwheeler draft) | each paddle wheel: its two rims, ten floats and shaft; the paddle boxes stay in the hull | `paddle-wheel-0`, `paddle-wheel-1` (a side-wheeler's starboard then port wheel; a stern wheel is `paddle-wheel-0` alone), top-level nodes |

A paddle wheel turns like a wheel rolling on the water, one turn per circumference
sailed (`worldShip` calls `rollWheels` with the wheel's diameter; the hull kit refuses
two wheel sizes on one ship). So the game turns it with the ship's speed and stops it
with the ship, and the model page's **Start** and **Stop** play it like any looping clip.

- **`MeshCore.spin(name, pivot, fn)`** draws `fn` as a part pivoted on the
  wheel's axle, a child node of the part being drawn (a bogie, a steered wheel,
  a truck's `body`) or a top-level node outside any. Like `bogie` it may be
  called inside scopes, and it is a scope of the source tree. Only what turns
  goes in: the CD 150's axle boxes, springs and motors stay in the bogie, a
  truck's plain tyre stays in the node that carries the wheel. A wheelset
  scope drawn inside a spin part is still the carrying part's axle.
- **A steered wheel** steers its own node (`wheel-front-left` about +Y, the
  rig) and rolls a child of it (`wheel-front-left-spin` about +Z), so the two
  turns compose and neither writes the other's rotation
  ([vehicle-rig.md](vehicle-rig.md)).
- **`rollWheels(m, nodes, d)`** adds the clip **`rolling`**: every node turns
  once per cycle about its pivot's +Z, clockwise seen from the right (rolling
  toward +X), sampled at `ROLLING_SAMPLES` = 16 steps plus the closing one;
  duration `pi * d / ROLLING_SPEED`, drive `distance` at `ROLLING_SPEED` = 5 m/s,
  the steam clip's speed. All the nodes of one clip share the wheel diameter `d`.
- The low-detail build stays static.

## The team's gait

Every animal-drawn vehicle's team ([draft-animals.md](draft-animals.md)) is a tree of `spin`
parts per animal - `animal-<n>` the body, its `-head`, `-tail` and per leg an upper part and a
shin - and its clip **`gait`** turns the legs at shoulder, hip, knee and hock in the species'
gait (a trot's diagonal pairs, a camel's pace, a four-beat walk), nods the head, swishes the
tail and lifts each body so the planted feet stand on the ground, every animal at its own phase.
Like `rolling` it is drive `distance` at `ROLLING_SPEED`: one loop is one stride of the
species, so the game plays it at `v / 5` with the vehicle's speed and the planted feet do not
slip; the low detail stays static.

## Pantographs: liftable mechanisms

Every pantograph a design draws raised - the working one; a two-pantograph
locomotive's other stays folded and static - is a **liftable mechanism**
(`liftable.ts`): the builder draws it at any lift from 0 (folded) to 1 (raised)
through the builder it is handed, and `liftable(m, "pantograph", draw)`

1. draws it at `LIFT_SAMPLES` + 1 = 9 lifts into scratch builders of the model's
   class and frame (`sampleDraw`; a `turned` car's frame too);
2. finds each triangle's rigid motion from its raised position to every sample
   (from an orthonormal frame on the triangle) and refuses a piece that stretches;
3. gathers the triangles that move alike into pieces; a piece that never moves
   stays where it is drawn (insulators, base frame, hinge shaft), every other
   becomes a part `pantograph<n>-<k>` (`movingPart`), a child of the part being
   drawn (a car of an articulated train) or a top-level node beside the body as a
   bogie is, pivoted where it moves least - on its hinge for an arm;
4. draws the raised pose for real with each triangle routed to its piece's part
   (`drawRouted`), so the rest pose, the thumbnail and the source tree are the
   raised pantograph;
5. adds the clip `pantograph<n>`: per part its rotation and translation at the 9
   lifts, times 0 .. 1, drive `state`.

A piece moves rigidly only if it keeps its shape, which a `sweep` along x does not:
its end rings stand vertical whatever the arm's slope. The arms are therefore drawn
with **`rod`**, a round rod whose rings stand square to its axis and are oriented
by the axis and +Z alone, so turning it about a Z axis moves it rigidly. A push
rod changes length as the arm lifts, so `pushRod` draws it as the drive's
cylinder and its piston rod, two rods that slide over each other. Each linkage
finds its knee by intersecting circles about the hinge and the head at every lift,
so its arms keep their lengths; the folded pose is the same equations at lift 0.

Each pantograph is 3 to 7 parts. The low-detail build draws no pantograph and
carries no clip ([lod.md](lod.md)). `test/pantographs.test.ts` checks every electric
design: the clips, the rest pose as the last sample, the train at least 0.5 m
lower with every collector folded, no z-fighting folded, nothing at low detail.

### Collector heights

A raised collector touches the game's wire, so every design raises it to one of
two heights over the railhead (`collector.ts`), whatever the prototype's own line:

| Constant | Height | What it is |
| --- | --- | --- |
| `RAIL_COLLECTOR_TOP` | 5.88 m | the underside of the game's contact wire: its centre 8.86 studs over the railhead, 0.08 studs thick, at 1.5 studs a metre - (8.86 - 0.04) / 1.5 |
| `TRAM_COLLECTOR_TOP` | 5.50 m | a tram's collector; the game hangs its trolley wire with its underside here |

The carbon strips' top stands exactly there - every railway locomotive and unit, the
Shinkansen 0 (no longer at its own 5.0 m line) and the TGVs included, every tram at
the tram height - and the builders take no height of their own: `singleArm` and
`diamond` default to the railway one, `emuParts.pantograph`, `cd150.ts`, `cd163.ts`
and `cd230.ts` raise to it, and the trams pass
`TRAM_WIRE`. Each builder keeps its arm lengths and its folded pose, so only how far
it lifts changes. `test/pantographs.test.ts` checks every rail vehicle: the carbon's
top, and the model's, at its wire, and the low detail no higher (it draws no
pantograph at all, [lod.md](lod.md)).

## Timing contract

The clip's duration is the time the reference wheel takes to roll its
circumference at **`RUNNING_SPEED` = 5 m/s** (18 km/h): `pi * d / 5` seconds,
0.88 s for 1.4 m drivers. A consumer plays it in a loop at
`timeScale = speed / 5` (metres per second), and the wheels roll without
slipping at any speed; a stationary vehicle stops the action. The tender variant
runs at the same reference speed, so a locomotive and its tender stay in step.
The clip's `clipDrives` entry states exactly this: `distance` at 5 m/s.

## The site

`ModelViewer` reads the clips of the loaded model (the JS model's
`group.animations`) and sorts them by their drive (`userData.clipDrives`):

- the **looping** clips (time, distance: a steam locomotive's running gear, the
  rolling wheels of the CD 150, the photo trucks and the animal-drawn vehicles, a team's gait) get **Start** and **Stop**. Start plays them in a loop
  through an `AnimationMixer`; Stop halts them where they are, the pose stays;
- the **`state`** clips (the pantographs) get **Up** and **Down**, which move every
  working collector toward raised or folded over 1.5 s from wherever it stands -
  the viewer sets each state action's time from one lift value, as the game drives
  the clip from a state. A model arrives raised, its rest pose;
- an aircraft's **`flaps`** and **`droop`** clips get **Flaps out / Flaps in** and
  **Nose down / Nose up**, over 3 s, eased, from wherever they stand; its node `gear`
  gets **Gear up / Gear down**, which hide and show it as the game does in flight;
- a **character** (a model with a `motion` clip) gets one button per clip
  instead, named after it, and **Stop** ([characters.md](characters.md),
  `viewerMotions.ts`): the `time` and `distance` clips and a closed `motion` clip
  loop, a `motion` clip that returns near its start plays once and hands over to the
  first `time` clip, one that ends elsewhere eases into its end and holds; each
  change cross-fades over 0.25 s, Stop fades back to rest.

A render loop runs only while something moves. Another model or parameter choice
drops the animation. Highlight and picking keep working, on the moved parts. An
electric vehicle stands under the game's wire there, so a raised collector can be
seen touching it ([../site/catalog-site.md](../site/catalog-site.md)).

## Tests

`test/animation.test.ts`: the glTF animation layout, no `animations` key without
clips, the `animate` guards (a missing or invalid drive among them), `clipDrives` in
the scene extras and the JS model's `userData`, the three.js clip driving the part through an
`AnimationMixer`, `poseGlb`, and the `tube` primitive's face orientation.
`test/steam.test.ts`: per design and parameter combination one `running` clip
whose duration follows the reference wheel, every part but `body` animated,
linear samplers on shared times, a closed loop, every wheelset turning forward a
whole number of spoke pitches per cycle; rod lengths kept at all samples; and at
four samples no z-fighting, no wheel below the rail beyond a facet's sagitta, and
the envelope; the clip's `distance` drive at `RUNNING_SPEED`.
`test/rolling.test.ts`: `spin` nests its node in the part being drawn and leaves a
wheelset to the part that carries it; per rolling design and sampled parameter
combination one `rolling` clip on exactly its wheel nodes, turning forward about
+Z only, a cycle per circumference at the steam speed; no z-fighting and no wheel
below its rest at four samples; a JS model steering and rolling a front wheel at
once; plain-wheeled vehicles without the clip. `test/animalDrawn.test.ts`: the gait's drive, closed loop
and planted feet, every species on the ground.
`test/pumpjack.test.ts`: the pitman arm, beam tail and crank keep their lengths at
every sample, the beam rocks both ways and returns, one `time` clip on the five
moving parts (the bridle reaching the carrier bar at every sample), no z-fighting and nothing below ground at every sixth sample, and a
static low-detail build. `test/industry.test.ts`: the mine head's `winding` clip on its
four moving parts, a closed loop, the cage hidden at the bottom of the wind, no
z-fighting at several samples and a static low detail. `test/characters.test.ts`: the avatar's six clips and their
drives, closed loops, the feet on the ground through the walk and the run, and the
site's motion buttons derived from the drives. The catalog sweep (`test/catalogSweep.ts`) checks that every design's JS model builds
the GLB's clips track for track.
