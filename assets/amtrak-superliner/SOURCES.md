# Amtrak Superliner source references

**Covers** - provenance of the Amtrak Superliner model (`proc-vehicle-amtrak-superliner`): the user's reference, photographs, the measurements taken from them and published dimensions.
**Code** - `generator/usSuperliner.ts`, `generator/usSuperlinerShell.ts`, `generator/usSuperlinerPaint.ts`, `generator/usSuperlinerEnd.ts`, `generator/usSuperlinerUnder.ts`
**See also** - [the reference](../../docs/models/us-carbodies.md)

## The user's reference

| file | origin | use |
|---|---|---|
| `user-screenshot-superliner.png` | a phone screenshot of an image search (US Train Travel Guide, Fox News, Seat 61 results) sent by the user in the chat, 5 November 2026; the photographs' own licences are not stated | reference only: the Phase IV stripes (two red lines over the blue band under the upper windows, a red line low), the fluted lower body, the window rows of both decks, the door, the low floor's skirt between the trucks |

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), scaled to 1600 px or less on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-amtk-34515.jpg` | AMTK 34515.jpg | https://commons.wikimedia.org/wiki/File:AMTK_34515.jpg | Wheresmything | CC BY-SA 4.0 | the coach's right side, nearly side-on (Phase IVb): the main measured view - window rows, door, grille, lockers, stripes, the low floor; the running number 34515 |
| `photo-superliner-48142611.jpg` | Superliner (48142611).jpg | https://commons.wikimedia.org/wiki/File:Superliner_(48142611).jpg | Mike Knell from Zurich, Switzerland | CC BY-SA 2.0 | a sleeper's right side, nearly side-on (Phase IV): the sleeper's roomette, stairwell and bedroom windows, the lower deck, door and grille |
| `photo-amtrak-34122-at-sanford.jpg` | Amtrak 34122 at Sanford.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_34122_at_Sanford.jpg | WillMcC | CC BY-SA 4.0 | the end of coach 34122: the roof's section and corners, the diaphragm's face plate with the end door's window, collision posts, red markers, end sill |
| `photo-superliner-sleepers-on-the-california-zephyr-june-2022-sarah.jpg` | Superliner sleepers on the California Zephyr - June 2022 - Sarah Stierch.jpg | https://commons.wikimedia.org/wiki/File:Superliner_sleepers_on_the_California_Zephyr_-_June_2022_-_Sarah_Stierch.jpg | Missvain | CC BY 4.0 | the ends of sleepers 32112 and 32038 close up: the stripes' widths, "Superliner" in the band, the numbers, the big and the narrow louvre, lockers, the corner steps |
| `photo-amtk-32058-4594330230.jpg` | AMTK 32058 (4594330230).jpg | https://commons.wikimedia.org/wiki/File:AMTK_32058_(4594330230).jpg | vxla from Chicago, US | CC BY 2.0 | a sleeper's end: the narrow vertical louvre and lockers on the other side |
| `photo-southbound-coast-starlight-at-salinas-station-october-2021.jpg` | Southbound Coast Starlight at Salinas station, October 2021.jpg | https://commons.wikimedia.org/wiki/File:Southbound_Coast_Starlight_at_Salinas_station,_October_2021.jpg | Pi.1415926535 | CC BY-SA 4.0 | sleeper 32011's whole right side at a grazing angle in Phase IVb: its window rows, the travel mark's place, "Sleeping Car"; the running number 32011 |
| `photo-superliner-coach-on-capitol-corridor-train-at-davis-november.jpg` | Superliner coach on Capitol Corridor train at Davis, November 2017.JPG | https://commons.wikimedia.org/wiki/File:Superliner_coach_on_Capitol_Corridor_train_at_Davis,_November_2017.JPG | Pi.1415926535 | CC BY-SA 3.0 | shape only (Capitol Corridor paint): the low floor between the trucks, the raised ends, the end grille |
| `photo-auto-train-platform.jpg` | Auto Train Platform.jpg | https://commons.wikimedia.org/wiki/File:Auto_Train_Platform.jpg | Rails at English Wikipedia | CC BY-SA 3.0 | the car ends between coupled cars: the diaphragms at the upper deck, the end grille |
| `photo-superliner-33035.jpg` | An Amtrak Superliner 33035 at Portland Union Station.jpg | https://commons.wikimedia.org/wiki/File:An_Amtrak_Superliner_33035_at_Portland_Union_Station.jpg | Bobjgalindo | CC BY-SA 4.0 | the train behind the locomotive: the bi-level body |
| `photo-superliner-empire-builder.jpg` | Amtrak Empire Builder at Portland Union Station.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_Empire_Builder_at_Portland_Union_Station.jpg | Bobjgalindo | CC BY-SA 4.0 | the train behind the locomotive: the bi-level body |
| `photo-superliner-trucks.jpg` | Superliner trucks.jpg | https://commons.wikimedia.org/wiki/File:Superliner_trucks.jpg | Matthew Neleigh Gummigoof | CC BY 2.5 | both truck types side-on: below, the Superliner I's MD 76 with the gooseneck beam (drawn); above, the Superliner II's GSI (not drawn); the anchor plate and arm |
| `photo-superliner-diaphragm-2022.jpg` | Superliner Diaphragm 2022.jpg | https://commons.wikimedia.org/wiki/File:Superliner_Diaphragm_2022.jpg | WriterArtistCoder | CC BY-SA 4.0 | a coupled pair of ends close up: the diaphragm, number and "Superliner" at the corner, the irons and the corner steps |

## Measurements

Read through full cameras solved on each photograph from the published length and height, the truck
centres and the level lines; the residuals are a few pixels. u is metres from the car's middle
toward +X, heights are over the rail. They replace the first model's projective fit, which set the
floor and the stripes 0.15 - 0.25 m too low.

- **Side (34515, 32011)** - red line 1.206 m; the side folds in below 1.19 m and ends 1.10 m up over
  the trucks, 0.38 m up at the low floor (u -7.29 to 7.37 at its head); blue band 2.577 - 2.785 m, two red lines
  over it to 2.915 m; the roof's foot 4.16 m. Upper windows 3.455 - 4.12 m, 1.60 m wide, one every
  2.036 m, eleven on both cars; lower ones 1.24 - 1.89 m, a narrow one and two pairs, the sleeper's
  fourth at u 5.34 - 6.06. Sleeper 33009 (`photo-superliner-48142611.jpg`) has a narrow sixth window upstairs: not drawn.
- **Door** - leaf u 1.44 - 2.26, 0.47 - 2.41 m, hand rails in slots either side, the lamp at u 2.70.
- **Ends of the sides** - grille |u| 10.14 - 11.68, 1.24 - 2.53 m, fifteen blades; louvre |u| 11.77 - 12.0;
  two irons at 1.57 and 1.99 m and a step hole |u| 11.96 - 12.36 at every corner.
- **Left sides (32058, 32087, 32038, the user's screenshot)** - grille at the -X end, louvre and two plain doors at
  the +X end, lower windows at the right side's places. The coach's own left side is not photographed.
- **End (34122)** - markers 1.04 m out at 3.40 m; diaphragm 1.26 m wide, 2.5 - 4.8 m, its window
  0.42 x 0.47 m; collision posts 0.43 - 0.68 m out, 0.22 m deep; orange boxes at 1.88 m, sockets at 1.60 and 1.40 m;
  buffer beams 1.09 - 1.26 and 0.78 - 0.92 m; the coupler at 0.88 m.
- **Truck** - 129 px/m from the 8 ft 6 in wheelbase and 36 in wheels: the beam's lower run 0.11 - 0.35 m, its
  curl to 0.88 m, the frame's arch to 1.02 m.

## Published figures

- **Dimensions** - Wikipedia "Superliner (railcar)": 85 ft 0 in long, 16 ft 2 in high, 10 ft 2 in wide, about 165,000 lb; built from 1979 (Superliner I) and 1993 (II); a coach seats 74, a sleeper holds 44.
- **Paint** - Phase IVb: stainless steel, a red line under the lower windows, two red pinstripes over the blue band under the upper windows, "Superliner" in white in the band and the number over it near the right-hand end, the Amtrak travel mark beside the door. Running numbers 34515 (coach) and 32011 (sleeper) from the photographs.
