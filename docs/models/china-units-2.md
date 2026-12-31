# China's units: bodies (2)

**Covers** - how seven more of China's multiple units are drawn, measured from their photographs: the Fuxing CR300AF and CR300BF (250 km/h), the CR450AF and CR450BF prototypes (400 km/h), and the CRH380B, CRH380CL and CRH380D - noses, cab faces, liveries, window and door layouts, pantographs.
**Code** - `generator/cnCr300af*.ts`, `generator/noseChart.ts`, `generator/cnCr300bf*.ts`, `generator/cnCr450af*.ts`, `generator/cnCr450bf*.ts`, `generator/cnCrh380b*.ts`, `generator/cnCrh380cl*.ts`, `generator/cnCrh380d*.ts`, `generator/cnUnits.ts` (`CN_UNITS`), `assets/cr-*/`
**See also** - [china-trains.md](china-trains.md) (the designs, deviations, tests), [china-units.md](china-units.md) (the first eight units: CR400AF/BF, CRH380A, CRH2A, CRH3C, CRH5A, CR200J, CRH6A), [china-units-3.md](china-units-3.md) (the CRH1, CRH2, CRH3A, CRH5G and CRH6F variants, the DJJ1 and DJJ2), [shinkansen.md](shinkansen.md) (the series kit and its cab faces)

## The CR300AF's body

`generator/cnCr300af.ts` (series, paint) with `cnCr300afNose.ts` (the surface and its paint, d behind the tip, on the paint kit `noseChart.ts`) and `cnCr300afCar.ts` (skirts, fittings, roof, bogies), measured with cameras fitted together to seven photographs in `assets/cr-cr300af/` (SOURCES.md); places agree within about 5 cm.
End car 27.525 m, intermediate cars 25.65 m (eight cars 208.8 m), 4.05 m high, 3.36 m wide drawn 3.24 m; the nose joins the body 8.75 m behind the tip. Tests: test/face-cr300af.test.ts.
- **Nose**: a narrow round tip with one closed hatch over the coupler (0.6 - 1.55 m up, 1.55 m wide, split down the middle), creases running back from it that fade before the door, a pale lip low under it. A warm grey chin and flanks, the gunmetal visor edged by a thin red line, the windscreen 1.8 - 4.0 m back, almond headlamps 1.05 - 2.75 m back beside its foot, a lamp window on the crown 4.3 - 4.8 m back.
- **Livery (`blue`, CR300AF-2038)**: the red arrow's point 1.8 m back, its arms parting 4.0 m back round the window band's point; the cab side window a long flat diamond over it, 3.6 - 5.9 m back.
- **Cars**: the end car has one door 9.0 m back, six windows and a blank rear end with "CR"; an intermediate car a door at each end and nine windows. Dark skirts with leaning louvres, open over the bogies in bays raked forward.
- **Still differs**: every intermediate car has the same layout; the underside and the pantograph gear are not visible in the photographs and follow the family; weights are estimates.

## The CR300BF's body

