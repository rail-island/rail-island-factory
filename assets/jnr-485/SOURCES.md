# JNR 485 series source references

**Covers** - provenance of the JNR 485 series model (`proc-vehicle-jnr-485`): photographs and published dimensions.
**Code** - `generator/jnr485.ts`, `generator/jnr485Nose.ts`, `jnr485Cab.ts`, `jnr485Marks.ts`, `jnr485Car.ts`, `generator/jpEmus.ts`
**See also** - [the reference](../../docs/models/jp-emus.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`). All show the KuHa 481 in its early bonnet form
(the 0 and 100 numbers) or its intermediate cars, except the one marked unused. Four of them (Tc481-122,
Tc481-33 and the two of set K7 at Hitachi) share one set of fitted cameras, scaled by the 1.8 m window pitch.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-485-hitachi.jpg` | JNR-485-Hitachi.jpg | https://commons.wikimedia.org/wiki/File:JNR-485-Hitachi.jpg | Yaguchi | CC BY-SA 3.0 | head-on front (telephoto): every height of the face, 197 px/m from the cab's top (3.88 m) and the bumper band's top (1.18 m); lamp, headboard, emblem and eyebrow positions; the windscreens |
| `photo-485-kuroiso.jpg` | JNR 485 Series at Kuroiso Station.jpg | https://commons.wikimedia.org/wiki/File:JNR_485_Series_at_Kuroiso_Station.jpg | Breakover | Public domain | **unused**: a flat-fronted 485 (the 300 numbers), not the bonnet form the model shows |
| `photo-jnr-ec-tc481-33.jpg` | JNR EC Tc481-33.jpg | https://commons.wikimedia.org/wiki/File:JNR_EC_Tc481-33.jpg | 永尾信幸 | CC BY-SA 3.0 | KuHa 481-33 in the Kyushu "Red Express" livery, near side-on: a projective fit over its seven windows (1.8 m pitch) gives the positions along the car - the cab's side window 3.2 - 4.0 m, the cab's back 4.2 m, the door 4.47 - 5.1 m and the windows from 5.64 m behind the tip, the leading bogie 3.0 m behind it; the Kyushu livery and its running number |
| `photo-jnr-485-transportation-museum.jpg` | JNR 485 Transportation Museum.jpg | https://commons.wikimedia.org/wiki/File:JNR_485_Transportation_Museum.jpg | Lukas | CC BY 2.0 | KuHa 481-26 (preserved, "Hibari") close up: the emblem, eyebrows, headboard, lamp boxes, red bumper band and coupler cover; the running number of the JNR livery |
| `photo-jnr-kuro481-1.jpg` | JNR-KURO481-1.jpg | https://commons.wikimedia.org/wiki/File:JNR-KURO481-1.jpg | wxrx | CC BY 3.0 | KuRo 481-1 three-quarter: the whiskers' length along the bonnet's side (80 % of the way to the door), the window band ending at the door |
| `photo-jnr-kuha481-100-raicho-osaka.jpg` | JNR kuha481-100 raicho osaka.jpg | https://commons.wikimedia.org/wiki/File:JNR_kuha481-100_raicho_osaka.jpg | spaceaero2 | CC BY 3.0 | KuHa 481 (100 numbers) three-quarter: the whiskers (four red stripes, three cream lines), the eyebrow round the corner, the cream skirt and the red coupler cover |
| `photo-jnr-ec-m485-75.jpg` | JNR EC M485-75.jpg | https://commons.wikimedia.org/wiki/File:JNR_EC_M485-75.jpg | 永尾信幸 | CC BY-SA 3.0 | MoHa 485-75 side: the paint heights at 107 px/m from the axle's height (red to 1.17 m, cream, the red window band 1.94 - 2.83 m, cream to the gutter at 3.13 m), the windows 2.03 - 2.69 m, nine windows 1.8 m apart and the door at one end (projective fit), the AU13 air conditioners |
| `photo-jr-ec-tc481-122.jpg` | JR EC Tc481-122.jpg | https://commons.wikimedia.org/wiki/File:JR_EC_Tc481-122.jpg | 永尾信幸 | CC BY-SA 3.0 | KuHa 481-122 (100 numbers) front three-quarter: one of the four photographs the cameras are fitted to; the hood's shape and seam, the lamp boxes, whiskers, eyebrows, cab, roof lamp, skirt and coupler cover |
| `photo-485hitachi.jpg` | 485hitachi.jpg | https://commons.wikimedia.org/wiki/File:485hitachi.jpg | Rsa | CC BY-SA 3.0 | set K7's KuHa 481 head-on at Hitachi, close: fitted camera; the headboard, the emblem, the lamp boxes and the handles |
| `photo-jrkyushu-tsc481-104-redexpress.jpg` | JRKyushu Tsc481-104 RedExpress.jpg | https://commons.wikimedia.org/wiki/File:JRKyushu_Tsc481-104_RedExpress.jpg | Atsasebo | CC BY-SA 3.0 | KuHa 481-104 in the Red Express livery: the gilt emblem, the black RE board, every marking of the nose, the cab's windows, the roof lamp's pod and the long air conditioners |
| `photo-jnr-485-kuha481-100-hokuetsu-kanazawa.jpg` | JNR 485 kuha481-100 hokuetsu kanazawa.jpg | https://commons.wikimedia.org/wiki/File:JNR_485_kuha481-100_hokuetsu_kanazawa.jpg | spaceaero2 | CC BY 3.0 | KuHa 481 (100 numbers) front three-quarter: the JNR monogram by the crew's door, the colours when new |
| `photo-jnr-ec-m484-605.jpg` | JNR EC M484-605.jpg | https://commons.wikimedia.org/wiki/File:JNR_EC_M484-605.jpg | 永尾信幸 | CC BY-SA 3.0 | MoHa 484-605: eight wide windows and a narrow one, both pantographs, the walkways, the long low air conditioner, the equipment under the floor, the number |

## Published figures

- **Dimensions** - Wikipedia "485 series": 21 m end (KuHa 481) and 20.5 m middle cars, 2.9 m wide, 120 km/h, from 1964.
- **Heights** - ja.wikipedia "国鉄485系電車": floor 1,230 mm, the step at 970 mm, the cab's top 3,880 mm (as on the 151 series); the bodywork in Cream No. 4 and Red No. 2; KuHa 481-1 - 8 had red skirts, the later cars cream ones.
- **Gauge** - the prototype's track is 1,067 mm; the model keeps its real body on the game's standard-gauge wheelsets.
