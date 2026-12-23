# Shinkansen 500 series source references

**Covers** - provenance of the Shinkansen 500 series model (`proc-vehicle-shinkansen-500`): photographs and published dimensions.
**Code** - `generator/shinkansen500.ts` (paint, layout), `generator/shinkansen500Nose.ts` (nose), `generator/shinkansen500Car.ts` (cars), drawn by `generator/shinkansen.ts`
**See also** - [the reference](../../docs/models/shinkansen.md)

## Photographs

Downloaded from Wikimedia Commons (the first two at 1920 px, scaled to 1600 px; the rest with `pnpm refs:fetch`).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-500-w2.jpg` | Shinkansen 500 series W2 formation.jpg | https://commons.wikimedia.org/wiki/File:Shinkansen_500_series_W2_formation.jpg | JobanLineE531 at Japanese Wikipedia | CC BY 3.0 | set W2 (Nozomi) at three quarters: the nose, the canopy and its lamps, the train |
| `photo-500-w1-tokyo.jpg` | 500 series Shinkansen W1 train set at Tokyo Station 20080105.jpg | https://commons.wikimedia.org/wiki/File:500_series_Shinkansen_W1_train_set_at_Tokyo_Station_20080105.jpg | 掬茶 | CC BY-SA 4.0 | set W1 from above at the front: the nose's plan, the tongue's width, the canopy's outline |
| `photo-jrw-500-w2-521-2.jpg` | JRW-500 W2 521-2.jpg | https://commons.wikimedia.org/wiki/File:JRW-500_W2_521-2.jpg | Rsa | CC BY-SA 3.0 | end car 521-2 (W2, Nozomi) at three quarters: the lavender-grey top and roof, the dark window band with the blue band under it, the silver round the first door; colours sampled |
| `photo-jrw-500-v2-521-7002.jpg` | JRW-500 V2 521-7002.jpg | https://commons.wikimedia.org/wiki/File:JRW-500_V2_521-7002.jpg | Rsa | CC BY-SA 3.0 | end car 521-7002 (V2, Kodama) at three quarters: the brighter blue top, the silver roof with a grey-blue crown; colours sampled |
| `photo-shinkansen-series-500-car-521-1-at-the-kyoto-railway-museum.jpg` | Shinkansen Series 500 car 521-1 at the Kyoto Railway Museum.jpg | https://commons.wikimedia.org/wiki/File:Shinkansen_Series_500_car_521-1_at_the_Kyoto_Railway_Museum.jpg | W1B901 | CC BY-SA 4.0 | 521-1 at the front: the snout's oval, the crease round it, the tongue round the canopy, the domed canopy with the lamps at its foot, the bogie fairings |
| `photo-500kei-himeji.jpg` | 500kei himeji.jpg | https://commons.wikimedia.org/wiki/File:500kei_himeji.jpg | Toshinori baba | CC BY-SA 3.0 | end car of set V5 side-on (84 px/m from the 3.69 m height and the 1.70 m door): the nose's profile, the canopy, the lamps, the first door, the window band's start and pitch, the leading bogie, the fairings and the skirt |
| `photo-shinkansen-series-500-522-1-in-hitachi.jpg` | Shinkansen Series 500 522-1 in Hitachi.jpg | https://commons.wikimedia.org/wiki/File:Shinkansen_Series_500_522-1_in_Hitachi.jpg | W1B901 | CC BY-SA 4.0 | 522-1 side on, whole car: the windows, both doors, the skirt panels and louvres, the roof stripe, the set code |
| `photo-jrw-500-w2-525-3.jpg` | JRW-500 W2 525-3.jpg | https://commons.wikimedia.org/wiki/File:JRW-500_W2_525-3.jpg | Rsa | CC BY-SA 3.0 | 525-3 (W2): the pantograph fairing with its notch, the square doors, their signs and steps, the moulding, the skirt open over the bogie |
| `photo-kyoto-railway-museum-main-building-1f-521-1-nose-20160508.jpg` | Kyoto railway museum main building 1F 521-1 nose 20160508.jpg | https://commons.wikimedia.org/wiki/File:Kyoto_railway_museum_main_building_1F_521-1_nose_20160508.jpg | Rsa | CC BY-SA 3.0 | 521-1 head on: the plan and section of the snout, the top paint, the lamps, the ledge and its latches, the skirt, the wipers |
| `photo-t-pantograph-of-500series-4403379179.jpg` | T pantograph of 500series (4403379179).jpg | https://commons.wikimedia.org/wiki/File:T_pantograph_of_500series_(4403379179).jpg | Takeshi Kuboki from Amagasaki, Japan | CC BY 2.0 | the wing pantograph in its fairing from above: the tub, the insulators, the post, the cable |
| `photo-jrw-500-v2-525-7004.jpg` | JRW-500 V2 525-7004.jpg | https://commons.wikimedia.org/wiki/File:JRW-500_V2_525-7004.jpg | Rsa | CC BY-SA 3.0 | 525-7004 (V2): the car joint, the bands, the doors |
| `photo-jrw-500-v2-526-7004.jpg` | JRW-500 V2 526-7004.jpg | https://commons.wikimedia.org/wiki/File:JRW-500_V2_526-7004.jpg | Rsa | CC BY-SA 3.0 | 526-7004 (V2): the fairing the V sets kept, grey, the roof cable |
| `photo-shinkansen-series-500-car-521-1-at-the-kyoto-railway-museum-.jpg` | Shinkansen Series 500 car 521-1 at the Kyoto Railway Museum 2.jpg | https://commons.wikimedia.org/wiki/File:Shinkansen_Series_500_car_521-1_at_the_Kyoto_Railway_Museum_2.jpg | W1B901 | CC BY-SA 4.0 | 521-1 at three quarters: the cover seams, the skirt, the fairing over the bogie |

## Published figures

- **Dimensions** - Wikipedia "500 Series Shinkansen": end car 27.0 m, intermediate 25.0 m, 3.38 m wide, 3.69 m high, 300 km/h, 1997 - 2010 on the Nozomi, then the 8-car Kodama sets.
- **Measured** - cameras fitted together to eight of the photographs over 27 points of the nose and the first car (mostly within 3 px of 1280 px): the tables in `shinkansen500Nose.ts` and `shinkansen500Car.ts`; the leading bogie 5.75 m behind the tip, the windows 1.003 m apart.
- **Width** - narrowed to 3.2 m over the sides, 3.29 m over the bogie fairings (the Shinkansen gauge's 3.3 m; the E6 keeps its own).
