# TRA Blue Coach

**Covers** - `proc-vehicle-tra-blue-coach`, Taiwan Railway's blue ordinary coaches with opening windows, today the Breezy Blue train between Fangliao and Taitung: the two cars drawn, what makes them recognisable, measures, colours, the distant model, what differs from the real cars and the tests.
**Code** - `generator/traBlueCoach.ts` (layout, livery, distant model, `TRA_BLUE_DESIGNS`), `generator/traBlueCoachBody.ts` (roof, doors, ends, underframe, bogies, marks), `test/face-tra-blue-coach.test.ts`, `assets/tra-blue-coach/`
**See also** - [world-coaches.md](world-coaches.md) (the coach kit), [tra-emd.md](tra-emd.md) (the diesels that pull them), [doors.md](doors.md), [recognisable-trains.md](recognisable-trains.md)

## The prototype

The last ordinary train of blue coaches left Fangliao on 22 December 2020. A number of the cars were repaired, repainted in
the coaches' first blue and returned on 23 October 2021 as a tourist train, whose Chinese name is a pun on "blue-skinned" and
"relief from the blues". It mixes several types; the two drawn are the ones that look least alike.

| `unit` | car drawn | builder | seats | tare | bogies |
|---|---|---|---|---|---|
| `tpk32200` (default) | 40TPK32202, with a guard's compartment | Integral Coach Factory, Madras, 1971 | 68 | 33.6 t | TR-40 |
| `spk32700` | 35SPK32757 | Niigata, Kinki Sharyo or Fuji, Japan, 1970 | 62 | 29.64 t | TR-35 |

Both are 20,000 mm long over the couplers, 2,865 mm wide and 3,953 mm high, and run at up to 100 km/h.

## What makes them recognisable

- Dark cyan blue all over with one white line under the windows, thin white window frames, a grey arched roof.
- A row of box ventilators along the ridge: six small and three long slotted ones on the TPK32200, nine small on the SPK32700.
- TPK32200: two wide double doors a side, set in from the ends, each over a step well that hangs below the body in the body's
  plane; the side folds in under a crease at 1.11 m; windows in rubber beside the doors, sliding ones in white between.
- SPK32700: a hinged door in each corner over two folding steps, sixteen wide windows in one row.
- Both ends: a flat gangway face plate with six lugs before a tan canvas bellows, two red-rimmed tail lamps, a rain pipe down each corner.
- The Taiwan Railway emblem over the number in the middle of each side, a destination board on the line above it.

## Measures

Taken from photographs square on to both sides (35.9 px/m, from the 20 m between the couplings) and from one square on to an
end; `d` in the code is metres from the +X end, which is the toilet's. The guard's compartment of the TPK32200 is at the -X
end. The sides differ: only its +Z side has a window at d 17.6, and the cases under the frame are each side's own.

| measure | value |
|---|---|
| eaves, crown, ventilators' top | 3.22, 3.765, 3.95 m |
| windows' sill and head; white line | 1.945 - 2.685; 1.735 - 1.888 m |
| bogie centres; wheelbase TR-40, TR-35 | 14.0; 2.4, 2.1 m |
| wheel diameter | 0.86 m |

## Colours

The one livery, `breezyBlue`, is the paint of 2021. The blue is read from the sunlit end walls and shaded sides of the
repainted cars; the brighter blue of the last ordinary trains, which the pictures of the ends show, is not offered.

## Doors

The leaves stand 3 cm behind the skin and lap 18 mm behind the jambs. The double doors slide into the wall (`pocket`), the
corner doors swing inward (`swing`). The lower half of a double door, on the step well, is drawn as lines and does not move.

## Deviations

- The game's standard gauge in place of 1,067 mm; the bogies' frames stand outside the game's rails, so they are wider apart.
- Windows are shut. Many photographs show some raised.
- The real recesses of the doors are deeper than the 3 cm drawn.
- Chinese lettering is reduced: the guard's mark has its two characters, the destination board four signs that cannot be read,
  the table of data lines and frames.
- The wheelbase of the TR-40 and the depth of the underframe's cases are read from photographs, not published.
- No train value: coaches are coupled by hand.

## Tests

`test/face-tra-blue-coach.test.ts`: both cars' doors, window counts by side, step wells and crease, ventilators, gangway and
lamps at both ends, wheels on the rail with a facet down, budget and overlaps.
