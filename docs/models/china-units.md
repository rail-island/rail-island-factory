# China's units: bodies

**Covers** - how the first eight of China's multiple units are drawn (the sixteen added later are in [china-units-2.md](china-units-2.md) and [china-units-3.md](china-units-3.md)), measured from its photographs: the Fuxing CR400AF and CR400BF, the CRH380A, CRH2A, CRH3C, CRH5A, the CR200J and the CRH6A - noses, cab faces, liveries, window and door layouts, pantographs.
**Code** - `generator/cnCr400af.ts`, `generator/cnCr400afNose.ts`, `generator/cnCr400afCar.ts`, `generator/cnCr400bf.ts`, `generator/cnCr400bfHull.ts`, `generator/cnCr400bfNose.ts`, `generator/cnCr400bfCar.ts`, `generator/cnCrh380a.ts`, `generator/cnCrh380aNose.ts`, `generator/cnCrh2aTrain.ts`, `generator/cnCrh2aNose.ts`, `generator/cnCrh2aCar.ts`, `generator/cnCrh2a.ts`, `generator/cnCrh3cTrain.ts`, `generator/cnCrh3cNose.ts`, `generator/cnCrh3cCar.ts`, `generator/cnCrh3c.ts`, `generator/cnCrh5a.ts`, `generator/cnCrh5aNose.ts`, `generator/cnCrh5aCar.ts`, `generator/cnCr200j.ts`, `generator/cnCr200jNose.ts`, `generator/cnCr200jCar.ts`, `generator/cnCrh6a.ts`, `generator/cnCrh6aNose.ts`, `generator/cnCrh6aCar.ts`, `generator/cnUnits.ts` (`CN_UNITS`), `test/cnCr400bfNose.test.ts`, `test/face-cr-cr400af.test.ts`, `test/face-cr-cr400bf.test.ts`, `test/cnCrh380aNose.test.ts`, `test/face-cr-crh2a.test.ts`, `test/face-cr-crh3c.test.ts`, `test/face-crh380a.test.ts`, `test/crh5aNose.test.ts`, `test/face-cr-crh5a.test.ts`, `test/face-cr200j.test.ts`, `test/face-cr-crh6a.test.ts`, `assets/cr-*/`
**See also** - [china-trains.md](china-trains.md) (the designs, deviations, tests), [china-units-2.md](china-units-2.md) (the CR300AF, CR300BF, CR450AF, CR450BF, CRH380B, CRH380CL and CRH380D), [china-units-3.md](china-units-3.md) (the CRH1A, CRH1E, CRH2E, CRH2G, CRH3A, CRH5G, CRH6F, DJJ1 and DJJ2), [china-locos.md](china-locos.md) (the locomotives, coach and wagons), [shinkansen.md](shinkansen.md) (the series kit and its cab faces)

## The CR400AF's body

`generator/cnCr400af.ts` (paint, layout), `cnCr400afNose.ts` (the nose to 11.9 m back) and
`cnCr400afCar.ts` (skirts, fittings, lettering, roof, bogies), measured on a line scan and with cameras
fitted together to five photographs (`assets/cr-cr400af/SOURCES.md`); the tables stand in the modules. The
nose is a skin over ten folds (`noseChart.ts`) with the paint cut into it: the capped coupler, the visor in
its thin red line, the large screen, the red wedge running into the stripe. `smart` is the CR400AF-C-2214's
paint on the same nose (the real C has another one), its ribbon on the end cars only. The grille plate
stands over a middle car's end toward the nearer nose, the pantograph (cars 3 and 6 of eight) over the other.

## The CR400BF's body

