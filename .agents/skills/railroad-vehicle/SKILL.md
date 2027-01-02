---
name: railroad-vehicle
description: Create or change procedural railway vehicles, including electric and diesel locomotives, multiple units and high-speed trainsets, railcars, coaches and wagons. Make each one recognisable as its real type (front, side, rear) from measured photographs. Apply rail dimensions, triangle budgets, bogie and coupling conventions, pantograph operating poses and headless validation. Use for railway vehicle work in this repository; also use vlakosimdb-transfer when reconstructing a vehicle from that database.
---

# Railroad vehicle

**Covers** - railway vehicle geometry, operating poses and verification.
**Code** - `generator/vehicles.ts`, `generator/cd150.ts`, `generator/cd163.ts`, `generator/cd163Family.ts`, `generator/csdCoaches.ts`, `generator/csdCoachParts.ts`, `generator/bmoCoach.ts`, `generator/cdGreenWhiteCoach.ts`, `generator/wagons.ts`, `generator/wagonParts.ts`, `generator/steamLocos.ts`, `generator/steamLoco.ts`, `generator/steamParts.ts`, `generator/steamGear.ts`, `generator/drVt1816.ts`, `generator/shinkansen0.ts`, `generator/tgvDuplex.ts`, `generator/sliceBody.ts`, `test/models.test.ts`, `test/steam.test.ts`, `test/cd150.test.ts`, `test/csdCoaches.test.ts`, `test/face-*.test.ts`
**See also** - [agent brief](agent-brief.md), [recognisable trains](../../../docs/models/recognisable-trains.md), [vehicle reference](../../../docs/models/vehicles.md), [detailed-vehicle](../detailed-vehicle/SKILL.md) (matching the photos; one subagent per vehicle), [road-vehicle](../road-vehicle/SKILL.md), [vlakosimdb-transfer](../vlakosimdb-transfer/SKILL.md)

This skill follows the repository's road-vehicle workflow, with railway-specific
geometry, dimensions and roof equipment. Keep skill text and repository
documentation in English.

## Budget and model contract

- Aim at about **15,000 triangles per rail vehicle**. A small overflow is fine
  when it keeps a detail that matters (the tests cap it at 16,000); do not
  thin out a fine, visible pattern such as shutter slats just to get under 15k.
- **Trams are the exception**: a street vehicle's budget by length, **6,000 + 500 a
  metre + 1,500 a joint**, at least 10,000 (`streetBudgetOf`, `generator/triangleBudget.ts`):
  13,500 for a 15 m single car, 24,500 for 31 m with two joints, 37,000 for 44 m with six.
  Draw the nose first - its shape against photographs, lamps, screen pillars, wipers,
  mirrors - but leave the saloon between the ends its share: window frames, door leaves,
  roof equipment, bogies and skirts. The hard caps are tested
  (`test/trams.test.ts`, `test/worldTrams.test.ts`; docs/models/world-trams.md
  "Triangle budget"); the interior behind the doors has its own 2,000. There is no file-size budget. Spend detail on the silhouette,
  cab, running gear and recognizable roof equipment; keep round parts as coarse
  as their size allows (small lamps, tanks, axle boxes and pipes 6-12 sides,
  wheels and portholes 16-24), build a coil spring as one lofted tube with a
  top cap only (`coil` in `cd163.ts`), and drop faces hidden inside other parts.
- Use deterministic, non-indexed triangle soups with flat normals stored per
  face. Every component belongs to a meaningful `m.scope(...)`.
- Use stable `veh-` identifiers, never rename shipped models, and register the
  design in `VEHICLES`. Rail catalog entries use `category: "Rail vehicles"`
  and the appropriate group; CD 163 uses `loco`, the CSD coaches `coach`
  (`COACH_CATALOG`), the freight wagons `wagon` (`WAGON_CATALOG`). A wagon's
  load variants are one design with a `cargo` parameter (docs/models/wagons.md).
