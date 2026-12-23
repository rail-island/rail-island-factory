# CD ComfortJet

**Covers** - the CD ComfortJet push-pull set (`proc-vehicle-cd-comfortjet`): what it is built on, its parameters and formation, the published figures, the measurements that matched it to its photographs, its references and what still differs.
**Code** - `generator/cdComfortJet.ts` (registered in `generator/czModern.ts`), `generator/strokeFont.ts` (the glyphs d, e-acute and a-acute for "Ceske drahy"); `assets/cd-comfortjet/`; tables `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`, `generator/factTable.ts`, `generator/linkTable.ts`
**See also** - [austria-units.md](austria-units.md) (the Railjet and the Nightjet, the same Viaggio Comfort body), [shinkansen.md](shinkansen.md) (the series kit), [cz-electrics.md](cz-electrics.md), [vehicles.md](vehicles.md) (the Vectron that hauls it)

## The prototype

Czech Railways' twenty nine-car push-pull sets for 230 km/h, ordered from Siemens Mobility and Skoda
Transportation in 2021 (Siemens' Viaggio Comfort platform; the bodies built in Vienna and Munich, the
cars finished by Skoda in Ostrava) and in service from June 2024 - complete with the driving trailer
from April 2025 - between Prague, Berlin, Hamburg, Vienna, Graz, Villach and Budapest. A set is the
first-class driving trailer Afmpz, the first-class coach Ampz, the restaurant car BRmpz with a
second-class section, the multi-purpose coach Bbmpz, four second-class coaches Bmpz and the end coach
Bdmpz with room for twelve bicycles, where the locomotive couples: a CD class 384 Vectron
(`proc-vehicle-vectron`, its own design, not drawn here).

## Built on

The series kit (`shinkansen.ts`, `seriesCab.ts`), unwired (`traction: "none"`), spread from the
`NIGHTJET` series in `atNightjet.ts` (the kit's drawing of the same Siemens cab car, kept for this model; the
Nightjet itself has its own cab now): the face's profile, plan, lamp housings, the body section, doors and
bogies come from there. Its own:

- **The cab face's paint** (`COMFORTJET_FACE`): the grey beam, the sky blue panel with four dark louvre
  slats in two groups between the lamp housings, the white band (2.06 - 2.44 m) with the CD emblem
  (`cdLogo.ts`, triangulated into convex decals) and the number, navy round the windscreen's dark frame
  and over the cap. The face's grid is coarse (rows only at the profile's and the
  paint's heights, `tolerance` 0.1) to hold the budget with the CD paint's extra boundaries.
- **The cab sides** (`endSweeps`): sky blue ahead of the door, the navy swoosh rising from the face's
  lower corner into the navy line at the door with the white wedge in it (pointed 2.95 m behind the
  tip), the white stripe running from the face's band round the corner up to the cant rail, the black
  field round the cab side window and the small raked wedge behind it.
- **The sides' bands**: white below 1.84 m, the navy line to 1.98 m, sky blue round the window band, the
  white line at the cant rail (3.27 - 3.42 m), a navy roof; on the first-class cars (the driving trailer
  from its window band back, `endBands`, and the Ampz) a yellow line under the white one.
- **Lettering**: "Comfort" in sky blue and "Jet" in navy, the CD emblem with "Ceske drahy" (with its
  diacritics), both reading left to right on either side (`inline`).
- **Layouts** for each car (below), the windowless catering door of the restaurant car painted over
  its leaf's window, and the leading bogie 3.55 m behind the tip (the Nightjet's 4.15 m did not match).

## Parameters

| `unit` | car | seats |
|---|---|---|
| `endCar` (default) | driving trailer Afmpz 80-90 009-2 | 44 |
| `firstClass` | first-class coach Ampz | 55 |
| `restaurant` | restaurant car BRmpz | 26 (and 18 at the tables) |
| `middleCar` | second-class coach Bmpz 20-90 313-1 | 80 |
| `bikeCar` | end coach Bdmpz with the bicycle room | 60 |
| `train` | `cars` 3 .. 8 (default 4) | 130 .. 505 |

