# ICE 3 source references

**Covers** - provenance of the ICE 3 model (`proc-vehicle-db-ice3`): photographs, measurements and published figures.
**Code** - `generator/deIce3Nose.ts`, `generator/deIce3Car.ts`, `generator/deIce3.ts`, `generator/deUnits.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The modelled unit is
403 004-5 (set 304 "Solingen") in the DB livery; the NS International livery carries 406 051 (4651 "Amsterdam"). The class 406 (ICE 3M)
photographs show the same body as the 403.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ice-3-oberhaider-wald-tunnel.jpg` | ICE 3 Oberhaider-Wald-Tunnel.jpg | https://commons.wikimedia.org/wiki/File:ICE_3_Oberhaider-Wald-Tunnel.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 3.0 | front three-quarter of a 403 in DB livery: the canopy, the lamp clusters, the stripe sweeping down the nose, the lounge window and the door behind it, the leading bogie; the cars' joints (25.675 / 24.775 m) fitted for the door and window places along the end car and car 2 |
| `photo-ice-3-gekuppelt.jpg` | ICE 3 gekuppelt.jpg | https://commons.wikimedia.org/wiki/File:ICE_3_gekuppelt.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 2.5 | two noses side-on, the coupler covers open: the lamp housing on the snout's corner, the canopy's foot, the stripe falling to the coupler cover, the plough |
| `photo-ice3-dernbachertunnel.jpg` | ICE3 Dernbachertunnel.jpg | https://commons.wikimedia.org/wiki/File:ICE3_Dernbachertunnel.jpg | S. Terfloth (Sese Ingolstadt at German Wikipedia) | CC BY-SA 2.0 de | the whole train from above: the roof fairings, the stripe and the window band along the cars |
| `photo-ice3-406-tz4681-10062007-01.jpg` | ICE3 406 +Tz4681 10062007 01.JPG | https://commons.wikimedia.org/wiki/File:ICE3_406_%2BTz4681_10062007_01.JPG | Total number of my uploaded files: 1116 (Commons user name) | CC BY-SA 3.0 | close-up of a 406 (unit 4681): the plug door and its oval window, the black-framed panes of the window band, the stripe's height, the grey ICE |
| `photo-tz-4601-in-hannover-messe-zur-abschiedsfahrt.jpg` | Tz 4601 in Hannover Messe zur Abschiedsfahrt.jpg | https://commons.wikimedia.org/wiki/File:Tz_4601_in_Hannover_Messe_zur_Abschiedsfahrt.jpg | Anton.springer | CC BY-SA 4.0 | near side view of a 406 end car (unit 4601, farewell livery with a blue stripe): the nose's profile, the lounge's raked window band, the door behind it, window and door heights (232 px/m at the door, its leaf 0.97 m) |
| `photo-amsterdam-ice-3m-001.jpg` | Amsterdam ICE 3M 001.JPG | https://commons.wikimedia.org/wiki/File:Amsterdam_ICE_3M_001.JPG | Janismael02 | Public domain | a 406 at Amsterdam, nearly head on: the canopy's outline, the upper lamp in its grey housing, the louvred lamp clusters, the DB mark, the stripe across the coupler cover; car 2's roof fairing |
| `photo-ice-3-parallelfahrt-bei-zinkelmuhle-13-mai-2006.jpg` | ICE-3 Parallelfahrt bei Zinkelmühle, 13. Mai 2006.jpg | https://commons.wikimedia.org/wiki/File:ICE-3_Parallelfahrt_bei_Zinkelm%C3%BChle,_13._Mai_2006.jpg | Sebastian Terfloth User:Sese Ingolstadt~commonswiki | CC BY-SA 2.5 | the train from above: the pantograph on car 2's long, low roof fairing in the car's front half |
| `photo-stromabnehmer-ice-3.jpg` | Stromabnehmer ICE 3.jpg | https://commons.wikimedia.org/wiki/File:Stromabnehmer_ICE_3.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 2.5 | the single-arm pantograph standing in its roof fairing |
| `photo-db-406-001-passes-empel-rees.jpg` | DB 406 001 passes Empel-Rees.jpg | https://commons.wikimedia.org/wiki/File:DB_406_001_passes_Empel-Rees.jpg | Jan Derk Remmers | CC BY-SA 4.0 | fitted camera: the coupler cover, stripe, collar and lamp units from the front left; the rod in the cover; the lamps lit |
| `photo-ns-4654.jpg` | NS 4654.jpg | https://commons.wikimedia.org/wiki/File:NS_4654.jpg | Spoorjan | CC BY-SA 3.0 | the Dutch set from the front: the NS mark in place of the DB one, the paint of the whole train |
| `photo-ice-3-fahlenbach.jpg` | ICE 3 Fahlenbach.jpg | https://commons.wikimedia.org/wiki/File:ICE_3_Fahlenbach.jpg | Sebastian Terfloth User:Sese_Ingolstadt | CC BY-SA 2.5 | the train from above and the side: roof units, the fairings of the pantograph cars, the sides |
| `photo-403-004-5-koln-kalk-nord-2015-11-03-01.jpg` | 403 004-5 Köln-Kalk Nord 2015-11-03-01.JPG | https://commons.wikimedia.org/wiki/File:403_004-5_K%C3%B6ln-Kalk_Nord_2015-11-03-01.JPG | Rolf Heinrich, Köln | CC BY 3.0 | fitted camera, the modelled unit: name, number, class sign, small DB mark in the stripe, red signs, louvres and flaps of the skirt, the outer damper |
| `photo-403-004-5-koln-kalk-nord-2015-11-03-03.jpg` | 403 004-5 Köln-Kalk Nord 2015-11-03-03.JPG | https://commons.wikimedia.org/wiki/File:403_004-5_K%C3%B6ln-Kalk_Nord_2015-11-03-03.JPG | Rolf Heinrich, Köln | CC BY 3.0 | fitted camera, the modelled unit nearly head on: glass, divider, dashboard, lamp units, collar, lip, roof aerial; the red lamp |
| `photo-403-022-koln-hbf-2014-03.jpg` | 403 022 Köln Hbf, 2014 (03).JPG | https://commons.wikimedia.org/wiki/File:403_022_K%C3%B6ln_Hbf,_2014_(03).JPG | Bahnfrend | CC BY-SA 4.0 | the tail lamps lit in the lamp units; the open coupler bay |
| `photo-clp-20140802-2224-ice-3-dortmund-hbf.jpg` | Clp 20140802 2224 ICE 3 Dortmund Hbf.jpg | https://commons.wikimedia.org/wiki/File:Clp_20140802_2224_ICE_3_Dortmund_Hbf.jpg | Christian Liebscher (Platte) | CC BY-SA 3.0 | cross-check of the oval glass, the collar and the lamp units |
| `photo-403-008-6-koln-kalk-nord-2015-11-05-01.jpg` | 403 008-6 Köln-Kalk Nord 2015-11-05-01.JPG | https://commons.wikimedia.org/wiki/File:403_008-6_K%C3%B6ln-Kalk_Nord_2015-11-05-01.JPG | Rolf Heinrich, Köln | CC BY 3.0 | cross-check of the front, lamps lit; the roof fairings of the cars behind |
| `photo-j42-076-bf-engelsdorf-406-051.jpg` | J42 076 Bf Engelsdorf, 406 051.jpg | https://commons.wikimedia.org/wiki/File:J42_076_Bf_Engelsdorf,_406_051.jpg | Falk2 | CC BY-SA 4.0 | fitted camera, the modelled Dutch set: number 4651, the name, the blank gap in the stripe, side windows, skirt, the outer damper |
| `photo-ice-der-nederlandse-spoorwegen-in-koln-2019.jpg` | ICE der Nederlandse Spoorwegen in Köln (2019).jpg | https://commons.wikimedia.org/wiki/File:ICE_der_Nederlandse_Spoorwegen_in_K%C3%B6ln_(2019).jpg | JoachimKohler-HB | CC BY-SA 4.0 | the NS mark on the nose |
| `photo-arnhem-station-ice-4652.jpg` | Arnhem Station ICE 4652.jpg | https://commons.wikimedia.org/wiki/File:Arnhem_Station_ICE_4652.jpg | Chris0693 | CC BY-SA 3.0 | the pantograph in its well, the fairings, the louvres of the left side |
| `photo-baureihe-406-ice3m-9330753358-2.jpg` | Baureihe 406 ICE3M (9330753358) (2).jpg | https://commons.wikimedia.org/wiki/File:Baureihe_406_ICE3M_(9330753358)_(2).jpg | Lars Steffens | CC BY-SA 2.0 | the roof units, the lamps |
| `photo-db-ice-3-4604-brussel-thv-oeken.jpg` | DB ICE 3 4604 'Brussel' thv Oeken.jpg | https://commons.wikimedia.org/wiki/File:DB_ICE_3_4604_%27Brussel%27_thv_Oeken.jpg | Jan Derk Remmers | CC BY-SA 4.0 | the whole side: the doors and windows of the cars behind the end car, the joints |

## Published figures

- **Dimensions** - Wikipedia "ICE 3" and "DB-Baureihe 403 (2000)": end car 25.675 m, middle car 24.775 m, 2.95 m wide, 3.89 m high, 8 cars 200 m, 8,000 kW, 330 km/h, from 2000; bogie centres 17.375 m.
- **Gauge** - standard gauge, UIC loading gauge.

## Measured on the photographs

Nine cameras (the photographs named "fitted camera" above, with the Oberhaider-Wald-Tunnel, Amsterdam,
Hannover and both noses of the "gekuppelt" one) were fitted together on 30 corners, 1 - 2 cm on the body.
Heights over the rail, d behind the snout's tip: the glass oval d 1.28 - 3.70 m, its lower pane to 2.5 m;
the lounge's window d 2.09 - 7.5 m, 1.73 - 2.80 m high; the stripe 0.94 - 1.05 m high at the tip, 1.495 -
1.752 m on the cars; the letters ICE 1.17 - 1.78 m, 0.14 m further back on the left side; the end car's door
d 7.96 - 9.06 m, the saloon's windows 9.84 - 23.0 m; the leading bogie d 4.82 m. The outlines are tables in
`generator/deIce3Nose.ts`, the cars' places in `generator/deIce3Car.ts`.
