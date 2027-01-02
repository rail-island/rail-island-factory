# CSD coaches

**Covers** - the nine CSD passenger coaches and vans transferred from vlakosimdb, as seven CSD designs (CSD A and B are one parametric model) plus the CSD livery of the Bmo double-deck coach: their sources and photographs, the shared coach builder, running numbers, the per-coach choices and deviations, the native-raster comparison and its tests.
**Code** - `generator/csdCoaches.ts`, `generator/csdBalm.ts`, `generator/csdBalmEnd.ts`, `generator/csdGreenCoach.ts`, `generator/csdBam.ts`, `generator/csdBamEnd.ts`, `generator/csdBdmtee.ts`, `generator/csdBe31.ts`, `generator/csdBi20.ts`, `generator/csdDsk.ts`, `generator/csdCoachParts.ts`, `generator/coachTransfers.ts`, `generator/strokeFont.ts`, `generator/csdCoachComparison.ts`, `generator/csdCoachReport.ts`, `test/csdCoaches.test.ts`, `assets/csd-*/`
**See also** - [vehicles.md](vehicles.md), [bmo-double-deck.md](bmo-double-deck.md), [cd-green-white.md](cd-green-white.md), [parameters.md](parameters.md), [skyscrapers.md](skyscrapers.md) ("Flicker"), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md)

## The designs

