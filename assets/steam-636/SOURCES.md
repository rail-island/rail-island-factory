# CSD 636 Mallet - sources

**Covers** - the provenance of `veh-csd-636`: the vlakosimdb files, what the class was, dimensions, the running number, reference photographs.
**Code** - `generator/csd636.ts`, `generator/csd636Tender.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_636` | `db/train/loco/steam/csd_636` | the locomotive |
| `csd_636tend` | `db/train/loco/steam/tender/csd_636tend` | the tender |

## The class

CSD 636.0 was the Hungarian State Railways' class 601: a (1'C)C h4v compound Mallet by MAVAG, Budapest, 60 for MAV from 1914 to 1921. Six stayed in Czechoslovakia, 601.021, 036, 038, 040, 055 and 056, and became 636.001 - 006 with tenders 526.001 - 006 (Hungarian type S). They went to MAV in 1938-39; two came back after 1945 and were withdrawn in 1947. Yugoslavia had 36 as class 32, Romania 15. None is preserved.

**No photograph of an engine under its CSD number was found.** The photographs below show the class under its Hungarian and Yugoslav numbers.

## Dimensions

- **Lengths** are measured on the MAV type drawing of 601,058 - 060 reproduced in Vincze Tamas's article in Vasutgepeszet 2014/4 (its licence is unclear, so it is cited, not stored), at 67 px/m, checked by its written figures: engine wheelbase 11,900 mm, with tender 19,182, over buffers 22.57 m, height 4,650, drivers 1,440, leading wheels 950, cylinders 520 and 850 x 660 mm.
- **Widths, heights and what the drawing omits** are measured on five photographs whose cameras were solved on the wheels.
- **Weight** in service: engine 109.3 t, tender 56.2 t (the game figure was 200 t for the engine before).
- vlakosimdb disagrees (1.3 m drivers, a tender 0.7 m too long, its coal 0.4 m too high): the comparison's tolerances are widened for those boxes, with the reason in `landmarks.json`.

## What comes from where

| feature | from |
|---|---|
| right side, door, front lamps, cylinders, motion, reservoirs | the MAV photographs |
| left side, compressor, lagged pipes | JZ 32-015 |
| cab roof and ventilator, tender's top, rear, rear lamps and steps | the JZ 32 at Split, about 1952 |
| red number plates on door, cab and tender | **assumed** after CSD practice; plates of that place are on the MAV and JZ engines |
| black without lining, wheels included | all photographs, which are black and white; no CSD paint is documented |
| tender's wheel spokes, details of its bogies | **guessed**: in shadow on every photograph |

A snowplough (one photograph only) is left out. No reservoir can be seen on the left, so none is drawn there.

## Running number

`636.001` with tender `526.001`: the former MAV 601.021 (MAVAG 3765/1916), the first of the six. A real number, but no photograph shows it carried.

## Reference photographs

From Wikimedia Commons, scaled to 1,280 px.

| file | original | author | licence | use |
|---|---|---|---|---|
| `photo-mav-class-601-steam-engine.jpg` | [MÁV Class 601 steam engine.jpg](https://commons.wikimedia.org/wiki/File:M%C3%81V_Class_601_steam_engine.jpg) | Unknown military photographer | Public domain | MAV 601, right front three-quarter: door and dogs, lamps on the platform, both cylinder sizes, motion, pipes, footplank; the main solved camera |
| `photo-mav-class-601-1914.jpg` | [Máv Class 601 1914.jpg](https://commons.wikimedia.org/wiki/File:M%C3%A1v_Class_601_1914.jpg) | Unknown (works postcard) | Public domain | MAV 601 as built, 1914: right side and tender |
| `photo-mav-601.jpg` | [MÁV 601.jpg](https://commons.wikimedia.org/wiki/File:M%C3%81V_601.jpg) | Unknown | Public domain | MAV 601 as built, right three-quarter with the tender: rivet rows, purifier, reservoirs, exhaust column, plates on cab and tender; solved camera |
| `photo-jz-class-32-mallet-locomotive-in-split-ca-1952.jpg` | [JZ class 32 Mallet locomotive in Split ca 1952.jpg](https://commons.wikimedia.org/wiki/File:JZ_class_32_Mallet_locomotive_in_Split_ca_1952.jpg) | foundin_a_attic | CC BY 2.0 | JZ 32 from the right and above: roof and ventilator, tender side, shelf and coal walls, both ladders; solved camera |
| `photo-parna-lokomotiva-jz-serije-32.jpg` | [Parna lokomotiva JŽ serije 32.jpg](https://commons.wikimedia.org/wiki/File:Parna_lokomotiva_J%C5%BD_serije_32.jpg) | Ex13 | CC BY-SA 3.0 | JZ 32, cross-check of the front and cylinders |
| `photo-malletjz32-015.jpg` | [MalletJZ32-015.jpg](https://commons.wikimedia.org/wiki/File:MalletJZ32-015.jpg) | Dr. E. Scherer | CC BY-SA 3.0 | JZ 32-015, the only view of the **left side**: compressor, lagged steam pipes, peep holes, steam pipe; solved camera |
| `photo-1928-evzen-deroco-pred-p.jpg` | [1928-evzen-deroco-pred-p.jpg](https://commons.wikimedia.org/wiki/File:1928-evzen-deroco-pred-p.jpg) | Unknown | Public domain | JDZ engine in 1928, front three-quarter: door and hinge straps |
| `photo-split-jz-engine-shed-ca-1952.jpg` | [Split JZ engine shed ca 1952.jpg](https://commons.wikimedia.org/wiki/File:Split_JZ_engine_shed_ca_1952.jpg) | foundin_a_attic | CC BY 2.0 | JZ 32 from behind, the only view of the **tender's rear**: chest, steps, lamps; the cab's rear, the ventilator; solved camera |
