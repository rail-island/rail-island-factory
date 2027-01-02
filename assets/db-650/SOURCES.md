# RegioShuttle RS1 source references

**Covers** - provenance of the RegioShuttle RS1 model (`proc-vehicle-db-650`): photographs and published figures.
**Code** - `generator/deBr650.ts` on `generator/rs1Nose.ts` and `generator/rs1Car.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (the side-on view is the original's 500 px).
Running numbers modelled: DB Regio 650 322 (the Radolfzell photograph), ODEG VT 650.62 (the Lichtenberg photograph).
Other operators' units (SWEG, Waldbahn, Schoenbuchbahn) are the same RS1 body: used for the shape only, not the paint.
Cameras were solved for 650 322, VT 650.62, VT 650.77 and 650 077 from the RS1 kit's lamps, windscreen and window bands (within about 2 px);
the paint edges, lettering, doors, louvres, fairings and exhausts are read through them.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-regio-shuttlers1.jpg` | Regio-ShuttleRS1.jpg | https://commons.wikimedia.org/wiki/File:Regio-ShuttleRS1.jpg | HaSee at German Wikipedia (Original text: Heinz Seehagel) | Public domain | the side-on view (Schoenbuchbahn livery), measured at 19.25 px/m: the face's profile, the cab side window, the window bands 1.65 - 2.75 m and their slanting pillars, the doors' positions and heights, the louvres, the bogies |
| `photo-650db-650-077-a-w.jpg` | 650DB (650 077 A W).jpg | https://commons.wikimedia.org/wiki/File:650DB_(650_077_A_W).jpg | Joachim Lutz | CC BY-SA 4.0 | the near head-on view (Waldbahn livery), about 147 px/m: the windscreen surround and display, the lamps, grille, buffers and recess, the crest lamp and the exhaust |
| `photo-stadler-regio-shuttle-als-db-baureihe-650-in-radolfzell.jpg` | Stadler Regio-Shuttle als DB-Baureihe 650 in Radolfzell.jpg | https://commons.wikimedia.org/wiki/File:Stadler_Regio-Shuttle_als_DB-Baureihe_650_in_Radolfzell.jpg | JoachimKohler-HB | CC BY-SA 4.0 | the DB Regio paint of 650 322 (front three-quarter): red face, number, DB logo, the light grey stripe and doors, the roof units |
| `photo-berlin-bahnhof-berlin-lichtenberg-auf-bahnsteig-zu-gleis-16-.jpg` | Berlin- Bahnhof Berlin-Lichtenberg- auf Bahnsteig zu Gleis 16- Stadler Regio-Shuttle RS1 (VT 650.62 Amt Schlaubetal) von ODEG 31.7.2012.JPG | https://commons.wikimedia.org/wiki/File:Berlin-_Bahnhof_Berlin-Lichtenberg-_auf_Bahnsteig_zu_Gleis_16-_Stadler_Regio-Shuttle_RS1_(VT_650.62_Amt_Schlaubetal)_von_ODEG_31.7.2012.JPG | Wikimedia-User Jivee Blau | CC BY-SA 3.0 | the ODEG paint of VT 650.62 (front three-quarter): yellow face and cab ends, green stripes and skirt, the yellow door bays |
| `photo-odeg-regio-shuttle.jpg` | ODEG Regio-Shuttle.jpg | https://commons.wikimedia.org/wiki/File:ODEG_Regio-Shuttle.jpg | Reinhard Dietrich | CC BY-SA 3.0 | VT 650.77: the ODEG paint along the whole side: silver body, the thin yellow lines at the end sections, the stripes' heights, the roof units |
| `photo-bwegt-sweg-511-stadler-regio-shuttle-rs1-in-offe.jpg` | Bwegt SWEG 511 -Stadler Regio-Shuttle RS1 in Offenburg.jpg | https://commons.wikimedia.org/wiki/File:Bwegt_SWEG_511_-Stadler_Regio-Shuttle_RS1_in_Offenburg.jpg | JoachimKohler-HB | CC BY-SA 4.0 | the side and the cab corner in a low three-quarter view: the cab side window, the end window and louvre, the exhaust stack |
| `photo-stadler-rs1-railcar-driving-cab.jpg` | Stadler RS1 railcar driving cab.jpg | https://commons.wikimedia.org/wiki/File:Stadler_RS1_railcar_driving_cab.jpg | Der-Hobbybahner-Sachsen | CC0 | the cab interior (the windscreen's extent from inside) |

## Published figures

- **Dimensions** - de.wikipedia "Stadler Regio-Shuttle RS 1": 25.5 m over buffers, body 24.46 m (drawn with the buffers 0.5 m out), 2.9 m wide, 3.7 m high, low floor 0.6 m (65 %), raised floor 1.0 m over the bogies.
- **Running gear** - B'B', bogie centres 17.1 m, bogie wheelbase 1.8 m (drawn so, by `rs1Bogie`), wheels 770 mm new.
- **Performance** - 2 x 257 kW (MAN), 120 km/h, 40 t empty; screw coupling with side buffers on DB's and ODEG's units (Scharfenberg on some others).
- **Gauge** - standard gauge, UIC loading gauge.
