# Czech mainline diesel locomotives

**Covers** - the six diesel designs transferred from vlakosimdb: the T 478 "Brejlovec" `veh-cd-750` (CD 750 / 753 / 754) and "Bardotka" `veh-cd-749` (CD 749), two bodies with a builder each, the M62 `veh-cd-781`, the T 679.0 `veh-csd-t679-0`, the T 499.0 `veh-csd-t499` and the hood unit `veh-cd-771`; the shared diesel toolkit (the carbody lofted in plan, panels on its ends and sides, Bo'Bo' and Co'Co' bogies), liveries, the native comparison, deviations and tests.
**Code** - `generator/dieselLocos.ts` (`DIESEL_LOCOS`), `generator/dieselParts.ts`, `generator/cd750.ts`, `generator/cd750Body.ts`, `generator/cd750Under.ts`, `generator/cd750Loco.ts`, `generator/cd750Letters.ts`, `generator/cdCargo7537.ts`, `generator/cd749.ts`, `generator/cd749Body.ts`, `generator/cd749Under.ts`, `generator/cd781.ts`, `generator/cd781Body.ts`, `generator/cd781Under.ts`, `generator/csdT679.ts`, `generator/csdT679Body.ts`, `generator/csdT679Under.ts`, `generator/csdT499.ts`, `generator/csdT499Body.ts`, `generator/csdT499Under.ts`, `generator/cd771.ts`, `generator/cd771Body.ts`, `generator/cd771Under.ts`, `generator/dieselComparison.ts`, `generator/dieselReport.ts`, `test/dieselLocos.test.ts`, `test/face-cd-749.test.ts`, `test/face-cd-750.test.ts`, `test/face-cd771.test.ts`, `test/face-csdT679.test.ts`, `test/face-csd-t499.test.ts`, `test/face-cd781.test.ts`, `assets/cd-749/`, `assets/cd-750/`, `assets/cd-781/`, `assets/csd-t679/`, `assets/csd-t499/`, `assets/cd-771/`
**See also** - [vehicles.md](vehicles.md), [parameters.md](parameters.md), [loco-liveries.md](loco-liveries.md), [cd-230.md](cd-230.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md)

## The designs

| id | title | `livery` values (vlakosimdb model) | over buffers | triangles |
|---|---|---|---|---|
| `veh-cd-750` | CD 750 / 753 / 754 Brejlovec | `cd750` (default, `cd_750`), `cd750No308` (`cd_750_308`), `cd753` (`cd_753`), `cd754` (`cd_754`), `cd754No013` (`cd_754_013`), `cd754Blue` (photograph), `cdCargo7537` (the CD Cargo 753.7 rebuild, photographs; 16.66 m, 15,116 triangles) | 16.54 m | 14,180 .. 15,650 |
| `veh-cd-749` | CD 749 Bardotka | `cd749` (default, `cd_749`), `cd749No264` and `cd749No121` (each a photographed engine) | 16.50 m | 15,000 .. 15,800 |
| `veh-cd-781` | CD 781 Sergej | `cd781` (default, `cd_781`), `cd781No462` (`cd_781_462`) | 17.55 m | 15,800 .. 16,000 |
| `veh-csd-t679-0` | CSD T 679.0 Pomeranc | fixed (`csd_t_679`) | 18.00 m | 15,650 |
| `veh-csd-t499` | CSD T 499.0 / CD 759 Kyklop | fixed (`csd_t499`) | 17.84 m | 15,970 |
| `veh-cd-771` | CD 770 / 771 Cmelak | `cd771No235` (default, `cd_771.235`), `cd771` (`cd 771`), `cd771No421` (`cd_771.421`) | 17.25 m | 15,150 .. 15,730 |

All are rigid rail vehicles (one node, no parts), `DIESEL_LOCO_CATALOG` (`Rail
vehicles`, group `loco`, traction `diesel`), standard gauge, wheel contact at y = 0, within the
3.1 m by 4.7 m envelope. Diesel locomotives have no pantographs; each has its
exhaust, horns, roof fans or hatches, bogies with springs, brake cylinders and
traction motors, a fuel tank and air reservoirs. `DIESEL_LOCOS` is registered as
its own family in `generate.ts`; a design's standalone JS model imports its
builder by name from `dieselLocos.ts`.

Left out on purpose: `cd_751` (the T 478.1 with steam heating) is listed in the
webapp's `db/archived.json`. The vlakosimdb model `csd_t_679` turned out not to
be the T 679.1 (M62, `veh-cd-781`) but the T 679.0 "Pomeranc"
(`assets/csd-t679/SOURCES.md`), so it is its own design.

### Two designs, two builders

