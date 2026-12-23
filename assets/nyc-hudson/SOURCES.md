# NYC J-3a Hudson source references

**Covers** - provenance of the NYC J-3a Hudson model (`proc-vehicle-nyc-hudson`): photographs, published dimensions, measurements and running numbers.
**Code** - `generator/nycHudson.ts` (registered in `generator/usSteam.ts`)
**See also** - [the reference](../../docs/models/us-steam.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`). All show the 1938 Dreyfuss units 5445 - 5454.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-hudson-dreyfuss.jpg` | Hudson locomotive for the New York Central.jpg | https://commons.wikimedia.org/wiki/File:Hudson_locomotive_for_the_New_York_Central.jpg | Robert Yarnall Richie | No restrictions | No. 5453 (Wikipedia's caption): the nose and crest, the pilot's herald and slots, the cab's two windows, the number over the band, the tender's band and lettering |
| `photo-nyc-hudson2.jpg` | NYC Hudson2.jpg | https://commons.wikimedia.org/wiki/File:NYC_Hudson2.jpg | unknown | Public domain | the near-side view: axle spacing, the shelf over the drivers, the skirt's arch behind the last driver, the apron's slanted edge, aluminium drivers with round holes, black truck wheels |
| `photo-ny-worlds-fair-streamlined-hudson-lc-g613-t01-35339-dlc.jpg` | NY Worlds' Fair streamlined Hudson LC-G613-T01-35339 DLC.jpg | https://commons.wikimedia.org/wiki/File:NY_Worlds%27_Fair_streamlined_Hudson_LC-G613-T01-35339_DLC.jpg | Gottscho-Schleisner, Inc. | Public domain | front three-quarter: the nose's size, the crest and the headlight in it, the vent, the pilot's face, herald and slot heights, the ladder |
| `photo-test-run-of-streamlined-20th-century-limited-1938.jpg` | Test run of streamlined 20th Century Limited 1938.jpg | https://commons.wikimedia.org/wiki/File:Test_run_of_streamlined_20th_Century_Limited_1938.jpg | Associated Press | Public domain | front three-quarter at speed: the paint (aluminium pilot and apron, grey casing and nose), the access handles along the shoulder, the cab's band |
| `photo-new-york-central-20th-century-limited-1938.jpg` | New York Central 20th Century Limited 1938.jpg | https://commons.wikimedia.org/wiki/File:New_York_Central_20th_Century_Limited_1938.jpg | Leslie Ragan / New York Central System (?) | Public domain | the colours (the only colour image: greys, the dark blue herald) |

## Published figures

- **Dimensions** - Wikipedia "New York Central Hudson": 4-6-4; 36 in lead wheels, 79 in drivers, 36 in and 51 in
  trailing wheels; 83 ft 7.5 in wheelbase over engine and tender; 97 ft 2 3/8 in long; 10 ft 6 in wide; 15 ft 1 in
  high. NYC Hudson diagrams: 14 ft driving wheelbase, 40 ft 4 in engine wheelbase. Ten J-3a streamlined by Henry
  Dreyfuss in 1938 for the 20th Century Limited.
- **Running number** - 5453, the unit in Richie's photograph.

## Measurements

The cameras of four photographs (Richie's, NYC Hudson2, the test run, the World's Fair) were solved together
from the wheels' published places and the points they share, about 1 px off; heights are anchored on the
published 15 ft 1 in. Source x from the front, y from the rail, z from the centre line, in metres:

- **Axles** - lead 2.5 / 4.85, drivers 6.8 / 8.93 / 11.07 (14 ft), trailing 13.07 / 14.79: the 40 ft 4 in
  engine wheelbase. Engine 16.3 to the drawbar, tender 13.24 (axles 1.94 - 11.69): the published 25.49 m
  wheelbase and 29.6 m over the couplers. The photographs put the cab's rear at about 17.3; the model keeps its 16.2.
- **Nose** - a half ball, axis y 3.05, radius 1.04, centre x 2.2; headlight lens at x 0.76, 0.5 across; the
  fin's edge from (0.87, 3.4) over (1.2, 4.2) to (1.85, 4.53); grille x 2.3 - 2.98, y 4.15 - 4.4.
- **Boiler** - radius 1.04 at the front to 1.12 at the firebox; the casing on it 1.14 wide at y 4.13; running board y 2.6,
  x 2.7 - 8.58, out to z 1.47; skirt's edge y 2.13 to x 10.9, down to 1.24 at 12.35, up to 1.72 at the cab's rear.
- **Shroud** - half width 0.98 at the rail, 1.0 above y 1.17; ears to 1.55 at y 0.92 - 1.17, x 1.81; its top edge from
  y 2.12 (x 1.42) to 2.44 (x 2.2); slots at y 1.22, 0.78, 0.39 (z 0.69 - 0.81); herald 0.62 x 0.4 at y 1.59.
- **Cylinders** - covers at y 1.02 (radius 0.35) and 1.67 (0.29), z 1.18, x 3.2; valve gear frame x 5.97 - 7.5, y to 2.26.
- **Cab and tender** - windows y 2.72 - 3.3, cab side z 1.49, crown 4.42; tender sides z 1.55 from y 0.72 to 3.45, crown
  4.28 (falling over the last 1.6), band y 2.06 - 2.7, stripes at 2.26 - 2.35 and 2.42 - 2.51 with the name between them.
- **Not shown by any photograph** - the tender's rear (ladder, lamp and steps are assumed) and the coal space.
