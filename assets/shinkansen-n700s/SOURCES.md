# Shinkansen N700S source references

**Covers** - provenance of the Shinkansen N700S model (`proc-vehicle-shinkansen-n700s`): photographs, measurements and published dimensions.
**Code** - `generator/shinkansenN700s.ts`, `shinkansenN700sShape.ts`, `shinkansenN700sNose.ts`, `shinkansenN700sCar.ts`
**See also** - [the reference](../../docs/models/shinkansen.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), scaled to 1600 px on the long side at most.
The JR Central sets J2, J22 and J30 give the default livery; the JR Kyushu sets Y2 (car 722-8102) and Y4
the `jrKyushu` livery. The body is the same for both, so the side-on photograph of the JR Kyushu end car
also gives the JR Central nose's profile.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-n700s-j2.jpg` | Series-N700S-J2.jpg | https://commons.wikimedia.org/wiki/File:Series-N700S-J2.jpg | MaedaAkihiko | CC BY-SA 4.0 | set J2 from above: the plan of the nose, the canopy's windscreen and side windows, the blue lines and the blade |
| `photo-jr-central-n700s-front-kyoto-20180727.jpg` | JR Central N700S Front Kyoto 20180727.jpg | https://commons.wikimedia.org/wiki/File:JR_Central_N700S_Front_Kyoto_20180727.jpg | Hahifuheho | CC0 | front three-quarter: the snout, the spine, the valleys and the wing crests, the almond headlights, the windscreen |
| `photo-jr-series-n700s-j30-nozomi-4.jpg` | JR Series-N700S-J30 Nozomi-4.jpg | https://commons.wikimedia.org/wiki/File:JR_Series-N700S-J30_Nozomi-4.jpg | MaedaAkihiko | CC BY-SA 4.0 | set J30 head-on three-quarter: the windscreen and side window, the blade's shape, the pantograph covers on the roof |
| `photo-n700s-722-8102-front-side.jpg` | N700S 722-8102 Front-side.jpg | https://commons.wikimedia.org/wiki/File:N700S_722-8102_Front-side.jpg | MaedaAkihiko | CC BY-SA 4.0 | the end car side-on (set Y2): the nose's profile, the canopy's line, the headlight, the crew and passenger doors, the red skirt and line (about 125 px/m on the body's side) |
| `photo-n700sj22.jpg` | N700S系J22編成.jpg | https://commons.wikimedia.org/wiki/File:N700S%E7%B3%BBJ22%E7%B7%A8%E6%88%90.jpg | Santetsu | CC BY 4.0 | set J22 front three-quarter: the face; cars 1 and 2: window size and pitch, 13 windows on the end car, the doors, the band heights, the blade |
| `photo-n700s-y4-kamome-29.jpg` | N700S-Y4 Kamome-29.jpg | https://commons.wikimedia.org/wiki/File:N700S-Y4_Kamome-29.jpg | MaedaAkihiko | CC BY-SA 4.0 | JR Kyushu "Kamome" set Y4: the red lower body, the black canopy, the thin red line, the pantograph's cover |
| `photo-n700s8000.jpg` | N700S8000番台 西九州新幹線@新大村.jpg | https://commons.wikimedia.org/wiki/File:N700S8000%E7%95%AA%E5%8F%B0_%E8%A5%BF%E4%B9%9D%E5%B7%9E%E6%96%B0%E5%B9%B9%E7%B7%9A@%E6%96%B0%E5%A4%A7%E6%9D%91.jpg | Sevenstars20 | CC BY-SA 4.0 | set Y4 at Shin-Omura, front three-quarter: the badge and the lettering on the face, the emblems and the train's name along cars 1 and 2, the shields and the cover round the pantograph |
| `photo-jr-west-n700s-h2-hakata-station.jpg` | JR-WEST N700S H2 Hakata Station.jpg | https://commons.wikimedia.org/wiki/File:JR-WEST_N700S_H2_Hakata_Station.jpg | そそそようつべ | CC BY-SA 4.0 | the gold "N700 Supreme" in the bay behind the rear door of the JR West set H2, which the JR Central sets carry in the same place |

## Measurements

Cameras were fitted to seven of the photographs together (places every train shares: lamps, windscreen, doors,
windows a seat row of 1.04 m apart), and outlines traced in each were laid on one surface; the same point read
from two photographs agrees within 3 - 5 cm. Metres behind the tip (d) and over the rail (y).

- **Nose**: the lamp's tip d 0.46 - 0.49, y 1.33; the hood's joint d 0.5; the coupler's hatch d 0.17 - 0.28; the
  crew door d 7.4 - 7.95, its window y 2.23 - 2.8; the front passenger door's centre d 8.69; the roof rises from
  3.4 m at d 8.3 to 3.6 m at d 11.3.
- **Sides**: windows 0.5 m wide, y 2.06 - 2.62; car 16 fifteen (from d 10.7), car 1 thirteen (from d 10.38), the
  Kamome's car 1 eleven (from d 12.45), an intermediate car twenty; blue bands y 1.62 - 1.70 and 1.795 - 2.005; the
  Kamome's red line y 1.58 - 1.62, broken round its emblems.
- **Pantograph** (Y4, car 2): shields 6 m long at the foot, their tops at 4.6 m; the cover's top at about 4.35 m.
- **Leading bogie**: the opening in the covers suggests a centre about 5.7 m behind the tip; the model keeps 6.1 m.

## Published figures

- **Dimensions** - Wikipedia "N700S Series Shinkansen": end car 27.35 m, intermediate 25.0 m, 3.36 m wide, 3.6 m high, nose 10.7 m, bogie centres 17.5 m, 300 km/h (360 km/h tested), from 2020; JR Kyushu's 8000 series for the Nishi Kyushu Shinkansen (2022).
- **Width** - narrowed to 3.24 - 3.28 m (the Shinkansen gauge's 3.3 m; the E6 keeps its own).