`generator/cnCr300bf.ts` (series, paint) with `cnCr300bfHull.ts` (the nose's surface), `cnCr300bfNose.ts` (its paint and fittings) and `cnCr300bfCar.ts` (skirts, doors, lettering, roof): unit 5038, measured with cameras fitted together to five photographs in `assets/cr-cr300bf/` (SOURCES.md); the outlines agree within about 5 cm.
End car 27.35 m, intermediate cars 25.7 m (eight cars 208.9 m), 4.05 m high, 3.36 m wide drawn 3.24 m; the nose joins the body 8.3 m behind the tip, the leading bogie stands 5.75 m back. Tests: `test/face-cr-cr300bf.test.ts`, `test/cnCr300bfNose.test.ts` (no lump at the tip).
- **Nose**: the tip 1.16 m up on a round closed hatch (0.6 - 1.6 m up), a charcoal canopy in a pale gold border from a broad U on the hatch to the crown 7.7 m back; lamps 0.6 - 1.5 m back beside the emblem, a bolted cowl, a wide low windscreen 1.9 - 3.7 m back, a roof light behind it. Grey sweeps from the skirts down under the nose to a pale plough plate.
- **Livery (`blue`, CR300BF-5038)**: a slim gold wing 1.4 - 6.3 m back with a sharp upper rear corner, all but filled by the drop-shaped cab window; the band's front slants back 4.7 - 6.3 m behind the tip; two gold lines.
- **Cars**: the end car has one door 8.7 m back, six windows and a narrow one ahead of "CR"; an intermediate car a door at each end and nine windows, the fourth (dining) car one door; pantographs on cars 3 and 6 in a low fairing.
- **Still differs**: both end cars have car 8's windows (car 1, first class, has six wider spaced); the dining car's far half follows the CR400BF's; weight and power are estimates.

## The CR450AF's body

`generator/cnCr450af.ts` (series, paint) with `cnCr450afNose.ts` (the surface and its paint, d behind the tip, on `noseChart.ts`) and `cnCr450afCar.ts` (skirts, slashes, fittings, roof, bogies), measured with cameras fitted together to five photographs in `assets/cr-cr450af/` (SOURCES.md); places agree within about 5 cm. End car 28.725 m, intermediate cars 25.65 m (eight cars 211.35 m), 3.85 m high, 3.36 m wide drawn 3.24 m; the nose joins the body 9.1 m behind the tip. Tests: test/face-cr450af.test.ts.
- **Nose**: the chart's columns run along the real folds: the canopy's edge, the lamp panel, the sharp crease under the bright band, the arrow springing from its point 2.07 m back, whose lower edge runs on as the body's widest line. The hollow flank and the undercut face are painted a darker silver, as they stand in shade. A closed coupler cover, a low silver plough under the chin.
- **Paint**: one red line from the cover to the crew door; under it the dark panel with the three-cornered lamp (2.2 - 4.6 m back), a dark window and a louvred one; canopy and panel run on over the roof to 12.5 m and 11.5 m. The red chevron starts 4.2 m back round the window band.
- **Cars**: the end car three windows, a door, four windows; an intermediate car a door at each end in the orange, two windows and seven. Closed skirts to 0.2 m over the rail, ribbed bellows, pantographs on cars 3 and 6 (the rear one raised).
- **Still differs**: every intermediate car has the same layout (the real cars differ); underside, bogies and pantograph gear follow the family; figures 48 / 52 t and 1,500 kW a car are averages.

## The CR450BF's body

`generator/cnCr450bf.ts` (series, paint) with `cnCr450bfNose.ts` (the surface and its paint, d behind the tip) and `cnCr450bfCar.ts` (skirts, fittings, bogies): the only unit, prototype CR450BF-0501, measured with cameras fitted to four photographs in `assets/cr-cr450bf/` (SOURCES.md).
End car 28.75 m, intermediate cars 25.65 m (eight cars 211.4 m), 3.85 m high (estimated), 3.36 m wide drawn 3.24 m; the nose joins the body 9.75 m behind the tip. Tests: test/face-cr450bf.test.ts, test/cnCr450bfNose.test.ts (a smooth silver tip, no lip or cover of its own).
- **Nose**: a navy canopy with a red-edged point over the coupler cover and silver on both sides; in it a rimmed windscreen 3.1 - 5.9 m back standing slightly proud, a lamp window on the crown, pointed headlamps 1.6 m long at its lower corners. The window band runs forward as a wedge from the driver's window to the cover; the gunmetal lower body rises to a shoulder 4.9 m back.
- **Cars**: crew door at 8.1 m, six windows and one passenger door on the end car; a door at each end and nine windows (2 + 7) on an intermediate car; white lines across band and doors at the joints, "CR 450" and the gold name on the end car. Skirts down to 0.22 m hide the bogies, which stand in bays of their own under the floor.
- **Still differs**: every intermediate car has the second car's layout; the cars' own numbers and small notices are left out; the underside, the bogies and the roof gear are not visible in the photographs and follow the family.

## The CRH380B's body

`generator/cnCrh380b.ts` (series, paint) and `cnCrh380bCar.ts` (its own places), unit CRH380B-3632, measured with cameras fitted to nine photographs in `assets/cr-crh380b/` (SOURCES.md); sizes as the CRH3C. Test: `test/face-cr-crh380b.test.ts`.
- **Shared with the [CRH3C](china-units.md#the-crh3cs-body)** (the same within about 2 cm): the hull, the glass oval, collar, hatch, chevron and lip of the nose, the body's section, doors, name, pantograph well.
- **Its own**: a ribbed lens beside a plain panel in each lamp unit, no louvres and no coupler rod; the lounge window 1.25 m longer with five panes; the end car's door 9.5 m behind the tip; bogie openings with a long slant toward the car's end; the CRH mark, louvres and hatches in other places; one air-conditioning unit at the car's end with a grille in each flank.
- **Intermediate cars**: a window and then the door at one end, the door beside the joint at the other; the cars alternate, so that the second and third have their doors together.
- **Still differs**: every intermediate car has the second car's windows; the cars' own numbers, small notices and the buffet car are left out; the end car is 25.675 m where the photographs suggest about 0.15 m more behind the rear bogie.

## The CRH380CL's body

`generator/cnCrh380cl.ts` (series, paint, distant model), `cnCrh380clNose.ts`, `cnCrh380clCar.ts` (sides, skirts, roof) and
`cnCrh380clSkin.ts` (paint cut into a curved skin), unit CRH380CL-5603; the places come from cameras fitted to the photographs in
`assets/cr-crh380cl/` (SOURCES.md). CNR Changchun's 2012 train keeps the Velaro CN's running gear under a nose of its own.

- **Nose**: a round tip about 1 m up, no knob; the coupler hatch is a seam in the same surface. Under it the skirt flares forward to
  a lip and sweeps down to the rail, up over the bogie and on into the cars' skirts. Body joined 9.85 m back.
- **Sides**: plug doors with a 0.51 x 0.95 m oval window, panes in one dark field, the blue band falling to a point under the lamp.
- **Roof**: the second and next-to-last cars carry a 4.39 m high smooth dome beside the pantograph (only the front one raised);
  a two-car train has no such car, its rear end car carries the pantograph. Kept: 27.525 m end car (the photographs suggest about 26.8 m).

## The CRH380D's body

`generator/cnCrh380d.ts` (series, paint, distant model), `cnCrh380dNose.ts` and `cnCrh380dCar.ts` (skirts, lettering, roof), unit CRH380D-1501, measured with cameras fitted to eight photographs in `assets/cr-crh380d/` (SOURCES.md).
End car 27.85 m, intermediate cars 26.6 m (eight cars 215.3 m), 4.1 m high (estimated), 3.36 m wide drawn 3.22 m; the nose joins the body 11.6 m behind the tip. Tests: `test/face-cr-crh380d.test.ts`, `test/cnCrh380dNose.test.ts` (one convex curve from tip to crown).
- **Nose**: a full round coupler cover, only a seam in the surface, tip 0.73 m up; above it one convex slope, 1.7 m back at 2.1 m, 5.8 m back at 3.55 m. The windscreen, its hood with the name and a roof light lie in one dark field with a grey border. A white arch parts it from the cab window, whose dark field runs forward to a point over the headlamp and the LED unit (white ahead, red behind: the pale lens has the tail role).
- **End cars**: the leading one (1501) has its door 11.85 m behind the tip and the name behind it, the rear one (1527) the door at 14.19 m and the name ahead of it. The black band ends 23.77 m back; the CRH mark stands behind it on white.
- **Intermediate cars**: a door at each end, nine windows; flush black ventilation and two round fans on the roof at each joint; brown bellows. Pantographs on the cars next to the end cars, only the rear one raised.
- **Still differs**: every intermediate car has the second car's layout, the dining car too; the cars' own numbers and small notices are left out; bogies and pantograph gear follow the family.
