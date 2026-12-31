# ICE 4 source references

**Covers** - provenance of the ICE 4 model (`proc-vehicle-db-ice4`): photographs, the DB data sheet's drawing and published figures.
**Code** - `generator/deIce4.ts`, `generator/deIce4Shape.ts`, `generator/deIce4Nose.ts`, `generator/deIce4Car.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-buttenheim-dbag-class-412-20230407-rm-162955.jpg` | Buttenheim DBAG Class 412-20230407-RM-162955.jpg | https://commons.wikimedia.org/wiki/File:Buttenheim_DBAG_Class_412-20230407-RM-162955.jpg | Ermell | CC BY-SA 4.0 | front three-quarter: the stripe's sweep, the cab side's window band |
| `photo-fulda-bahnhof-dbag-class-412-20230716-rm-162021.jpg` | Fulda Bahnhof DBAG Class 412-20230716-RM-162021.jpg | https://commons.wikimedia.org/wiki/File:Fulda_Bahnhof_DBAG_Class_412-20230716-RM-162021.jpg | Ermell | CC BY-SA 4.0 | near side-on end car (set 9026): nose profile, bumper, stripe rising to the "ICE" lettering, the anthracite window band (0.85 m) and the stripe under it (0.23 m, 0.28 m below), doors at the car ends, the end car's raised rear roof |
| `photo-j40-336-bf-munchen-hbf-812.jpg` | J40 336 Bf München Hbf, 812.jpg | https://commons.wikimedia.org/wiki/File:J40_336_Bf_M%C3%BCnchen_Hbf,_812.jpg | Falk2 | CC BY-SA 4.0 | front three-quarter in the green stripe (set 9024): bumper, lamp clusters with their grilles, the mask and its grey side bands |
| `photo-db-ice4-9230-berlin-ostbahnhof-11-25.jpg` | DB ICE4 9230 Berlin Ostbahnhof 11 25.jpg | https://commons.wikimedia.org/wiki/File:DB_ICE4_9230_Berlin_Ostbahnhof_11_25.jpg | Rainerhaufe | CC0 | front three-quarter (7-car set 9230): the face, the DB logo, the wiper |
| `photo-wahnebergen-ice-4.jpg` | Wahnebergen- ICE 4.jpg | https://commons.wikimedia.org/wiki/File:Wahnebergen-_ICE_4.jpg | Legiold | CC BY-SA 4.0 | the whole train from the side: the end car's first-class side, the window band's pointed front |
| `photo-412-002-koln-kalk-nord-2015-11-09-01.jpg` | 412 002 Köln-Kalk-Nord 2015-11-09-01.JPG | https://commons.wikimedia.org/wiki/File:412_002_K%C3%B6ln-Kalk-Nord_2015-11-09-01.JPG | Rolf Heinrich, Köln | CC BY 3.0 | nearly head-on (412 002): face widths at each height (245 px/m on the 2.852 m body), bumper 2.25 m wide, stripe 0.96 - 1.16 m on it, lamp clusters, mask |

## Measured on the photographs

- **Surface**: cameras fitted together to the side view of set 9204 at Hannover (108 px/m) and to the Fulda, Berlin,
  Munich, Cologne, Wahnebergen and JM 1505 photographs; the same corner found in two to five of them agrees within
  about 3 to 4 cm. At Hannover the hatch is open for the coupler: its shape comes from the other photographs.
- **From the tip**: hatch's joint 0.44 - 0.57 m, lamp panels 0.6 - 1.2 m, mask 1.33 - 3.44 m, glass 1.69 - 2.85 m,
  centre lamp 3.2 m, joint to the car 3.2 m at the skirt and 5.9 m on the roof, fairing 3.3 - 6.4 m, 0.43 - 0.73 m high.
- **Liveries**: set 9026 (Fulda) wears the red stripe, set 9034 (JM 1505) the green one: green to 19 m behind the tip,
  red from there back and on the cars between.

## Drawing (not stored: DB copyright)

DB Fernverkehr, "Einsatzmerkblatt für Eisenbahnfahrzeuge, ICE 4 / Baureihe 412, 7-Teiler", 02/2024
(https://www1.deutschebahn.com/resource/blob/12769326/3c6acc0dd3fab0030768e133a6133e13/DB-412_7T_01-2024-data.pdf):
side drawings of every car type. Measured at 53.4 px/m (end car) and 66.5 px/m (Mittelwagen 3812):
the nose profile (bumper to 1.4 m, windscreen's foot 1.4 m behind the tip at 2.4 m, roof reached 5.9 m
behind it), the end car's windows (pointed band from 2.5 m, first window 6.0 - 7.5 m, door 7.9 - 9.0 m,
six windows at 2.48 m pitch, rear door at its end), the intermediate car's doors at both ends and nine
1.75 m windows at 2.53 m pitch in a band from 2.0 to 24.8 m, the bogies 19.5 m apart (4.9 m behind the tip
on the end car), the pantograph over the rear bogie of the unpowered Mittelwagen 3812 and the end car's
roof rising over its rear third. Also its text: the end cars and the Mittelwagen are unpowered (class
812), the three Powercars (412) carry the traction; pantographs on the Mittelwagen and Traktionswagen 7412.
| `photo-ice-4-jm-1505.jpg` | ICE 4 JM 1505.jpg | https://commons.wikimedia.org/wiki/File:ICE_4_JM_1505.jpg | Johannes Maximilian | CC BY-SA 4.0 | front three-quarter of set 9034, the livery Green stripe: the stripe, the hatch, the lamp panels, the drawbar's slot |
| `photo-center-coach-db-br-412-ice-4-to-frankfurt-main-sud.jpg` | Center coach - DB BR 412 - ICE 4 to Frankfurt Main Süd.jpg | https://commons.wikimedia.org/wiki/File:Center_coach_-_DB_BR_412_-_ICE_4_to_Frankfurt_Main_S%C3%BCd.jpg | Flickr.d5e | CC BY-SA 4.0 | the joint between two intermediate cars: bellows, doors, first class's yellow bars, skirts' ends and the free bogie |
| `photo-multiple-unit-operation-hannover-lrm-20220312-133019.jpg` | Multiple-unit operation, Hannover (LRM 20220312 133019).jpg | https://commons.wikimedia.org/wiki/File:Multiple-unit_operation,_Hannover_(LRM_20220312_133019).jpg | Matti Blume | CC BY-SA 4.0 | true side view of the end car's nose (set 9204, 108 px/m): the nose's profile and every outline on its side, the joints, the skirt and the arched fairing |

## Published figures

- **Dimensions** - de.wikipedia "DB-Baureihe 412" and en.wikipedia "ICE 4": 29.106 m end car and 28.75 m
  intermediate car over the couplers, 2.852 m wide, 4.11 m high (end car 3.87 m), bogie centres 19.5 m,
  trailer bogies 2.3 m wheelbase with 825 mm wheels (powered: 2.6 m, 920 mm), 250 km/h (265 km/h for the
  12- and 13-car sets), from 2017.
- **Gauge** - standard gauge, UIC loading gauge.
