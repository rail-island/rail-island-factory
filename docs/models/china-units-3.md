# China's units: bodies (3)

**Covers** - how ten more of China's multiple units are drawn, measured from their photographs: the CRH1A and CRH1E, the CRH2E sleeper and the CRH2G, the CRH3A, the CRH5G, the CRH6F, the two power-car trains of around 2000, the DJJ1 "Blue Arrow" and the DJJ2 "China Star", and the CRH380AM-0204 test train - noses, cab faces, liveries, window and door layouts, pantographs.
**Code** - `generator/cnCrh1a.ts`, `generator/cnCrh1aNose.ts`, `generator/cnCrh1aCar.ts`, `test/face-cr-crh1a.test.ts`, `generator/cnCrh1e.ts`, `generator/cnCrh1eNose.ts`, `generator/cnCrh1eCar.ts`, `generator/cnCrh2e.ts`, `generator/cnCrh2eNose.ts`, `generator/cnCrh2eCar.ts`, `test/face-cr-crh2e.test.ts`, `generator/cnCrh2g*.ts`, `test/face-cr-crh2g.test.ts`, `generator/cnCrh3a.ts`, `generator/cnCrh5g.ts`, `generator/cnCrh5gNose.ts`, `generator/cnCrh5gCar.ts`, `generator/cnCrh6f*.ts`, `generator/cnBlueArrow.ts`, `generator/cnChinaStar.ts`, `generator/cnCrh380am.ts`, `generator/cnCrh380amNose.ts`, `generator/cnCrh380amCar.ts`, `generator/cnUnits.ts` (`CN_UNITS`), `assets/cr-*/`
**See also** - [china-trains.md](china-trains.md) (the designs, deviations, tests), [china-units.md](china-units.md) (the first eight units, among them the CRH2A, CRH5A and CR200J these build on), [china-units-2.md](china-units-2.md) (the CR300, CR450 and CRH380B/CL/D), [shinkansen.md](shinkansen.md) (the series kit and its cab faces)

## The CRH1A's body

`proc-vehicle-cr-crh1a` is the set CRH1A-1003 (the former CRH1-003A, 2007), not the CRH1A-A, CRH1B or CRH1E.
`generator/cnCrh1aNose.ts` draws the steep blunt nose as one chart-cut skin: upright coupler cover, plough apron
back to the wheel opening, black mask with the lamp clusters flush in its corners, cap, cab side to the shell seam
3.28 m back. `cnCrh1aCar.ts` has the skirts, window band, doors, ribbed roof, pantograph gear and bogies, `cnCrh1a.ts`
the paint and the train: end cars 26.95 m, others 26.6 m (213.5 m for eight), the pantographs on the Tp cars (2, 7) as
published and photographed, doors alternating ends. All was measured with cameras fitted to eight photographs (about
1 px); numbers stand in the modules. `test/face-cr-crh1a.test.ts` and `test/cnCrh1aNose.test.ts` hold it.

## The CRH1E's body

`proc-vehicle-cr-crh1e` is the original sleeper batch (CRH1-061E ... 080E, CRH1E-1061 ... since 2012; 2009), not
the CRH1E-NG (1229 ...). `generator/cnCrh1eNose.ts` draws the short blunt nose (upright coupler cover, 34 degree
slope, cab shell 4.7 m deep, slanted lamp units, the swirl by "CRH") as one chart-cut skin, `cnCrh1eCar.ts` the
skirts, sleeper band, doors, roof and bogies, `cnCrh1e.ts` the paint and the train: end cars 28.25 m, others 26.6 m
(428.9 m for sixteen), a folded pantograph on car 2 and a raised one on the last but one. All was measured with
cameras fitted to the six photographs together (1 - 3 px); they show the right side only, the left mirrors it.
Triangles: end car 14,923, sleeper 9,296, distant 98 / 90. `test/cnCrh1eNose.test.ts` holds the face.

## The CRH2E's body