- State the vehicle's **game properties** on the design: `game: { weight, power,
  maxspeed, accel }` (tonnes, kW, km/h; `accel` always `null`, the game derives it; `null` where none, a coach's power
  0), plus `variants` for liveries or units whose figures differ. The build fails
  without them (docs/models/game-properties.md). Take real figures from the
  vehicle's sources, as the existing designs do.
- Draw every bogie (two or three axles close together) inside `m.bogie(() => ...)`
  and every wheelset in a scope named `wheelset` (or record it with
  `m.axleAt(x, y)`): the bogie becomes its own turning node and the rig's
  `supports` - where the game puts the vehicle on the track - are worked out from
  them (docs/models/vehicle-rig.md). A bogie under an articulated joint names the
  two sections it carries: `m.bogie(fn, { sections: [i, i + 1] })`. Otherwise a
  rigid locomotive or wagon remains one body node. Do not apply the road
  truck/trailer split to a train. If articulation is required, place pivots at
  the actual bogie or coupling rotation centres and verify clearance through the
  intended motion.

## Coordinates and proportions

- Metres, +X forward, +Y up, +Z right. Centre the vehicle across Z and place the
  wheel contact on Y = 0, the top of rail. For a polygonal wheel with a flat
  segment down, use axle height `radius * cos(pi / segmentCount)`.
- Establish length over buffers/couplers, body width and height, track gauge,
  wheel diameter, bogie centres and axle spacing from dependable references.
  Preserve mechanical constraints when a coarse texture suggests otherwise.
- Draw the vehicle to its loading gauge (`loadingGauge` on the design,
  docs/models/loading-gauge.md): the default UIC gauge is 3.1 m wide and 4.7 m
  high for fixed body and roof equipment; North American stock is drawn at its
  real size to the US gauge (3.3 m by 4.95 m), the Shinkansen to 3.3 m by 4.7 m.
  No gauge is wider than the platform edge allows. Evaluate an extended
  pantograph separately against the operating envelope.
- Build the body from measured profiles, not just a rectangular box. Keep cab
  corner chamfers and both upper and lower face slopes where the prototype has
  them. Fit windows, plates, lamps and handrails to the actual supporting plane.
- Distinguish the two sides and both ends: portholes, shutters, doors and markings
  need not be symmetric. Keep wheels, axle boxes and suspension connected.
- Store photos, native source references and provenance under `assets/<name>/`
  (see "Reference images from the internet" below). For vlakosimdb input,
  follow its transfer skill and report measured residuals.
- Follow the livery's paint boundaries, not just the body edges: a colour band
  can step or drop (the CD 150's green skirt is lowered between the bogies).
- A passenger car's opening doors (docs/models/doors.md) open onto the car's
  generic cabin: list every opening door's doorway before the body is drawn
  (`Volume.openings`, `doorways`, `Car.doorways`) so the kit cuts the shell and
  draws the cabin behind it (docs/models/interiors.md); `test/interiors.test.ts`
  fails for a door clip no cabin stands behind.

## Reference images from the internet

Do not model from memory or from one source alone. Before modelling (and when
correcting proportions or livery), download a few reference images and commit
them with the model:

1. Search for at least two or three images: a side view, a front or three-quarter
   view, and ideally a bogie or drawing with dimensions. Prefer Wikimedia
   Commons and other sources with a clear free license (CC0, CC BY, CC BY-SA,
   public domain); note the licence and author for every file.
2. Pick images that match the modelled era and livery (number, emblem, colours).
3. Store them under `assets/<name>/` with descriptive lowercase names
   (`photo-150-222-side.jpg`, `drawing-bogie.png`). Downscale large photos to
   about 1600 px on the long side so the repository stays small.
4. Record each file in `assets/<name>/SOURCES.md`: original title, URL, author,
   licence and what it was used for.
5. Set `references: "<name>"` on the design in `VEHICLES`; the build copies the
   folder's images to `export/refs/<id>/` and the catalog site shows them on the
   model page's **Images** tab.
6. Commit and push the images with the model change (they are source material,
   not generated output).

Files the user uploads to `assets/_tmp/` (an inspiration GLB, a photo) are inputs for one model: `git mv` them into `assets/<name>/` in the same change and list them in `SOURCES.md` too.

If the network or licences make a download impossible, say so to the user and
list the references you would have used.

## Running numbers of Czech locomotives

Czech (and Slovak) traction units carry the CSD scheme valid since 1 January
1988, still used by CD: **`ABC DEF-G`**, a space after the third digit and a
hyphen before the check digit, e.g. `163 244-7`, `150 222-8`.

- **A** - kind of vehicle: 0 unpowered trailer of a unit, 1 electric locomotive
  DC (3 kV), 2 electric locomotive AC (25 kV 50 Hz), 3 multi-system electric
  locomotive, 4 DC electric unit, 5 AC electric unit, 6 multi-system electric
  unit, 7 diesel locomotive, 8 diesel railcar, 9 control car.
- **BC** - with A, the class (`150`, `163`, `754`); a class split by later
  rebuilds is written with a subclass, e.g. 150.2 for the 150 2xx units.
- **DEF** - serial number within the class; standard gauge starts at 001
  (801+ is broad gauge, 901+ and 951+ narrow gauge).
- **G** - check digit over the six digits: from the right, multiply alternately
  by 2 and 1 (rightmost digit by 2), add the digits of the products, and take
  the difference to the next multiple of ten (0 when the sum already is one).
  `163 244`: 8 + 4 + 4 + 3 + (1 + 2) + 1 = 23, so `-7`.

Before 1988 CSD used the Kryspin designation, e.g. `E 499.2` for the class 150:
a traction letter (E electric, T diesel), then the number of powered axles, a
speed code ((digit + 3) x 10 km/h), an axle-load code (digit + 10 t), and after
the dot the series. Newer vehicles also carry the 12-digit UIC/TSI number
(vehicle type, country code 54 for the Czech Republic, the national number and
its own check digit over all eleven digits); the models show the national number.

**Every model shows one full, valid running number** on its plates (side and
front), never just the class: choose a unit that existed in the modelled era
and livery, note it in `SOURCES.md`, keep it in one constant (`CD150_NUMBER`,
`NUMBER` in `cd163.ts`), and test its check digit.

**Coaches and wagons** carry their number on the body side, under the railway's
lettering ("CSD" with the caron, painted, not on plates): a 12-digit UIC number
(`51 54 19-41 068-0`; the check digit uses the same weights over the first eleven
digits) or, for older vehicles, the national number (class, district digit,
serial: `Ddk 6-3777`, no check digit). Prefer a number legible on a photograph of
the type; when none exists, use an illustrative number in the right format and
say so in `SOURCES.md` (`RUNNING_NUMBERS` in `csdCoaches.ts`).

**Variants of one body** (classes, window layouts) are one parametric design with
enum parameters, not separate models: the export holds the default build and the
JS model builds the others (docs/models/parameters.md). Paint schemes of one
locomotive body are a `livery` parameter whose values are data (`Cd163Livery`:
colour bands, optional cab bands, emblems, number); a sister class whose body
differs only in its machine-room sides reuses `cd163Body` with its own layout
rather than copying the builder (docs/models/loco-liveries.md).

## Multiple units and trainsets

A multiple unit, a trainset or a power-car train (an EMU or DMU, a TGV, a
Shinkansen, the VT 18.16) is **one design** whose `unit` parameter picks what is
built; its paint schemes are a `livery` parameter. Model it like this
(`drVt1816.ts`, `shinkansen0.ts`, `tgvDuplex.ts`; docs/models/dr-vt1816.md,
shinkansen-0.md, tgv-duplex.md):

1. **The default `unit` is the motor car that leads the train - its
   "locomotive"**: the power car of a TGV, the end car with the cab of an EMU or
   DMU (`powerCar`, `endCar`, `motorCar`). It is the catalog's thumbnail and the
   car a player places first, so it carries the nose, the cab, the pantographs
   and the running number.
2. **Every other kind of car is a value of `unit`**: the intermediate motor
   cars (a pantograph car where only some motor cars collect current), the
   trailers, and the special trailers when the prototype has them - a driving
   trailer, a first-class car, a dining, bar or buffet car, an end trailer that
   couples to a power car. Name them after their role (`trailer`,
   `pantographCar`, `bar`, `greenCar`), with the class or type in the title
   ("Bar car R4", "Pantograph 26"; a value title is at most 16 characters, the
   game shows it on a button). Add a special car when its body or
   layout differs visibly (windows, doors, roof, equipment), not for interior
   differences alone. A unit whose cars are all motored (the Shinkansen 0
   series) has no trailer value: say so in its document.
3. **The full train is the value `train`**, offered only for cars joined by
   gangways into one unit (an EMU or DMU set, a trainset, a power-car train).
   Never build it by coupling units in multiple cab to cab or by adding ordinary
   coaches or loose trailers that couple with buffers: the player couples those
   by hand. A unit without intermediate cars of its own keeps its fixed length
   (the DB 628: two cars, no `cars` choice); vehicles that only couple, with no
   gangway between them (a railbus and its trailers, a metro's cars), get no
   `train` at all. The `train` value has a `cars` parameter for its
   length (`when: { name: "unit", values: ["train"] }`), counting every vehicle
   including the power or end cars. **Never offer a train longer than the
   prototype's longest real unit, and at most eight cars; default to
   at most four** (four for the TGV Duplex, the Shinkansen 0 series and the VT
   18.16), even when the prototype's usual formation is longer; the full
   prototype formation may still be the reference the formation function is
   tested against. Offer every count from the shortest sensible train up to
   that longest one (the CD 451's four cars, the CD 471's three, the CD 680's
   seven), **odd counts included**: when the prototype pairs its motor cars,
   give the formation rule a group of three (one pantograph car feeding two
   neighbours) rather than leaving the odd lengths out. When you shorten an
   existing train, list the removed counts as `retired` values resolving to
   the longest one left, so saved maps still load. A function `<name>Train(n)` lays out the cars
   front to back - the formation rules (which car goes where, which pair carries
   the pantograph, where the bar car stands) live there, tested - each car's span
   over its coupling planes and whether it is turned; the train is centred on x
   = 0.
4. **The train is one articulated vehicle**: each car a section
   (`articulate` from `tramKit.ts`) hinged at the coupling or joint plane ahead
   of it, a bellows joint over each gap. The rear end car or power car is drawn
   facing +X about its centre and turned (`MeshCore.turned`). Cars with their
   own bogies keep them (two supports a section); an articulated set's shared
   bogie under a joint is one Jacobs bogie carrying both sections
   (`unitBogie(..., { sections: [k, k + 1] })`). Inside the train leave out
   the cars' own gangway frames; keep their couplers.
5. **Every single car stands on its own**: centred between its coupling planes,
   on two bogies (a trailer that rides on Jacobs bogies in the train gets two
   of its own as a lone car), with couplers and gangway frames at its ends, so
   the game can couple single cars in any order and turn them.
   **No running gear of a lone car may reach beyond its body**: the game cannot
   handle a bogie hanging past the car's end when a player couples single cars
   by hand (only the full train, `unit` `train`, is exact). Never stand a lone
   car on its joint bogies' centres. Either give it its own bogie inside each
   inner end, or keep only its own half of each joint's Jacobs bogie - one axle
   under its body half a wheelbase inside the joint (the series kit's `jacobs`,
   `loneJointAxles` in `shinkansen.ts`). Check every lone car's side view and
   test it (`test/loneJacobsCars.test.ts`).
6. **One builder per body, drawn into any builder at any position**: a car is
   a function of its builder and a mapping `X(d)` from the distance d behind
   its +X end to model x, so the lone car, the train and the turned car share
   it. Share the body kit between the cars (the slice body, `sliceBody.ts`, or
   the coach builder, `csdCoachParts.ts`) and the paint between the liveries.
7. **Budgets**: about 15,000 triangles a car, the cap 16,000 a car; the train
   adds them up. The distant model is 100 triangles a car, 300 at most (500 with
   `lodTriangles: 500` for the longest trains); give up the
   intermediate cars' bogies first.
8. **Game properties per value**: the default car's figures on the design, a
   variant for every other car and every train length (and repeated for every
   non-default livery, since variants match the selection exactly; generate
   them in a loop). A train's weight is its cars added up, its power the motor
   cars' sum.
9. **Tests**: every car in every livery (budget, envelope, length over the
   couplers, no coplanar faces), the formation of each train length, the
   sections, hinges, joints and supports, deterministic bytes and the distant
   model of every car and train. Show the user the default car, each other car,
   a short train, and each livery (a contact sheet).

## A rail vehicle must be recognisable

A model that passes the budget and the tests can still look like every other box with two windscreens; that is a
fault, not a style. With the paint removed one must still be able to name it from the front, the side and the rear.
This holds for a locomotive, a unit, a coach and a wagon alike, whatever made the earlier version (a vlakosimdb
transfer copies a 0.1 m/px drawing: right lengths, no face).

1. **References**: at least three photographs of this very type, variant and livery: front, side, and the rear or
   the other end or roof. Look at every old reference first: several showed another vehicle. A sister type, an
   interior or a line view does not count towards the three.
2. **Feature list first**, in the model's section of `docs/models/recognisable-trains.md`, before any code:
   at least three features of the front, two of the side, two of the rear or roof.
3. **Measure**: axles, doors, window widths and pitch, screen edges, lamp centres, paint lines, in px/m. Correct old
   positions where the photograph disagrees; do not preserve an earlier model's mistake.
4. **Its own module, its own face.** A curved, raked, domed or bowed end is a `SeriesCabFace` (`cabNose.ts`), drawn by
   `drawCabFace`, or by `drawFaceOn` (`busFace.ts`) on any body section - never a box kit's front with other numbers.
   Paint of any outline is a `layers` entry, a bumper or visor a `reshape`, anything standing off the skin a
   `fittings`. The shell stops at the face's join (`joinBack` where a door stands close behind).
5. **Triangles in this order**: the front (screen outline, curve and rake; brow or roof dome; lamp shape and panel;
   grille; bumper, buffers, plough; destination display), the side (window rhythm, door type and place, paint
   edges, grilles, corrugation), the rear or the coach end, the roof (real equipment in its real place), the running
   gear as it shows between skirt and rail. Nothing that is invisible at game distance.
6. **No kit default without evidence**: lamp pairs, handrails, buffers, plough, roof boxes, bogie type.
7. **Compare** from the photographs' own angles, feature by feature, then head-on beside three other models of
   its family. Repeat until each listed feature shows.

What carries the identity, by family:

| Family | Front or end | Side | Roof and below |
|---|---|---|---|
| Locomotive | screen outline and pillar, brow, rake above and below the waist, lamp units, plough | cab side window and door, grille or corrugated panel, paint sweep | pantograph type, fairings, bogie frames |
| Unit, railcar | screen surround, display, lamp shape, bumper, coupler cover | window rhythm, door type and place, skirts | air conditioning, exhausts, engine boxes |
| High-speed | nose profile in side view, screen canopy, lamp slits, coupler hatch | how the nose's paint runs back, cab side window, grilles | pantograph well, skirt cut over the bogie |
| Coach | the end wall: gangway bellows, end doors, tail lamps, roof curve over it | window type (depth, bars, frosted), blank panels, door type | roof ribs and ventilators, bogie type, boxes under the floor |
| Wagon | platform, ladder, buffer beam | the vessel or body: ends, seams, saddles, straps, valves, label boards | walkway, domes and hatches, bogie type, brake gear |

### The recognition pass (repeatable)

For "make these models more recognisable", in this order; `agent-brief.md` beside this file is the brief every
vehicle's agent reads, so a later run works to the same rules:

1. Start from the current `master`. List open branches that redraw the same models and leave those models alone.
2. For each model run `check.mts <id> <scratch>/before/<id>` (detailed-vehicle/scripts) and keep the images; write
   the base hashes: `KIT=<shared modules> hash.mts base.txt --kit`.
3. Add a "Not redrawn yet" section per model to `docs/models/recognisable-trains.md`, commit, and only then branch.
4. One agent per vehicle in its own worktree, from that commit: the brief, plus what is wrong with this model today
   and which photographs show it. One vehicle alone is done by the same brief without an agent.
5. The master looks at each comparison sheet beside the photographs and sends the vehicle back with measured points.
6. Merge one by one. The hashes of every design not in the pass must equal the base.
7. Master only, once: the history entries, `pnpm build:models` alone (it is heavy on memory), `build-cache/`,
   `pnpm typecheck`, `pnpm test`, the touched suites by name, `pnpm build`.
8. Send before/after and photo sheets, and list what still differs or was guessed. What the pass taught goes
   into this section in the same change.

What the first pass (nine trains, 2026-12-22) taught; most of it was sent back by the master once:

- **Compare a nose from the photographer's eye level** (`ZOOM=x0,x1,0.8,0.12,-0.6`). The standard three-quarter view
  looks from above and hides a beak that is too thin or a chin that is too high.
- **Seams are hairlines** in a darker shade of the paint under them, not black: a thick black seam reads as a gap.
- **A brow, visor or peak keeps its shade.** A surface leaning outward turns muddy in the render; tilt its normal
  or its slope until it reads as the same paint as its neighbours.
- **Nothing floats.** Look along each plough, step, chin and number plate for a gap or a loose end.
- **Numbers and emblems stay clear** of lamp boxes, seams and handrails, and are never clipped by an edge.
- **One unit, one photograph.** The number, the lettering's colour and the livery come from the same photograph;
  when an old drawing contradicts it (a misread word, a smaller vessel), the photograph wins, and the raster
  comparison of the drawing is loosened or dropped on purpose, with the reason in the document.
- **The type is checked before it is drawn.** A database name may name another vehicle (the "Rah" is a Zagkks).
- **A licence is stated only when it was read** on the file's page; otherwise `SOURCES.md` says it was not checked.
- **Changed defaults are reported.** A different default livery or number changes trains players already own.

What the second pass (the twelve weakest by `quality/scores.json`, 2026-12-22) taught:

- **Fit the cameras.** Solve the cameras of three or four photographs together from known points (wheelsets, rail, door
  edges) and draw the model through the same cameras: outline and paint edges then compare directly, not by eye.
- **Glass is marked, everything else is not named like it.** Every pane material, windscreen included, has `glass: true`; no opaque
  material has `glass`, `windscreen`, `window` or `visor` in its name (`test/glass.test.ts`; call it rim, frame, field).
  Check it for every parameter value, not the default alone.
- **Both ends are looked at.** A locomotive with a different second end (the Class 91's blunt cab) and a driving trailer get
  their own drawing and their own photograph.
- **A paint that no photograph shows is replaced** by the photographed one, and the number with it; tell the user which.
- **Shared colours are shared.** Two engines in one livery (the A3 and A4 in BR green) use the same value.
- **Two branches may add the same kit field.** Git merges both declarations without a conflict: after every merge run the
  typecheck, compare what each means, and keep one declaration and one line in the documents.
- **After a merge read the document's paragraph**, not only the conflict marks: a row-by-row merge leaves half sentences.
- **Tests in small batches** while other agents work: a few files a run, independent runs side by side; a large batch
  loses its workers ("Channel closed") and proves nothing.

What the third pass (twenty-one locomotives drawn without photographs, 2026-12-23) taught:

- **One photographed unit a livery.** Old models mixed a number with another unit's paint, bogies or lamps: choose the unit
  first, then take number, plates, lamps and roof gear from its photographs, and say what a sister unit fills in.
- **Old facts can be wrong too**: wheel diameters, lengths, the bogie count, even the year, weight and power. Check them against
  a dimensioned drawing, and report every changed game figure: trains that players own change with it.
- **Paint is read in shade, not in glare.** A sky reflection makes black look blue and a roof look white: compare several photographs.
- **A unit nobody photographed is drawn from its sisters**, and the document lists which feature comes from which. A photograph
  under copyright may be measured and named in `SOURCES.md`, never stored.
- **A small part's material is checked at its own size**: a plate in a bright material reads as a hole in a black engine.
- **When a module moves out of a registry file, the registry keeps re-exporting its build functions** (`test/designSourceExports.test.ts`).
- **Write for the C++ export from the start** (docs/guide/cpp-transpiler.md): no objects cast to a class (`new Steam({}, xc, m)` draws
  into a builder that exists), no numeric object keys, typed `ReadonlyArray` tables rather than uneven `as const` tuples.

## Trams

- **Not one more generic tram.** Before modelling, list from the photographs at least three features of the
  front, two of the side and two of the tail that tell this tram from its neighbours; check each in the renders.
  Three photographs at least (front, side, tail) of the type itself, not of its interior, line or sister.
- **The ends are curved faces** (`WorldTramSpec.faces`, docs/models/world-trams.md "Curved faces"), never the
  shared front library's tapered box with a glass band round it: the screen's true outline (an oval, a framed pane,
  a mask running into the side windows), the dome or display hood over it, the lamp units, the bumper.
- **The side is its own**: `section` for a tumblehome or a rounded roof edge, `sideWindows` for the real rhythm
  (narrow panes, blind panels, dark pillars, the driver's window), the real door places and paint boundaries.
- **The roof** is a line too: the real units at their real places in their real paint, fairings, the pantograph's section.
- The livery is a photographed one of this vehicle. An older car's round lamps, route box and mouldings are its face.

## Steam locomotives and moving parts

Steam locomotives are a `LocoSpec` drawn by `buildLoco` (`steamLoco.ts`,
docs/models/steam-locomotives.md). A locomotive with a tender is one design with
the `unit` parameter (`locomotive` default, `tender`). Their wheelsets, rods and
valve gear are parts animated by the `running` clip (`steamGear.ts`,
docs/models/animation.md): keep each moving piece in its own z plane, keep
spoke counts so a tyre has twice the spokes in facets, and check posed frames
(`poseGlb`) for flicker as `test/steam.test.ts` does. A long wheelbase rides
turning units - each carrying truck and each engine a rail bogie the game turns
on the track (`turningUnits`, docs/models/steam-locomotives.md "On curves"); a new
locomotive's wheels must pass `test/steamOnCurve.test.ts` (within 0.35 studs of
the track on a 40-stud curve). A rigid vehicle without moving parts stays one body
node plus its bogie nodes.

Other moving parts follow the same pattern: wheels with spokes roll by distance
(`spin` parts and `rollWheels`, `rolling.ts`), and a horse tram's horse is a tree of
`spin` parts whose `trot` clip is a `distance` clip at `ROLLING_SPEED` too
(`horseTram.ts`, docs/models/world-trams.md "The trot"), so the game plays every
such clip by the vehicle's speed and the site's Start/Stop plays it. Keep the clip a
closed loop, the planted feet on the ground without slipping, and check posed
frames for flicker.

## Electric locomotives and pantographs

**An electric locomotive with two pantographs must have one raised and the other
folded in its default displayed operating pose.** A specific user request for a
parked, maintenance or other operating state overrides this default.

1. Identify the source pantograph type and hinge orientation from photographs.
   On CD 150 and CD 163 the lower arm hinges toward the middle of the roof and
   the knee points to the nearer cab end; test it in both poses. Choose which end
   is active from references or operating direction; state the choice. For CD
   163, the rear (-X) pantograph is raised and the front (+X) one is folded.
2. Unfold the linkage around its pivots. Preserve arm lengths and joint
   continuity; do not stretch the folded assembly vertically or move only its
   collector head. Keep insulators and base frames anchored to the roof.
3. Keep the collector strips horizontal and the end horns correctly oriented.
   Check arms, push rods and electrical connections against the roof and each
   other in front, side and three-quarter views.
4. Raise the collector to the game's contact wire, never a height of your own:
   the strips' top at `RAIL_COLLECTOR_TOP` (5.88 m, `generator/collector.ts`;
   a tram's at `TRAM_COLLECTOR_TOP`, 5.50 m), whatever the prototype's line.
   The shared builders default to it; a new builder takes it from there.
   `test/pantographs.test.ts` checks every rail vehicle against it.
5. Draw the raised pantograph as a `liftable` mechanism (`generator/liftable.ts`,
   docs/models/animation.md): a function of the lift from 0 (folded) to 1
   (raised) wrapped in `liftable(m, "pantograph", ...)`, so the game can lower and
   raise it. Draw every arm with `m.rod` (never a `sweep` or `tubeX`, whose end
   rings stay vertical and stretch the arm as it tilts), find the knee by
   intersecting circles at every lift, and draw a push rod with `pushRod`. Reuse
   `singleArm`/`diamond` (`czElectricKit.ts`) or `emuParts.pantograph` when they fit.
   `test/pantographs.test.ts` checks every design folded and raised.
6. Test that there are two pantographs, exactly one raised, one folded, a level
   contact head and connected arms. Check fixed equipment against the 4.7 m
   envelope and the whole model against the separate operating limit (currently
   6.5 m in repository tests). Never weaken the fixed-body check just to let a
   raised collector pass.

## Build and review

1. Read the vehicle references and applicable repository instructions; download
   images from the internet first when `assets/<name>/` has no photos. Inspect
   original XML profiles when available; use native-image measurement tables
   when transferring from vlakosimdb.
2. Implement the design with `sweep`, `loft`, `block`, `slab` and named scopes.
   Keep fitted panels slightly embedded and proud of their support surfaces;
   fix every coplanar-overlap report rather than disabling the build guard.
3. Run `pnpm build:models`. Check the triangle count and inspect
   `export/thumbs/<id>.png`. Render front, side, rear and three-quarter views
   headlessly as needed; use orthographic projection for measurements.
   Send the user the rendered views in the chat (AGENTS.md, "Show the user the model").
4. Add or update meaningful regression checks for the changed geometry and
   operating pose. Run `pnpm typecheck`, `pnpm test` and `pnpm build`.
5. Update `docs/models/vehicles.md`, reference provenance and any relevant
   measurement table. Present the result, validation and remaining uncertainty
   to the user, with links to the views and comparison artifacts.
6. Follow repository Git instructions: commit and push to `master`; do not
   commit generated `export/` or `dist/`. Importing into the game is a separate
   action and requires the user's instruction.

## Low level of detail

Every design needs its own `buildLod` (docs/models/lod.md); a design without one
does not compile. Extend the family's LOD adapter (`generator/lod*.ts`) or build on
the shared kit (`generator/lodKit.ts`): silhouette first, colours as bands, then
windscreens and window bands in `LOD_GLASS` and running gear reaching the rail - never a pantograph, raised or folded; keep every parameter combination within its budget, and review a full/LOD
contact sheet.

## Translations

A new or renamed model, parameter title or value is exported text: finish with the
`translate-text` skill (`.agents/skills/translate-text/`), so all 15 languages are complete
and `pnpm test` (test/text.test.ts) passes. A proper-noun title (a class designation, a
brand) goes to `text/verbatim.json` instead of being translated.
