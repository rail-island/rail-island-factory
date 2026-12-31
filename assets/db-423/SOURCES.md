# DB 423 source references

**Covers** - provenance of the DB 423 model (`proc-vehicle-db-423`): photographs, the works drawing's figures and published figures.
**Code** - `generator/deBr423.ts`, `generator/deBr423Nose.ts`, `generator/deBr423Car.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (the side elevation at its own 330 px).
The model's running number, 423 449-8, is the unit photographed at Gross Karben.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-423-449-main-weser-bahn-gross-karben.jpg` | 423 449 Main-Weser-Bahn Gross Karben.jpg | https://commons.wikimedia.org/wiki/File:423_449_Main-Weser-Bahn_Gross_Karben.jpg | MdE | CC BY-SA 3.0 de | side three-quarter of the whole unit: three double doors a side per car, the cab door and the first-class window, the paint (light grey band at the floor, dark grey foot, light grey line under the roof, light grey doors), the red roof, the single raised pantograph on the second car next to the middle joint, the air-conditioning units, the grey cab cap; the running number |
| `photo-db-423-256.jpg` | DB 423 256.JPG | https://commons.wikimedia.org/wiki/File:DB_423_256.JPG | Chris0693 | CC BY-SA 3.0 | head-on: the grey mask (its width, its foot just over the lamps), the windscreen and the display, the oval lamps on the corners, the DB logo, the coupler's recess, the third lamp on the cab roof |
| `photo-db-423-408-s-bahn-rhein-main-frankfurt-190127.jpg` | DB 423 408 S-Bahn Rhein-Main Frankfurt 190127.jpg | https://commons.wikimedia.org/wiki/File:DB_423_408_S-Bahn_Rhein-Main_Frankfurt_190127.jpg | Clic | CC BY-SA 4.0 | front three-quarter: the face's rake and corners, the lamps (headlight and tail light in one oval), the cab door's narrow window, the number on the mask |
| `photo-s7-zwischen-hohenbrunn-und-wachterhof.jpg` | S7 zwischen Hohenbrunn und Wächterhof.JPG | https://commons.wikimedia.org/wiki/File:S7_zwischen_Hohenbrunn_und_W%C3%A4chterhof.JPG | Flummi-2011 | CC BY-SA 3.0 | front three-quarter of a Munich unit (423 174): the face, the cab side, the first-class mark |
| `photo-pantograph-of-a-dbag-class-423.jpg` | Pantograph of a DBAG Class 423.JPG | https://commons.wikimedia.org/wiki/File:Pantograph_of_a_DBAG_Class_423.JPG | High Contrast | CC BY 3.0 de | the single-arm pantograph |
| `photo-db-423-s-bahn-munich-s8-herrsching-airport-16225.jpg` | DB 423 S-Bahn Munich S8 Herrsching-Airport (16225832969).jpg | https://commons.wikimedia.org/wiki/File:DB_423_S-Bahn_Munich_S8_Herrsching-Airport_(16225832969).jpg | Curimedia / P H O T O G R A P H Y | CC BY 2.0 | the whole unit from above: the roof equipment of every car |
| `photo-423seite.jpg` | 423seite.png | https://commons.wikimedia.org/wiki/File:423seite.png | Qualle | CC BY-SA 3.0 | side elevation (small): the door and window rhythm, the paint |
| `photo-db-423-440-s-bahn-rhein-main-frankfurt-sud-2104080920.jpg` | DB 423 440 S-Bahn Rhein-Main Frankfurt-Süd 2104080920.jpg | https://commons.wikimedia.org/wiki/File:DB_423_440_S-Bahn_Rhein-Main_Frankfurt-S%C3%BCd_2104080920.jpg | Clic | CC BY-SA 4.0 | the front from the left, close: the mask's outline, the lamps, the coupler in its recess, the bumper's foot |
| `photo-et423-jakobs-drehgestell.jpg` | ET423 Jakobs-Drehgestell.jpg | https://commons.wikimedia.org/wiki/File:ET423_Jakobs-Drehgestell.jpg | MdE | CC BY-SA 3.0 de | a joint square on: the Jacobs bogie by its 2.70 m wheelbase, the heights of the sill, the light band, windows, doors and light line, the bellows |
| `photo-db-423-900-s-bahn-rhein-main-frankfurt-sud-2104080933.jpg` | DB 423 900 S-Bahn Rhein-Main Frankfurt-Süd 2104080933.jpg | https://commons.wikimedia.org/wiki/File:DB_423_900_S-Bahn_Rhein-Main_Frankfurt-S%C3%BCd_2104080933.jpg | Clic | CC BY-SA 4.0 | front three-quarter from the other side: the mask, the lamps, the cab side |

## Works drawing (figures only, not stored)

The side, plan and end elevation "Zeichnung Baureihe 423" (https://www.nahverkehr-franken.de/sbahn/img_techdat/423_zeichnung.jpg,
cited by de.wikipedia; no free licence, so only measured, at 15.04 px/m): end cars 18.24 m coupler to
joint, intermediate cars 15.46 m, end bogie centres 15.14 m, wheelbase 2.2 m (end bogies) and 2.7 m
(Jacobs bogies), 3.02 m wide; crown 3.79 m, window band 1.8 - 2.88 m, doors 0.97 - 3.14 m (1.3 m opening
in a 1.5 m portal); every door and window position (generator/deBr423Car.ts); the face's profile
and plan; the pantograph on car 433.0 next to the middle joint; an air-conditioning unit on every car.

## Measurements

One set of cameras was solved on five photographs together (423 408, 440, 174 and 256 from the left, 423 449
from the right; median error under 1 px): the nose's plan, the mask's and the screen's corners, the lamps, the
joint on the side, the roof units. The heights come from the square-on photograph of a joint, corrected for the
bogie standing 0.7 m behind the side (the wheelbase painted on it, 2.70 m, is the scale): sill 0.72 - 0.95 m,
light band to 1.21 m, windows 1.87 - 2.91 m, light line 3.13 - 3.25 m. The photographs give a cab side about
0.4 m longer than the drawing's 18.24 m allow; the model keeps the drawing's length.

## Published figures

- **Dimensions** - de.wikipedia "DB-Baureihe 423": four cars, Bo'(Bo')(2')(Bo')Bo', 67.4 m over the
  couplers, 3.02 m wide, 4.295 m high, 850 mm wheels, three doors a side on every car (twelve a side),
  floor 1.025 m, one pantograph for both traction units, 2,350 kW, 140 km/h, 119.4 t, from 1998.
- **Gauge** - standard gauge, UIC loading gauge.