The first CRH2E (2121 - 2140, 2008; the set CRH2E-2122), not the train of 2015 - 2017 (2461 on) with the CRH2G's nose.
`generator/cnCrh2e.ts` stands on the redrawn CRH2A (china-units.md): the same shell, skirts to 0.32 m, bogies and stripe.
Its own (`cnCrh2eNose.ts`, `cnCrh2eCar.ts`; heights over the rail, d behind the tip): the lamp eyes 1.0 - 2.05 m back, a
crew door at 7.12 - 7.76 m with grab rails instead of the cab window, the CRH mark ahead of it, the passenger door at
8.53 m, five large windows and a short one (a narrow one more on 2122's right side), the grey equipment cover on the end
car's roof (6.3 - 22.2 m), sleepers with one door and ten compartment windows, black damper boxes over the joints.
Pantographs on the fourth car from either end, the leading one raised. 16 cars in reality, at most eight here: 9,600 kW given as 600 kW a car; 46 t and 45 t are estimated.

## The CRH2G's body

`generator/cnCrh2g.ts`: the cold- and sand-resistant CRH2 of 2015, the set CRH2G-2422, on the CRH2A's body (china-units.md) with a hull of its own
(`cnCrh2gHull.ts`, `cnCrh2gNose.ts`, `cnCrh2gCar.ts`), measured with cameras fitted to five photographs in `assets/cr-crh2g/`. The nose joins at 8.2 m: the
tip 0.85 m up, the oval windscreen 2.6 - 4.86 m back in a dark frame on the grey mask, a crease from the hatch to the cab window, a lip flaring from the
neck to 0.14 m; every paint edge is cut into the skin. Skirts to 0.2 m with openings 0.63 m high, doors in black frames (8.3 - 9.25 m), a door at both ends
of every other car, a louvred roof unit at each car's end away from car 1, pantographs on cars 4 and 6 of eight, the first raised. The intermediate cars'
skirt louvres are guessed. 7,200 kW is assumed (six motor cars of 4 x 300 kW), 900 kW a car. `test/face-cr-crh2g.test.ts` and `cnCrh2gNose.test.ts` hold it.

## The CRH3A's body

`generator/cnCrh3a.ts` (series, paint), `cnCrh3aNose.ts` (one painted surface, `noseChart.ts`) and `cnCrh3aCar.ts`
(skirts, fittings, roof, bogies), the Changchun sets 5230 - 5257, measured with cameras fitted to the four photographs
in `assets/cr-crh3a/`. The bulbous coupler cover hangs over a white skirt that hollows in and flares to a lip 0.2 m over
the rail; the compact windscreen ends 4 m back, the gold panel round the cab side window runs from 2.9 to 6.3 m. White
skirts reach down to 0.28 m, open over the bogies, with brown grilles (louvres on the left). The end cars differ: the
rear one has a narrow pane ahead of its six windows (`rearEnd`). Tests: `test/cnCrh3aNose.test.ts`, `test/face-crCrh3a.test.ts`.

## The CRH5G's body

One of the twelve enhanced sets (CRH5G-5218 - 5229, 2017), with its own nose and body, not the CRH5A's.
`generator/cnCrh5gNose.ts` draws the nose as two cut skins (hull and skirt) with the paint cut into them, traced with
cameras fitted together to four photographs (`assets/cr-crh5g/SOURCES.md`; about 3 cm); its measurements stand
beside the tables. `generator/cnCrh5gCar.ts` draws the skirts, doors, lettering and roof, `cnCrh5g.ts` the paint and
the train: pantographs on the third car and the third from last, the front one raised. 27.6 / 25.0 m over the
couplers, 5,500 kW, 250 km/h, 59 / 56 t a car (about 460 t, estimated from the CRH5A's 451 t). Guessed: the roofs of
the cars no photograph shows. Tests: `test/face-cr-crh5g.test.ts`, `test/crh5gNose.test.ts` (the convex side profile).

## The CRH6F's body

`generator/cnCrh6f.ts` (paint, layout), `cnCrh6fNose.ts` (nose to 5.95 m back, skirt chart) and `cnCrh6fCar.ts` (skirts, roof, fittings); the measurements stand in the modules.
Measured with cameras fitted together to the five photographs in `assets/cr-crh6f/` (0475, 0477, 0418 twice, 0411), 3.3 m wide drawn 3.24 m; livery `jinshan` is CRH6F-0475's.
The nose is a chart cut along its paint, technique and cutter from the CRH380CL ([china-units-2.md](china-units-2.md)); the kit's cab face stays open behind it.
**Still differs**: the intermediate cars' roofs and skirts are read from two oblique views, the pantograph's own car only from afar; the coach numbers (ZE 0475xx) are left out; the empty weights are estimates.

## The DJJ1 Blue Arrow's body

`generator/cnBlueArrow.ts`, matched to the photographs in `assets/cr-blue-arrow/` (power cars 0001A,
0007A and two in Guangshen service, the preserved power car at Huangsha and a preserved driving trailer;
a side elevation sprite of the whole set for the trailers' layout). The set runs as 1M6T: one Zhuzhou
power car, five Changchun coaches and a driving trailer with the same nose at the other end. Built like the
CR200J: the coaches and the driving trailer are one series (`BLUE_ARROW`, unwired), the power car its lead
car (`leadCar`); a train is the power car, `cars` - 2 coaches and the driving trailer, turned. Unit values
`endCar` (power car, the default), `middleCar`, `drivingTrailer`, `train` (`cars` 3 - 7, 4 the default).

- **Measured** with cameras fitted together to four photographs: `cnBlueArrowNose.ts` (surface, paint; `cnBlueArrowMarks.ts` the marks) and `cnBlueArrowCar.ts` (sides, roofs, skirts, bogies) hold the numbers as comments.
- **Nose.** A round bumper with the hatch's joints and a teal line, a straight face with two lamp windows and the emblem, upright windscreens low in a grey canopy that dips round them in a bowl 0.45 m below the panes.
- **Paint.** A navy band (1.38 - 1.70 m) along every car, sweeping down the nose; the Guangshen name 0.48 m high behind its red logo; the red number under the cab's window.
- **Cars.** Power car roof 3.95 m, twelve louvres a side, bogies 10.75 m apart (from their bays); coach roof 4.05 m, one 21 m window band with nine 1.33 m windows; deep skirts between the bogies, slanting at the rear.
- **Differs.** The driving trailer's windows and number, the weights and the axles' places are estimates.

## The DJJ2 China Star's body

`generator/cnChinaStar.ts` (paint, formation: the power car as the end car at both ends, a 25DT trailer between), `cnChinaStarNose.ts` (nose to 6.6 m back), `cnChinaStarCar.ts` (sides, roofs, skirts, bogies) and `cnChinaStarMarks.ts` (the emblem); the measurements stand in the modules.
Measured with cameras fitted together to seven photographs in `assets/cr-china-star/` (power cars 0001A and 0001B); the 3.29 m real width is drawn 3.2 m. The nose is a chart cut along its paint (`noseChart.ts`), the kit's cab face stays open behind it.
**Marks**: the flat bill with its arched cap seam over a flared teal lip; one windscreen in a broad dark grey surround; the blue ending in one smooth bowl; almond lamp covers; the emblem with its characters; the trailers' black window ribbon and oval door windows.
**Differs**: the crowns are grey as in service (seen in one photograph from above); every trailer is RZ1 110978; the bogies, partly the roof line and the 48 t trailer are estimates. Seats: 80 a trailer (726 in nine). Test: `test/face-cr-china-star.test.ts`.

## The CRH380AM

`generator/cnCrh380am.ts` with `cnCrh380amNose.ts` and `cnCrh380amCar.ts` (`proc-vehicle-cr-crh380am`): the CRH380AM-0204, the
CIT500 of 2011, now an inspection train, measured with cameras fitted to `assets/cr-crh380am/`. A deep, full bullet nose 0.13 m
over the rail with a tall oval windscreen, the lamps behind it and two cab side windows in the dark wedge; skirts to 0.2 m, open
over the bogies only; windows that differ by side and car (`carLayout`), a door on the end cars and the fourth; pantographs on the
second and fifth cars, the rear one raised. Its seats are the CRH380A's, so it can run in service. **Not drawn:** the other end's
pointed nose, seen only from far away - both ends carry this one. Test: `test/face-cr-crh380am.test.ts`.
