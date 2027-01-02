# NS ICR coach source references

**Covers** - provenance of the NS ICR coach model (`proc-vehicle-ns-icr-coach`): the photographs it was laid out from and the published figures.
**Code** - `generator/nlIcrCoach.ts`, `generator/nlIcrCoachBody.ts`
**See also** - [the reference](../../docs/models/netherlands-trains.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), from the Dutch article Intercityrijtuig and the German article NS-Baureihe 1700.
The side was unrolled with a camera fitted to the ten equal windows of the Amsterdam photograph and set against the
frontal view of the two ends at Brussel-Zuid (`generator/nlIcrCoachBody.ts` states the figures).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-icr-2e-klasse-amsterdam-2017.jpg` | ICR 2e klasse Amsterdam 2017.jpg | https://commons.wikimedia.org/wiki/File:ICR_2e_klasse_Amsterdam_2017.jpg | TGr_79 | CC BY-SA 2.0 | ICRm B 61 84 20-70 208-5 (Bpmez10), side: the window and door layout, the heights, the yellowBlue paint, the class numerals, the NS logo, the roof intake and ventilators, the underframe, the bogie |
| `photo-ns-intercityrijtuig-intercity-plus-1e-klasse.jpg` | NS Intercityrijtuig Intercity Plus 1e klasse.jpg | https://commons.wikimedia.org/wiki/File:NS_Intercityrijtuig_Intercity_Plus_1e_klasse.jpg | TGr_79 | CC BY 2.0 | an A before the refurbishment (Intercity Plus paint, not modelled), side: the first class's layout (the same shell as the B), every window with its top light, the toilet window |
| `photo-ns-1771-met-intercityrijtuig.jpg` | NS 1771 met intercityrijtuig.jpg | https://commons.wikimedia.org/wiki/File:NS_1771_met_intercityrijtuig.jpg | TahR78 at Dutch Wikipedia | CC BY-SA 3.0 | ICRm B behind 1771, three-quarter close-up of the toilet end: the narrow door, its two leaf windows, the toilet window, the end wall's paint |
| `photo-icrm-diepenveen.jpg` | ICRM Diepenveen.JPG | https://commons.wikimedia.org/wiki/File:ICRM_Diepenveen.JPG | Martijnvanvulpen | CC BY-SA 3.0 | an ICRm train led by a Bs driving trailer (not modelled), three-quarter: the roof's profile and the band's run along a train |
| `photo-icr-50-8420-70-581-8.jpg` | ICR 50 8420-70 581-8.jpg | https://commons.wikimedia.org/wiki/File:ICR_50_8420-70_581-8.jpg | Erik Baas | CC BY-SA 3.0 | ICR B 50 84 20-70 581-8 in NS International paint (not modelled): the toilet end's door, the roof's end |
| `photo-icr-deuren-brussel-z-1.jpg` | ICR deuren Brussel Z 1.jpg | https://commons.wikimedia.org/wiki/File:ICR_deuren_Brussel_Z_1.jpg | Stratoswift | CC0 | two ICRm ends side by side, seen square on: both doors, their panes, diamonds, gutters and steps, the roof intake, the toilet window, the grab rails, the paint's heights and blue and yellow |
| `photo-icr-b-brussel-z.jpg` | ICR B Brussel Z.jpg | https://commons.wikimedia.org/wiki/File:ICR_B_Brussel_Z.jpg | Stratoswift | CC BY 4.0 | ICRm B, three-quarter: the roof's end and intake, the window frames, the bogie's spring and damper, the logo and the Belgian railways' oval on the yellow |
| `photo-brussel-noord-febr-1985.jpg` | Brussel Noord febr 1985.jpg | https://commons.wikimedia.org/wiki/File:Brussel_Noord_febr_1985.jpg | Smiley.toerist | CC BY-SA 4.0 | an ICR B as delivered, side: `yellowGrey`, the bright frames and hoppers, the grab rail, the black logo, the blue foot line |
| `photo-buurlandtreinen-in-hbf-keulen-1983.jpg` | Buurlandtreinen in Hbf Keulen 1983.jpg | https://commons.wikimedia.org/wiki/File:Buurlandtreinen_in_Hbf_Keulen_1983.jpg | Smiley.toerist | CC BY-SA 4.0 | the end of an ICR as delivered: the flat wall, the tail lamps, the rubber tubes, the end door, the sockets' bay |
| `photo-barendrecht-boven-en-onder-9474350156.jpg` | Barendrecht boven en onder (9474350156).jpg | https://commons.wikimedia.org/wiki/File:Barendrecht_boven_en_onder_(9474350156).jpg | Rob Dammers | CC BY 2.0 | an ICRm train from above: the ribbed crown, the smooth shoulders, the ventilators in pairs |
| `photo-icr-a-brussel-z.jpg` | ICR A Brussel Z.jpg | https://commons.wikimedia.org/wiki/File:ICR_A_Brussel_Z.jpg | Stratoswift | CC BY 4.0 | ICRm A (61 84 10-70 35.-6, its last digit read through the check digit), three-quarter: first class's lines in the eaves and over the yellow, the underframe boxes |
| `photo-station-maastricht-1986-4.jpg` | Station Maastricht 1986 4.jpg | https://commons.wikimedia.org/wiki/File:Station_Maastricht_1986_4.jpg | Smiley.toerist | CC BY-SA 4.0 | an ICR A as delivered beside 2105, side: `yellowGrey` of first class, its lines and numerals, the dark roof |

## Published figures

- **Figures** - Wikipedia, [Intercityrijtuig](https://nl.wikipedia.org/wiki/Intercityrijtuig): 26.4 m, Y32 bogies, 160 km/h, built by Talbot from 1980; the usual blue band round the windows (the Benelux coaches had it in bordeaux red); the ICRm refurbishment (2000-06) with air conditioning and a slightly changed scheme (`generator/nlIcrCoach.ts`, `generator/openttdTable.ts`, [netherlands-trains.md](../../docs/models/netherlands-trains.md)).
- **The delivered paint** - the photographs of 1983 - 1986 show the blue band, a blue foot line and a dark grey roof; no grey foot line was found. The number 50 84 10-70 004-3 is the Intercity Plus photograph's, 50 84 20-70 581-8 the NS International one's.