Measured on the photographs in `assets/cr-cr400bf/` with a camera fitted to each; the figures stand in the modules.
The base type only: the A, B, G and Z sub-types' own details are left out. Cars 27.35 and 25.7 m, bogies 17.5 m apart.
`cnCr400bfHull.ts` is the nose's surface, 10.6 m long: an upright coupler hatch, one convex curve, skirts 0.3 m over the rail.
`cnCr400bfNose.ts` lays the paint on it: the canopy and its border, the lamps, the wing, the drop-shaped cab window, the seams.
`cnCr400bfCar.ts` holds the skirts with their bogie openings, the door windows, the lettering and the roof; every car stands
with its air-conditioning grille toward the nearer end of the train, and in 7 and 8 cars the middle one is the dining car.
Cars 3 and 6 carry the pantographs, the leading one raised; a short train has one. The `red` livery is illustrative
(no photograph shows it). `test/face-cr-cr400bf.test.ts` guards these features, `test/cnCr400bfNose.test.ts` the profile.

## The CRH380A's body

`generator/cnCrh380a.ts` (the cars) and `generator/cnCrh380aNose.ts` (the nose), measured on the
photographs in `assets/cr-crh380a/` (SOURCES.md) with their cameras fitted together, and set to the
published figures: a 26.5 m end car, 25.0 m intermediate cars, 3.7 m high, the 3.38 m body drawn 3.26 m
wide; 17.5 m bogie centres, 2.5 m wheelbase, 860 mm wheels. What it shows, with the measurements, is in
[recognisable-trains.md](recognisable-trains.md) ("cr-crh380a"); this section is the construction.

- **The nose** is a skin of its own from the tip to the join 10.38 m behind it, drawn as the `fittings`
  of a cab face that is itself left open (a flat plane at the join, all `NOSE_HOLE`). Each ring is a
  superellipse round its widest height, its half width, top, bottom and powers smooth (monotone cubic)
  tables of d, drawn into the body's own section over its rear half (its lower edge already over the
  bogie). The module's d is the scale the photographs were measured on; the tip lies at d = `TIP`.
  The paint is a list of layers (silver field, band, panes, stripe, canopy, lamps), each between two edges
  on every ring, cut exactly into the one skin, so nothing lies on it but the lettering, the seam, the
  wipers and two small vents. `test/cnCrh380aNose.test.ts` holds the tip to one convex curve (it was
  once a grey ball on a tube).
- **Skirts.** An apron under the bullet, its front hollow; the body's skirt from the leading bogie's
  opening on. `valance` draws the skirts' upper half over every bogie, its ends slanting down to the
  foot. The bogies' springs reach the belly (`bolster`), not the skirt's low foot.
- **The livery** (unit 2670) and layout: the end car's one door 13.0 m behind the tip, three windows ahead
  of it, the CRH mark and four windows behind it; the intermediate car a door by each end and nine
  windows 1.25 m wide at 1.9 m. The roof is silver with white shoulders. 6068L and the Expo mock-up
  carry the mark ahead of the door.
- **Pantographs**: single arms on cars 4 and 6 of eight (in shorter trains the third car from the end
  and the one two ahead of it), only the rear one raised, over the bogie by the car's rear end.
- **Distant model**: the nose from six rows (the blunt tip, the bonnet, the canopy, the roof) with the
  windscreen as glass, the skirt its own band.

## The CRH2A's body

`generator/cnCrh2aTrain.ts` with its own nose (`cnCrh2aNose.ts`: a measured surface, its paint cut into
it) and cars (`cnCrh2aCar.ts`), measured with cameras fitted to seven photographs in `assets/cr-crh2a/`.
The nose is 8.2 m long: the oval coupler cover, one slope to the canopy (the tail 4.8 m back), a deep blue
crescent under the glass, the hollow flank, the pointed apron under the cover, the cab's window at 5.1 - 5.9 m,
the CRH swirl and letters ahead of the door at 8.3 m. The set is CRH2A-2377 (Motan 2019): a flat roof with two
grey lines, pantographs on cars 3 and 5 of eight, the front one raised. The older drawing in `cnCrh2a.ts`
(a cab face joining 9.2 m back) stays for the CRH2G, which takes its body and layout from it; the CRH2E shares this drawing (`Crh2aNoseOwn`).

