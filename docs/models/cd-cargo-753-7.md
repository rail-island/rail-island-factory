# CD Cargo 753.7

**Covers** - the CD Cargo 753.7 (`proc-vehicle-cd-cargo-753-7`), the CZ LOKO rebuild of the T 478.3 "Brejlovec": what it is built on, its figures, the measurements that matched it to its photographs and what still differs.
**Code** - `generator/cdCargo7537.ts` (`CD_CARGO_7537_DESIGN`, registered in `generator/czModern.ts`), `generator/cd750.ts` (`BREJLOVEC`, the shared body geometry); `assets/cd-cargo-753-7/`
**See also** - [diesel-locos.md](diesel-locos.md) (the CD 750 / 753 / 754 it is rebuilt from), [vehicles.md](vehicles.md)

## The prototype

From 2001 CMKS, later CZ LOKO (Ceska Trebova), rebuilt redundant 750s and 753s with a Caterpillar
3512 B DI-TA twelve-cylinder engine, a Siemens alternator, an electrodynamic brake and
air-conditioned cabs, for Italian operators, OKD Doprava, Unipetrol Doprava and others. CD Cargo
ordered thirty as class 753.7, delivered 2008 - 2010. The body, frame and bogies are the original
T 478.3's, changed "only in the roof": **the cab ends keep the Brejlovec's V windscreen and its
"spectacles" surround** (the photographs show it painted white), so the model does not invent new
cabs. What the rebuild changed is in the roof and the machine room's sides, and the frame's ends
(deformation elements, new lamps).

| figure | value | source |
|---|---|---|
| length over buffers | 16.66 m (the 750: 16.54 m) | atlaslokomotiv.net |
| body | 15.26 m long, 2.95 m wide, 4.17 m high | atlaslokomotiv.net |
| bogies | 9.0 m pivots, 2.4 m wheelbase, 1.0 m wheels | atlaslokomotiv.net |
| game | 72 t, 1,455 kW, 100 km/h | atlaslokomotiv.net |
| running number | 753 762-4 (UIC 92 54 2 753 762-4) | photo-dieselova-lokomotiva-753-762-4-liberec.jpg |

## Built on

The 750's measured body (`BREJLOVEC` in cd750.ts, exported for this design; the 750 and 749 hash
byte-identical before and after), its frame section, bogie spec and windscreen panes. Everything else
is this module's own: no parameters (one livery, one unit). Source x `s` runs 0 .. 15.3 m from cab 1
(-X) to cab 2 (+X), X = s - 7.65; cab 2 is the end by the cooler, which the default three-quarter view
shows.

## Measurements

The right side (+Z) was measured on the square-on photograph of 753 759 (photo-hostivice) with a
1-D projective fit over the body ends, the doors and the right bogie's axles (70 - 76 px/m, residuals
under 5 px); the left side on 753 778 (about 80 px/m, its fit over the face, the door and the far
cab). Both sides put the hood, portholes, slanted grilles and cooler at the same s within 0.1 m.

| feature | s (m) | height (m) |
|---|---|---|
| paint edge, light blue / navy (sides) | whole length | 2.75 (face: the surround's foot, 2.6) |
| cab windows, door (the 750's) | 0.3 .. 0.6, 0.66 .. 1.12, door 1.22 .. 1.82 | 2.85 .. 3.43 |
| portholes, 0.46 m | 2.71 + 1.465 k, k = 0 .. 5 | centre 3.07 |
| raised cooling hood, side louvre | 4.95 .. 10.65 | top 4.4, louvre 3.6 .. 3.9 |
| roof fans, about 0.95 m | 11.03, 12.07 (centre line) | top 4.29 |
| exhaust | 2.8 | 4.32 |
| slanted grilles | 5.0 .. 5.78, 8.55 .. 9.33, 9.88 .. 10.66 | 1.7 .. 2.62, cut to 2.19 |
| cooler louvres (body-coloured) | 10.8 .. 11.86, 11.92 .. 12.98 | 2.05 .. 3.3, low panel 1.68 .. 2.0 |
| left side only: louvre, slot | 2.37 .. 3.36, 3.6 .. 3.84 | 1.75 .. 2.5, 1.8 .. 2.2 |
| logo group (CD mark 0.5 m, "Cargo") | centred 7.33, 2.4 m long | 2.16 .. 2.67 |
| ING / CZ LOKO signs | about 4.3 | 2.12 .. 2.53 |
| fuel tank, air reservoirs (across) | 6.2 .. 9.5; 5.72, 9.98 | 0.25 .. 1.1; 0.76 |

Ends: the white "spectacles" surround framing both panes (0.17 m outer sides, a 0.18 m centre post, 0.11 m above and below the panes at 2.71 .. 3.39 m, returning 0.12 m round the cab corners), the cab side windows in light frames, the CD mark 0.5 m high (about 0.9 m wide) with its foot at 1.72 m, two sockets under the
surround, twin lamps at |z| 0.68 and 0.95 m beside the red plate (1.42 m), square buffer heads
16.66 m over them, the plough white with thirteen black stripes and a yellow foot (head-on
photo-cdc-753752-novybor.jpg). Colours were sampled on the photographs.

Triangles: 11,630 full, 98 in the distant model (the 750's distant body in CD Cargo paint, the hood,
headlight housings, frame, ploughs, tank and bogies).

## What still differs

- The lettering font has capitals only: "Cargo" reads CARGO, and the ING and CZ LOKO signs are plain
  text (no lion, no oval).
- The side ribbing is nine painted lines, not pressed ribs; the cooler's slats are painted gaps.
- The body's profile is the 750's (vertical sides to 3.6 m); on the side photograph the side wall's top
  line and the frame's top read about 0.1 m lower and higher respectively. The shared geometry is kept.
- Small fittings left out: the cab-number "1" / "2", the step plates on the buffer beams, the sanding
  boxes and the hoses' detail, the remote-control socket labels.
