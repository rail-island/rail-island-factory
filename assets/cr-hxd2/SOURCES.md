# cr-hxd2 references

**Covers** - provenance of the `cr-hxd2` model's references: photographs and published figures.
**Code** - see the design that names `references: "cr-hxd2"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-hxd2-0001.jpg` | HXD2-0001.jpg | https://commons.wikimedia.org/wiki/File:HXD2-0001.jpg | 慕尼黑啤酒 | CC BY-SA 3.0 | HXD2 0001, front three-quarter: the Prima cab, the recess under it, the paler first plough |
| `photo-hxd20045-at-qinhuangdao-railway-station-20090810.jpg` | HXD20045 at Qinhuangdao Railway Station 20090810.jpg | https://commons.wikimedia.org/wiki/File:HXD20045_at_Qinhuangdao_Railway_Station_20090810.jpg | 颐园新居 | CC BY-SA 3.0 | HXD2 0045 with 0045 facing right, 2009: the right side, its doors, frame and boxes, the brow, the roof line |
| `photo-hxd20021-20180210.jpg` | HXD20021 20180210.jpg | https://commons.wikimedia.org/wiki/File:HXD20021_20180210.jpg | Tyg728 | CC BY-SA 4.0 | **the unit drawn**: HXD2 0021 in 2018, left side and face: paint and dirt, side layout, bogie, boxes under the frame |
| `photo-hxd20163-20180210.jpg` | HXD20163 20180210.jpg | https://commons.wikimedia.org/wiki/File:HXD20163_20180210.jpg | Tyg728 | CC BY-SA 4.0 | HXD2 0163, left side: lengths along the section, bogie centres, the raised rear pantograph |
| `photo-hxd20053.jpg` | HXD20053.jpg | https://commons.wikimedia.org/wiki/File:HXD20053.jpg | 颐园居 | CC BY-SA 4.0 | HXD2 0053, nearly head-on: face heights and widths, lamps, mesh, emblem, wiper, horns, coupler, plough |
| `photo-hxd20051-20250316.jpg` | HXD20051 20250316.jpg | https://commons.wikimedia.org/wiki/File:HXD20051_20250316.jpg | 颐园居 | CC0 | HXD2 0051 in 2025, right three-quarter: both sections, the roof line, dark red insulators |
| `photo-hxd2-0068-01.jpg` | 同蒲铁路修文站内的HXD2-0068 01.jpg | https://commons.wikimedia.org/wiki/File:%E5%90%8C%E8%92%B2%E9%93%81%E8%B7%AF%E4%BF%AE%E6%96%87%E7%AB%99%E5%86%85%E7%9A%84HXD2-0068_01.jpg | Liuxingy | CC BY-SA 4.0 | HXD2 0068, both sections side-on from the right: the inner ends, the roof line |

All seven show the original batch (0001-0180) in the delivered blue and silver; the later batches (1001-, 2001-,
flat sides, 9,600 kW) differ and were not used. **The model is HXD2 0021 as photographed in 2018**; the others
supply what its photograph hides (the right side, the roof, the front underside, the plough's stripes).

## Measuring

One camera per photograph (position, angles, focal length) and the common points on the locomotive were fitted
together, with the published 2 x 19.025 m over the couplers, 2.85 m width and 2.6 m wheelbase fixed: the median
error is about 1 px in every photograph (0068 is the loosest, on the roof). Positions are metres behind the
section's coupler face, heights over the rail; they stand at the head of the `generator/cnHxd2*.ts` modules.
The bogie centres come out 10.0 m apart (4.67 and 14.66 m); an older single-photograph fit said 9.4 m.
Not visible in any photograph, so guessed: the roof seen from straight above (which insulator stands how far from
the middle), the backs of the roof boxes, the middle of the underframe and the inner end wall.

## Published figures

- 2 x 19.025 m over the couplers (en.wikipedia "China Railways HXD2"; zh.wikipedia "和谐2型电力机车"
  gives 2 x 18.975 m), width 2.85 m, wheels 1.25 m, bogie wheelbase 2.6 m, 2 x 92 t (200 t ballasted
  to a 25 t axle load), 9,600 kW continuous / 10,000 kW maximum, 120 km/h.
