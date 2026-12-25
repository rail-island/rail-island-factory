# SNCF BB 22200 source references

**Covers** - provenance of the SNCF BB 22200 model (`proc-vehicle-sncf-bb22200`): nine photographs and the published figures.
**Code** - `generator/frBb22200.ts`, `generator/frNezCasse.ts`, `generator/frBb22200Front.ts`, `generator/frBb22200Body.ts`, `generator/frBb22200Under.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`), one at a time.
The seven marked (cam) were solved together as cameras over one set of points (rms 1.5 - 2.6 px), held to the
length, the bogies' distance and the rail; the solution returns the published 4.311 m at the resistor hood. It gives
the roof 3.66 m, the crease 2.13 m, the nose's foot 1.45 m over the rail. Each row says what it informed; the grey and PAC units only for the body, roof and face (shared by every livery).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-bb22394-antibes.jpg` | BB22394-Antibes.jpg | https://commons.wikimedia.org/wiki/File:BB22394-Antibes.jpg | Florian Pépellin | CC BY-SA 2.5 | 522394, beton, three-quarter: the band on the nose and its tongue, the diagonal, the dark grey cab, the orange mesh band; (cam) |
| `photo-bb-22274-a-amiens-16-avril-2014.jpg` | BB 22274 à Amiens - 16 avril 2014.jpg | https://commons.wikimedia.org/wiki/File:BB_22274_%C3%A0_Amiens_-_16_avril_2014.jpg | BB 22385 | CC BY-SA 4.0 | 22274 (grey), near side-on, right side: the grille, tanks, running gear, breakers and hood, the nose; (cam) |
| `photo-bb-22369-a-mericourt-depot-lens-20-aout-2009.jpg` | BB 22369 à Méricourt (dépot Lens) - 20 août 2009.jpg | https://commons.wikimedia.org/wiki/File:BB_22369_%C3%A0_M%C3%A9ricourt_(d%C3%A9pot_Lens)_-_20_ao%C3%BBt_2009.jpg | BB 22385 | CC BY-SA 4.0 | 422369, Fret: the green nose and sweep, its slanted rear edge, the FRET panel, the white stripe, the side number; (cam) |
| `photo-bb22266-en-livree-en-voyage.jpg` | BB22266 en livree en voyage.jpg | https://commons.wikimedia.org/wiki/File:BB22266_en_livree_en_voyage.jpg | Original uploader was Cevenol2 at fr.wikipedia | CC BY-SA 2.0 fr | 522266, En Voyage: the blue nose under the white line and grey band, the sky and clouds along the side, the number plate, the logo ahead of the door |
| `photo-bb-22232-a-amiens-28-juillet-2015.jpg` | BB 22232 à Amiens - 28 juillet 2015.jpg | https://commons.wikimedia.org/wiki/File:BB_22232_%C3%A0_Amiens_-_28_juillet_2015.jpg | BB 22385 | CC BY-SA 4.0 | 22232 (grey), left side: the roof (DC pantograph raised, knee toward cab 2; the line on its posts; resistor box; horns); (cam) |
| `photo-bb22223-bercy.jpg` | BB22223 bercy.jpg | https://commons.wikimedia.org/wiki/File:BB22223_bercy.jpg | Réda TP | CC BY-SA 4.0 | 822223 (PAC livery), almost head-on at 105 px/m: the lamps and their housings, windscreens and pillar (shape only); (cam) |
| `photo-522230-and-122328-gare-du-nord-side-on.jpg` | 522230 and 122328 Gare du Nord side on.jpg | https://commons.wikimedia.org/wiki/File:522230_and_122328_Gare_du_Nord_side_on.jpg | kitmasterbloke | CC BY 2.0 | 522230 (grey) side-on and 122328 (beton): the grille and doors (fit), the beton diagonal's angle; (cam) |
| `photo-bb-22342-a-amiens-28-juillet-2015.jpg` | BB 22342 à Amiens - 28 juillet 2015.jpg | https://commons.wikimedia.org/wiki/File:BB_22342_%C3%A0_Amiens_-_28_juillet_2015.jpg | BB 22385 | CC BY-SA 4.0 | 122342, beton (the modelled unit): band heights, the nose, the diagonal's edges, the dark grey cab, the tongue under the SNCF plate, logo, arms and number positions; (cam) |
| `photo-bb-22275-strasbourg-29-10-2012-fws.jpg` | BB 22275-strasbourg-29-10-2012-fws.jpg | https://commons.wikimedia.org/wiki/File:BB_22275-strasbourg-29-10-2012-fws.jpg | Francisco Welter-Schultes | CC0 | 422275, Fret, the other side: the sweep at the reader's left on both sides, the short green end, the nose plate and logo |

## Published figures

- **Figures** - Wikipedia, [SNCF Class BB 22200](https://en.wikipedia.org/wiki/SNCF_Class_BB_22200): power (4,360 kW), top speed and first year; French Wikipedia, [BB 22200](https://fr.wikipedia.org/wiki/BB_22200) (after Defrance 1976, Redoutey 2007): 17.48 m over the buffers, 3.053 m wide, 4.311 m high, 90 t, bogie centres 9.694 m, bogie wheelbase 2.8 m, 1.25 m wheels, two AM 18 pantographs (one for each current), 160 km/h (200 with TVM). Running numbers modelled: 122342 (beton), 522266 (En Voyage), 422369 (Fret).
