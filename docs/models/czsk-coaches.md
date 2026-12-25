# Czech and Slovak coaches

**Covers** - the three parametric coach designs `veh-cd-y-coach`, `veh-zsr-coach` and `veh-uic-z-coach` (fifteen vlakosimdb coaches in later CD and ZSR liveries, the DB IC and OBB UIC-Z coaches, RegioJet's ex-OBB coaches and CD's current blue from photographs), the shared livery builder, its painted decals, the parameter contract (the UIC-Z `variant` x `operator`), running numbers, the measured comparison and the tests.
**Code** - `generator/liveryCoach.ts`, `generator/letters.ts`, `generator/cdYCoach.ts`, `generator/cdYCoachBody.ts`, `generator/zsrCoach.ts`, `generator/zsrCoachParts.ts`, `generator/uicZCoach.ts`, `generator/uicZCoachBody.ts`, `generator/uicZBogies.ts`, `generator/czskCoaches.ts`, `generator/coachTransfers.ts`, `test/czskCoaches.test.ts`, `assets/cd-y-coach/`, `assets/zsr-coach/`, `assets/uic-z-coach/`
**See also** - [cd-green-white.md](cd-green-white.md) (the green and white coaches, the blue Bee 001), [csd-coaches.md](csd-coaches.md) (the shared `Coach` builder, coordinates, comparison method), [parameters.md](parameters.md), [vehicles.md](vehicles.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The designs

All three are rigid, one GLB node, `category: "Rail vehicles"`, `group: "coach"`
(`COACH_CATALOG`), registered by `CZSK_COACHES` (`czskCoaches.ts`, one line in
`FAMILIES`). Each value of `variant` is one vlakosimdb vehicle; a value may
change the body as well as the paint (as on the green and white coach).

| design | `variant` | vlakosimdb | body | triangles |
|---|---|---|---|---|
| `veh-cd-y-coach` "CD Y Coach" | `bcc` (default) | cd_bcc | Y 24.5 m, 4.2 m roof | about 15,600 |
| | `beer` | cd_beer | Y 24.5 m | about 15,600 |
| | `bnb` | cd_bnb | Y plan, 4.0 m roof | about 15,300 |
| | `wrrm` | cd_wrrm | 26.4 m (the BDmeer body) | about 14,200 |
| `veh-zsr-coach` "ZSR Coach" | `a`, `ab` | zsr_a, zsr_ab | Y 24.5 m | about 14,200 |
| | `b` (default), `bh` | zsr_b, zsr_bh | Y 24.5 m | about 14,500 |
| | `bds` | zsr_bds | Y with the lookout bay | about 14,500 |
| | `bdmeer`, `wrrm` | zsr_bdmeer, zsr_wrrm | 26.4 m | about 13,800 to 15,200 |
| | `apee` | zsr_apee | Y 24.5 m | about 14,900 |
| `veh-uic-z-coach` "UIC-Z Coach" | `firstClass` | cd_ampz | UIC-Z 26.4 m, 4.0 m round roof, skirt | about 13,900 |
| | `secondClass` (default) | cd_bmz | UIC-Z 26.4 m | about 13,800 |
| | `restaurant` | cd_wrrmz | UIC-Z 26.9 m (the XML) | about 13,300 |
| | `firstClass` + `operator=db` | db_ic_ampz | UIC-Z 26.4 m | about 13,800 |
| | `secondClass` + `operator=db` | db_ic_bmpz | UIC-Z 26.4 m | about 15,300 |
| | `restaurant` + `operator=db` | db_ic_wrmz | UIC-Z 26.9 m (the XML) | about 14,200 |
| | `firstClass` + `operator=obb` | obb_ampz | UIC-Z 26.4 m | about 14,400 |
| | `secondClass` + `operator=obb` | obb_bmpz | UIC-Z 26.4 m | about 14,700 |
| | `restaurant` + `operator=obb` | obb_wrmz | UIC-Z 26.4 m | about 14,400 |
| | any `variant` + `operator=regiojet` | - (photographs) | the OBB layout, UIC-Z 26.4 m; the wordmark | about 12,800 to 13,200 |
| | any `variant` + `operator=cdBlue` | - (photographs) | the CD layout, CD's current blue; the wordmark | about 14,200 to 15,200 |

The blue and white **cd_bee001** is the Bee's texture with blue for its green,
so it is the green and white design's value `beeBlue`
([cd-green-white.md](cd-green-white.md)). Bcc and Beer share the exact XML of
cd_bee; Bnb has a lower roof; the ZSR A, AB, B and Bh are one XML; ZSR BDs,
BDmeer and WRRm are the CD BDs, BDmeer and WRRm bodies. **zsr_apee** is a coarse
file on the same Y body (the brief's "26.4 m" does not hold for it), so it is a
value of `veh-zsr-coach`; its copied lookout bay, painted nowhere, is left out.

**CD's current blue** (the Najbrt scheme) is not offered on `veh-cd-y-coach`: no
Commons photograph shows a Bc / Bcc couchette, a Beer, a Bnb or a Y-type WRRm in
it (their categories hold the liveries modelled here, and the WRRm search found
none). The Y coaches that do wear it - the A, AB, B, Bee, BDs and Bdmtee - are
`livery=cdBlue` of the green and white design ([cd-green-white.md](cd-green-white.md)).

Not converted (archived in the game, `rail-island-webapp/db/archived.json`):
cd_a-old, cd_b-old, cd_aee, cd_aeel, cd_bmee, cd_bpb, cd_bt, cd_post, cd_wlab,
cd_wlabmee, zsr_wlab, cd_baafx#1/#3/#4, cd_bix, cd_bifx.

## The UIC-Z parameters

`variant` names the **kind** of coach - `firstClass`, `secondClass`,
`restaurant` - not a class code, because every operator of the body runs one
of each under its own code (CD Ampz / Bmz / WRRmz, DB IC Ampz / Bmpz / WRmz,
OBB Ampz / Bmpz / WRmz). The operators' liveries are the second parameter,
**`operator`**: `cd` (the default), `cdBlue`, `db`, `obb` and `regiojet`, all fifteen combinations
valid. It came in after `variant` shipped, so every CD combination - and with
it the default build and every saved map's values - keeps its values
(the CD GLBs are pinned by SHA-256 in the tests). `uicZCoach.ts` keeps one spec function per
operator (`cdSpec`, `dbSpec`, `obbSpec`), `UIC_Z_NUMBERS` per operator, and
one body (`zBody(length)`) for all of them.

The DB IC and OBB vlakosimdb files (author Karola Meyer) draw the same
envelope as the CD one more coarsely - a section down to the rail, no
separate skirt or bogies - so they are built on the CD body with its skirt,
bogies and plug-door steps; only the paint and the openings differ:

- **DB IC** (white, the red stripe at 1.3..1.6 m, grey roof): white doors with
  a narrow window, the stripe across them and a grey foot; class numerals on
  plates beside the toilets; the DB mark as red letters and frame on a white
  plate in the stripe (emblem kind `db`). The toilets are
  frosted (the BMP draws them clear, the photographs frosted) and the logo stands at the
  reader's left; the WRmz (26.9 m, as the XML) has its doors at the dining end only, a tall
  frosted window at the kitchen's, service doors as seams only and a red "Bordrestaurant"
  in the stripe's gap.
- **OBB** (a dark grey window band between red, a red line under the roof):
  doors in the body's bands, white class numerals with blue pictograms, the
  yellow first class line on the Ampz, the white "Pflatsch" mark (emblem kind
  `obb`); the WRmz (26.4 m) has its one door at the front
  end, the kitchen's lower windows at the rear.


**RegioJet** (`operator=regiojet`) runs the OBB Ampz and Bmz it bought, so its
spec (`rjSpec`) is the OBB one repainted, from photographs rather than a
vlakosimdb file ([../../assets/uic-z-coach/SOURCES.md](../../assets/uic-z-coach/SOURCES.md)):
yellow to 1.9 m, the anthracite window band to 3.1 m, yellow to the roof's curve
at 3.6 m, doors silver above and yellow below, anthracite ends, white class numerals, and the lettered
"|| REGIO" (red) "JET" (navy) wordmark on the lower yellow of both sides
([lettering.md](lettering.md)), drawn after the shared builder so
`liveryCoach.ts` and the other coaches are unchanged. OBB's first class line and
blue pictograms are left off. RegioJet runs no dining car of this type; the
`restaurant` combination is the OBB WRmz in RegioJet paint, there only because
every combination builds. The numbers are illustrative Czech (54) ones.

**CD blue** (`operator=cdBlue`, "CD blue") is CD's current paint, the Najbrt
scheme, on its own Ampz, Bmz and WRmz (`cdBlueSpec`, the CD spec repainted), read
from photographs ([../../assets/uic-z-coach/SOURCES.md](../../assets/uic-z-coach/SOURCES.md),
"CD blue coaches"): white to a navy line under the windows (1.8..1.92 m), light
blue to a white eave line (3.22..3.33 m), the navy roof; the dining car swaps the
line and the window band (light blue line, navy band) and carries a white-framed
knife and fork instead of a class numeral. Navy doors, a dark blue skirt, the bands round
the corners of dark ends, white class numerals; the navy CD emblem with the "Ceske drahy"
wordmark ("CD RESTAURANT" on the dining car) 9.3 m from the reader's left end of each side
(the Ampz 5.4 m; the dining car's left side 17 m, by its dining room), the number under them, a grille on the white two thirds along. The
wordmark is drawn after the shared builder (`cdBlueWordmark`), as RegioJet's.
Numbers, all from photographs: Ampz 73 54 10-91 018-7, Bmz 73 54 21-91 007-7 and the dining
car's A-CD 61 81 88-90 215-8. The Ampz has the yellow line, light window frames and, on its
right side, no toilet windows.

## How it is built

`buildLiveryCoach(spec)` (`liveryCoach.ts`) is the data-driven coach of the
later liveries on the `Coach` class of `csdCoachParts.ts`; the green and white
coach keeps its own builder (its GLBs are unchanged). A `LiveryCoachSpec` names:

- the XML body (`BodyGeo`: section, plan, elevation top and bottom, bogie
  centres, the canvas height - 5 m for the 50 px BMPs, 4 m for the UIC-Z ones);
- the horizontal paint bands, the end-wall paint and end door, the end fittings
  (`EndSpec`: gangway, end door and windows, lamp height);
- per side (z_dec right, z_inc left - except cd_bnb, whose colorizes are
  swapped) the windows (clear, frosted, or barred kitchen windows), doors (a
  material, the body's bands or bands of their own), class numerals optionally
  on a plate, the emblem box (the CD emblem of `cd163.ts`, a simplified ZSR
  mark, the DB letters on a plate or a simplified OBB mark), the running number and the **painted areas**;
- optionally `bogie`, a coach's own bogie drawn at each bogie centre (none now: RegioJet's Astra
  coach has its own builder, [regiojet-astra-coach.md](regiojet-astra-coach.md)); omitted, the kit's coil-spring
  bogie (2.5 m wheelbase, 0.9 m wheels) that every coach here keeps.

The CD Y coach keeps its `LiveryCoachSpec` (its distant model reads it) but draws
itself with `buildYCoach(spec, details)` (`cdYCoachBody.ts`): the rounded end rim,
rubber gangway rollers and bridge plate, double end door, tail lamps, plate buffers
and hoses; sunken windows in rounded alloy frames with curtains; the body's foot cut
higher over the hanging steps; Goerlitz V bogies; torpedo ventilators, louvres and
the dining car's cowls. `YDetails` holds what differs by variant
([recognisable-trains.md](recognisable-trains.md#cd-y-coach)). The ZSR
coach uses the same body through its optional fields (`crown`, `fixed`, `barAt`, `halfFrosted`,
`oneLeaf`, `wideDoor`, `sideExtras`), with its own parts in `zsrCoachParts.ts`: the later
Goerlitz bogie (BDmeer, Apee), the BDs lookout bay and the luggage doors. Its windows and doors
follow photographs of each type, so the Bh has a saloon's eleven bays and the Apee nine wide
windows where the BMPs copy the B ([SOURCES.md](../../assets/zsr-coach/SOURCES.md)).
The UIC-Z coach has a body of its own, `buildZCoach(spec, details)` (`uicZCoachBody.ts`; `ZDetails`
holds what differs by operator): a round roof with beads (the dining cars' smooth, with seams and
louvres) running full height to a flat dark end wall under a brow, round gangway tubes under a
roller, rectangular tail lamps in the corners (the DB Bpmz's round), flush windows in a rubber line,
aprons beside the doors, the skirt with its louvres, and two bogies (`uicZBogies.ts`): twin coil
springs, or the Fiat gooseneck frame with its yaw damper (DB Avmz, RegioJet).

`cdCoachLogo` draws CD's current logo on a coach side: the emblem with the "Ceske
drahy" wordmark after it as the reader sees it (cap height 0.32 of the emblem's,
as the railcars' `cdSideLogo`); the green and white coach's `livery=cdBlue` uses it
([cd-green-white.md](cd-green-white.md)).

Painted areas (`Paint`) are boxes or convex outlines in native pixels laid as
one-sided decals on the skin (`skinDecal`), split at the plan stations so each
piece is flat: the ZSR stripes, the yellow first class lines, the Beer's end
panels and wedges, the WRRm and WRRmz diagonals. A decal lies 1.2 mm off the
skin, one layer 1 mm further (the ZSR pale line over its white stripe); the
numerals, seams, door outlines and emblem stand further out, so nothing shares a
plane (the build's coplanar check stays at zero).

The UIC-Z door leaves reach from 3.2 m down to 0.5 m as on the BMPs.

## Choices and deviations

- Bogies at the published centres (Y 17.1 m, 26.4 m bodies 19.0 m, the 26.9 m
  dining car 19.5 m), 2.5 m wheelbase; buffers at 1.75 m.
- The WRRmz and the DB WRmz keep the XML's 26.9 m although the real ones are
  26.4 m (the OBB WRmz file is 26.4 m).
- The UIC-Z coaches follow their photographs over the BMPs at the gangway and lamps (wider
  tolerances in B01, B05, B06 and F01, F05, F06), the DB logos and the DB WRmz's right side;
  each `landmarks.json` says why, and names the boxes left out.
- Small inscriptions, the WRRm's window visors and the railways' lettering are not
  modelled; the WRRm service door is seams only.
- The CD Y coach follows its photographs over the BMPs at the gangway (wider and
  higher; tolerance 3 px in B01 and F01) and in the WRRm's net curtains.
- Photos show later liveries of the same bodies for most types (the DB ones
  show the BMPs' white and red); the paint follows the native BMPs
  (assets/*/PHOTOS.md).

## Measured comparison

`CZSK_TRANSFERS` lists the twenty-one vehicles (design, parameters, native folder,
buffer midpoint) and joins `ALL_TRANSFERS`, so `csdCoachComparison.ts` and
`csdCoachReport.ts` treat them like the CSD coaches. Each
`assets/<folder>/native/<key>/landmarks.json` holds 42 to 56 boxes: every
window (connected components of the non-paint pixels in the window rows),
door, door window, class marks, emblem, lookout bay windows, the DB and OBB
painted patches and service door seams, and at both ends
the gangway, end door, its windows, lamps and buffer heads. Mean absolute error
over (left, top, width, height) in percentage points (`COMPARISON-<variant>.md`
in each folder; the DB and OBB ones `COMPARISON-db-bmpz.md` and so on):

| Vehicle | Boxes | MAE (pp) | Vehicle | Boxes | MAE (pp) |
|---|---:|---:|---|---:|---:|
| cd_bcc | 52 | 0.669 | zsr_bds | 56 | 0.767 |
| cd_beer | 52 | 0.669 | zsr_bdmeer | 52 | 0.752 |
| cd_bnb | 52 | 0.665 | zsr_wrrm | 42 | 0.830 |
| cd_wrrm | 42 | 0.778 | zsr_apee | 50 | 2.059 |
| zsr_a | 50 | 0.778 | cd_ampz | 54 | 0.837 |
| zsr_ab | 50 | 0.778 | cd_bmz | 54 | 0.837 |
| zsr_b | 52 | 0.748 | cd_wrrmz | 43 | 1.044 |
| zsr_bh | 52 | 0.991 | cd_bee001 (green-white) | 50 | 0.261 |
| db_ic_ampz | 48 | 0.926 | obb_ampz | 52 | 0.844 |
| db_ic_bmpz | 52 | 0.733 | obb_bmpz | 54 | 0.793 |
| db_ic_wrmz | 42 | 1.519 | obb_wrmz | 45 | 0.949 |

The geometry was authored from the same boxes (baseline = final, but for the CD Y, ZSR and UIC-Z coaches, redrawn from photographs that contradict the BMPs); the largest
residuals are the buffer heads (1.75 m kept), the two-pixel lamps and the
emblems drawn in their own proportions. Regenerate with
`pnpm exec tsx generator/csdCoachReport.ts cd_bcc zsr_a cd_ampz db_ic_bmpz ...`.

## Tests

`test/face-cd-y-coach.test.ts` holds the CD Y coach's recognisable features, budget, overlaps and holes,
`test/face-uic-z-coach.test.ts` the UIC-Z coach's.
`test/czskCoaches.test.ts`: registration (family, catalog, references), the
parameter contract and defaults, every combination inside the envelope and budget,
every transfer within its landmark tolerances, the XML length, roof height and
axle positions, valid UIC numbers (54 Czech, 56 Slovak, 80 German, 81
Austrian) with an emblem and a number on both sides, the window and door counts
per variant and operator, the paint materials per livery, the CD UIC-Z GLBs
pinned by SHA-256 under the `operator` parameter, CD's blue on the CD layouts (bands, navy doors, the emblem and wordmark on both sides), and the blue Bee as the Bee's
layout recoloured.
The catalog sweep (`test/catalogSweep.ts`) covers the generic contract.
