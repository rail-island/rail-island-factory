# db-e10 references

**Covers** - provenance of the `db-e10` model's references: photographs and published figures.
**Code** - `generator/dbE10.ts`, `generator/dbE10Body.ts`, `generator/dbE10Under.ts`, `test/face-db-e10.test.ts`
**See also** - [docs/models/mainline-electrics.md](../../docs/models/mainline-electrics.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-110-285-4-kobaltblau.jpg` | 110 285-4 kobaltblau.jpg | https://commons.wikimedia.org/wiki/File:110_285-4_kobaltblau.jpg | Benedictus | CC BY-SA 3.0 | side and three-quarter of a Kasten E 10 in kobaltblau: body, grilles, windows, paint |
| `photo-110-145-0-essen-hbf.jpg` | 110 145-0 Essen Hbf.jpg | https://commons.wikimedia.org/wiki/File:110_145-0_Essen_Hbf.jpg | Benedictus | CC BY-SA 3.0 | side view: window, grille and door layout, roof |
| `photo-110-002-im-freigelande-des-db-museums-nurnberg.jpg` | 110 002 im Freigelände des DB-Museums Nürnberg.jpg | https://commons.wikimedia.org/wiki/File:110_002_im_Freigel%C3%A4nde_des_DB-Museums_N%C3%BCrnberg.jpg | Mef.ellingen | CC BY-SA 4.0 | side layout and roof equipment |
| `photo-110-459-der-gesellschaft-fur-fahrzeugtechnik.jpg` | 110 459 der Gesellschaft für Fahrzeugtechnik.jpg | https://commons.wikimedia.org/wiki/File:110_459_der_Gesellschaft_f%C3%BCr_Fahrzeugtechnik.jpg | InterCity 2063 | CC BY-SA 4.0 | orientrot livery with the white bib (Latz): paint boundaries |
| `photo-br-110-110-166-2080401004.jpg` | BR 110 110 166 2080401004.jpg | https://commons.wikimedia.org/wiki/File:BR_110_110_166_2080401004.jpg | LVT | CC BY-SA 2.0 de | verkehrsrot livery on a Kasten 110 |
| `photo-press-110-169-zwickau-09-26.jpg` | PRESS 110 169 Zwickau 09 26.jpg | https://commons.wikimedia.org/wiki/File:PRESS_110_169_Zwickau_09_26.jpg | Rainerhaufe | CC0 1.0 | the right side of a Kasten: louvres, roof hood, horn, cooling pipes, bogies, steps |
| `photo-19950221-110-174-in-heidelberg.jpg` | 19950221 110 174 in Heidelberg.JPG (cropped to the front) | https://commons.wikimedia.org/wiki/File:19950221_110_174_in_Heidelberg.JPG | Gunthram | CC0 1.0 | the front of a Kasten with bowed gutters: brow, panes, lamps, step |

The body is the early box shape ("Kasten", E 10 101-287) and every measurement is
taken from 110 145, 166, 169, 174 and 285. The 110 002 is a pre-series E 10.0
(three windscreens) and informs nothing in the drawing. The 110 459 is a later
creased-front unit; it informs only the orient red paint: the bib, the red foot
and roof, the dark beam.

## Figures

From de.wikipedia (DB-Baureihe E 10, infobox): 16.49 m over the buffers
(E 10.1), 3.04 m wide, 4.478 m high with the pantographs lowered, 7.9 m between
the pivots, 3.4 m bogie wheelbase, 1.25 m wheels, 86 t, 3,620 kW continuous,
150 km/h; SBS 54 pantographs; delivered in steel blue (RAL 5011), orient red
with the white bib from 1987, traffic red from 1997.

## Measured on photographs

A camera was solved for each photograph (position, angles, focal length, image
centre) together with the body's common points, scaled by the 16.49 m length and
the 7.9 m pivots; the details were then read by meeting each pixel's ray with a
known plane. Heights over the rail: buffers 1.066 m, the body's foot 1.13 m
sweeping down to 0.89 m at the front, the waist band 1.657-1.73 m, single lamps
2.02 m, paired lamps 1.81 and 2.10 m at 0.89 m off the centre line, windscreens
2.81-3.42 m (0.15-1.07 m off the centre line), ventilators and window 2.775-3.42 m,
gutter 3.5 m, the roof lamp 3.70 m, the hood 4.37 m. Both sides are alike: six
ventilators round one window.

Guessed: the underside of the machine room and the far corner of the roof beside
the hood (partly hidden on every photograph).

## Running numbers

- 110 145-0: photographed (photo-110-145-0-essen-hbf.jpg), here in steel blue.
- 110 228-4: illustrative, a Kasten unit; no free photograph of a Kasten in orient red was found.
- 110 166-6: photographed in traffic red (photo-br-110-110-166-2080401004.jpg).
