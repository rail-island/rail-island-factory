# Siemens Vectron

**Covers** - `veh-vectron` (Siemens Vectron MS): its liveries of the Czech operators (the leased passenger units and the freight operators' own class 383), the cab end, the body, the paint and lettering, the four-pantograph roof, the game properties, deviations and the tests.
**Code** - `generator/vectron.ts` (`VECTRON_LIVERIES`, `VECTRON_PARAMS`, `VECTRON_DESIGNS`, `vectron`, `vectronLod`), `generator/vectronFace.ts` (the cab end), `generator/vectronBody.ts` (between the ends), `generator/boxLocoKit.ts` (`boxLocoLod`), `generator/letters.ts`, `generator/soundTable.ts`, `test/vectron.test.ts`, `test/face-vectron.test.ts`, `assets/vectron/`
**See also** - [recognisable-trains.md](recognisable-trains.md) (its features), [mainline-electrics.md](mainline-electrics.md) (the box-cab kit of the distant model), [lettering.md](lettering.md), [loco-liveries.md](loco-liveries.md), [vehicles.md](vehicles.md), [game-properties.md](game-properties.md), [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md)

## The design

One rigid Bo'Bo' locomotive in `ELECTRIC_LOCO_CATALOG` (group `loco`, traction
`electric`), registered as its own family in `generate.ts` (`vectron.ts`), so its
JS model does not share a module with the mainline electrics. The Czech
operators run Vectron MS units registered in Germany or Austria (UIC class 193),
leased from ELL and RSL; the paint scheme is the `livery` enum:

| `livery` | title | unit | look |
|---|---|---|---|
| `cdEurocity` (default) | CD Eurocity | 193 298-7 (ELL, 2017 on) | three areas the whole length over the dark grey frame - light blue to 2.4 m, the white strip to 3.08 m, navy above - the white and the light blue sweeping down forward over each cab side to the lamp unit's upper and lower corner; a navy hatch and centre panel, white louvres, a light blue strip under them, the white emblem and number; the navy emblem and light blue "České dráhy" behind the reader's left cab door, the slogan "We connect people and places" |
| `regiojet` | RegioJet | 193 205-2 (ELL, 2015-2024) | golden yellow, white cab roofs and shoulders whose edge sweeps down to the crease under the windscreen, a grey dome, yellow louvres between the black bars; "\|\| REGIO" red and "JET" navy behind the cab door and small on the hatch, the lessor's ELL mark at the other end |
| `cdWhite` | CD white | 193 574-1 (RSL, 2024) | white with white louvres, the grey frame, a dark number on the hatch, nothing on the sides |
| `cdCargo383` | CD Cargo 383 | 383 004-9 (CD Cargo's own, 2016 on) | dark blue over light blue, the edge at 2.45 m on the sides and at the crease on the ends, white louvres; the two-part square mark (a navy C, a white D) on the hatch and, with "Cargo", behind a cab door |
| `metrans383` | Metrans 383 | 383 409-0 (METRANS, 2019 on) | silver with a lighter grey frame, silver louvres, the blue HHLA plate on the hatch, a black number; on each side the white-edged grey panel (8.2 x 1.48 m, 0.35 m off the middle) with a navy and a red bar and "METRANS" in navy |

Each number is the photographed unit's, valid in the 1988 scheme (the DB scheme
has the same check digit; [vehicles.md](vehicles.md), "Running numbers").

| over buffers | body width | height (collectors down) | pivots | wheelbase | wheels | collectors | triangles |
|---|---|---|---|---|---|---|---|
| 18.98 m | 3.01 m | 4.25 m | 9.5 m | 3.0 m | 1.25 m | four, single-arm | 13,600 to 15,950 |

Game properties (`game` on the design): 89 t (the 193 227's data panel), 6,400
kW (the MS under AC), 200 km/h; the two class 383 liveries are the 160 km/h
package of the same 6.4 MW locomotive (`game.variants`: `maxspeed: 160` for
`cdCargo383` and `metrans383`). Its engine sound is the
converter one (`soundTable.ts`), as for the other three-phase locomotives.

## The cab end

`vectronFace.ts` draws one curved surface (`drawFaceOn`, [bus-faces.md](bus-faces.md)) from the cab module's
foot at 1.4 m over the crease (`TIP`, x 9.05 m at 2.36 m) and the raked windscreen to the dome, and back to the
module's seam at x 7.86 m. The livery's edges are given over |x| (`SideArea`), so the same edge paints the side and
runs on round the corner. What lies on the surface are fields of paint that follow it (`patch`, closed at their
edges where a view from below would see under them): the windscreen surround and its panes, the grille's
black field, the lamp units, the top headlight's panel. The louvres, lamps, rails, wipers and camera boxes stand on
it. `lowerEnd` is the crash beam with its step boxes, the buffer blocks, the coupling and the plough.

## The body

`vectronBody.ts`: the walls are partitioned along the livery's edges, so no paint lies on paint. Over the machine
room run the bolted roof fairings, whose louvres differ from side to side (-z: a pair at each end; +z: one
at each end), between the raised cab roofs. The bogies are the design's own: guided axle boxes,
two springs a box, the swan-neck frame, the slanted yaw damper.

**Four pantographs in every livery**: the photographs of the leased units (193 289, 295, 574, 205) show the same two
collectors at each end as the class 383's. The outer (AC) pair stands at |x| 5.75 m, its knees over the cabs,
the inner (DC) pair at 3.3 m, its knees toward the middle. The rear outer one is raised.

## The class 383

The freight operators' own Vectron MS are registered in Czechia as class 383: CD Cargo's 383 001 - 022 (from 2016) and
METRANS's 383 401 - 440 (2019 - 2024). Metrans' class **386 are Bombardier TRAXX**, not Vectrons, so the Metrans
livery is named and numbered after its class 383.

## Deviations

- The Eurocity's cities and skylines, the ELL mark and the "Národní dopravce" line are not drawn (triangles), nor are the
  units' names ("Fidorka", "Flora"). All lettering is in the factory's stroke fonts, not the operators' typefaces.
- The promotion artwork of some units (RegioJet's summer advertising on 193 227, CD Cargo's anniversary and portrait
  artwork, "10 let CD Cargo" on 383 004) is left out.
- Guessed: the CD Cargo mark's place on the -z side (383 004 is photographed from the other), the Metrans panel's
  offset and the ELL mark's place on the side not photographed (both set the same way round for the reader).
- "Siemens" and "Vectron" on the buffer blocks and the small technical lettering are left out.
- The DC pantographs' exact positions and orientation are judged from oblique
  photographs only; no roof drawing was found.
- The new CD class 384 (230 km/h, delivered from 2025) carries corporate decals
  without a published description; it is not a livery yet.

## Tests

`test/vectron.test.ts`: the design, its liveries and game properties; the valid
running numbers; for every livery the length over the buffers, the axles at the
pivots and wheelbase, wheel contact and gauge, the 3.1 m width, the fixed body
within 4.25 m and the 6.5 m operating height, the 16,000-triangle budget, the
collectors (rear raised to 5.88 m, front folded, level strips, the DC pair
inboard); each livery's paint, louvres and marks; the class 383's 160 km/h variants; the distant model within 100 triangles.
`test/face-vectron.test.ts`: the features of [recognisable-trains.md](recognisable-trains.md) at both ends - the raked
two-part windscreen, the waist, the louvres, the lamps, the buffers and plough - the roof louvres, and no overlap
or hole in any livery.
`test/letters.test.ts` checks the RegioJet wordmark's two colours on both sides
and both ends.
The catalog sweep (`test/catalogSweep.ts`) covers determinism, flicker and the JS
model with the other designs.
