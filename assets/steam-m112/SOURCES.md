# CSD M 112.0 - sources

**Covers** - the provenance of `proc-vehicle-csd-m112`: the vlakosimdb files, the running number, reference photographs.
**Code** - `generator/csdM112.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_m112` | `db/train/loco/steam/csd_m112` | the first model; what no photograph shows: the colours and the rear end |

## Identity and dimensions

The CSD M 112.0 is no railcar but a small baggage locomotive, a "Gepaecklokomotive" after Elbel: class IXb 402 - 410 of the Austrian North Western Railway (Floridsdorf, 1880), then kkStB 4.0, from 1925 CSD M 112.001 - 003, withdrawn by 1948; none is preserved.

Class data (de.wikipedia "KkStB 4.0", cs.wikipedia "Lokomotiva M 112.0", loco-info.com): A1 n2t, 8,442 mm over the buffers, 4,040 mm high, wheelbase 3,800 mm, wheels 1,015 mm, cylinders 225 x 400 mm, 16.2 - 17.2 t empty and 20.0 - 21.0 t in service, 45 km/h, 0.9 m3 of water.

Measured on the side view of 403 (190 px/m at the front of a 1,600 px scan, 178 at the rear, set by the length over the buffers and checked by the wheelbase). The drawing's axles lie 0.2 m further forward, its wheels are 0.85 m and it stands a second stack on the boiler that no photograph shows: the photographs win, and `landmarks.json` gives the reason for each tolerance. The chimney ends at 3.6 m on 403 and at about 3.8 m in 1938; the model follows 1938.

## Running number

`M 112.001`: photographed at Polna in 1938. Its plate and badge on the cab side are read from that photograph; their colours are not known.

## Reference photographs

From Wikimedia Commons. The pages name no author; the files are public domain by age.

| file | Commons file | page | author | licence | use |
|---|---|---|---|---|---|
| `photo-onwb-ixb-403.jpg` | ONWB IXb 403.jpg | https://commons.wikimedia.org/wiki/File:ONWB_IXb_403.jpg | unknown | Public domain | 403, later M 112.002: the whole left side square on, the source of every measurement, the frames, the motion, the van |
| `photo-m-112-001-1938-polna.jpg` | M 112 001 1938 Polna.jpg | https://commons.wikimedia.org/wiki/File:M_112_001_1938_Polna.jpg | unknown | Public domain | M 112.001: cab opening, door, number plate and badge, grab rails, the sliding door's rollers, a lamp on the beam, both footboards |
| `photo-m112-001-polna-1938-c2.jpg` | M112 001 Polna 1938 c2.jpg | https://commons.wikimedia.org/wiki/File:M112_001_Polna_1938_c2.jpg | unknown | Public domain | M 112.001 at the head of its train: two lamps on the front beam, no second stack |
| `photo-kkstb-3-001.jpg` | KkStB 3.001.jpg | https://commons.wikimedia.org/wiki/File:KkStB_3.001.jpg | unknown | Public domain | the forerunner 401 (class IXa, 1879), right side: the roof's battens, the plate on the dome; its motion and van differ and are not used |

In no photograph: both ends square on, the right side, the cab's fittings and front windows. The right side mirrors the left; the front door follows the outline seen on 403; the rear end has the drawing's window between its boards.