The T 478.3 / 478.4 "Brejlovec" (753, 750, 754) and the T 478.1 "Bardotka" (749)
differ in the cab: the Bardotka's nose leans out 0.4 m under the windscreen and the
roof's brow overhangs it. They are two designs, `veh-cd-750` (`cd750.ts`) and
`veh-cd-749` (`cd749.ts`), each with its own `livery` parameter; the ids and values
are contract. The Bardotka is measured on photographs too (`cd749Body.ts`, `cd749Under.ts`,
`assets/cd-749/SOURCES.md`): the brow curving round over the screen with the lamp's wedge, the
full-width nose panel, ribs, framed roof intake, slotted plough, one clear lamp each side of the
plate. A livery states what its engine has: closed shutters and swing-link bogies (749 107), open
shutters, two reservoirs (749 264), plain sheet above the ribs (749 121). The Brejlovec is measured
on photographs (`cd750Body.ts`, `cd750Under.ts`): the overhanging "spectacles" frame
round the windscreen, a round top lamp on it between two horns, six round portholes over
the ribbed side, tall louvres by cab 2, the raised hood with its louvres. `cd750Loco.ts`
adds the class's own: one square exhaust and flush fans (750, 753), twin stacks and fan
domes (754).

The CD 749 was once a `cd749` livery of `veh-cd-750`; the legacy models
`train-loco-diesel-cd-749` and `cd-751` now map to `veh-cd-749` with its default
livery (`generator/legacyTargets.json`). Of its liveries, `cd749` (grey and red)
was first the vlakosimdb `cd_749`; `cd749No264` (green and cream with the maroon roof,
749 264-8) and `cd749No121` (navy, red and cream, 749 121-0) were read from
photographs (`assets/cd-749/SOURCES.md`). On `veh-cd-750`,
`cd754Blue` (CD 754 blue, 754 045-3, the 754's power) is CD's current blue (the
Najbrt scheme) read from `photo-754-045-cd-blue.jpg`: light blue over a white
band from the frame to 1.95 m (round the noses too), a white gutter over the
machine room's windows (3.3 - 3.4 m), the navy frame, ploughs, roof and headlight
housings, the white windscreen surround, white emblems on the noses and, with
the "České dráhy" lettering (`wordmark`, [lettering.md](lettering.md)) after it,
on the sides, white front plates with navy figures
and the number on the frame.

## CD Cargo 753.7 (`livery: cdCargo7537`)

### The prototype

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

### Built on

The value `cdCargo7537` of `veh-cd-750`'s `livery` (title "CD Cargo 753.7"; it was a draft design of its
own, `proc-vehicle-cd-cargo-753-7`, before it was folded in here). `cd750` and `cd750Lod` hand it to
`cdCargo7537` / `cdCargo7537Lod` (`cdCargo7537.ts`), which draws the 750's body and running gear
(`cd750Body.ts`, `cd750Under.ts`) with its own roof gear, sides and paint. Its game figures are a variant of the design's (72 t, 1,455 kW), its
year 2010, its OpenTTD preset one more `livery` preset, its photographs in `assets/cd-750/`
(SOURCES.md, "CD Cargo 753.7"). Source x `s` runs 0 .. 15.3 m from cab 1
(-X) to cab 2 (+X), X = s - 7.65; cab 2 is the end by the cooler, which the default three-quarter view
shows.

### Measurements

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

Triangles: 15,116 full, 94 in the distant model (the 750's distant body in CD Cargo paint, the hood,
headlight housings, frame, ploughs, tank and bogies).

### What still differs

- The ING sign has no lion.
- Small fittings left out: the cab-number "1" / "2", the frame's data panels, the sanding boxes, the
  remote-control socket labels.

## The diesel toolkit (`dieselParts.ts`)

- `planBody`: the carbody lofted in plan. At every height its ring is the +X
  end from the centre line out to the side (`end(y)`: setbacks and z, a fixed
  count), the straight sides and the mirrored -X end; `tip(y)` comes from the
  XML `alongz` elevation, `half(y)` from the `alongx` section, the corners from
  `alongy`. Rings are cut at the profile's heights and every band edge, and
  each painted strip is one leaf (`body/shell/front/band-<i>`,
  `side right/band-<i>`, `cab right/band-<i>`); `cabX` splits the sides into
  cab sections with their own bands.
