# Tatra T3 source references

**Covers** - provenance, coordinate mapping, dimensions and reconstruction choices of `veh-tatra-t3`.
**Code** - `generator/trams.ts` (`tatraT3`, `T3_MAP`), `generator/tramKit.ts`, `native/tram_ckd_t3/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams](../../docs/models/trams.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, unchanged:

| folder | vlakosimdb | title (index.xml) | author | model value |
|---|---|---|---|---|
| `native/tram_ckd_t3/` | `db/tram/tram_ckd_t3` | Tram CKD T3 Solo | Jan Prochazka | `variant` t3 (default) |
| `native/tram_ckd_t3m/` | `db/tram/tram_ckd_t3m` | Tram CKD T3M Solo | Jan Prochazka | `variant` t3m |
| `native/tram_ckd_t3x/` | `db/tram/tram_ckd_t3x` | Tram CKD T3 Prototyp | Jan Prochazka | `variant` t3prototype |

Each holds `vehicle.xml` (the vehicle's `index.xml`, Windows-1250), `index.xml` (the simplemodel: `alongx` / `alongy` / `alongz` clips, colorizes, the `/pantdbl` inline), the native BMPs (`x_inc`, `x_dec`, `y_dec`, `z_inc`, `z_dec`, 0.1 m a pixel) and `image.bmp`. No `_4x` texture was used or kept.

T3M differs from T3 only in the front's destination (an LED display in place of the blue route-number box) and a roof box; the prototype has blunter ends in plan (half widths 1.0 / 1.1 m at 0.8 / 1.2 m), a flatter roof crown and its own blue, yellow and navy paint. All three share one body builder.

## Coordinates and mapping

`colorize`: `z_inc` / `z_dec` map 160 x 60 px to x 0..16 m, y 0..6 m; `x_inc` / `x_dec` 30 x 40 px to z -1.5..1.5 m, y 0..4 m. `x_inc` (headlights, route box) paints the x = 0 end, which the model makes its front (+X); `z_inc` (the doors) paints the -z side, the Factory right (+Z). The Factory frame is a 180 degree turn of the source's about Y:

X = (7.85 - x) * 14.0 / 14.8, Y = y * 3.05 / 3.4, Z = -z * 2.5 / 2.4

The drawing is about 6 % long and 11 % tall: its body runs 0.5..15.3 m (14.8 m) and its roof crown is at 3.4 m. The factors map it onto the published body (Wikipedia en/cs, "Tatra T3": length 14,000 mm, width 2,500 mm, height 3,050 mm). Wheels (700 mm), the bogie wheelbase (1.9 m) and standard gauge (1.435 m) are kept at their real sizes rather than scaled; the bogie pivots land 6.43 m apart (published 6.4 m).

## Reconstruction

- Body: the `alongx` section (sides to 3.0 m, eaves 3.2 / 3.3 m, crown 3.4 m) scaled by the `alongy` plan (tapered ends) and clamped by the `alongz` elevation: the raked windscreen from (0.5, 1.7) to (0.8, 2.9), the roof visor, and skirts down to 0.4 m between the bogie cut-outs. The cabs (0.5..1.2 and 14.45..15.3 m) carry the glass as a band of the body, wrapping onto the cab sides as on the BMPs.
- Paint (z_inc rows): cream skirt, red belt 0.95..1.8 m (rows 42..50), cream window band, grey roof; the cabs add the brown bumper strip 0.85..1.0 m.
- Right side: three four-leaf folding doors at columns 14, 78 and 126, five windows (rows 30..41, a transom at row 35); left side: eight windows at a 1.6 m pitch.
- Front: two headlights in the belt, the route-number box over the windscreen (T3) or a destination display (T3M, prototype); rear: three red lamps.
- Roof: the diamond pantograph at x 4.75 m (the inline sits at 4.81 m), raised to the 5.5 m display wire; the resistor box at 10.9..12.6 m (drawn on z_dec; in the XML of t3m and t3x); three vents.

The ends no longer follow this drawing: since the redrawing of 2026-12-22 they are the curved surfaces of `generator/tatraT3Face.ts`, measured on the photographs ("The ends", below).

## Fleet numbers

Prague numbers, painted on the sides: `7290` (t3, legible on `photo-t3sucs-7290-door-side.jpg`), `8029` (t3m, `photo-t3m-8029-window-side.jpg`) and `6340` (t3prototype: illustrative, in Prague's four-digit format: no photograph of this livery was found). Tram fleet numbers carry no check digit.

## Measurement record

`native/tram_ckd_t3/landmarks.json` holds 20 native pixel-edge boxes (z_inc, z_dec, x_inc) with their model scopes, tolerances and uncertainty; `baseline.json` is the first authored geometry's measurement. See [COMPARISON.md](COMPARISON.md).

## Direction indicators

The vlakosimdb drawings show no indicators; their places come from photographs ([PHOTOS.md](PHOTOS.md)):

| file | URL | author | licence | use |
|---|---|---|---|---|
| `photo-t3sucs-front-three-quarter.jpg` | https://commons.wikimedia.org/wiki/File:Smy%C4%8Dka_Podbaba%2C_Tatra_T3SUCS_na_vn%C4%9Bj%C5%A1%C3%AD_koleji.jpg | Honza Groh ( Jagro ) | CC BY-SA 3.0 | front: an amber-over-clear cluster on each cab corner, in the belt just above the headlights |
| `photo-t3sucs-7290-door-side.jpg` | https://commons.wikimedia.org/wiki/File:Praha%2C_Tatra_T3SUCS_%C4%8D._7290.jpg | Oleksandr Dede | CC BY-SA 4.0 | the same cluster from the side: behind the curved front, the amber lamp on top |
| `photo-t3-6102-rear.jpg` | https://commons.wikimedia.org/wiki/File:Tram_Tatra_T3_Praha_6102-zezadu.jpg | SJu | CC BY-SA 3.0 | rear: the amber outer half of each oval tail-lamp cluster, outboard of the red lamp (downloaded for this) |

The model draws the amber lenses only (`indicators` scopes); see [trams.md](../../docs/models/trams.md).

## Variants and liveries

The T3SU, T3SUCS, T3G, T3M.04 and T3R.PV have no vlakosimdb drawing. They are the T3 body with
the fittings these photographs show (docs/models/trams.md, "Tatra T3 variants and liveries"). The
`livery` parameter's operator colours are measured on them too:

- Liberec (DPMLJ): cars 70 (T3M.04) and 20 and 24 (T3R.PV).
- Prague, and Liberec in 1994: red and cream.
- Brno: 1607 (T3G).
- Ostrava: 990 (T3SUCS).

The fleet numbers 7290, 7001, 70, 20, 1607 and 990 are photographed. The others in `T3_FLEET`
are illustrative numbers in each operator's series: Liberec T3 29-48, T3SU 49-58, T3SUCS 59-81
(cs.wikipedia "Tatra T3"); Prague SUCS 7021-7292, T3R.PV 8151-8185; Brno T3R.PV 1653-1658;
Ostrava's new T3G 1028-1047 (cs.wikipedia "Tatra T3G", "Tatra T3R.PV").

The two-door T3SU follows cs.wikipedia ("Do roku 1978 byly do Sovetskeho svazu dodavany vozy T3SU
ve dvoudverovem provedeni (bez strednich dveri)"). No door-side photograph of a two-door car was
found: the Prague (7001) and Moscow (3646) photographs show the later three-door SU, whose layout
is the `t3sucs` variant.

## The ends

Heights above the rail and offsets from the centre, metres, scaled on the 2.5 m body:

| measured on | scale | what |
|---|---|---|
| `photo-t3sucs-front-three-quarter.jpg` (7145) | 151 px/m | bumper 0.70..0.86, headlights at 1.05..1.08 and 0.60 out, face belt to 1.49, route plate 0.52 x 0.28 at 2.67..2.95 |
| `photo-tatra-t3-fugnerova-station-liberec-front-of-the-tram-1435-mm.jpg` (67) | 226 px/m | windscreen 1.69..2.66 with its two pillars, LED display 1.36 wide, black bumper, green dome |
| `photo-t3m-8029-window-side.jpg` (8029) | 170 px/m | the belt's step from the face to the side, the cream roof ends, sliding lights, the T3M's route plate and long resistor box |
| `photo-back-of-tatra-t3-n20-liberec-1000-mm-line-11.jpg` (20) | 234 px/m | rear window, low red lamps, upright clusters, reflectors, number on the dome |
| `photo-t3-6102-rear.jpg` (6102) | by eye | the oval amber-red-amber lamps, reflectors |
| `photo-t3sucs-7290-door-side.jpg` (7290) | by eye | door leaves with two lights, the number between the lamps, mirror arm with its route plate |
| `photo-t3sucs-bogie.jpg` (7002) | by eye | the inside-bearing bogie |

The T3M's vlakosimdb drawing shows a destination display; the photograph of 8029 shows the
route plate, and the model follows the photograph. No photograph of the Vario LF as the type
drawing shows it, nor of the prototype, was found: their ends rest on their drawings.

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-tatra-t3-n20-liberec-1000-mm-line-11.jpg` | Tatra T3 n°20, Liberec - 1000 mm, Line 11.JPG | https://commons.wikimedia.org/wiki/File:Tatra_T3_n%C2%B020,_Liberec_-_1000_mm,_Line_11.JPG | Kevin.B | CC BY-SA 3.0 | T3R.PV front three-quarter, Liberec white/green livery: mask, LED display box, single-arm pantograph, roof container |
| `photo-back-of-tatra-t3-n20-liberec-1000-mm-line-11.jpg` | Back of Tatra T3 n°20, Liberec - 1000 mm, Line 11.JPG | https://commons.wikimedia.org/wiki/File:Back_of_Tatra_T3_n%C2%B020,_Liberec_-_1000_mm,_Line_11.JPG | Kevin.B | CC BY-SA 3.0 | T3R.PV rear: rear window, number, rear display, Liberec livery at the rear |
| `photo-lidove-sady-vuz-24-v-nastupni-zastavce.jpg` | Lidové sady, vůz 24 v nástupní zastávce.jpg | https://commons.wikimedia.org/wiki/File:Lidov%C3%A9_sady,_v%C5%AFz_24_v_n%C3%A1stupn%C3%AD_zast%C3%A1vce.jpg | cs:ŠJů | CC BY-SA 3.0 | T3R.PV door side: glued windows, folding doors, roof equipment |
| `photo-tatra-t3-fugnerova-station-liberec-1435-mm-line-3-n70.jpg` | Tatra T3, Fügnerova Station Liberec - 1435 mm, Line 3, n°70.JPG | https://commons.wikimedia.org/wiki/File:Tatra_T3,_F%C3%BCgnerova_Station_Liberec_-_1435_mm,_Line_3,_n%C2%B070.JPG | Kevin.B | CC BY-SA 3.0 | T3M.04 (Skoda 02T) three-quarter, Liberec livery: original body, display box, single-arm pantograph |
| `photo-tatra-t3-fugnerova-station-liberec-front-of-the-tram-1435-mm.jpg` | Tatra T3, Fügnerova Station Liberec front of the tram - 1435 mm.JPG | https://commons.wikimedia.org/wiki/File:Tatra_T3,_F%C3%BCgnerova_Station_Liberec_front_of_the_tram_-_1435_mm.JPG | Kevin.B | CC BY-SA 3.0 | T3M.04 front: display box over the windscreen, headlights, Liberec livery on the face |
| `photo-liberec-tatra-t3sucs-rok-1994-4.jpg` | Liberec, Tatra T3SUCS, rok 1994 (4).jpg | https://commons.wikimedia.org/wiki/File:Liberec,_Tatra_T3SUCS,_rok_1994_(4).jpg | Felix O | CC BY-SA 2.0 | Liberec 1990s red/cream livery on a T3SUCS (front three-quarter) |
| `photo-tatra-t3g-na-novych-sadech.jpg` | Tatra T3G na Nových sadech.jpg | https://commons.wikimedia.org/wiki/File:Tatra_T3G_na_Nov%C3%BDch_sadech.jpg | Dezidor | CC BY 3.0 | T3G in Brno: Brno red/white livery, roof equipment container |
| `photo-tatra-t3sucs-990-dpo-01.jpg` | Tatra T3SUCS 990 DPO 01.jpg | https://commons.wikimedia.org/wiki/File:Tatra_T3SUCS_990_DPO_01.jpg | Oleksandr Dede | CC BY-SA 4.0 | Ostrava (DPO) blue/white livery on a T3SUCS |
| `photo-tatra-t3su-v-praze.jpg` | Tatra T3SU v Praze.jpg | https://commons.wikimedia.org/wiki/File:Tatra_T3SU_v_Praze.jpg | Dezidor | CC BY 3.0 | Prague T3SU 7001 door side: the three-door SU of 1982 matches the SUCS layout |
| `photo-moscow-tram-tatra-t3su-3646-32371725970.jpg` | Moscow tram Tatra T3SU 3646 (32371725970).jpg | https://commons.wikimedia.org/wiki/File:Moscow_tram_Tatra_T3SU_3646_(32371725970).jpg | Artem Svetlov from Moscow, Russia | CC BY 2.0 | Moscow T3SU: closed cab, door side of an SU |

## Drawings supplied by the user

Sent by the user in the chat as references; their licences are unknown, so they serve as
measurement references only and are not reproduced in the catalog.

| file | origin | author | licence | use |
|---|---|---|---|---|
| `drawing-t3r-type-plan.png` | user upload: works type drawing of a T3R-type car (14000 x 2500, max 3080) | unknown | unknown | the rounded roof edge of the cross-section, the plan taper of the ends and the curved front roof line (`T3_SECTION`, `T3_FRONT`, `T3_REAR`; the distant model's `T3_NOSE`, `T3_BODY.top`) |
| `drawing-vario-lf-liberec.png` | user upload: "Tramvaj Vario LF - Liberec, sedadla 1+1", VKV Praha type drawing (converted from WebP) | VKV Praha | copyright VKV Praha, reference only | the Vario LF variant: 15100 body, bogie centres 7500, low floor 350, four doors, seats, masses |
