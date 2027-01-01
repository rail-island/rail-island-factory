# Odakyu Romancecar GSE source references

**Covers** - provenance of the Odakyu Romancecar GSE model (`proc-vehicle-odakyu-gse`): photographs and published dimensions.
**Code** - `generator/odakyuGse.ts`, `odakyuGseNose.ts`, `odakyuGseCar.ts`
**See also** - [the reference](../../docs/models/jp-emus.md)

## Photographs

From Wikimedia Commons, scaled to 1600 px (the first two) or fetched at 1280 px (`pnpm refs:fetch`).
The cars carry their number in the set beside the door (01 - 07), as in the photographs.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-gse-haruhino.jpg` | Odakyu 70000 series GSE Haruhino Station 20180208.jpg | https://commons.wikimedia.org/wiki/File:Odakyu_70000_series_GSE_Haruhino_Station_20180208.jpg | Cfktj1596 | CC BY-SA 4.0 | the observation end in three-quarter view: the face, the pillars, the dome; the doors at the first joint; the sunlit body colour (249/49/9) |
| `photo-gse.jpg` | Odakyu-Series70000 GSE.jpg | https://commons.wikimedia.org/wiki/File:Odakyu-Series70000_GSE.jpg | MaedaAkihiko | CC BY-SA 4.0 | the other side's three-quarter view: the roof's colour behind the dome, the end car's shoulder above the windows against the middle cars' |
| `photo-odakyu-70000-treinstel-langs-het-perron-van-station-shinjuku.jpg` | Odakyu 70000 treinstel langs het perron van station Shinjuku, -13 april 2019.jpg | https://commons.wikimedia.org/wiki/File:Odakyu_70000_treinstel_langs_het_perron_van_station_Shinjuku,_-13_april_2019.jpg | Yuichi Kosio | CC BY 2.0 | head-on (211 px/m on the 2.878 m width): the face's widths, the windscreen 2.36 m wide, the pillars, the dome 2.25 m wide at its foot, the headlights at +-0.99 m, the tail lamps at +-0.71 m and 0.63 m, the coupler cover |
| `photo-oer-70000-series-gse-at-odawara-station-2025-03-19.jpg` | OER 70000 series GSE at Odawara Station 2025-03-19.jpg | https://commons.wikimedia.org/wiki/File:OER_70000_series_GSE_at_Odawara_Station_2025-03-19.jpg | ERIC SALARD | CC BY-SA 2.0 | near side view of the end car's front 12 m (81.8 px/m on the 1.0 m windows and the 4.057 m height): the nose's profile, the dome and the cab side windows, the pillar, window and door positions, the door 0.6 m wide, the sill, line and skirt heights, the leading bogie |
| `photo-70000-series-gse-emu.jpg` | 70000 Series GSE EMU.jpg | https://commons.wikimedia.org/wiki/File:70000_Series_GSE_EMU.jpg | Samson Ng . D201@EAL | CC BY-SA 4.0 | the middle cars on a curve: one door a car beside the joint, the window band, the roof fairings with their louvres |
| `photo-odakyu-series70000-hakone-7.jpg` | Odakyu Series70000 Hakone-7.jpg | https://commons.wikimedia.org/wiki/File:Odakyu_Series70000_Hakone-7.jpg | MaedaAkihiko | CC0 | three-quarter view from low down, solved with the other five for the camera: the nose, the folds of the panel and the lower face, the slanted skirt end, the leading bogie, the jacking pad |
| `photo-odakyu-karakida-rail-yard-another-direction-20180225.jpg` | Odakyu Karakida Rail Yard Another direction 20180225.jpg | https://commons.wikimedia.org/wiki/File:Odakyu_Karakida_Rail_Yard_Another_direction_20180225.jpg | Kounoichi | CC BY-SA 4.0 | the service car (number 4): the name, the one window and the door behind it, the pantograph at its front end |
| `photo-train-on-odakyu-line-4.jpg` | Train on Odakyu line 4.jpg | https://commons.wikimedia.org/wiki/File:Train_on_Odakyu_line_4.jpg | Syced | CC0 | the whole end car from the side at night: the window pillars, the line, the covers, the cowl behind the cab; its colours are not used (sodium light) |
| `photo-70000-series-gse-emu-odakyu-electric-railway.jpg` | 70000 Series GSE EMU Odakyu Electric Railway.jpg | https://commons.wikimedia.org/wiki/File:70000_Series_GSE_EMU_Odakyu_Electric_Railway.jpg | Samson Ng . D201@EAL | CC BY-SA 4.0 | a whole seven-car set on a curve: the kinds of car and the side each has its door on, the fairings at both ends of every car, the covers |

## Published figures

- **Dimensions** - ja.wikipedia "小田急70000形電車" (after Nippon Sharyo and SUBWAY 2018/5): 7-car sets of
  bogie cars (not articulated: Odakyu dropped the articulated Romancecar for platform doors), end cars
  21,300 mm, intermediate cars 20,000 mm (142.6 m a set), width 2,878 mm, roof 3,700 mm, 4,057 mm over the
  raised cab, floor 1,150 mm, side windows 1,000 mm tall, wheels 860 mm (motor) and 810 mm, wheelbase
  2,100 mm, single-arm pantographs on cars 2, 4 and 6; 268.7 t a set, 4 motor cars of 4 x 190 kW; 110 km/h.
- **Colours** - the same article: body "rose vermilion" (#d04b26), roof "rouge bordeaux" (#9f3042), a
  "vermilion orange" line under the windows (#ef2300), "moonlight silver" underframe covers (#d8d8da).
  The model's body, panel and line follow the sunlit photographs, where the published swatch reads brown.
- **LSE colours** - ja.wikipedia "小田急7000形電車": vermilion orange (#f30a03), white and grey (#6a6a6a),
  two white lines low on the body. The GSE never carried them; the livery is the model's alternative.
- **Gauge** - the prototype's track is 1,067 mm; the model keeps its real body on the game's standard-gauge wheelsets.
