# Skoda RegioPanter family (CD 640, 650, 660)

**Covers** - the three Czech Railways classes of the Skoda RegioPanter family on the series kit: CD 640 RegioPanter (three cars), CD 650 RegioPanter (two cars) and CD 660 InterPanter (three or five cars); their shared face, body and paint, each class's layouts, figures with sources, photo measurements and what still differs.
**Code** - `generator/skoda7ev.ts` (`CD640_DESIGN`, `CD650_DESIGN`, `CD660_DESIGN`, `PANTER_FACE`), registered in `generator/czModern.ts`; `generator/strokeFont.ts` (the `d` glyph); `assets/cd-640/`, `assets/cd-650/`, `assets/cd-660/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [austria-units.md](austria-units.md) (the Cityjet 4744, built the same way), [czech-emus.md](czech-emus.md), [traffic.md](traffic.md), [../site/openttd-export.md](../site/openttd-export.md)

## The family

| | CD 640 RegioPanter | CD 650 RegioPanter | CD 660 InterPanter |
|---|---|---|---|
| Id | `proc-vehicle-cd-640` | `proc-vehicle-cd-650` | `proc-vehicle-cd-660` |
| Factory type | Skoda 7Ev | Skoda 7Ev | Skoda 10Ev (the long-distance 7Ev) |
| In service | 2012 | 2012 | 2015 |
| Cars | 640 + 642 + 641 | 650 + 651 | 660.0 + 662.0 + 661.0; 660.1 + 662.1 + 064.1 + 662.2 + 661.1 |
| Over the couplers | 79.4 m | 52.9 m | 79.4 m / 132.4 m |
| Power | 2,040 kW | 1,360 kW | 2,040 kW / 2,720 kW |
| Mass | 159.5 t in service | 106.5 t in service | 154 t / 242.3 t empty |
| Seats | 234 (+273 standing) | 140 (+50) | 200 / 350 |
| Doors a side | two a car | two a car | one a car |
| `unit` | endCar, middleCar, train | endCar, train | endCar, middleCar, train |
| `cars` | 3 (no choice) | 2 (no choice) | 3, 4, 5 (default 3) |
| Running numbers | 640 006-3 / 641 006-2 | 650 005-2 / 651 005-1 | 660 002-7 / 661 002-6 |

Figures: cs.wikipedia "RegioPanter" and "InterPanter" (infoboxes): width 2,820 mm, height 4,260 mm (over the
roof equipment), 160 km/h, 3 kV DC and 25 kV 50 Hz, 340 kW a traction motor, every car Bo'2' (one motor bogie
under its cab or front end, a trailer bogie under the other), doors 1,500 mm clear, floor 550 mm at the doors,
one pantograph on one end car (the others fed through a roof cable). The end cars are 26.45 m and the
intermediate cars 26.5 m over the couplers (the 650's 52.9 m halved; 79.4 - 52.9; (132.4 - 79.4) / 3). The
InterPanter's 064.1 middle car has no motor bogie; it is drawn as the 662 (the body is the same).

## Built on

The series kit (`shinkansen.ts`) with a cab face of its own (`seriesCab.ts`), like the OBB 4744: `BASE` holds the
body, the bogies, the windows and doors shared by the three classes; each class is a `ShinkansenSeries` with its
own layouts, its formation (`cars`) and its leading end car (`leadEnd`: the pantograph car's own layout and
paint, the lone end car being the leading one). One livery each (CD's Najbrt scheme), so no `livery` parameter.
No kit change; the stroke font gained the lower-case `d` (an added glyph, no other design affected).

- The pantograph car leads (`endPantograph: "lead"`): one single-arm pantograph over its inner bogie,
  19.6 m behind the tip (raised in the Hodonin and Brno photographs), the knee toward the cab
  (`pantographKneeForward`, the Blansko photograph). The other end car is turned at the rear.
- Bogies: 840 mm wheels, 2.5 m wheelbase; on an end car 2.8 and 22.3 m behind the tip (the front bogie
  partly under the face, `wheelCut`), on an intermediate car 3.4 m in from each end (the Brno viaduct
  photograph).
- Body section: half width 1.41, belly 0.75, skirt 0.42 - 0.6 m, shoulder 3.5 m, crown 3.92 m; roof boxes
  0.3 - 0.34 m over the crown (4.26 m), plain boxes as on the prototype ("not aerodynamically shaped").

## The face (`PANTER_FACE`)

Measured on the head-on 660 103 (Zajeci, 268 px/m from the white cap's foot to its top), the side-on 640 006
(Blansko, 44.8 px/m) and the Brno viaduct 650 (about 17.7 px/m):

- Profile: the navy apron and the coupler recess almost upright to the white cap's foot at 1.11 m (the tip),
  the lamp plates and the blue panel leaning back gently (0.14 m back at 1.61 m, 0.3 m at 2.05 m), the
  windscreen 0.42 - 0.6 m back, the hood 0.81 m back at 3.5 m, rounding over into the roof 2.0 m behind the tip.
- Plan: the white wings round back into the sides (corner radius 0.45 - 0.6 m, 0.45 - 0.6 m deep).
- Paint: the white cap with the navy column between the wings (+-0.84 m, from the windscreen's foot at
  2.05 m over the hood with the top lamp, narrowing to +-0.52 m over the crown), the windscreen
  (2.08 - 2.9 m, +-0.79 m) and the destination display over it, the light-blue panel (1.35 - 2.05 m, +-0.72 m)
  with the CD letters and the number, the lamp plates in the wings (+-0.9 m, the LED head lamp at 1.85 m over
  the round lamp at 1.49 m), the red markers under them, the navy apron, the black anti-climbers (+-1.0 m,
  0.7 - 1.1 m) either side of the coupler recess, the Scharfenberg coupler 0.35 m ahead of the tip and the
  yellow plough under the apron.
- Cab side: the white wing's back edge leaning from 0.4 m (at 1.08 m) to 1.05 m (at 3.09 m) behind the tip;
  the cab window from its raked front edge (0.8 m at 2.14 m, 1.12 m at 3.07 m) to the cab module's seam at
  2.12 m; the thin light-blue line rising across the cab side's blue to the window.

## Sides

Window rows: the high windows over the bogies 1.86 - 2.90 m, the low-floor windows 1.26 - 2.31 m (Blansko and
viaduct photographs, both agreeing within 0.05 m); windows 1.31 - 1.34 m wide at a 1.75 - 1.78 m pitch. Double
plug doors 1.82 m between their navy frames, 0.6 m windows in each leaf (1.31 - 2.30 m); the navy carried up
over the door to the white band.

- RegioPanter end car (640 006 at Blansko, d behind the tip): cab window 0.8 - 2.1, high window 3.33 - 4.63,
  low window 5.07 - 6.40, door 7.20 - 9.02, four low windows 9.39 - 16.05, door 16.42 - 18.24, narrow low
  window 19.03 - 19.66, three high windows 20.77 - 25.5. The 641 / 651 end car the same (viaduct photograph).
- The 650 pantograph car (viaduct photograph): the wheelchair toilet's blank wall behind the first door, a
  narrow and two low windows to the second door, a wide low window behind it.
- RegioPanter middle car (642, not photographed side-on): the end car without the cab, three high windows
  over each bogie - an assumption.
- InterPanter end car (the five-car set on the Svratka viaduct): one door 7.2 - 9.02 m, a narrow window ahead of
  it, four low windows, a narrow one and another low one behind it, three high windows over the inner bogie.
- InterPanter middle car: three high windows, a low one, the door, five low windows, three high windows.

## Paint (CD, Najbrt)

Navy skirt to 0.91 m, light grey line 0.91 - 1.08 m, navy line to 1.23 m, blue to 3.09 m, a white band and white
(light grey) roof above, navy doors and door frames; the yellow first-class line (2.95 - 3.09 m) over the
first-class saloon: on the 640 / 650 pantograph car from the cab to the first door, on the InterPanter's 661
over its low-floor saloon (12.9 - 16.15 m behind the tip) and on its intermediate cars (the 662s). The CD letters
on the cab side 2.6 m behind the tip, the running number on the skirt.

## Budget

| Car | 640 | 650 | 660 |
|---|---|---|---|
| End car (full) | 15,951 | 15,885 | 15,367 |
| Intermediate car | 9,504 | - | 8,892 |
| Full train | 40,398 (3 cars) | 30,946 (2 cars) | 38,626 (3) / 56,138 (5) |
| Distant model, a car / the longest train | 92 - 96 / 296 | 96 / 200 | 92 - 96 / 482 |

The face is the main cost (about 5,000 triangles): the lamp plates are pods, not painted masks, and the cab
side's black surround and the windscreen's black frame are drawn as glass to stay under the 16,000 cap.

## What still differs

- The side lettering "RegioPanter" / "InterPanter" with the panther head and "Ceske drahy" beside the CD
  letters are left out (the triangle budget); the CD logo is drawn as the letters "CD".
- The face's running number loses its space (the kit writes it without spaces); the destination display is dark.
  In a train every car shows the pantograph car's number (the kit draws one number a train).
- The navy column is painted flush between the white wings; on the prototype the wings stand slightly proud
  of it, and from above the navy cap's edges over the crown follow the face's grid (tolerance 0.1 m).
- The roof boxes leave white gaps; on the prototype the roof is almost covered with equipment.
- The RegioPanter middle car's layout is assumed from the end car; the 064.1's lack of a motor bogie is not drawn.
- Both sides of each car are drawn the same; the wheelchair toilet's blank wall may sit on one side only.
- The roof equipment is laid out from the side photographs' silhouettes, not from a drawing.
- The later 650.2 (2021 on) and the regional liveries are not offered.
