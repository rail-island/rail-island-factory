# CSD Classic Green Coach source references

**Covers** - provenance, coordinate conversion, reconstruction choices, running numbers and the photo check of `veh-csd-classic-green-coach` (vlakosimdb CSD A and CSD B as one parametric model).
**Code** - `generator/csdGreenCoach.ts`, `generator/cdYCoachBody.ts`, `generator/csdCoaches.ts` (`CLASSIC_GREEN_PARAMS`, `RUNNING_NUMBERS`), `native/csd_a/landmarks.json`, `native/csd_b/landmarks.json`.
**See also** - [class A comparison](COMPARISON-class-a.md), [class B comparison](COMPARISON-class-b.md), [photos](PHOTOS.md), [CSD coaches](../../docs/models/csd-coaches.md), [parametric models](../../docs/models/parameters.md).

## One model, two variants

The 1st class CSD A and the 2nd class CSD B are the same UIC-Y body (24.5 m,
built for CSD by VEB Waggonbau Bautzen): their vlakosimdb XML profiles are
identical and their side BMPs differ only in the window layout and the class
numeral. The Factory therefore ships one parametric design with the enum
parameter `variant`: `classA` (the default, the exported GLB) or `classB`.

## Original evidence

All native files come from `janproch/vlakosimdb` revision
`b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directories `db/train/coach/csd_a/`
and `csd_b/`, kept unchanged under `native/csd_a/` and `native/csd_b/`:

- `vehicle.xml`: metadata (`CSD_A` / `CSD_B`): 40 t, 140 km/h, author Vojtech Vohlidka (the original spelling is kept in the Windows-1250 file).
- `index.xml`: the simplemodel: `alongx`/`alongy`/`alongz` clip polygons, colorizes and baked polygons.
- `x_both.bmp`, `y_dec.bmp`, `z_dec.bmp`, `z_inc.bmp`: the original BMPs (0.1 m a pixel). No 4x texture was used or shipped; the 4x texture of CSD A even paints "2" where the original has the first-class "1".

## Coordinates and reconstruction

Source `(x, y, z)` is Factory `(x - 12.25, y, z)`, metres; `z_dec` paints the right (+Z) side, `z_inc` the left, with one layout (they differ only in glass shading and inscriptions). See [csd-coaches.md](../../docs/models/csd-coaches.md) for the builder and the choices every coach shares.

- Body width, length and height from the XML (3.0 m wide, 24.5 m, 4.2 m high); the roof's arch and its rounded ends from the photographs.
- classA windows: toilet 18..26, nine compartments from column 32 at a 21-pixel pitch, toilet 219..227, rows 19..30; class numeral "1". The model spaces them 2.12 m apart, as the photographs of the nine-compartment ABa 2041 and 2003 do (within 1 pixel of the BMP).
- classB windows: toilet 18..26, ten compartments from column 30 at a 19-pixel pitch, toilet 219..227; class numeral "2".
- Drop-light sash bars at 2.5 m (row 24). Bogies from the `alongz` wheel polygons: axles at source x 2.45, 4.95, 19.55, 22.05 m.

## Running numbers

The railway's initials over the number, the class code under it, amid each side, as the green Ba shows them:

- classA `51 54 19-41 068-0`: a real 1st class Y coach; the number is from the Commons description of `photo-a-51-54-19-41-068-0-side-praha-2009.jpg`, where it can be made out on the later blue paint. The code `Aa` follows from the photographed `Ba` and `ABa`.
- classB `51 54 20-41 322-8`: legible on `photo-rd-250817-stanice-mseno-vlak-kzc-2.jpg`, in this paint.

## Photo check

The preserved Ba 322-8 is classB in this very paint; a camera fitted to its photograph gave the measurements
listed at the head of `generator/csdGreenCoach.ts`. No free photograph of a green 1st class coach was found: classA
takes the Ba's paint and lettering, the yellow line and window spacing of the green ABa 2041 and ABa 2003, the
curtains of the ABa 2003 and the boxes under the ABa 2041.

Two ages of lettering are photographed. The coaches with a national number (ABa 2003, ABa 2041) carry the class
numeral low, under the windows; those with a UIC number (Ba 322-8) carry it small beside the toilet window. The
model has the UIC numbers and therefore the second. The yellow line marks the first class part alone.

The end door is the double door of the Y-B 70 (`photo-cd-personenwagen-zelezna-ruda.jpg`, `photo-a-y-b70-end-three-quarter-praha-2015.jpg`);
the ABa 2003 has a single one. The bogie is measured on `photo-bogie-goerlitz-v-2009.jpg`; the ABa 2003's is an older type, not used.
The boxes under the floor follow the photographed side; the other side is drawn alike, which is a guess.

## Measurement record

`native/csd_a/landmarks.json` (46 boxes) and `native/csd_b/landmarks.json` (48)
hold the native pixel-edge boxes with their model scopes, tolerances and
uncertainty; each `baseline.json` is the first authored geometry's measurement.
The comparison tables list every box, built with `variant=classA` and
`variant=classB` respectively.

## Photographs added for the redraw

The older seven are in [PHOTOS.md](PHOTOS.md).

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-rd-250817-stanice-mseno-vlak-kzc.jpg` | RD 250817 stanice Mšeno, vlák KŽC.jpg | https://commons.wikimedia.org/wiki/File:RD_250817_stanice_M%C5%A1eno,_vl%C3%A1k_K%C5%BDC.jpg | R.D. - Rolf-Dresden | CC BY-SA 4.0 | the same train from the other end: the BDs and the Ba, their green paint without a yellow line |
| `photo-cd-personenwagen-zelezna-ruda.jpg` | ČD Personenwagen, Železná Ruda.jpg | https://commons.wikimedia.org/wiki/File:%C4%8CD_Personenwagen,_%C5%BDelezn%C3%A1_Ruda.jpg | High Contrast | CC BY 3.0 de | classB: the end of the very type: arched roof end, rubber rollers and head roll, double door, tail lamps, buffer plates, steps |
| `photo-rd-250817-stanice-mseno-vlak-kzc-2.jpg` | RD 250817 stanice Mšeno, vlák KŽC 2.jpg | https://commons.wikimedia.org/wiki/File:RD_250817_stanice_M%C5%A1eno,_vl%C3%A1k_K%C5%BDC_2.jpg | R.D. - Rolf-Dresden | CC BY-SA 4.0 | classB: the Ba 51 54 20-41 322-8 in the modelled paint: camera fit, windows, numerals, lettering, sole bar, doors, steps, bogie, ventilators, floor boxes |
