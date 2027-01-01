# JNR locomotives, the Blue Train, the DT650 and the CT270

**Covers** - the JNR C62, D51 and C57 steam locomotives (`proc-vehicle-jnr-c62`, `proc-vehicle-jnr-d51`, `proc-vehicle-jnr-c57`), the EF66 electric (`proc-vehicle-jnr-ef66`), the DD51 diesel (`proc-vehicle-jnr-dd51`) and the 24-series Blue Train coach (`proc-vehicle-blue-train-24`), and Taiwan's D51 and C57, the TRA DT650 (`proc-vehicle-tra-dt650`) and CT270 (`proc-vehicle-tra-ct270`): their kits, variants, deviations and tests.
**Code** - `generator/jpLocos.ts` (`JNR_LOCOS`), `generator/jnrD51.ts`, `generator/jnrD51Parts.ts`, `generator/jnrD51Tender.ts` (the D51), `generator/traDt650*.ts` (`TRA_STEAM`, the DT650), `generator/traCt270*.ts` (`TRA_CT270`, the CT270), `generator/jnrC62*.ts` (the C62), `generator/jnrC57*.ts` (the C57), `generator/jnrDd51.ts` (the DD51), `generator/steamLoco.ts`, `generator/carbodyKit.ts`, `generator/seriesCab.ts`, `generator/usHoodKit.ts`, `generator/usTransit.ts`, `test/jpLocos.test.ts`, `test/face-jnr-d51.test.ts`, `test/face-tra-dt650.test.ts`, `test/face-tra-ct270.test.ts`, `test/face-jnr-c62.test.ts`, `test/face-jnr-c57.test.ts`, `assets/jnr-c62/`, `assets/jnr-c57/`, `assets/jnr-d51/`, `assets/tra-dt650/`, `assets/tra-ct270/`, `assets/jnr-ef66/`, `assets/jnr-dd51/`, `assets/blue-train-24/`
**See also** - [jp-emus.md](jp-emus.md), [us-steam.md](us-steam.md), [us-diesels.md](us-diesels.md), [steam-locomotives.md](steam-locomotives.md)

## The designs

| id | title | parameters (default first) | length | notes |
|---|---|---|---|---|
| `proc-vehicle-jnr-c62` | JNR C62 | `unit` | 13.1 m + tender 8.375 m | C62 2: 4-6-4 (2C2), three 1,750 mm Boxpok drivers, the swallow deflectors, the six-axle 10-22 tender |
| `proc-vehicle-jnr-d51` | JNR D51 | `unit`, `variant` (`standard`, `namekuji`) | 12.4 m + tender 7.33 m | 2-8-2, four 1,400 mm Boxpok drivers; the standard's feedwater heater and dome casing, the namekuji's long casing |
| `proc-vehicle-jnr-c57` | JNR C57 | `unit`, `engine` (`c180`, `c1`) | 13.1 m + tender 7.18 m | 4-6-2, three 1,750 mm Boxpok drivers, the slim boiler, the 12-17 tender |
| `proc-vehicle-tra-dt650` | TRA DT650 | `unit` | 12.4 m + tender 7.33 m | DT668 of Changhua, Taiwan: the D51's frame and boiler with its own front, deflectors, cab and tender |
| `proc-vehicle-tra-ct270` | TRA CT270 | `unit` | 13.1 m + tender 7.18 m | CT273 of Changhua, Taiwan: the C57's frame, motion and barrel with its own front, casing, pipes, cab and tender |
| `proc-vehicle-jnr-ef66` | JNR EF66 | `livery` (`jnr`, `jrFreight`) | 18.2 m | Bo-Bo-Bo, the visored cab face at both ends, two diamond pantographs (the rear raised) |
| `proc-vehicle-jnr-dd51` | JNR DD51 | `livery` (`jnr`, `hokutosei`) | 18.0 m | the centre cab taller than the hoods, B-2-B: three bogies; DD51 842 / DD51 1093 |
| `proc-vehicle-blue-train-24` | Blue Train 24 series | `unit` (`sleeper`, `dining`) | 20.8 m | the OHaNe 25 sleeper (berth and corridor sides differ) or OShi 24 diner, two stainless lines |

The prototypes run on the 1,067 mm gauge; the models keep their real bodies (2.8 - 2.97 m wide)
on the factory's standard-gauge wheelsets, inside the UIC gauge.

- **C62** - C62 2, the "Swallow Angel" of the Kyoto Railway Museum, drawn by its own modules (`generator/jnrC62.ts`
  and `jnrC62Parts.ts`, the measures, `jnrC62Front.ts`, `jnrC62Body.ts`, `jnrC62Motion.ts`, `jnrC62Tender.ts`; test
  `test/face-jnr-c62.test.ts`), measured with the solved cameras of six photographs. The deflectors' foot follows the
  white-edged running board down to the beam and leaves the clad cylinder block open; behind it the guide bar, tall
  crosshead, red fluted rods and Walschaerts link in its cast bracket, over dark Boxpok drivers with round openings;
  drums, pumps and pipe loops fill the space under the board (the two sides differ). Deviations: the real engine is
  14.2 m to its drawbar and its tender 7.3 m (the firebox gives up the difference), and the real tender has four
  axles where the model keeps its six.
- **D51** - a `LocoSpec` on the steam kit with its tender (`unit`), its body drawn by its own modules;
  `variant` picks the standard engine or the early "namekuji" (slug) casing ("The D51" below).
- **C57** - a `LocoSpec` like the D51, with its tender (`unit`); `engine` picks C57 180 or C57 1 ("The C57" below).
- **EF66** - a square-ended carbody with a cab face (seriesCab.ts) at both ends; see "The EF66".
- **DD51** - its own builder (`jnrDd51.ts` liveries and assembly, `jnrDd51Body.ts`, `jnrDd51Under.ts`; measurements
  as comments there and in `assets/jnr-dd51/SOURCES.md`): one half drawn and turned by 180 degrees, since the locomotive is
  point-symmetric. Each livery is one photographed locomotive: `jnr` DD51 842 as in 2019 (meshed cabinets, a shuttered cab
  window, bright columns and rails), `hokutosei` DD51 1093 (clear-view discs, roof covers, headboard). Own bogies: two DT113
  at +-6.1 m with their sand boxes, the idle TR106 at its true 1.6 m. About 15,600 and 15,800 triangles. Not modelled: the
  JR Freight renewal livery, the piping under the running board, the cab interior.

## Checking

`test/face-jnr-d51.test.ts`, `test/face-jnr-c57.test.ts`, `test/face-jnr-dd51.test.ts`, `test/face-tra-dt650.test.ts` and `test/face-tra-ct270.test.ts` hold the D51's, the C57's, the DD51's, the DT650's and the CT270's features to their photographs. `pnpm exec vitest run test/jpLocos.test.ts` (ids and tractions; every combination inside the
UIC gauge, in budget, without coplanar faces; the steam engines' drivers, the D51's driver pitch, 19.73 m length and its casing per type; the C62's Boxpok drivers, six-axle tender and 21.475 m;
the EF66 and DD51 on three bogies, the EF66's raised pantograph, bogie centres and body length; the Blue Train's cars).