`comfortJetTrain(n)` lays the set out front first: the driving trailer, the first-class coach (from four
cars), the restaurant car, second-class coaches and the bicycle coach last, where the Vectron couples. The
real set has nine cars; the game's limit is eight, and the multi-purpose Bbmpz is drawn as a Bmpz (its
side differs only in a few panes). One livery (CD), so there is no `livery` parameter.

## Figures (published)

Siemens' Viaggio Comfort data sheet for CD (2022): 26.85 m driving trailer and 26.50 m coaches over
buffers, 2.825 m wide, 4.05 m high, floor 1.25 m, bogie pivots 19.0 m, SF400 bogies of 2.5 m wheelbase,
920 mm wheels, 230 km/h; tare 53.9 t (driving trailer), 50.8 t (bistro), 49.5 t (coach). CD's
presentation (2024): 555 seats a set (above). Game weights: driving trailer 54 t, restaurant car 51,
first-class coach 50, coach 49.5, bicycle coach 49; power 0.

## Measurements

- **Driving trailer, side** (Praha-Sedlec, CC0; near-affine, 65 px/m along the side between the doors,
  which are the Nightjet control car's 6.25 - 7.25 m and its rear door): the WC's small window 4.65 -
  5.25 m behind the tip (2.36 - 2.72 m high), the window band from 7.95 m - a 1.1 m pane, then seven
  1.75 m panes 1.85 m apart to 22.05 m; the bogies 3.5 and 22.7 m behind the tip (19.2 m apart, the
  published 19.0 m kept); the cab side field 1.0 - 3.0 m, the wedge 3.0 - 4.4 m; "ComfortJet" 9.0 - 11.0 m,
  the emblem and "Ceske drahy" about 19.9 - 21.7 m.
- **Face** (Decin, 80-90 009, about 162 px/m at the windscreen's foot): the white band 2.06 - 2.44 m,
  the navy under the windscreen 2.44 - 2.72 m, the louvre slats at 1.52, 1.67, 1.83 and 1.98 m, the head
  lamp over the tail lamp at 1.98 / 1.68 m (the Nightjet's 1.93 / 1.7 m kept).
- **Coaches**: the Bdmpz at Decin (projective fit on its end, door and far end): door 0.55 - 1.73 m,
  windows from 4.4 m, 1.5 m panes about 1.88 m apart; the door's window 0.32 m wide, 1.65 - 2.87 m; the
  navy line 1.86 - 2.0 m. The Ampz (Sedlec): band from 2.7 m, a short pane and 1.75 m panes 1.85 m
  apart. The BRmpz (InnoTrans 2024, projective fit): catering door 0.45 - 1.6 m, panes 3.1 - 4.9,
  5.45 - 7.2, 7.75 - 9.35, blank 9.4 - 11.9, 11.95 - 13.5, 13.65 - 15.45, then 1.5 m panes from 16.15 to
  22.75 m. The Bmpz keeps the Railjet coach's ten 1.5 m panes 1.88 m apart (no side-on photograph).

## Triangles

Driving trailer 15,460 (cap 16,000), coaches 9,650 - 9,870, a four-car train 43,086, an eight-car train 79,558; the
distant model 100 a car (500 for the longest trains).

## What still differs

- The buffer beam is a plain block: the yellow plough under it, the hoses and the big
  rectangular buffer heads are not drawn.
- The Bmpz window layout is the Railjet coach's, not measured on a side-on photograph; the Bbmpz is
  not drawn separately.
- The restaurant car's service paint is assumed to be the coaches' (the only photograph of the car
  shows the InnoTrans exhibition wrap).
- The cab side window's own frame inside the black field and the bicycle pictogram on the Bdmpz are
  not drawn.
- The texts are not yet translated (the master pass adds them to `text/`).
