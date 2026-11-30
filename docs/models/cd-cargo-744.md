# CD Cargo 744.1 EffiShunter

**Covers** - the CD Cargo 744.1, CZ LOKO's EffiShunter 1000 diesel-electric hood locomotive: what it is built on, its figures and their sources, the measurements that matched it to the type drawing and the photographs, its distant model and what still differs.
**Code** - `generator/cdCargo744.ts` (`CD_CARGO_744_DESIGN`, registered in `generator/czModern.ts`); `assets/cd-cargo-744/`
**See also** - [small-diesels.md](small-diesels.md) (the CKD 740 / 742 / 743 hood locomotives and `smallDieselKit.ts`), [diesel-locos.md](diesel-locos.md), [cz-electrics.md](cz-electrics.md) (`czElectricKit.ts`'s shell), [lod.md](lod.md)

## The model (`proc-vehicle-cd-cargo-744`, draft)

`generator/cdCargo744.ts`, "CD Cargo 744.1 EffiShunter": the Bo'Bo' diesel-electric hood locomotive
CZ LOKO has built at Ceska Trebova since 2016 (the prototype 744 101; CD Cargo's series from 2019) for
heavy shunting, industrial sidings and light line freight, in CD Cargo's light blue as **744 111-6**.
A draft (workshop): its id is not in `generator/catalogModels.json`.

Built like the CKD 742 (`cd742.ts`) on `czElectricKit.ts`'s lofted `shell` with `smallDieselKit.ts`'s
`boxSpec`, `pane`, `grille`, `plate`, `railing`, `headlamp` and the kit `bogie` and `buffers`; no kit
code changed. No parameters: one livery, one unit.

- **The hoods**: two boxes 1.84 m wide to 3.25 m, chamfered over the top, their ends raked back from the
  deck and rounded over to the top. The long hood (the engine, alternator, cooling and air block) runs from
  the cab to 0.715 m inside the rear buffers; the short hood (the electrical cabinet and dynamic brake)
  ahead of the cab. Both reach 0.5 m into the cab so their raked inner ends stay hidden.
- **The cab**: 2.12 m long and 2.90 m wide to the waist (3.0 m); above it the ends lean out 0.14 m and the
  sides lean in to 2.2 m at the eave (3.81 m), under a roof slab overhanging 0.3 m at each end, the
  air-conditioning unit on top (4.27 m). Three side windows, a windscreen over each hood, a door from each
  walkway beside the hood, and in each side ahead of the middle the lower window pair framed in white.
- **The paint**: CD Cargo light blue on both hoods, dark blue on the cab and its roof, a dark blue lower
  band on the long hood (to 2.62 m) carrying two white-framed panels of slots in two rows; the band stops
  behind the second panel, the hood's end stays light blue. "COKOLIV KAMKOLIV" under the panels, the CD
  logo and "CARGO" on the cab sides (the white square with the dark blue CD), the large dark blue CD logo
  on each hood end's door, the running number over the top lamp and under the cab windows.
- **The sides differ**: on the right side (+z) each panel holds three light blue slots; on the left side
  the cooling louvres fill the first panel's field next to the cab and the second panel's rear half.
- **The ends**: the lamp pods standing on the platform ahead of each hood end (headlamp and red lamp),
  the top lamp's housing, two horns on each hood's end, the buffer beam with buffers and screw coupling,
  the yellow plough, an L-shaped railing at each corner of the end platform.
- **The frame and running gear**: the dark grey frame (1.12 - 1.61 m) with the walkways' plates, the white
  railings along both walkways (top rail 2.69 m), four ladders set into the frame's sides, two Bo bogies
  (8.50 m centres, 2.40 m wheelbase, 1,100 mm wheels), the fuel tank between them and two air tanks.
- **The exhaust** on the long hood 1.84 m behind the cab, to 4.30 m, with the smoke emitter on its mouth.

Game properties: 80 t, 895 kW, 100 km/h. No capacity entry (a locomotive, `generator/capacityTable.ts`);
OpenTTD: a `loco(RAIL)` with the default preset; facts: Czechia, CZ LOKO, 2016.

## Figures and sources

| figure | value | source |
|---|---|---|
| length over buffers / over frame | 16.40 m / 15.10 m | CZ LOKO type drawing, cs.wikipedia |
| width | 3.06 m | type drawing (end view), cs.wikipedia |
| height | 4.28 m (over the roof unit) | type drawing; cs.wikipedia gives 4.173 m |
| bogie centres, wheelbase, wheels | 8.50 m, 2.40 m, 1,100 mm | type drawing |
| weight, power, speed | 80 t, 895 kW (CAT C32B), 100 km/h | CZ LOKO product sheet |

The product sheet (the maker's copyright) is not stored; its figures and the measurements are listed in
`assets/cd-cargo-744/SOURCES.md`.

## Measurements

- **Type drawing, side** (about 111 px/m at a 400 dpi rendering; the model overlaid on it at the same
  scale matches the buffers, bogies, hood ends, cab, roof unit and exhaust): the deck 1.61 m, the hood tops
  3.25 m; the hood ends 0.715 m inside the buffers at the deck, 0.90 m at 2.96 m, 1.17 m at the top; the
  cab from 3.96 to 1.84 m ahead of the middle at its waist; the eave 3.81 m, the roof's top 3.95 m; the
  windows 2.99 - 3.77 m (the whole upper cab between the waist and the eave), the side ones at 4.41 - 5.0, 5.04 - 5.65, 5.74 - 6.36 m behind the front buffers;
  the lamp pods 0.2 - 0.57 m behind the buffers at 1.52 - 1.92 m; the fuel tank 0.26 - 0.93 m high.
- **Type drawing, end** (about 192 px/m): the hood 1.84 m wide, its top 1.44 m after the chamfer; the cab
  2.90 m wide to the waist, 2.2 m at the eave; the lamp pods 0.62 - 1.32 m out; the hood end's door
  0.84 m wide, 1.73 - 2.59 m; the top lamp's housing 0.44 m wide, 2.6 - 3.0 m.
- **744 113-2, left side** (about 140 px/m; a 1-D projective fit over the cab's back, the panels' joint and
  the hood's end): the hood side from the deck (1.61 m) to its top (3.25 m) 226 px; the panels' white
  frames 1.81 - 2.58 m with bold bars (a 0.15 m crossbar), their panes 1.88 - 2.10 and 2.27 - 2.50 m;
  the dark blue text band under them 1.61 - 1.79 m, the dark grey frame 1.20 - 1.61 m; the first panel from the cab to -2.0 m, its louvre field to 0.45 m; the second from
  -2.29 to -5.3 m, its louvre field from -3.95 m back; the ladder 1.2 - 1.9 m inside the long hood's end,
  treads at 1.29, 0.97, 0.65 and 0.30 m.
- **744 120-7, left side** (a projective fit over the short hood's end and the cab's ends): the ladder
  3.1 - 3.7 m behind the front buffers, just ahead of the cab.

## Distant model

`cdCargo744Lod`: `lodLocos.ts`'s `locoLod` with the two hoods and the cab (`boxLod`), the cab's
windscreens and side window band, the frame, the roof slab, the fuel tank and the ploughs (optional), and
the two bogies as blocks: 92 triangles (the budget is 100; one plough gives way to it).

## What still differs

- The type drawing shows the ladders 1.15 - 1.70 m inside the buffers at both ends and the white-framed
  slot panels on the short hood too; CD Cargo's units as photographed have the short hood's ladder just
  ahead of the cab and plain light blue short hood sides. The model follows the photographs.
- The CD Cargo wordmark is lettered in capitals ("CARGO", "COKOLIV KAMKOLIV"), as the stroke font has no
  lower case; the "EffiShunter" and "CZ LOKO" badges, the UIC number and small markings are left out.
- The bogies are the kit's generic Bo bogie; the real one has a single flexicoil spring each side over its
  middle and the motors' housings between the axles.
- The roof of the long hood is flat apart from the hatch; the cooling block's top and the hood's roof
  sections are not drawn.

## Tests

`test/worldTrains*.test.ts` (the kit families' sweep, `test/worldTrainsSuite.ts`: no z-fighting, gauge,
budget, 16.4 m over the buffers, the LOD) and `test/openttdIds.test.ts`.

`test/cdCargo744.test.ts` checks the hand-written prism rings: MeshCore's `prism` and `cap` want a
ring wound counter-clockwise seen from above, and the frame's rings were wound the other way, so their
walls faced inwards and the game (which culls back faces) showed a hole between the hoods and the
bogies while the offline thumbnail, which does not cull, looked whole. The module now winds every such
ring through `upward`, closes the frame underneath, and the test checks that the frame's sides face
out along the whole length, that the frame is closed below and that the cab roof's edges face out.
Look at the model with `renderGlbThumb(..., { cull: true })` to see it as the game does.
