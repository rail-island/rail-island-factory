# IR LHB coach source references

**Covers** - provenance of the IR LHB coach model (`proc-vehicle-ir-lhb-coach`): photographs and the published figures.
**Code** - `generator/inLhbCoach.ts`, `generator/inLhbBogie.ts`, `generator/inLhbMarks.ts`
**See also** - [the reference](../../docs/models/india-trains.md)

## Photographs

Downloaded from Wikimedia Commons, at most 1280 px wide. Running numbers are not legible on any of them; the
railways' codes and numbers over the first window (`211303`, `211251`) are illustrative. Measured heights stand in the
header of `generator/inLhbCoach.ts`; they replace the older estimates in the table.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-lhb-ac-3-tier-coach-of-golden-temple-mail.jpg` | LHB AC 3 tier coach of Golden Temple Mail.jpg | https://commons.wikimedia.org/wiki/File:LHB_AC_3_tier_coach_of_Golden_Temple_Mail.jpg | Ravi Dwivedi | CC BY-SA 4.0 | red/grey livery, window shape |
| `photo-bhubaneswar-rajdhani-express-ac-3-tier-coach.jpg` | Bhubaneswar Rajdhani Express - AC 3 tier coach.jpg | https://commons.wikimedia.org/wiki/File:Bhubaneswar_Rajdhani_Express_-_AC_3_tier_coach.jpg | Superfast1111 | CC BY-SA 3.0 | 3A bay window close-up: window 0.64 of the bay pitch, sill 0.35 m over the grey band |
| `photo-howrah-barmer-express-ac-3-tier-coach.jpg` | Howrah-Barmer Express AC 3 Tier coach.jpg | https://commons.wikimedia.org/wiki/File:Howrah-Barmer_Express_AC_3_Tier_coach.jpg | Ravi Dwivedi | CC BY-SA 4.0 | heights from the 915 mm wheel (about 95 px/m): body bottom 1.0 m, grey band top 1.7-1.8, sill 2.0, head 2.84, cant rail 3.55 |
| `photo-lhb-coach-of-12017-new-delhi-dehradun-shatabdi-express.jpg` | LHB Coach of 12017 New Delhi Dehradun Shatabdi Express.JPG | https://commons.wikimedia.org/wiki/File:LHB_Coach_of_12017_New_Delhi_Dehradun_Shatabdi_Express.JPG | Bibek2011 | CC BY-SA 3.0 | Shatabdi blue/grey; chair-car end: door, shallow toilet window, grey end panel, rounded roof end, AC package (projective fit) |
| `photo-12277-shatabdi-express.jpg` | 12277 Shatabdi Express.jpg | https://commons.wikimedia.org/wiki/File:12277_Shatabdi_Express.jpg | Debashis.jena16 | CC BY-SA 4.0 | chair-car window pitch and width (projective fit: windows 0.72 of the pitch) |
| `photo-humsafar-express-at-tundla.jpg` | Humsafar Express At tundla.jpg | https://commons.wikimedia.org/wiki/File:Humsafar_Express_At_tundla.jpg | Sid Sharma5911 | CC BY 4.0 | Humsafar teal with the orange/yellow/green band; red car's end: wedge, toilet window louvre, door window |
| `photo-mumbai-tejas.jpg` | Mumbai tejas.jpg | https://commons.wikimedia.org/wiki/File:Mumbai_tejas.jpg | Sid Sharma5911 | CC BY 4.0 | Tejas yellow-orange; whole 3A side fitted projectively: nine windows, 1.87 m pitch, door 1.7-2.6 m and toilet window 0.55-1.2 m from the end |
| `photo-lhb-coaches.jpg` | LHB coaches.jpg | https://commons.wikimedia.org/wiki/File:LHB_coaches.jpg | Arnabsaha2212 | CC BY-SA 3.0 | the red livery's diagonal grey end panels, yellow corner marks, gangway, steps, air reservoirs |
| `photo-tpty-jat-humsafar.jpg` | TPTY JAT Humsafar.jpg | https://commons.wikimedia.org/wiki/File:TPTY_JAT_Humsafar.jpg | Nikhil B | CC BY 3.0 | the roof: wells of the air conditioners at the ends, the ribbed middle; the coach end |
| `photo-rewari-humsafar.jpg` | Rewari humsafar.jpg | https://commons.wikimedia.org/wiki/File:Rewari_humsafar.jpg | Sid Sharma5911 | CC BY 4.0 | the Humsafar side (coach B2): the hills' course, name plaques, boards, plate, class lettering |
| `photo-indb-lpi-humsafar-exp-19316-lingampalli.jpg` | INDB - LPI Humsafar Exp. 19316 Lingampalli.jpg | https://commons.wikimedia.org/wiki/File:INDB_-_LPI_Humsafar_Exp._19316_Lingampalli.jpg | Belur Ashok | CC BY 2.0 | the end wall, the side's crease and sloping foot |
| `photo-tejas-express-at-mumbai-csmt-station.jpg` | Tejas Express at Mumbai CSMT station.jpg | https://commons.wikimedia.org/wiki/File:Tejas_Express_at_Mumbai_CSMT_station.jpg | Rajendra B. Aklekar | CC BY-SA 4.0 | the Tejas chair car: plug doors, end windows, the flowers beside the doors |
| `photo-coach-a4-12953-august-kranti-rajdhani-express.jpg` | Coach A4 - 12953 August Kranti Rajdhani Express.JPG | https://commons.wikimedia.org/wiki/File:Coach_A4_-_12953_August_Kranti_Rajdhani_Express.JPG | Superfast1111 | CC BY-SA 3.0 | the eaves, the roof's ribs, the plate's holder and the roundel, head-on |
| `photo-anubhuti-coach.jpg` | Anubhuti Coach.jpg | https://commons.wikimedia.org/wiki/File:Anubhuti_Coach.jpg | Rajendra B. Aklekar | CC BY-SA 4.0 | the underframe: two reservoirs, battery box, cabinets; the steps |

## Published figures

- **Figures** - Wikipedia, [LHB coach](https://en.wikipedia.org/wiki/LHB_coach): body 23.54 m, width 3.24 m, height 4.039 m, bogie centres 14.9 m, wheelbase 2.56 m, wheels 915 mm; length over couplers 24.0 m, top speed and first year as the design states them (`generator/worldCoaches.ts`, `generator/openttdTable.ts`, [india-trains.md](../../docs/models/india-trains.md)).
