# ICE 2 source references

**Covers** - provenance of the ICE 2 model (`proc-vehicle-db-ice2`): photographs and published figures.
**Code** - `generator/deIce2.ts`, `generator/deIce2Car.ts`, `generator/deIce2Nose.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The driving trailer (class 808)
and the power car (class 402) share the head: 180 points on six photographs (*) were solved together with the six cameras (reprojection
1.5 - 2.3 px), anchored on the published lengths and bogies; the heights below come from that fit.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ice-2-halbzug-radbruch.jpg` | ICE-2-Halbzug Radbruch.jpg | https://commons.wikimedia.org/wiki/File:ICE-2-Halbzug_Radbruch.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 3.0 | (*) driving trailer head-on: windscreen 2.49 - 3.2 m and +-1.05 m with its centre bar, top lamp 2.22 - 2.42 m, lamp units and slats 1.6 - 1.8 m, flap to 1.55 m and its split, stripe across it 1.05 - 1.18 m, guide horn, wipers |
| `photo-ice2-007-koln-bonn-airport-steuerwagen.jpg` | ICE2 007 Köln Bonn Airport Steuerwagen.jpg | https://commons.wikimedia.org/wiki/File:ICE2_007_K%C3%B6ln_Bonn_Airport_Steuerwagen.jpg | Qualle | CC BY 2.5 | driving trailer front three-quarter: the raked cab side window, the door's oval light, the stripe's sweep |
| `photo-baureihe-402-ice2-9778170426.jpg` | Baureihe 402 ICE2 (9778170426).jpg | https://commons.wikimedia.org/wiki/File:Baureihe_402_ICE2_(9778170426).jpg | Lars Steffens | CC BY-SA 2.0 | driving trailer close three-quarter: nose cover seam, lamp units with two lamps, slat groups, flap outline, the "ICE" lettering between cab window and door |
| `photo-trein-hamm.jpg` | Trein Hamm.JPG | https://commons.wikimedia.org/wiki/File:Trein_Hamm.JPG | Maxiiie | CC BY-SA 3.0 | driving trailer with the coupler flap open: the cab side window's outline, the door behind the cab |
| `photo-ice2-garmisch.jpg` | ICE2 Garmisch.JPG | https://commons.wikimedia.org/wiki/File:ICE2_Garmisch.JPG | ArtVandelay13 | Public domain | (*) power car 402 016-0 (number legible): split flap, side window, grilles, crew door and rails, the scoop on the left, pantograph |
| `photo-ice2-koln-bonn-airport.jpg` | ICE2 Köln-Bonn Airport.JPG | https://commons.wikimedia.org/wiki/File:ICE2_K%C3%B6ln-Bonn_Airport.JPG | Mike Stephan, User:Mikosch | Public domain | power car front three-quarter: the face, the stripe's sweep |
| `photo-ice-2-auf-linie-10.jpg` | ICE 2 auf Linie 10.jpg | https://commons.wikimedia.org/wiki/File:ICE_2_auf_Linie_10.jpg | Finn 2509 | CC BY-SA 4.0 | power car and coaches side-on (oblique): the coach's doors, unbroken window band, stripe |
| `photo-ice2-hilpodrom.jpg` | ICE2 Hilpodrom.jpg | https://commons.wikimedia.org/wiki/File:ICE2_Hilpodrom.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 2.5 | the half train from above: power car roof and pantograph, coaches |
| `photo-402039-2.jpg` | 402039-2.jpg | https://commons.wikimedia.org/wiki/File:402039-2.jpg | unknown | CC BY-SA 3.0 | power car 402 039 (small, flap open): the head's outline and side window |
| `photo-db-402-021-berlin-ostbahnhof-11-25.jpg` | DB 402 021 Berlin Ostbahnhof 11 25.jpg | https://commons.wikimedia.org/wiki/File:DB_402_021_Berlin_Ostbahnhof_11_25.jpg | Rainerhaufe | CC0 | (*) power car 402 021-0, the number drawn: the head, stripe, crew door, grilles, sill panels, steps, leading bogie |
| `photo-j33-160-bf-hannover-hbf-808-003.jpg` | J33 160 Bf Hannover Hbf, 808 003.jpg | https://commons.wikimedia.org/wiki/File:J33_160_Bf_Hannover_Hbf,_808_003.jpg | Falk2 | CC BY-SA 4.0 | the same train from another place: bogies, sill panels, the coach behind it |
| `photo-j33-161-bf-hannover-hbf-808-003.jpg` | J33 161 Bf Hannover Hbf, 808 003.jpg | https://commons.wikimedia.org/wiki/File:J33_161_Bf_Hannover_Hbf,_808_003.jpg | Falk2 | CC BY-SA 4.0 | (*) driving trailer 808 003, the car drawn: door, window band, recesses, slots, belly vents, class numeral, logo |
| `photo-angermund-ice2-duo-402-031-030-als-ice-942-berlin-hbf-koln-h.jpg` | Angermund ICE2 duo 402 031-030 als ICE 942 Berlin Hbf-Köln Hbf (33754015610).jpg | https://commons.wikimedia.org/wiki/File:Angermund_ICE2_duo_402_031-030_als_ICE_942_Berlin_Hbf-K%C3%B6ln_Hbf_(33754015610).jpg | Rob Dammers | CC BY 2.0 | (*) driving trailer in service: the head's right side, bogie with its yaw damper, stripe |
| `photo-ice-cottbus.jpg` | ICE Cottbus.jpg | https://commons.wikimedia.org/wiki/File:ICE_Cottbus.jpg | Garitzko | Public domain | (*) driving trailer close from the left: flap, cover seam, lamp units, scoop, apron, leading bogie |

## Published figures

- **Lengths** - de.wikipedia "ICE 2": power car 20.56 m over the couplers, half train (power car, six
  coaches, driving trailer) 205.36 m, so with the ICE 1's 26.40 m coaches the driving trailer is 26.40 m
  (the 26.58 m used before is not published there); width 3.07 m (power car) and 3.02 m (coaches),
  height 3.84 m, wheels 920 mm, coach bogie wheelbase 2.5 m.
- **Running numbers** - 402 021-0 as photographed; 808 003 from the photograph's title, its check digit 8 computed
  (the lettering is too small to read there).
- **Power, speed** - as the design states them (`generator/deIce2.ts`, `generator/openttdTable.ts`).