## The CRH3C's body

`generator/cnCrh3cTrain.ts` puts a nose (`cnCrh3cNose.ts`) and cars (`cnCrh3cCar.ts`) of its own on the series
kit: a painted hull 7.85 m long, measured with four cameras fitted together (`assets/cr-crh3c/`), with a dark oval of
glass holding a clear lower pane, a grey collar with the upper lamp, slanted lamp units (lamps under one glass,
louvres beside them), the lounge window as one arc to a point, and a lip under the egg-shaped hatch. The cars have
rounded skirts with bogie openings and doors with an oval window; the second and the next-to-last car a dome and a
sunk well for the pantograph. An intermediate car's window field starts 1.65 m further back on its right side.

`generator/cnCrh3c.ts` holds what the CRH trains share: the Velaro CN's lengths and running gear, the CRH paint and the
"Hexie hao" strokes. The nose and car modules also draw the [CRH380B](china-units-2.md#the-crh380bs-body), which passes its
own lamps, lounge window and bogie opening (`NoseLook`) and its own places.

## The CRH5A's body

`generator/cnCrh5a.ts` (paint, train), `cnCrh5aNose.ts` (the nose to 7.4 m back: two skins with the paint cut
into them) and `cnCrh5aCar.ts` (roof, skirts, sides), measured with cameras fitted together to six photographs
(`assets/cr-crh5a/SOURCES.md`); the tables stand in the modules. What the CRH5G shares - lettering, skirts, car
ends, insulators - is drawn by `cnCrh5gCar.ts`. The windscreen lies up to 0.45 m deep between the canopy's
pillars; the skirt ends in front of the leading bogie. The roof is two fairings with lids between them, open
over the resistor and the pantograph; the intermediate cars' roofs stand as on set 5006. A train of two has its
pantograph on the rear car, which no real set has. The eight cars come to 205.1 m, not the quoted 211.5 m.

## The CR200J's body

`generator/cnCr200j.ts` (series, liveries, unit choice), `cnCr200jNose.ts` and `cnCr200jCar.ts`, after `assets/cr-cr200j/`. The two liveries are two real versions,
each with its own body and face: `green` the first, slab-sided one (CR200J-A, 3.105 m wide, FXD1-J0010), `whiteRed` the third, drum-shaped one
(CR200J-C, FXD3-J0271; really 3.36 m wide, drawn 3.24 m so that the handrails stay in the gauge). A short set is the power car (`endCar`, the
coaches' `leadCar`), coaches (`middleCar`) and the control car (`drivingTrailer`) with the power car's nose; 20.0, 25.5 and 27.955 m long, 4.33 and 4.43 m high.
The noses, their paint, lamps and joints were followed with cameras fitted to seven photographs; the measurements are comments in the modules.
**Still differs**: the white sets' control car, seen in no photograph, takes the green one's doors and windows; roof gear between the pantographs,
the coach roofs and the bogies' insides are simplified; one running number is written on every coach.

## The CRH6A's body

`generator/cnCrh6a.ts` (series, livery `crh`, CRH6A-0407's), `cnCrh6aNose.ts` (the cover's closed joint, the lens strip, the paint) and `cnCrh6aCar.ts`
(doors, windows, inscriptions, high-voltage gear), measured with cameras fitted to five photographs in `assets/cr-crh6a/`; the tables stand in the modules.
The nose's surface, canopy, cab window and door, skirts, bogies, hood and joints are the CRH6F's ([china-units-3.md](china-units-3.md)): the two trains share
one body, within 2 cm on every photograph. Two plug doors of 1.3 m a side; pantographs at the front of cars 4 and 6 of eight, the first raised.
**Still differs**: the coach numbers, unreadable, are left out; the roof gear by the pantographs is simplified; the offered lengths stay 4 and 8 cars.