- `endPanel` lays a panel on a sloped or pointed end (columns at the plan's
  corners, rows at the profile's heights, offset along the surface normal), the
  windscreens (`endWindscreen`), lamps, headlights, emblems and plates on it;
  `u` there is the viewer's left-to-right, so a scope named `left` is on the
  viewer's left at both ends.
- `sidePanel`, `sideDecal`, `sideWindow`, `sideGrille`, `sidePlate`,
  `sideHandrail`: flat panels and decals on a wall whose half width may change
  with height.
- `bogie`: wheelsets with discs, axle boxes, a cast side frame dipping into
  pedestals round each axle, coil or leaf primary springs, secondary coils,
  transoms, brake cylinders and nose-suspended traction motors; two or three
  axles. `buffers`, `coupling`, `plough`, `faceLamp`, `facePlate`, `tankX`,
  `exhaust`, `horn`, `roofFan`.

The CD 771 is a hood unit on geometry of its own, measured on photographs: the
hoods and cab in `cd771Body.ts` (hood ends leaning out under a visor, with one
tall narrow louvre and the big headlamp; separate grilles between plain doors; a
round cab roof flared at both ends over the corner windows), the frame, bogies,
tank and rails in `cd771Under.ts`. Each livery carries the number, sign and
weathering of a photographed unit; `test/face-cd771.test.ts` holds these features.

The CD 781 has geometry of its own too, measured on photographs of 781 529 and T 679.1600:
`cd781Body.ts` (panes between wide red pillars under the arched roof, the hooded headlight,
the belt pointed on the cab sides, seven windows and the tall grille, the shutter in three
panels under two roof grilles, two sides that differ) and `cd781Under.ts` (skirt and plough,
frames with an arched equaliser over each axle box, coils, reservoirs, tank);
`test/face-cd781.test.ts` holds these features.

## Liveries

Bands were read row by row from each model's `x_both` and `z_both` BMPs (a row r
spans canvas height - (r + 1) / 10 to canvas height - r / 10 m), as in
[loco-liveries.md](loco-liveries.md). The 750 liveries add the yellow sweep
(low at the cabs, high along the machine room, diagonals between); the
781 462 its cream sweep up the cab sides; the T 499 its yellow louvred bays with
a leaning edge on the blue machine room. Running numbers are valid 1988 numbers
with their check digit (the T 679.0 and T 499.0 carry their Kryspin numbers,
T 679.019 and T 499.0002); see each `SOURCES.md` for where each comes from.

## Comparison

`dieselComparison.ts` projects the actual GLB vertices of named scopes onto the
native canvases - both faces against `x_both`, the sides against `z_both` - for
the default build of each design, with one mapping per design (the T 679.0 and
CD 771 drawings are scaled along x to their published lengths). `pnpm exec tsx
generator/dieselReport.ts` writes each `assets/<folder>/COMPARISON.md` and
annotated views under `export/review/<folder>/`; `--baseline` stores the current
model as `native/baseline.json`. Mean absolute error, baseline to final:

| design | boxes | baseline MAE (pp) | final MAE (pp) |
|---|---:|---:|---:|
| `veh-cd-750` | 60 | 0.697 | 0.72 |
| `veh-cd-781` | 35 | 1.408 | 0.76 |
| `veh-csd-t679-0` | 27 | 0.746 | 0.27 |
| `veh-csd-t499` | 29 | 0.815 | 0.39 |
| `veh-cd-771` | 14 | 1.524 | 0.74 |

The remaining larger rows are the deliberate departures below.

## Deviations

- Published dimensions over the drawn ones: length over buffers, pivots,
  wheelbase and wheels; the standard 1.75 m buffer spacing and 1.0 .. 1.03 m
  buffer height.
- The 781 follows photographs where they contradict its drawing (a yellow line, not a wide band;
  larger windows, pillars, tank): those landmarks carry a `photoBox`.
- The T 679.0 (`csdT679Body.ts`, `csdT679Under.ts`, `test/face-csdT679.test.ts`) is
  drawn from photographs of T 679.019: a bowed nose under two windscreens and two
  quarter panes round the corners, the cream cab with its whisker, the brown band
  between steel rails. The drawing stands 0.5 m too tall, so all its landmarks carry a
  `photoBox`.
- The T 499.0 (`csdT499Body.ts`, `csdT499Under.ts`, `test/face-csd-t499.test.ts`) is
  measured through the solved cameras of four photographs of T 499.0002: taller panes, an
  arched roof edge, windows up to 0.65 m from their drawn places and three vessels below
  instead of one tank. All its landmarks but the buffers carry a `photoBox`.
- The right cab of the 750 side BMP is drawn 2 px off the left cab's mirror
  image; the model mirrors the left cab.
- The CD 771 follows photographs where they contradict the drawing: those
  landmarks carry a `photoBox`, and each livery's paint is a photographed unit's.
- Not modelled: printed data panels, emblems
  the BMPs do not show.
- `cd754Blue` is painted on the Brejlovec body as built: the photographed,
  modernised 754 045 has oval machine-room windows, which the model does not
  draw; its emblem is centred on the nose (the photo: left of the middle).

## Tests

`test/dieselLocos.test.ts`: ids, titles and parameters; every livery within the
envelope and the 16,000 triangle cap, on the rails and centred; the published
length over buffers, pivots, axle positions, wheel size and gauge; the
Bardotka's nose and brow against its windscreen in every 749 livery and the
Brejlovec body in every 750 one; the 749 liveries' nose and side colours; every native landmark within
its stated pixel tolerance and each design's MAE under 1.1 pp; valid running
numbers. `test/face-cd-749.test.ts` and `test/face-cd-750.test.ts` hold the Bardotka's and the Brejlovec's features in every livery. The catalog sweep (`test/catalogSweep.ts`) covers the designs with
the other models (determinism, flicker, envelope, the JS model).
