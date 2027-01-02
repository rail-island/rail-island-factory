# JNR EF66 source references

**Covers** - provenance of the JNR EF66 model (`proc-vehicle-jnr-ef66`): photographs, measurements and published dimensions.
**Code** - `generator/jnrEf66.ts`, `generator/jnrEf66Nose.ts`, `generator/jnrEf66Skin.ts`, `generator/jnrEf66Gear.ts`
**See also** - [the reference](../../docs/models/jnr-locos.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), scaled to at most 1600 px on the long side.
The JNR livery's running number on the model is EF66 27 (photographed below); the jrFreight livery's EF66 20.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ef66-9.jpg` | JNR EF66 9 20081219.jpg | https://commons.wikimedia.org/wiki/File:JNR_EF66_9_20081219.jpg | ja:User:TC411-507 aka JobanLineE531 | CC BY 3.0 | front three-quarter from the left: the pantographs' place behind the cab roofs, the cream front |
| `photo-ef66-27.jpg` | JNR EF66-27 Nishi-Kokubunji 20220730.jpg | https://commons.wikimedia.org/wiki/File:JNR_EF66-27_Nishi-Kokubunji_20220730.jpg | Rsa | CC BY-SA 3.0 | the side (projective fit over the seven equal window pitches: cab window, door, windows, louvres, stripe) and the front's heights (201 px/m at the face); the running number |
| `photo-ef66-0-02.jpg` | Ef66-0-02.jpg | https://commons.wikimedia.org/wiki/File:Ef66-0-02.jpg | The original uploader was Taisyo at Japanese Wikipedia. | CC BY-SA 3.0 | EF66 11 front three-quarter: the windscreen leaning back under the visor, the shelf and brow, the chamfered corners, the gold vee behind the number plate, the lamp housings, the grey skirt |
| `photo-ef66-35-kyoto-railway-museum-20161017.jpg` | EF66 35 Kyoto Railway Museum 20161017.jpg | https://commons.wikimedia.org/wiki/File:EF66_35_Kyoto_Railway_Museum_20161017.jpg | Cheng-en Cheng from Taipei City, Taiwan | CC BY-SA 2.0 | from below: the visor's overhang over the windscreen, the raised cab roof, the cab side window and door |
| `photo-jnr-ef66-20-jr-freight-livery-okayama.jpg` | JNR EF66 20 JR Freight livery okayama.jpg | https://commons.wikimedia.org/wiki/File:JNR_EF66_20_JR_Freight_livery_okayama.jpg | spaceaero2 | CC BY 3.0 | the jrFreight livery (EF66 20's JR Freight colours): the grey body, the blue vee on the front, the blue band along the sides, black lamp housings, light blue skirt |
| `photo-jnr-ef66-20-resafc-niwase.jpg` | JNR ef66 20 resafc niwase.jpg | https://commons.wikimedia.org/wiki/File:JNR_ef66_20_resafc_niwase.jpg | spaceaero2 | CC BY 3.0 | EF66 20 as built: the cab roof ends in a lip, no hood over the windscreens |
| `photo-jnr-ef666-27-frontside.jpg` | JNR EF666-27 FrontSide.jpg | https://commons.wikimedia.org/wiki/File:JNR_EF666-27_FrontSide.jpg | Rsa | CC BY-SA 3.0 | the side square on: nose, hood and cab profile, door, ladder, windows, louvres, end bogie, apron, cooler, folded pantograph |
| `photo-jnr-truck-dt133.jpg` | JNR truck DT133.jpg | https://commons.wikimedia.org/wiki/File:JNR_truck_DT133.jpg | Muyo | CC BY-SA 3.0 | the end bogie square on (205 px/m): frame, sandboxes, brake cylinders, bolster, link, bracket |
| `photo-jnr-truck-dt134.jpg` | JNR truck DT134.jpg | https://commons.wikimedia.org/wiki/File:JNR_truck_DT134.jpg | Muyo | CC BY-SA 3.0 | the middle bogie square on: yoke, lower beam, link on one side |

## Measurements

One camera each for EF66 27 (three-quarter), 27 (side), 11 and 35, solved together over 130 points (x along the
body, symmetric about the middle; residuals 1.2 - 2.1 px) with the published 17.1 m, 2.8 m and bogie centres as scale;
EF66 20's camera solved against the result (15 points, a 500 px picture). Metres from the middle and the rail:

- **Nose** - body edge 8.30 at 1.25, brow 8.55 at 2.585, windscreen foot 8.13 at 2.95, head 7.755 at 3.53; the hood's lip 8.10.
- **Sides** - windows 1.42 wide at a pitch of 1.654, 2.85 - 3.14 up; louvres 2.27 - 2.73; stripe 1.82 - 1.90; door 6.06 - 6.54.
- **Ends** - lamps at 1.98 and 1.72, grille 1.73 - 1.96, number plate 2.30 - 2.50, apron 0.52 - 1.25.
- **Estimated** - the number plate's reach ahead of the keel (0.09), the cooler's width (1.46), the bogies' depth across.

## Published figures

- **Dimensions** - ja.wikipedia "国鉄EF66形電気機関車": length 18,200 mm over couplers, body 17,100 mm, 2,800 mm
  wide, roof 3,670 mm, front (cab roof) 3,872.3 mm, 4,200 mm with the pantographs folded; bogie centres
  5,300 mm, wheelbase 2,800 mm, wheels 1,120 mm; Bo-Bo-Bo, 100.8 t, 3,900 kW, 110 km/h, from 1968.
- **Gauge** - the prototype's track is 1,067 mm; the model keeps its real body on the game's standard-gauge wheelsets.
