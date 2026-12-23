# DB 103 source references

**Covers** - provenance of the DB 103 model (`proc-vehicle-db-103`): photographs, measurements and published figures.
**Code** - `generator/deBr103.ts`, `generator/deBr103Body.ts`, `generator/deBr103Under.ts`, `generator/deLocos.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). Where the author column
repeats the file page's attribution line, see the file page for the uploader.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-103-113-7-munchen-hbf.jpg` | 103-113-7 München Hbf.jpg | https://commons.wikimedia.org/wiki/File:103-113-7_M%C3%BCnchen_Hbf.jpg | Sunstarfire | CC BY-SA 4.0 | the side (TEE, 103 113): the five window bays in two rows, the body joints, the door and cab window positions (1-D projective fit over the bays), the stripe round the nose ending at the cab joint, the cream line over the skirt, the lamp housings |
| `photo-103-113-luetzel-03042010.jpg` | 103 113 Luetzel 03042010.jpg | https://commons.wikimedia.org/wiki/File:103_113_Luetzel_03042010.jpg | Commons file page (uploader) | CC BY-SA 3.0 | head-on front (TEE): every height (skirt, buffers, lamps, stripe, emblem, top lamp, windscreen, crown; 175 px/m from rail to crown), lamp spacing, windscreen width, the single-arm pantographs |
| `photo-103233-koblenz-luetzel-06052006.jpg` | 103233 Koblenz-Luetzel 06052006.jpg | https://commons.wikimedia.org/wiki/File:103233_Koblenz-Luetzel_06052006.jpg | Commons file page (uploader) | CC BY-SA 3.0 | the long-cab side (103 233): cab window and door positions of 103 216 - 245; the traffic red livery (white front band, grey skirt) and its number |
| `photo-db-103-228-3-in-flensburg.jpg` | DB 103 228-3 in Flensburg.jpg | https://commons.wikimedia.org/wiki/File:DB_103_228-3_in_Flensburg.jpg | Peter L. Svendsen | CC BY-SA 3.0 | the orient red livery (the light grey bib), its number 103 228-3 |
| `photo-103-245-munchen.jpg` | 103 245 München.jpg | https://commons.wikimedia.org/wiki/File:103_245_M%C3%BCnchen.jpg | Sebastian Terfloth (User:Sese_Ingolstadt) | CC BY 2.5 | 103 245-7 (long cab): the grey roof hood, the grey skirt and fairings in the last years |
| `photo-drei-elektrolokomotiven-der-baureihe-103-im-bahnhof-bremen-h.jpg` | Drei Elektrolokomotiven der Baureihe 103 im Bahnhof Bremen-Hemelingen.jpg | https://commons.wikimedia.org/wiki/File:Drei_Elektrolokomotiven_der_Baureihe_103_im_Bahnhof_Bremen-Hemelingen.jpg | Benedikt Dohmen (user Benedictus), Archiv-Nr. 60/12 | CC BY-SA 4.0 | the original TEE scheme with the grey skirt and the single-arm pantographs (103 222, 230) |
| `photo-103-184-db-nahe-osterm-nchen-bayern-1.jpg` | 103 184 DB nahe Ostermünchen - Bayern (1).JPG | https://commons.wikimedia.org/wiki/File:103_184_DB_nahe_Osterm%C3%BCnchen_-_Bayern_(1).JPG | Steffs88 | CC BY-SA 4.0 | the TEE paint (stripe, cream line, grey skirt), the pantograph positions (rear raised) |
| `photo-db-103-226-7.jpg` | DB 103 226 7.JPG | https://commons.wikimedia.org/wiki/File:DB_103_226_7.JPG | Wiki05 | CC0 | front close-up: windscreen frame and pillar, top lamp, emblem, lamp housings, buffers |
| `photo-103-220-00-am-20-09-09-in-neustadt-weinstrae.jpg` | 103-220-00 am 20-09-09 in Neustadt Weinstraße.jpg | https://commons.wikimedia.org/wiki/File:103-220-00_am_20-09-09_in_Neustadt_Weinstra%C3%9Fe.jpg | © Sam Gamdschie / Wikipedia | CC BY-SA 3.0 | 103 220-0 (long cab): the buffer beam, hoses, steps and plough plate without the apron |
| `photo-103-113-7-flickr-18917482711.jpg` | 103 113-7 (Flickr 18917482711).jpg | https://commons.wikimedia.org/wiki/File:103_113-7_(Flickr_18917482711).jpg | Paul Smith from UK | CC BY 2.0 | the main side photograph (103 113-7): the camera fitted on the machine room; louvres, joints, door, handrails, steps, cab window, roof hood, raised pantograph, the running gear |
| `photo-103-226-7-flickr-18917663441.jpg` | 103 226-7 (Flickr 18917663441).jpg | https://commons.wikimedia.org/wiki/File:103_226-7_(Flickr_18917663441).jpg | Paul Smith from UK | CC BY 2.0 | 103 226-7 head-on (long cab): the front without fairings and apron |
| `photo-103-113-7-flickr-18292010134.jpg` | 103 113-7 (Flickr 18292010134).jpg | https://commons.wikimedia.org/wiki/File:103_113-7_(Flickr_18292010134).jpg | Paul Smith from UK | CC BY 2.0 | 103 113-7, three-quarter: checking the nose |
| `photo-freiburg-eisenbahnausstellung-e-lok-103-237-4-publikum-steig.jpg` | Freiburg- Eisenbahnausstellung; E-Lok 103 237-4; Publikum steigt auf - LABW - Staatsarchiv Freiburg W 134 Nr. 104328a.jpeg | https://commons.wikimedia.org/wiki/File:Freiburg-_Eisenbahnausstellung;_E-Lok_103_237-4;_Publikum_steigt_auf_-_LABW_-_Staatsarchiv_Freiburg_W_134_Nr._104328a.jpeg | Willy Pragher | CC BY 4.0 | the TEE livery and its number 103 237-4 as delivered (long cab): the longer cab, windscreen, nose, emblem, grey skirt, buffer fairings, apron, axle beams and sand boxes |

## Measurements (model metres)

Cameras were fitted to the side, three-quarter and head-on photographs of 103 113 together, and one to 103 237-4;
the residuals are mostly under 3 px. The figures are in `generator/deBr103Body.ts` and `deBr103Under.ts`.

- The long cab has the short one's nose 0.35 m further forward; joint, door and machine room do not move.
- Louvred bays from |x| 0 - 1.01, 1.22 - 3.24 and 3.42 - 5.44, rows 2.14 - 2.74 and 2.87 - 3.45; door 6.33 - 6.87;
  cab joint 7.38; cab window 7.87 - 8.86 at its foot, 8.61 at its head.
- Windscreen 2.86 - 3.445 high, 1.98 m across its foot; lower lamps 1.61, 0.86 m out; waist 1.79; skirt 0.87.

## Published figures

- Length over buffers 20.2 m (103 216 - 245; 19.5 m for 103 101 - 215), width 3.09 m, Co'Co', 1.25 m
  wheels, 114 t, 7,440 kW, 200 km/h; the class's Wikipedia article and the table in
  [germany-trains.md](../../docs/models/germany-trains.md) (`generator/openttdTable.ts`).
- Pivots 9.6 m apart, 2 x 2.25 m in a bogie, roof body height 3.862 m (de.wikipedia, DB-Baureihe 103).
- Running numbers (all long-cab locomotives, check digits valid): TEE 103 237-4, orient red 103 228-3,
  traffic red 103 233-3.
