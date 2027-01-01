# cr-ss8 references

**Covers** - provenance of the `cr-ss8` model's references: photographs and published figures.
**Code** - see the design that names `references: "cr-ss8"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ss8-0077-20100614.jpg` | SS8-0077 20100614.jpg | https://commons.wikimedia.org/wiki/File:SS8-0077_20100614.jpg | 颐园新居 | CC BY-SA 3.0 | SS8 0077 (Beijing depot), left side nearly square-on: the side's layout - cab window, door, the light blue slanted band, the louvre panel and its slanted ends, the six oval windows (3.12 - 3.35 m), the bands, the skirts' slopes, the drip ledge, every place along the roof and below the sill, axles 3.07 and 5.97 m from the middle |
| `photo-ss8-0191-hunghom.jpg` | SS8-0191 Hunghom.jpg | https://commons.wikimedia.org/wiki/File:SS8-0191_Hunghom.jpg | Wrightbus | CC BY 3.0 | SS8 0191 (Guangzhou depot), front close-up: the windscreens' white rims, the headlight pod, the cream chevron and the lamp housings, the plough |
| `photo-ss8-0228-guangzhou-east-20100725.jpg` | SS8-0228 Guangzhou East 20100725.jpg | https://commons.wikimedia.org/wiki/File:SS8-0228_Guangzhou_East_20100725.jpg | 颐园新居 | CC BY-SA 3.0 | SS8 0228 (Guangzhou depot), left front three-quarter: the raked face and swept corners, the large raked cab side window, the side's cream band with the red number; the model's running number |
| `photo-ss8-0001.jpg` | 广深公司的SS8-0001仍在正常运用中.jpg | https://commons.wikimedia.org/wiki/File:%E5%B9%BF%E6%B7%B1%E5%85%AC%E5%8F%B8%E7%9A%84SS8-0001%E4%BB%8D%E5%9C%A8%E6%AD%A3%E5%B8%B8%E8%BF%90%E7%94%A8%E4%B8%AD.jpg | XHZGC | CC BY-SA 4.0 | SS8 0001, front three-quarter from above: the roof (air conditioner, pantograph behind it, roof equipment), the face's plan |
| `photo-ss8-0156-in-xiaobei-guangzhou-20251120.jpg` | SS8-0156 in Xiaobei, Guangzhou 20251120.jpg | https://commons.wikimedia.org/wiki/File:SS8-0156_in_Xiaobei,_Guangzhou_20251120.jpg | KK. | CC BY 4.0 | SS8 0156, nearly head-on: the face's widths and heights (windscreens 0.18 - 1.19 m from the middle, 2.67 - 3.39 m high; cream chevron 2.12 - 2.43 m at the top, to 1.47 m in the middle; lamps 1.70 - 1.91 m; headlight pod on the top edge), the plough's stripes |

## Figures

English and Chinese Wikipedia, "China Railways SS8" / "韶山8型电力机车" (infobox): 17,516 mm over the coupler
centres, a 16,300 mm body, 3,100 mm wide, 4,040 mm to the pantograph seat, 88 t (22 t axle load), Bo-Bo,
3,600 kW, 170 km/h in service (239.6 km/h record by SS8 0001 in 1998), wheels 1,250 mm new (1,200 mm half
worn), two single-arm pantographs (TSG3, later DSA-200), one behind each cab. Bogie centres and the bogie
wheelbase are not published there: measured from the photographs (9.04 m and 2.90 m).

## Measuring

The five cameras were solved together with the points they share (bundle adjustment, most residuals below 3 px at
1280 px) and scaled to the 17.516 m over the couplers; the model's measurements are in `generator/cnSs8*.ts`.

## Livery

Every photograph shows the class's blue livery (light blue, cream, royal blue, a navy stripe); no SS8 in red and
white was found, so the model is in the blue livery (its single livery is not a parameter).
