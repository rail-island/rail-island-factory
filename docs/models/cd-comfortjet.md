# CD ComfortJet

**Covers** - the CD ComfortJet push-pull set (`proc-vehicle-cd-comfortjet`): what it is built on, its parameters and formation, the published figures, the measurements that matched it to its photographs, its references and what still differs.
**Code** - `generator/cdComfortJet.ts` (registered in `generator/czModern.ts`), `generator/cdComfortJetNose.ts` (the cab face and the gear under it), `generator/cdComfortJetCar.ts` (sides, roof, ends, skirts, bogies), `generator/strokeFont.ts` (the glyphs d, e-acute and a-acute for "Ceske drahy"); `assets/cd-comfortjet/`; tables `generator/capacity/railUnitsB.ts`, `generator/openttdTable.ts`, `generator/factTable.ts`, `generator/linkTable.ts`
**See also** - [austria-units.md](austria-units.md) (the Railjet and the Nightjet, the same family with other faces), [shinkansen.md](shinkansen.md) (the series kit), [cz-electrics.md](cz-electrics.md), [vehicles.md](vehicles.md) (the Vectron that hauls it)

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

The series kit (`shinkansen.ts`, `seriesCab.ts`), unwired (`traction: "none"`), with its own body figures,
cab face and bogies; nothing is shared with the OBB Nightjet's control car.

- **The cab face** (`COMFORTJET_FACE`): the nearly rectangular two-pane windscreen, the white panel with
  the emblem and the number, the V-shaped grille between the tall lamp units, the head lamp's panel, and
  as separate parts the buffers, screw coupling, brake hoses, steps and yellow snowplough.
- **The sides** (`carFittings`): the navy swoosh with the white wedge, the cab side window in its dark
  field, displays, plates, lettering reading left to right on either side, the yellow first-class line.
- **The roof** (`ROOF`): flat slatted flanks up to a corner and a nearly flat crown, passed to the kit as
  `tiltSection.roof`; the louvred air-conditioning panel. **The doors**' pictograms are `leafShapes`.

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

Three cameras (Decin, InnoTrans, Praha-Sedlec) are solved together on the driving trailer and one each on
the BRmpz (InnoTrans) and the Bdmpz (Decin); the tables with every figure are the constants and comments of
the two modules. The Bmpz and the Ampz share the pane rhythm read at Sedlec and Copenhagen.

## Triangles

Driving trailer 15,626 (cap 16,000), coaches 10,260 - 10,460, a four-car train 45,158; the
distant model under 100 a car (500 for the longest trains).

## What still differs

- The Bbmpz is not drawn separately; the BRmpz's service paint is assumed to be the coaches' (its only
  photographs show the InnoTrans exhibition wrap).
- The bogies are drawn from the parts the photographs show under the skirts; the frame's inside is assumed.
