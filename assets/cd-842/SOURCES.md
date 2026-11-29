# cd-842 references

**Covers** - provenance of the `cd-842` model's references: photographs and published figures.
**Code** - `generator/cd842.ts` (`proc-vehicle-cd-842`)
**See also** - [docs/models/cd-842.md](../../docs/models/cd-842.md), [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-842-005-cd-ostrava-banske-nadrazi-20080802.jpg` | 842 005 CD Ostrava banske nadrazi 20080802.jpg | https://commons.wikimedia.org/wiki/File:842_005_CD_Ostrava_banske_nadrazi_20080802.jpg | Petr Štefek | CC BY 3.0 | red and cream: the cab face head-on (91 px/m on the 3.0 m face): windscreens, door, ledge, lamps, gangway plate, buffer boxes, plough, twin roof headlamps |
| `photo-brno-hlavni-nadrazi-vuz-842-033.jpg` | Brno, hlavní nádraží, vůz 842.033.jpg | https://commons.wikimedia.org/wiki/File:Brno,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_v%C5%AFz_842.033.jpg | Harold | CC BY-SA 3.0 | red and cream, right side from end A: the layout along the car (projective fit over the equal passenger windows), heights at the cab corner (151 px/m), the hood, grille, cooler; running number 842 033-3 |
| `photo-motorovy-vuz-842-014-radostice-02.jpg` | Motorový vůz 842 014, Radostice 02.jpg | https://commons.wikimedia.org/wiki/File:Motorov%C3%BD_v%C5%AFz_842_014,_Radostice_02.jpg | Michal Gregor | CC BY-SA 4.0 | CD blue: the cab face head-on (60.5 px/m), all face heights (crown 3.85 m, windscreens 2.31-3.37 m, navy line 1.75-1.89 m, lamps 1.71 / 1.45 m, buffer boxes 0.90-1.28 m, plough to 0.13 m) |
| `photo-hulin-842-011.jpg` | Hulín 842.011.jpg | https://commons.wikimedia.org/wiki/File:Hul%C3%ADn_842.011.jpg | Phil Richards from London, UK | CC BY-SA 2.0 | CD blue, right side from end A: the bands on the sides (white, navy line, light blue), navy passenger doors, banded luggage and cab doors, the hood grille |
| `photo-cd842-030-9-plsen.jpg` | CD842 030-9 Plsen.jpg | https://commons.wikimedia.org/wiki/File:CD842_030-9_Plsen.jpg | DoomWarrior | CC BY-SA 4.0 | CD blue, left side from end A: the same door and window order as the right side, the logo after the luggage door; running number 842 030-9 |
| `photo-jednotka-cd-842.jpg` | Jednotka ČD 842.jpg | https://commons.wikimedia.org/wiki/File:Jednotka_%C4%8CD_842.jpg | Dezidor | CC BY 3.0 | red and cream, cab face of 842 036: face check, the roof cooler with its horns |
| `photo-oslavany-zeleznicni-stanice-vuz-842-036.jpg` | Oslavany, železniční stanice, vůz 842.036.jpg | https://commons.wikimedia.org/wiki/File:Oslavany,_%C5%BEelezni%C4%8Dn%C3%AD_stanice,_v%C5%AFz_842.036.jpg | Harold | CC BY-SA 3.0 | red and cream, right side three-quarter: comparison sheet, the hood and the side band |
| `photo-842-v-beroune.jpg` | 842 v Beroune.jpg | https://commons.wikimedia.org/wiki/File:842_v_Beroune.jpg | Honza Groh (Jagro) | CC BY-SA 3.0 | red and cream, end B of 842 009: cab window, cab door, three windows, the second entrance; the side emblem under the first window |

## Published figures

- cs.wikipedia "Motorovy vuz 842": Moravskoslezska vagonka Studenka, prototypes 842 001-002 (1988),
  series 842 003-037 (1993-94), 37 cars; 25,200 mm over the buffers; 46 t; (1A)'(A1)'; two TEDOM
  TD 242 RH TA 25 engines of 242 kW (LIAZ ML 640 F, 212 kW, before the 2008-13 rebuild); Allison
  hydromechanical transmission; 100 km/h; 64 seats and 64 standing; red and cream from the works.
- loco-info.com (id 10532): total wheelbase 19.60 m, bogie wheelbase 2.30 m (so bogie centres 17.3 m),
  46 t, 100 km/h.
- Not found published: width, height, wheel diameter. The model takes a 3.0 m body (head-on photos
  scaled to it give the 3.85-3.87 m crown) and 840 mm wheels (the Czech railcars of the period).

## Running numbers

842 033-3 (red and cream, photo-brno-hlavni-nadrazi-vuz-842-033.jpg) and 842 030-9 (CD blue,
photo-cd842-030-9-plsen.jpg); both check digits verified (test/cd842.test.ts).
