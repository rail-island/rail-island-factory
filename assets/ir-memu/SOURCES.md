# ir-memu references

**Covers** - provenance of the `ir-memu` model's references: photographs and published figures.
**Code** - see the design that names `references: "ir-memu"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ernakulam-quilon-memu-at-kottayam.jpg` | Ernakulam-Quilon MEMU at Kottayam.jpg | https://commons.wikimedia.org/wiki/File:Ernakulam-Quilon_MEMU_at_Kottayam.jpg | Abinoh | CC BY-SA 4.0 | three-quarter view: cab face, side layout and the cream/blue scheme |
| `photo-delhi-memu-02.jpg` | Delhi memu 02.JPG | https://commons.wikimedia.org/wiki/File:Delhi_memu_02.JPG | WillaMissionary | Public domain | front view: cab face, windscreens, headlamp, chevron, buffers and coupler |
| `photo-memu-kollam-jn-2.jpg` | MEMU @ Kollam Jn-2.jpg | https://commons.wikimedia.org/wiki/File:MEMU_@_Kollam_Jn-2.jpg | Manuspanicker | CC0 | front three-quarter: two windscreens behind grilles, destination boxes, crown headlamp, chevron, side doors and louvres |
| `photo-agra-memu-01.jpg` | Agra memu 01.JPG | https://commons.wikimedia.org/wiki/File:Agra_memu_01.JPG | WillaMissionary | CC BY-SA 3.0 | front three-quarter of a Northern Railway unit: the cream V reaching down the blue front (the maroon livery's face), cab door, louvred hatch and doors |
| `photo-memu-dscn4598.jpg` | Memu DSCN4598.jpg | https://commons.wikimedia.org/wiki/File:Memu_DSCN4598.jpg | Fotokannan | CC BY-SA 3.0 | front three-quarter of 13025, steep red V, buffers, guard, roof |
| `photo-2016-03-26-a-memu-train-of-indian-railways.jpg` | 2016-03-26 a MEMU train of Indian Railways.jpg | https://commons.wikimedia.org/wiki/File:2016-03-26_a_MEMU_train_of_Indian_Railways.jpg | tjabeljan | CC BY 2.0 | front three-quarter of 320, mesh cages, cream V, blue in shade |
| `photo-barabanki-lucknow-memu-rakes.jpg` | Barabanki-Lucknow MEMU rakes.jpg | https://commons.wikimedia.org/wiki/File:Barabanki-Lucknow_MEMU_rakes.jpg | Faizhaider at English Wikipedia | CC BY-SA 3.0 | maroon trailer side: window and door layout, paint line |

## Running numbers and measurements

The full list of measures stands in the comments of `generator/inMemuFace.ts` and `generator/inMemuCar.ts`.

- Running numbers: the blue livery is **13029**, the Southern Railway motor coach of `photo-ernakulam-quilon-memu-at-kottayam.jpg`
  and `photo-memu-kollam-jn-2.jpg`; the maroon livery has the number and front of Northern Railway **377** (`photo-agra-memu-01.jpg`).
  The trailers repeat their unit's number: no trailer's number is legible.
- 377 is photographed in blue and cream. The maroon and cream come from the trailer of `photo-barabanki-lucknow-memu-rakes.jpg`
  (cream from about 2.85 m up, dull red-brown below); no maroon front was found, so that front's paint is inferred.
- Front: read head-on off `photo-memu-dscn4598.jpg` (about 460 px/m), checked on 13029, 378 and 377. Lateral figures are narrowed
  with the body (3.66 m to 3.2 m). The peak over the headlamp and the cages are 13029's and 377's own.
- Side: one projective fit along 13029's motor coach at Kottayam (21.3 m over its ends, bogies 14.63 m apart), good to about 0.1 m
  near the front and 0.3 m at the far end. Trailer: the second car there and the maroon one, good to about 0.3 m, drawn symmetrical.
- Blue, median colours in the shade: 13029 front `#233c56`, side `#2d4d63` (Kottayam), front `#1f3453` (Kollam); 378 `#324262` (Delhi);
  13025 `#333e53`; 320 `#335681`; 377 side `#3f484e`. 377's sunlit front is a faded `#4072a2`. Drawn `#2b4862`.
- Red: `#905251` and `#9e262c` in the shade (13029, two dates), drawn `#b4363a`. Maroon: `#73494b` in haze, drawn `#7b3739`.
- Not photographed: the underframe cases behind the second one, the far side, the roof gear from above on this class.
- Published figures: ICF bogie 2,896 mm wheelbase, 952 mm wheels, bogie centres 14.63 m; body about 21.3 m long and 3.66 m wide.