Every model comes from the vlakosimdb folder `db/train/coach/csd_<name>` at
revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`. The titles are vlakosimdb's,
except that CSD A and CSD B, one body with two window layouts, are the single
parametric design `veh-csd-classic-green-coach` ("CSD Classic Green Coach",
parameter `variant` = `classA` (default) or `classB`; [parameters.md](parameters.md)).
All are rigid, one GLB node, `category: "Rail vehicles"`, `group: "coach"`
(`COACH_CATALOG`), and stay far inside the 25,000-triangle rail budget.
`CSD_COACHES` lists the seven CSD designs. The Bmo is now the parametric
`veh-bmo-double-deck-coach` ([bmo-double-deck.md](bmo-double-deck.md); its
`csd` livery is vlakosimdb csd_bmo), built by `bmoCoach.ts`, and the CD green
and white coaches are `veh-cd-green-white-coach` ([cd-green-white.md](cd-green-white.md)).
`COACH_TRANSFERS` (`coachTransfers.ts`) lists every transferred
vlakosimdb vehicles (each with its design, parameters, native folder and centre).

| id | title | what it is | over buffers | running gear | triangles |
|---|---|---|---|---|---|
| `veh-csd-classic-green-coach` | CSD Classic Green Coach | Y-type corridor coach (body of [czsk-coaches.md](czsk-coaches.md)'s CD Y coach, own module `csdGreenCoach.ts`, `test/face-csd-classic-green-coach.test.ts`): green to the crown of its round ends, black sole bar, silver roof, rounded alloy window frames with drop lights, small yellow numerals beside the toilets, Goerlitz V bogies; `variant=classA` nine 1st class compartments under a yellow line from toilet to toilet (vlakosimdb CSD A), `classB` ten 2nd class without it (CSD B) | 24.50 m | bogies 17.10 m apart, 2.50 m wheelbase | about 15,600 |
| `veh-csd-balm` | CSD Balm | the M 240.0 railcar's trailer, drawn from photographs in a module of its own: the railcar's rounded, domed ends with one curved pane round each corner, cream skirts with open step wells | 18.50 m | bogies 12.70 m apart, 2.30 m wheelbase | about 15,600 |
| `veh-csd-bam` | CSD Bam | 22 m trailer coach, red with a cream window band, rounded ends, a grey apron and a domed grey roof, twelve large windows between the end doors | 22.20 m | bogies 14.80 m apart, 2.80 m wheelbase | about 15,800 |
| `veh-csd-bdmtee` | CSD Bdmtee | 26.4 m green commuter coach with two double doors a side set in from the ends; own module `csdBdmtee.ts` on the Y-family body with the bogie of [cd-green-white.md](cd-green-white.md)'s Bdmtee, `test/face-csd-bdmtee.test.ts` | 26.40 m | bogies 19.00 m apart, 2.50 m wheelbase | about 15,700 |
| `veh-csd-be31` | CSD Be31 | two-axle coach of the Ce 3-22 series, drawn from photographs of Ce 3-2252: narrower vestibules under a full-width roof, seven windows a side; own module `csdBe31.ts`, `test/face-csd-be31.test.ts` | 13.68 m | two axles 8.00 m apart, leaf springs | about 15,800 |
| `veh-csd-bi20` | CSD Bi20 | short two-axle compartment coach: six doors a side with brass drop lights under ventilator hoods, an arched roof out over open platforms with gates, steps and a hand brake, a long footboard; own module `csdBi20.ts`, `test/face-csd-bi20.test.ts` | 12.60 m | two axles 7.90 m apart on long leaf springs, a truss rod with one post | about 16,000 |
| `veh-bmo-double-deck-coach` (`livery=csd`) | Bmo Double-Deck Coach | blue and grey double-deck coach (see [bmo-double-deck.md](bmo-double-deck.md)): a body dropped between the bogies, six upper and six lower windows, double doors with canopies, single-level ends, yellow emblem wings | 26.80 m | bogies 19.80 m apart, 2.50 m wheelbase | about 14,700 |
| `veh-csd-dsk` | CSD Dsk | two-axle planked guard's van (class Ds-k, 1948-1951): posts and two braces a side in the body's green, a sliding door under a hood, glazed lookout duckets, a stove chimney and a railed platform at the +X end; own module `csdDsk.ts`, `test/face-csd-dsk.test.ts` | 10.50 m | two axles 6.20 m apart | about 7,800 |

The source tree names every element: `body/<right|left>-side/window-<n>/frame`,
`.../door-<n>/outline`, `<front|rear>-end/buffers/buffer-<n>`, `running-gear/bogie-<n>`
and so on. Each coach carries its references (`assets/csd-<name>/`, the classic
coach `assets/csd-classic-green/`), shown on the model page's Images tab.

## Photographs

Each folder holds freely licensed Wikimedia Commons photographs (CC BY or CC BY-SA,
at most 1600 px) listed with author, licence and what they show in its
`PHOTOS.md`; each `SOURCES.md` has a "Photo check" section. The photographs
confirmed, among others, the Balm's cream skirt and lining, the green Y coach's
centre inscription and the Bmo's dropped centre. They also caught one mismatch:
the Balm and Bam door leaves are cream above and red below (as the native BMPs
paint them too), not one colour; the leaves now follow the body's bands. Bi20 has
no photograph of its own type: it is
a composite of Ci 3-9425, a Ringhoffer compartment body and a Prussian coach. Most photographs show later
liveries; the colours follow the native BMPs.

## Sources and coordinates

`assets/csd-<name>/native/` (`assets/csd-classic-green/native/csd_a/` and `csd_b/`) keeps the unchanged originals: `vehicle.xml` (the
vehicle metadata, Windows-1250), `index.xml` (the simplemodel with its `alongx`,
`alongy` and `alongz` clip polygons, colorizes and baked polygons), and the
original BMPs. The AI-remastered `*_4x.png` textures are not copied and never
measured; the one for CSD A even paints "2" where the native BMP has the
first-class "1".

A simplemodel shape is the intersection of its clip polygons extruded along the
three axes: `alongx` is the cross section (z across, y up), `alongy` the plan
(x along, z across) and `alongz` the side elevation (x along, y up). Every
texture is mapped at 0.1 m a pixel (side BMPs 250 x 50 for 25 x 5 m and so on;
end BMPs 30 px for 3 m). A face takes the texture of the colorize whose
direction opposes its outward normal, so `z_dec` paints the source +z side,
`z_inc` the -z side, `x_dec` the x = 0 end and `x_inc` the far end; `z_both` and
`x_both` paint both. In every case the texture's u follows increasing source x
(or z), so the -z elevation is a mirror image of what an observer outside sees.

The Factory model is source `(x - centre, y, z)`: no axis is flipped, so
`z_dec` is the right (+Z) side and the source x = 0 end is the rear (-X).
`centre` is the midpoint between the buffer heads (`COACH_TRANSFERS` lists it).

## The builder

`csdCoachParts.ts` holds the `Coach` class every transferred coach shares (the CSD
designs, the Bmo and the CD green and white coach).

- **Volumes.** A `Volume` is an XML section, scaled across by the plan's half
  width at each station and clamped by the elevation's top and bottom: the
  Y-coaches' ends taper 3.0 to 2.8 m and drop their roof 0.2 m, the Bmo's foot drops from
  1.05 m to 0.67 m between the bogies. Each paint band of the section is one open
  sweep per station segment, closed only by end-cap slabs (`trimCaps` leaves out
  the caps of bands a sloped nose clips away at its tip; the German coaches' cabs,
  [german-coaches.md](german-coaches.md)). An optional `upper` plan narrows the
  section above a height (`planK`: blended from `plan` between its y0 and y1): a
  tram cab's screen corners leaning in ([world-trams.md](world-trams.md)). Be31 (main body,
  narrower vestibules, roof), Bi20 (compartments, roof, platforms) and Dsk (van,
  roof, platform) are several volumes.
- **Panels.** `sidePanel` lays a box from a side BMP on the skin, split at plan
  stations and section corners, so windows follow tapered ends and the Bmo's
  sloped upper wall. `endPanel` lays a box from an end BMP on the end cap and on
  the plan's end facets. Windows are a frame
  slab with a thin glass layer in front (and an optional sash bar); a side window
  with `round` draws both with rounded corners (`roundPanel`: corner arcs of that
  radius, the glass's `fw` smaller, each outline point laid on the skin, the face a
  fan from the centre - the 81-71's windows and door lights); doors are a
  dark seam with a thin leaf layer.
- **Flicker rules.** Internal band boundaries sit 2.5 mm above their nominal
  heights, end-wall paint is inset 2.5 mm, and a panel edge that would meet the
  body's own edge is pulled 5 mm inside it; layered slabs never share a wall
  plane. The build's coplanar check stays at zero overlaps.
- **Running gear.** `bogie()` draws two wheelsets (wheels with discs, treads on
  y = 0, inner tread faces at 0.665 m), axle boxes, side frames with coil
  springs and a bolster; `axle()` draws a two-axle coach's wheelset in W-irons
  with a leaf spring. `buffers()` and `coupling()` draw the end gear.
- **Markings.** `numeral()` lays the class numerals and `inscription()` lines of
  text in the stroke font of `strokeFont.ts` (digits, the hyphen and the letters
  the coaches need, the C with a caron among them) as one-sided decals that read
  left to right from outside on both sides; `handrail()` stands a grab rail off
  the skin. A door's leaf can take the body's paint bands (`door(..., "bands")`).

## Running numbers

Every coach carries "CSD" (with the caron) over its running number on both
sides, centred where its native BMP has the inscription, in yellow
(`RUNNING_NUMBERS` in `csdCoaches.ts`):

| Coach | Number | Source |
|---|---|---|
| classA | 51 54 19-41 068-0 | Commons description of a photographed A coach |
| classB | 51 54 20-41 322-8 | photograph of a preserved Ba in this green, the class code under the number |
| Balm | 70 54 28-05 676-0 | four photographs of the car in the original livery |
| Bam | Bam 5159 | photograph (older national numbering) |
| Bdmtee | 50 54 22-44 268-9 | photograph (a later Bdmtee275 rebuild of the type) |
| Bmo | 50 54 26-18 134-1 | photograph (now Bmto292); the large "CSD" sits between the emblem wings |
| Be31 | Be 3-2252 | photographed as Ce 3-2252; `Be` and the numeral 2 are its class after 1956 (inferred) |
| Bi20 | Bi 3-1820 | illustrative, no photograph of the type |
| Dsk | 30 54 940 5 127-2 | photographed as Da-k of CD Cargo; `Ds-k` and `CSD` are its class and owner before 1983 (inferred) |

The 12-digit UIC numbers carry a check digit (`uicCheckDigit`: weights 2, 1, 2,
... from the right over the first eleven digits, digit sums, the difference to
the next multiple of ten), which the tests verify; the older national numbers
(class, district digit, serial) have none.

## Choices and deviations

- **Buffers** keep the standard 1.75 m spacing, heads at the XML buffer planes
  (y = 1.0 m; 1.04 m on the Balm, from its photographs). The coarse end BMPs put the heads 2.0 to
  2.1 m apart; their annotations carry a 2.5-pixel tolerance for that.
- **Lamps** are round 0.2 m lenses (red tail lamps on A, B, Bdmtee; white with a
  red centre on Bmo; white on the railcar trailers; the Be31's are its square red end signals) where the BMPs paint
  1 to 3 pixel patches.
- **Wheels** are 0.90 m on the bogie coaches (0.84 m on Balm, 0.94 m on the Be31 and
  Bam, 0.96 m on Bi20 and 1.00 m on the Dsk, from photographs). The XML wheels are flat
  boxes; the radii follow the native side textures and the body floors.
- **Balm** (`csdBalm.ts`, `csdBalmEnd.ts`) follows its photographs, not the raster, and shares the
  end's surface and the bogies with the M 240.0 ([czech-dmus.md](czech-dmus.md)). Four equal windows
  between the doors, the toilet outside them on one side only. The end doors stay shut. It is
  18.50 m over the buffers, the published length of the railcar whose body it is (the XML has 19.10 m).
- **Bam** (`csdBam.ts`, `csdBamEnd.ts`) follows its photographs too: the sides draw in over the end
  doors to a rounded end with a blind panel round each corner, the roof (crown 3.72 m, not the
  XML's 3.8 m) rounds down to it, and a grey apron runs round the end and is cut away over the
  bogie. The end doors stay shut. The length, full width and axles are the XML's.
- **Bdmtee** (`csdBdmtee.ts`) follows the photographs of CD's repainted coaches: door panes near the
  joint, undivided panes 2, 7 and 13, roller gangway, corner recess, foot tabs with a bar to each door.
  The four torpedo ventilators on the roof's shoulders stand for the XML's seven boxes on the crown.
  Paint and lettering stay CSD's; the class sign and foot signs are the photographed ones in its yellow.
- **Be31** (`csdBe31.ts`) follows its photographs: 8 m wheelbase (lettered on the solebar; the XML has
  9.4 m), 13.68 m over the buffers scaled from it (XML 15.5 m), seven windows a side, the one at the +X
  end of the left side the toilet's (the raster's extra narrow window is dropped, with its two comparison
  rows; the side rows carry 12 px). No roof ventilators: each window has its own hood under the eaves.
- **Bi20** (`csdBi20.ts`) has no buffers in its XML: the model adds standard buffers 0.3 m
  beyond each platform. Roof, platforms, ventilators and running gear follow the photographed
  Ci 3-9425, the door furniture a Ringhoffer compartment body. Its raster most likely shows an open-saloon
  coach without side doors; the doors stay as the model's identity (`assets/csd-bi20/SOURCES.md`).
- **Dsk** lookout duckets stop at 1.542 m from the centreline, not the XML's
  1.6 m, to keep the van inside the repository's 3.1 m width envelope. Its
  frame, ducket panes, ends and left side follow the photographs
  (`assets/csd-dsk/SOURCES.md`); the left side has no toilet window.
- **Bi20 footboards**: a long board at 0.55 m on hangers and a short step under each door, as on the
  Prussian compartment coach.
- **Not modelled**: the smaller inscriptions (the native textures do not resolve
  them), the Bmo's monogram as a drawn emblem (its "CSD" is lettering), roof
  ribs, and brake rigging. Underframe boxes follow the XML elevation, 2.0 to 2.3 m wide.

## Measured comparison

Each transfer's `landmarks.json` (in its native folder) records the native boxes: pixel edges
`[left, top, right, bottom]`, the view and side or end, the model scopes, a
tolerance and an uncertainty. There are 392 boxes over the nine coaches: every
window frame, door, door window and hatch on both sides, and the end doors,
gangway frames, cab windows, lamps and buffer heads at both ends.
`csdCoachComparison.ts` projects the actual GLB vertices of those scopes onto
the same canvases (side u = 10 * source x, end u = 10 * (z + 1.5) at the rear and
10 * (1.5 - z) at the front, v = 10 * (canvas height - y)) and reports left, top,
width and height as percentages of the canvas.

Its `baseline.json` is the first authored geometry's measurement; the classic
coach's two variants are measured separately, built with `variant=classA` and
`variant=classB`. The
geometry was authored from the same measured boxes, so the residuals measure
the transfer onto the XML bodies and the deliberate choices above, not
photographic accuracy. Mean absolute error over (left, top, width, height):

| Coach | Boxes | Baseline (pp) | Final (pp) |
|---|---:|---:|---:|
| A (classic, classA) | 46 | 0.240 | 1.064 |
| B (classic, classB) | 48 | 0.230 | 1.069 |
| Balm | 44 | 0.442 | 2.340 (follows its photographs) |
| Bam | 48 | 0.419 | 2.584 (follows its photographs) |
| Bdmtee | 56 | 0.197 | 1.717 (follows its photographs) |
| Be31 | 34 | 0.555 | 1.804 (follows its photographs) |
| Bi20 | 32 | 0.215 | 0.215 |
| Bmo | 60 | 0.212 | 1.999 (follows its photographs) |
| Dsk | 21 | 0.467 | 1.030 |

The largest residuals are the buffer heads (the 1.75 m spacing) and the 1-pixel
lamps; the Dsk, the Bmo and the green A and B stand further from their rasters on purpose, where the photographs differ.
Each coach's `COMPARISON.md` (the classic coach's `COMPARISON-class-a.md` and
`COMPARISON-class-b.md`) lists every box with its signed deltas and the model
revision. Regenerate them, with annotated orthographic views and a shaded
three-quarter view under `export/review/<key>/`, by
`pnpm exec tsx generator/csdCoachReport.ts [csd_a ...]` (refresh a baseline only
when its annotations change).

## Tests

`test/face-csd-balm.test.ts` and `test/face-csd-bam.test.ts` hold the Balm and the Bam to their photographs.
`test/csdCoaches.test.ts` checks, for every coach: each native box within its
tolerance; the length over buffers and the axle positions from the XML; wheels
on y = 0 at standard gauge; the XML section's height and width; the Bmo's
dropped floor; that class numerals and the "CSD" and
running-number inscriptions read correctly from outside on both sides; valid UIC
check digits; the Balm and Bam two-tone door leaves; and the classic coach's two
variants (11 and 12 side windows, an invalid variant rejected).
The catalog sweep (`test/catalogSweep.ts`) covers the shared contract
(envelope, budget, determinism, source tree, GLB/JS agreement, no flicker) for the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)).
