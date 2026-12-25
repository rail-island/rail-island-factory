# Pioneer Zephyr source references

**Covers** - provenance of the Pioneer Zephyr model (`proc-vehicle-pioneer-zephyr`): photographs, the 1934 drawing and the figures measured from it.
**Code** - `generator/pioneerZephyr.ts`, `generator/pioneerZephyrEnds.ts`, `generator/pioneerZephyrShell.ts`
**See also** - [the reference](../../docs/models/pioneer-zephyr.md)

## Photographs and drawings

From Wikimedia Commons (`pnpm refs:fetch`, at most 1280 px on the long side; the Budd photograph at 1600 px).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-pioneer-zephyr-budd.jpg` | Pioneer Zephyr.JPG | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr.JPG | Edward G. Budd Manufacturing Company, Philadelphia | Public domain | the train as built: the shovel nose, the fluted stainless cars, the 9900 and BURLINGTON lettering |
| `photo-pioneer-zephyr-railway-age-1934-side-and-plan.jpg` | Pioneer Zephyr Railway Age 1934 side and plan.jpg | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr_Railway_Age_1934_side_and_plan.jpg | Budd Company (Railway Age, 14 April 1934) | Public domain | the side elevation and floor plan: car lengths, truck centres, heights, the nose's side profile and plan, the door and window layout |
| `photo-pioneer-zephyr-railway-age-1934.jpg` | Pioneer Zephyr Railway Age 1934.JPG | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr_Railway_Age_1934.JPG | Railway Age | Public domain | the front elevation (two arched grilles, the headlight on top, the window band, the plate) and the photograph of the cab |
| `photo-the-burlington-zephyr-east-dubuque-illinois-loc-image.jpg` | The Burlington Zephyr. East Dubuque, Illinois, LOC image.jpg | https://commons.wikimedia.org/wiki/File:The_Burlington_Zephyr._East_Dubuque,_Illinois,_LOC_image.jpg | John Vachon (Library of Congress, FSA/OWI) | Public domain | **unused**: most likely a sister train (level-slat grilles, other windows, a longer train), not 9900 |
| `photo-burlington-pioneer-zephyr-at-century-of-progress-1934.jpg` | Burlington Pioneer Zephyr at Century of Progress 1934.JPG | https://commons.wikimedia.org/wiki/File:Burlington_Pioneer_Zephyr_at_Century_of_Progress_1934.JPG | Burlington Route (exhibition postcard) | Public domain | the nose and the power car's side in 1934 |
| `photo-pioneer-zephyr-front.jpg` | Pioneer Zephyr Front.jpg | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr_Front.jpg | Charles Peirce | CC BY-SA 2.0 | **not followed**: a later state with twin headlights; the model keeps the 1934 single lamp |
| `photo-pioneer-zephyr-rear.jpg` | Pioneer Zephyr Rear.jpg | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr_Rear.jpg | Charles Peirce | CC BY-SA 2.0 | **not followed for the fittings**: a later state with the lamp fin and PIONEER ZEPHYR on the tail; the shape of the lounge end only |
| `photo-pioneer-zephyr-articulation-photo.jpg` | Pioneer Zephyr articulation photo.jpg | https://commons.wikimedia.org/wiki/File:Pioneer_Zephyr_articulation_photo.jpg | Chicago, Burlington and Quincy Railroad (Gusdorf-Warren Printing Company, Chicago) | Public domain | the articulation joints over the Jacobs bogies |
| `photo-pioneer-zephyr-chicago-2018-front.jpg` | CB&Q Pioneer Zephyr in Chicago MSI 20180808.jpg | https://commons.wikimedia.org/wiki/File:CB%26Q_Pioneer_Zephyr_in_Chicago_MSI_20180808.jpg | Alancrh | CC BY-SA 4.0 | the nose in three-quarter view, restored to 1934: the round plan, the four panes a side, the mesh grilles, the headlight; the model is checked on it with a fitted camera |
| `photo-pioneer-zephyr-chicago-2021-side.jpg` | 20211211 Pioneer Zephyr locomotive.jpg | https://commons.wikimedia.org/wiki/File:20211211_Pioneer_Zephyr_locomotive.jpg | Slambo | CC BY-SA 4.0 | the power car's whole side: heights, the unbroken flutes, the lettering panels two flutes high, doors, the pilot's arch; fitted camera |
| `photo-pioneer-zephyr-chicago-2018-lounge-end.jpg` | CB&Q Pioneer Zephyr observation car 20180808.jpg | https://commons.wikimedia.org/wiki/File:CB%26Q_Pioneer_Zephyr_observation_car_20180808.jpg | Alancrh | CC BY-SA 4.0 | the lounge end restored to 1934: the glazing, the blank panel, the single lamp, the chin, the name running on round the curve; fitted camera |
| `photo-pioneer-zephyr-chicago-2018-jacobs-bogie.jpg` | CB&Q Pioneer Zephyr jacob bogie 20180808.jpg | https://commons.wikimedia.org/wiki/File:CB%26Q_Pioneer_Zephyr_jacob_bogie_20180808.jpg | Alancrh | CC BY-SA 4.0 | the shrouded Jacobs bogie and the joint over it |
| `photo-pioneer-zephyr-chicago-head-on.jpg` | Burlington Zephyr.jpg | https://commons.wikimedia.org/wiki/File:Burlington_Zephyr.jpg | Reinhard Dietrich | CC0 | the nose head on: the grilles' mesh, the plate, the belt, the pilot's foot |

The five Chicago photographs were taken at 960 px on the long side from Commons and show 9900 as restored to its
1934 state.

## Published and measured figures

- **Wikipedia "Pioneer Zephyr"** (infobox): train 197 ft 2 in, body 9 ft 1 1/16 in wide, 12 ft 1 3/16 in high,
  36 in driving and 30 in ride wheels, 208,061 lb, B-(2+2)-2, 72 seats; 600 hp Winton 201-A as built.
- **The Railway Age drawing** (dimensioned): 13 ft 6 in from the tip to the motor truck, 60 ft 8 1/2 in to the
  first Jacobs bogie, 57 ft 8 in between the Jacobs bogies, 53 ft 7 in to the rear truck, 11 ft 5 in beyond it;
  8 ft truck wheelbase. Its pixels (about 21 px/m along, 20 px/m up) give the rest: the nose's side profile
  (pilot tip, belt 0.38 m and window sill 0.70 m behind it, the dome rising to the headlight), and the power car's
  cowl falling to the roof 8.6 - 10.2 m behind the tip. The published 12 ft 1 3/16 in is the cowl's height (3.69 m;
  the trailers' roof 11 ft 2 5/8 in).
- **Cameras fitted to the Chicago photographs** (residuals mostly under 5 px of 960): the plan is an ellipse with no
  flat front; the belt 1.0 - 1.22 m, the fluting to 2.02 m, the window band 2.04 - 2.76 m, the pilot's foot level to
  0.5 m behind the tip, the name's panel 1.6 - 6.45 m ahead of the tail. They stand about 0.1 m higher than the
  drawing's pixels; the model takes heights between the two, so its cowl is 3.77 m.
- **Running number** 9900 (the only set), on the nose; BURLINGTON on the power car, BURLINGTON-ZEPHYR on the
  observation car, as in the 1934 photographs.
