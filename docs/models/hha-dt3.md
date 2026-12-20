# HHA DT3 (Hamburg U-Bahn)

**Covers** - the Hamburger Hochbahn type DT3 three-car metro unit (1968), a confirmed model on the series kit: the end car, the middle car and the unit, its two versions (the original front and the DT3-E's), the published figures and what still differs.
**Code** - `generator/hhaDt3.ts`, `test/hhaDt3.test.ts`
**See also** - [hha-dt4.md](hha-dt4.md), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/hha-dt3/SOURCES.md`

## The design

`proc-vehicle-hha-dt3` is one series design (`seriesDesign`) with three units:

| unit | what |
|---|---|
| `endCar` (default) | the end car, 14.25 m over its couplers |
| `middleCar` | the middle car, 11.02 m |
| `train` | the unit (`cars` 3, 39.52 m; 2 offered by the kit) |

It is fed from a side conductor rail (`metro: true`): no pantograph. The body is unpainted
stainless steel, ribbed (`fluting`) from the belly up to under the windows, with two red double
sliding doors a side on every car, a narrow window in each leaf; the end car has the cab's side door
behind the face. The roof is plain - no fans or hoods on it - and there are no gangways between the
cars (`noGangways` on the series kit): every car's inner end is a closed wall with no diaphragm, and
the unit's rig hinges the cars with no bellows joint between them.

## Versions (the `livery` parameter)

Each version has its own cab face (`dt3OldFace`, `dt3eFace`) on the same sides:

| value | what |
|---|---|
| `dt3` | the original front: upright and flat with rounded corners, all red over a black grille, three windows - the wide one in the middle under the destination display and a narrow one each side of it - round head lamps and red tail lamps low on the face, the white HHA letters |
| `dt3e` | the DT3-E (modernised 1994 - 2000): the glass-fibre front like the DT4's, a white face framed in red, the big black windscreen surround notched up by the white panel, the lamps in black housings, the red bumper and the HOCHBAHN lettering |

## Figures

From de/en.wikipedia (`assets/hha-dt3/SOURCES.md`): 39.52 m over the couplers, 2.48 m wide,
3.35 m high, 640 kW (213 kW a car here), 80 km/h in service, 46.65 t empty (16.0 t an end car,
14.65 t the middle car), 364 places (131 an end car, 102 the middle car).

## What still differs

- The real unit has four bogies (Bo'Bo'Bo'Bo'); the game couples single cars, so every car keeps
  its own two bogies (the end car's pivots 8.2 m apart, the middle car's 6.68 m).
- Motor bogies of 2.1 m and 2.55 m wheelbase share one wheelbase (2.3 m).
- Window and door positions are measured from two photographs, not a drawing. The original
  front's windows were re-measured on the Landungsbruecken photo: all three panes from 1.86 m to
  2.86 m over the rail, the middle one 1.12 m wide and centred, the narrow ones 0.44 m wide each side
  of it (`DT3_FRONT_PANES`), the destination display (2.94 - 3.13 m) in its own rubber frame over the
  middle pane, the HHA emblem centred under it. The DT3-LZB's square
  lamps, the DT3-DAT's one-piece windscreen and the DT3-N (outwardly a DT3-E) are not drawn apart.
