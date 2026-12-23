# CSD 556.0 - sources

**Covers** - the provenance of `veh-csd-556-0`: the vlakosimdb files, the running number, dimensions, reference photographs.
**Code** - `generator/csd556.ts`, `generator/csd498Tender.ts`, `generator/steamComparison.ts`
**See also** - [steam-locomotives.md](../../docs/models/steam-locomotives.md)

## vlakosimdb

From `janproch/vlakosimdb` at revision `b170acf`. Each `native/<key>/` holds the unchanged `vehicle.xml` (the folder's `index.xml`, Windows-1250), the model `index.xml`, the original BMPs (never the `_4x` remasters) and `landmarks.json`, the native pixel boxes of the comparison (`COMPARISON-<key>.md`).

| key | vlakosimdb folder | used for |
|---|---|---|
| `csd_556_0` | `db/train/loco/steam/csd_556_0` | the locomotive |
| `csd_556_0_t` | `db/train/loco/steam/csd_556_0#t` | the five-axle tender |

## Dimensions

No dimensioned drawing of the class was found on Wikimedia Commons. The model is measured on nine of the photographs below, all of 556.0506, whose cameras were solved together on the wheels (known diameters, a rail at 0): engine 14,665 mm from buffers to the tender joint, leading axle 2,300 mm behind the buffer heads, 2,600 to the first driver, drivers 4 x 1,650. Two views of a point agree within a few centimetres. Class data (cs.wikipedia, Lokomotiva 556.0): 1'E, drivers 1,400 mm, leading wheels 900 mm, cylinders 550 x 660 mm. The tender is the 498.1's family (`assets/steam-498-1`, dimensioned there).

vlakosimdb disagrees: its engine is 0.3 m too long, its chimney short and round, its tender's coal body ends at 5.4 m. The photographs win; the comparison's tolerances are widened for those boxes, with the reason in `landmarks.json`.

## Running number

`556.0506` with tender `935.2532`: the running preserved engine, in the paint of the 2019 photographs. (The model carried 556.0510 of the National Technical Museum before, of which only a door photograph is stored here.)

## Reference photographs

From Wikimedia Commons, scaled to 1,280 px.

| file | original | author | licence | use |
|---|---|---|---|---|
| `photo-gmund-csd-skoda-556-0506-05-27205379153.jpg` | [Gmünd CSD Skoda 556 0506 05 (27205379153).jpg](https://commons.wikimedia.org/wiki/File:Gm%C3%BCnd_CSD_Skoda_556_0506_05_%2827205379153%29.jpg) | Michel Huhardeaux from Brussels, Belgium | CC BY-SA 2.0 | broadside, left, engine and tender: lengths, axle spacing, silhouette |
| `photo-gmund-csd-skoda-556-0506-04-4702969747.jpg` | [Gmünd CSD Skoda 556 0506 04 (4702969747).jpg](https://commons.wikimedia.org/wiki/File:Gm%C3%BCnd_CSD_Skoda_556_0506_04_%284702969747%29.jpg) | Michel Huhardeaux from Brussels, Belgium | CC BY-SA 2.0 | right three-quarter at Gmund: the whole engine, used for the solved cameras |
| `photo-556-0506-praha-vrsovice-2019-05-02-01.jpg` | [556 0506 Praha Vrsovice 2019-05-02 01.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_01.jpg) | PetrS. | CC BY-SA 4.0 | left side, front third: deflector and roundel, cylinder casing, ladder, leading wheel, first driver |
| `photo-556-0506-praha-vrsovice-2019-05-02-02.jpg` | [556 0506 Praha Vrsovice 2019-05-02 02.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_02.jpg) | PetrS. | CC BY-SA 4.0 | left side, middle: domes, sand box and pipes, motion, drivers and weights |
| `photo-556-0506-praha-vrsovice-2019-05-02-03.jpg` | [556 0506 Praha Vrsovice 2019-05-02 03.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_03.jpg) | PetrS. | CC BY-SA 4.0 | left side, rear third: firebox, whistle, cab, hood, lagged pipes |
| `photo-556-0506-praha-vrsovice-2019-05-02-04.jpg` | [556 0506 Praha Vrsovice 2019-05-02 04.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_04.jpg) | PetrS. | CC BY-SA 4.0 | left side from the rear: spokes, bare rods, air reservoirs, motion girder |
| `photo-556-0506-praha-vrsovice-2019-05-02-08.jpg` | [556 0506 Praha Vrsovice 2019-05-02 08.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_08.jpg) | PetrS. | CC BY-SA 4.0 | tender rear, head-on: plate over a grille, ladder, red panel, lamps, beam |
| `photo-556-0506-praha-vrsovice-2019-05-02-10.jpg` | [556 0506 Praha Vrsovice 2019-05-02 10.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_10.jpg) | PetrS. | CC BY-SA 4.0 | the tender's rear lamps close up |
| `photo-556-0506-praha-smichov-2019-04-05-01.jpg` | [556 0506 Praha-Smichov 2019-04-05 01.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha-Smichov_2019-04-05_01.jpg) | PetrS. | CC BY-SA 4.0 | 556.0506 in 2019, right side: cab, door strip, bellows, tender front and its number |
| `photo-556-0506-praha-smichov-2019-04-05-02.jpg` | [556 0506 Praha-Smichov 2019-04-05 02.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha-Smichov_2019-04-05_02.jpg) | PetrS. | CC BY-SA 4.0 | **the state followed**, front: red star and plate, drums with gilt bands and emblem, white-legged hoops with red arches, red marker rods |
| `photo-22-8-15-190-years-of-the-railway-in-bujanov-017-20172177384.jpg` | [22.8-15 190 Years of the Railway in Bujanov 017 (20172177384).jpg](https://commons.wikimedia.org/wiki/File:22.8-15_190_Years_of_the_Railway_in_Bujanov_017_%2820172177384%29.jpg) | donald judge | CC BY 2.0 | the same, front right three-quarter: deflector section, drums, ladder, buffers |
| `photo-22-8-15-190-years-of-the-railway-in-bujanov-014-20172096904.jpg` | [22.8-15 190 Years of the Railway in Bujanov 014 (20172096904).jpg](https://commons.wikimedia.org/wiki/File:22.8-15_190_Years_of_the_Railway_in_Bujanov_014_%2820172096904%29.jpg) | donald judge | CC BY 2.0 | 556.0506 in 2015, head-on: widths of door, deflectors, chimney, lamps and hoops (all white then) |
| `photo-22-8-15-190-years-of-the-railway-in-bujanov-095-20608134610.jpg` | [22.8-15 190 Years of the Railway in Bujanov 095 (20608134610).jpg](https://commons.wikimedia.org/wiki/File:22.8-15_190_Years_of_the_Railway_in_Bujanov_095_%2820608134610%29.jpg) | donald judge | CC BY 2.0 | tender 935.2532, rear three-quarter: tank, coal body, ladder, lamps, red beam |
| `photo-22-8-15-190-years-of-the-railway-in-bujanov-102-20173643174.jpg` | [22.8-15 190 Years of the Railway in Bujanov 102 (20173643174).jpg](https://commons.wikimedia.org/wiki/File:22.8-15_190_Years_of_the_Railway_in_Bujanov_102_%2820173643174%29.jpg) | donald judge | CC BY 2.0 | right side from the cab: slotted strip, plate, sand pipes, domes |
| `photo-gmund-csd-556-0506-06-4714049194.jpg` | [Gmünd CSD 556 0506 06 (4714049194).jpg](https://commons.wikimedia.org/wiki/File:Gm%C3%BCnd_CSD_556_0506_06_%284714049194%29.jpg) | Michel Huhardeaux from Brussels, Belgium | CC BY-SA 2.0 | left side at Gmund: expansion link, eccentric rod, wheel weights |
| `photo-lokomotive-556-0-luschna.jpg` | [Lokomotive 556.0 Luschna.jpg](https://commons.wikimedia.org/wiki/File:Lokomotive_556.0_Luschna.jpg) | Rainerhaufe at German Wikipedia | CC BY-SA 3.0 | another 556.0 at Luzna, right three-quarter: roof, hood, domes, right side |
| `photo-lokomotiva-556-0510-003.jpg` | [Lokomotiva 556.0510 (003).jpg](https://commons.wikimedia.org/wiki/File:Lokomotiva_556.0510_%28003%29.jpg) | Art Jarka | CC BY-SA 3.0 | 556.0510 (National Technical Museum), door from above the platform: star, plate, dogs, hinge strap |
| `photo-556-0506-praha-vrsovice-2019-05-02-07.jpg` | [556 0506 Praha Vrsovice 2019-05-02 07.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_07.jpg) | PetrS. | CC BY-SA 4.0 | tender's three-axle bogie, frame and foot pipe |
| `photo-556-0506-praha-smichov-2019-04-05-03.jpg` | [556 0506 Praha-Smichov 2019-04-05 03.jpg](https://commons.wikimedia.org/wiki/File:556_0506_Praha-Smichov_2019-04-05_03.jpg) | PetrS. | CC BY-SA 4.0 | cab panel close up: slotted strip, lion, plate, red line, white foot |
| `photo-lokomotive-556-0.jpg` | [Lokomotive 556.0.jpg](https://commons.wikimedia.org/wiki/File:Lokomotive_556.0.jpg) | Original uploader was Rainerhaufe at de.wikipedia | CC BY-SA 3.0 | 556.0 on a special train, right side: red spokes, lining, tender |
