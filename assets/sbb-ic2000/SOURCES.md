# SBB IC 2000 coach source references

**Covers** - provenance of the SBB IC 2000 coach model (`proc-vehicle-sbb-ic2000`): eight photographs and the published figures.
**Code** - `generator/sbbIc2000.ts`, `generator/sbbIc2000Shell.ts`, `generator/sbbIc2000Side.ts`, `generator/sbbIc2000End.ts`, `generator/sbbIc2000Under.ts`
**See also** - [the reference](../../docs/models/switzerland-trains.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), the first four the files the de.wikipedia article "IC2000" shows.
The last four are 1280 px copies; their cameras were solved together for every measure in the modules' comments.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ic2000-z-rich-luzern.jpg` | IC2000 Zürich - Luzern.jpg | https://commons.wikimedia.org/wiki/File:IC2000_Z%C3%BCrich_-_Luzern.jpg | Kabelleger / David Gubler (http://www.bahnbilder.ch) | Public domain | three-quarter view from above: the stepped bottom of the end sections, the coral door strips and the three roof dashes over each door, the stair slits, the gangway seal round the end's outline, the window rows |
| `photo-ic-2000-zehn-wagen-cropped-20080330y222a.jpg` | IC 2000 (zehn Wagen), cropped, 20080330Y222a.jpg | https://commons.wikimedia.org/wiki/File:IC_2000_(zehn_Wagen),_cropped,_20080330Y222a.jpg | Markus Giger | CC BY-SA 2.5 ch | side view of a ten-car train: door positions at both ends of each car, the end sections' windows |
| `photo-ic-bei-siegershausen.jpg` | IC bei Siegershausen.jpg | https://commons.wikimedia.org/wiki/File:IC_bei_Siegershausen.jpg | Plutowiki | CC0 | the near side-on view measured at true scale (one A car, coupling plane to coupling plane): door strips 7.0 m from the coupling planes and 1.7 m wide, three upper windows over each end section and five between the doors on a 2.0 m pitch, the band heights, the first class car's yellow line across the door strips |
| `photo-familienwagen-ic-2000-bt5085-26-94-925-2-april2013.jpg` | Familienwagen IC 2000 Bt5085 26-94 925-2 April2013.jpg | https://commons.wikimedia.org/wiki/File:Familienwagen_IC_2000_Bt5085_26-94_925-2_April2013.jpg | Markus Giger | CC BY-SA 4.0 | the close side view (Bt 50 85 26-94 925-2): heights at 115 px/m of the paint edges, the windows of both decks and the blue class strip with its numerals; the lettering of 26.80 m over the buffers and 20.00 m between the bogie centres; the running number's place on the lower body |
| `photo-ffs-b-50-85-26-94-068-1-chur-280615.jpg` | FFS B 50 85 26-94 068-1 Chur 280615.jpg | https://commons.wikimedia.org/wiki/File:FFS_B_50_85_26-94_068-1_Chur_280615.jpg | NAC | CC BY-SA 4.0 | the second class coach drawn: a close near side with its door, grilles, panel joints, the sheet over the bogie, the oval louvre, the running number |
| `photo-ffs-a-50-85-16-94-055-0-bossiere-260411.jpg` | FFS A 50 85 16-94 055-0 Bossiere 260411 97121 Ls-Fri.jpg | https://commons.wikimedia.org/wiki/File:FFS_A_50_85_16-94_055-0_Bossiere_260411_97121_Ls-Fri.jpg | NAC | CC BY-SA 4.0 | the first class coach drawn: the whole side and the open end with its gangway; the advertising it carries on a test run is left out |
| `photo-ffs-a-508516-94082-4-visp-150613.jpg` | FFS A 508516-94082-4 Visp 150613.jpg | https://commons.wikimedia.org/wiki/File:FFS_A_508516-94082-4_Visp_150613.jpg | NAC | CC BY-SA 3.0 | a second A car from close by: the line's slanted yellow ends, the door, the bogie; this one has four lower windows |
| `photo-ffs-ad-50-85-86-94-029-0-brig-121116.jpg` | FFS AD 50 85 86-94 029-0 Brig 121116.jpg | https://commons.wikimedia.org/wiki/File:FFS_AD_50_85_86-94_029-0_Brig_121116.jpg | NAC | CC BY-SA 4.0 | the sister with a luggage room: the bogie at 73 px/m and the corner of the end wall |

## Running numbers

Both are photographed coaches: first class `A 50 85 16-94 055-0`, second class
`B 50 85 26-94 068-1`; their check digits are valid.

## Published figures

- **Figures** - Wikipedia, [IC 2000](https://en.wikipedia.org/wiki/IC_2000) and de.wikipedia
  [IC2000](https://de.wikipedia.org/wiki/IC2000): length, top speed and first year as the design
  states them; the window counts (A 13 upper a side, B 14 upper and 5 lower), the gangways in the
  upper deck, the equipment over the bogies and the entrances in the lower deck
  (`generator/sbbIc2000.ts`, `generator/openttdTable.ts`,
  [switzerland-trains.md](../../docs/models/switzerland-trains.md)).
