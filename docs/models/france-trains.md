# France's trains

**Covers** - the twenty French designs of the eight-country plan: the TGV M, the Z 20500, the RER MI 09, the Regio 2N and the Regiolis, the X 3800 "Picasso" and X 73500 railcars; Paul Arzens's "nez casse" CC 6500, CC 40100, BB 22200 and CC 72000, the CC 7100 and BB 9200, the BB 27000 Prima and the BB 67400; the 241 P and 141 R steam engines; the Corail, Grand Confort and Wagons-Lits coaches. Their modules, figures, the detail pass that matched each to its photographs, deviations and tests.
**Code** - `generator/frUnits.ts` (`FR_UNITS`, the units' registry), `generator/frLocos.ts` (`FR_LOCOS`, the locomotives' registry, `locoGame`), one module per vehicle: `generator/frTgvM.ts` (with `frTgvMNose.ts`, `frTgvMCar.ts`), `frZ20500.ts` (with `frZ20500Nose.ts`, `frZ20500Car.ts`), `frMi09.ts` (with `frMi09Nose.ts`, `frMi09Car.ts`), `frRegio2n.ts`, `frRegio2nNose.ts`, `frRegio2nCar.ts`, `frRegiolis.ts` (with `frRegiolisNose.ts`, `frRegiolisCar.ts`), `frX3800.ts`, `frX73500.ts` (with `frX73500Nose.ts`, `frX73500Car.ts`), `frCc6500.ts`, `frCc6500Nose.ts`, `frCc6500Car.ts`, `frCc40100.ts` (with `frCc40100Front.ts`, `frCc40100Body.ts`, `frCc40100Gear.ts`), `frBb22200.ts`, `frCc7100.ts` (with `frCc7100Body.ts`, `frCc7100Gear.ts`), `frBb9200.ts`, `frBb9200Body.ts`, `frBb9200Under.ts`, `frBb27000.ts` (with `frBb27000Nose.ts`, `frBb27000Car.ts`), `frBb67400.ts` (with `frBb67400Body.ts`, `frBb67400Gear.ts`), `frCc72000.ts` (with `frCc72000Nose.ts`, `frCc72000Car.ts`), `fr241p.ts` (with `fr241pParts.ts`, `fr241pTender.ts`), `fr141r.ts` (with `fr141rBody.ts`, `fr141rGear.ts`, `fr141rTender.ts`), `frCorail.ts`, `frGrandConfort.ts`, `frCiwl.ts` (with `frCiwlParts.ts`); `generator/worldSteamLocos.ts`, `generator/worldCoaches.ts`, `test/worldTrains.test.ts`, `test/seriesCabFace.test.ts`, `test/shinkansen.test.ts`, `test/face-sncf-cc6500.test.ts`, `test/face-sncf-cc72000.test.ts`, `test/face-sncf-bb67400.test.ts`, `test/face-sncf-241p.test.ts`, `test/face-sncf-141r.test.ts`, `test/face-sncf-tgv-m.test.ts`, `test/face-sncf-regiolis.test.ts`, `test/face-sncf-z20500.test.ts`, `test/face-sncf-bb9200.test.ts`, `test/face-sncf-cc7100.test.ts`, `test/face-sncf-regio2n.test.ts`, `test/face-sncf-bb22200.test.ts`, `test/face-sncf-cc40100.test.ts`, `test/face-ciwl-car.test.ts`, `assets/sncf-*/`, `assets/ratp-mi09/`, `assets/ciwl-car/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [spain-trains.md](spain-trains.md) (the same pass for Spain), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [world-coaches.md](world-coaches.md), [netherlands-trains.md](netherlands-trains.md), [tgv-duplex.md](tgv-duplex.md)

The catalog already had the TGV (PSE, Atlantique) and the TGV Duplex; neither is
repeated. Every design is filed under France (`generator/factTable.ts`).

## The designs

| id | title | built on | parameters (default first) | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-sncf-tgv-m` | TGV M | series, double-deck, own nose, power cars and Jacobs trailers (`frTgvM.ts`) | `unit`, `cars` 3 - 8, `livery` (`inoui`, `ouigo`) | power cars 18.25 m, trailers 17.7 m; 62 / 32 t, 7,760 kW, 320 km/h |
| `proc-vehicle-sncf-z20500` | SNCF Z 20500 | series, double-deck, cab face (`frZ20500.ts`) | `unit`, `cars` 2 - 5, `livery` (`transilien`, `ileDeFrance`) | 25.10 / 26.40 m (103.0 m for four); 70 / 44.5 t, 140 km/h |
| `proc-vehicle-ratp-mi09` | RER MI 09 | series, double-deck, own nose (`frMi09.ts`) | `unit`, `cars` 2 - 5 | 24.5 / 21.0 m (112.0 m for five); 288 t, 3,900 kW, 120 km/h |
| `proc-vehicle-sncf-regio2n` | Regio 2N | four kinds of series car on Jacobs bogies (`frRegio2n.ts`) | `unit` (`endCar`, `middleCar`, `singleDeckCar`, `singleDeckEnd`, `train`), `cars` 2 - 8, `livery` (`ter`, `transilien`) | 19.215 / 15.445 / 10.02 / 14.3 m (109.9 m for eight); 160 km/h |
| `proc-vehicle-sncf-regiolis` | Regiolis | series, cab face, Jacobs (`frRegiolis.ts`) | `unit`, `cars` 2 - 6, `livery` (`ter`, `grandEst`) | 20.1 / 15.8 m (71.8 m for four); 160 km/h |
| `proc-vehicle-sncf-x3800` | SNCF X 3800 Picasso | series, diesel, single: two different ends (`frX3800Ends.ts`), the driver's turret right of the roof's middle (`frX3800Turret.ts`), sides, roof and inside-framed bogies (`frX3800Car.ts`) | - | 21.85 m over buffers; 31.5 t, 120 km/h |
| `proc-vehicle-sncf-x73500` | SNCF X 73500 | series, diesel, single, own cab at both ends (`frX73500.ts`) | `livery` (`ter`, `alsace`) | 28.9 m; 50 t, 140 km/h |
| `proc-vehicle-sncf-cc6500` | SNCF CC 6500 | own faceted body, nez casse (`frCc6500.ts`) | `livery` (`capitole`, `maurienne`, `beton`) | C-C, 20.19 m, 5,900 kW, 200 km/h |
| `proc-vehicle-sncf-cc40100` | SNCF CC 40100 | box locomotive, nez casse (`frCc40100.ts`) | - | C-C, 22.03 m, 4,480 kW, 160 km/h |
| `proc-vehicle-sncf-bb22200` | SNCF BB 22200 | own skin, nez casse (`frBb22200.ts`) | `livery` (`beton`, `enVoyage`, `fret`) | B-B, 17.48 m, 90 t, 4,360 kW, 160 km/h |
| `proc-vehicle-sncf-cc7100` | SNCF CC 7100 | own body and gear (`frCc7100.ts`) | `livery` (`blue`, `green`) | Co-Co, 18.92 m, 3,490 kW, 150 km/h |
| `proc-vehicle-sncf-bb9200` | SNCF BB 9200 | box locomotive, own profile (`frBb9200.ts`) | `livery` (`blue`, `capitole`) | B-B, 16.2 m, 83 t, 3,850 kW, 160 km/h (`capitole` 4,240 kW, 200 km/h) |
| `proc-vehicle-sncf-bb27000` | SNCF BB 27000 Prima | own shell (`frBb27000.ts`) | - | Bo-Bo, 19.52 m, 90 t, 4,200 kW, 140 km/h |
| `proc-vehicle-sncf-bb67400` | SNCF BB 67400 | own body, diesel (`frBb67400.ts`) | `livery` (`blueWhite`, `fret`) | B-B, 17.09 m, 1,765 kW, 140 km/h |
| `proc-vehicle-sncf-cc72000` | SNCF CC 72000 | own faceted body, nez casse, diesel (`frCc72000.ts`) | `livery` (`blueWhite`, `multiservice`) | C-C, 20.19 m, 2,650 kW, 160 km/h |
| `proc-vehicle-sncf-241p` | SNCF 241 P | steam, own spec (`fr241p.ts`) | `unit` | 2'D1', 2.02 m drivers; 131.4 + 84.8 t, 2,940 kW, 120 km/h |
| `proc-vehicle-sncf-141r` | SNCF 141 R | steam, own spec (`fr141r.ts`) | `unit` | 1'D1', 1.651 m drivers, 24.13 m with tender; 116 + 75 t, 2,150 kW, 100 km/h |
| `proc-vehicle-sncf-corail-coach` | SNCF Corail coach | coach, own layout (`frCorail.ts`, `frCorailParts.ts`) | `unit` (`a10tu`, `b11tu`), `livery` (`corail`, `teoz`) | 26.4 m, bogie centres 18.306 m; 200 km/h |
| `proc-vehicle-sncf-grand-confort` | SNCF Grand Confort | coach, own layout (`frGrandConfort.ts`) | `unit` (`a8u`, `a7d`), `livery` (`capitole`, `tee`) | 25.5 m, bogie centres 18.2 m; 200 km/h |
| `proc-vehicle-ciwl-car` | Wagons-Lits car | coach, own layout (`frCiwl.ts`) | `unit` (`pullman`, `sleeping`), `livery` (`pullman`, `ciwlBlue`) | 23.45 m, bogie centres 15.7 m; 140 km/h |

The figures are the published ones (each `assets/<name>/SOURCES.md`). The locomotives' bodies
are no longer exported or shared: each module draws its own, and the Dutch 1600 / 1700, 1100
and 1300 have their own profiles ([netherlands-trains.md](netherlands-trains.md)).

## The detail pass (2026-11)

Every design was reshaped from photographs with the detailed-vehicle skill, as the Spanish
ones were ([spain-trains.md](spain-trains.md)): one agent per vehicle, at least three
photographs in `assets/<name>/`, measured in px/m with projective fits, published figures over
photo estimates, a render-and-compare loop, a review against the photographs before the merge.
Each vehicle moved to its own module. Published figures that contradicted the draft were
corrected in `game` and the OpenTTD capacities (the TGV M's power cars carry no seats, the
MI 09's, Regio 2N's and X 73500's seats; [openttd-figures.md](openttd-figures.md)); several
liveries' running numbers and colours changed to the photographed engines. The kits were only
extended with optional fields whose defaults keep every other design byte-identical
(hash-checked): the series kit's `endCarDoors`, `endSection` with the exported
`drawSeriesCar`, `drawSeriesJointBogie`, `seriesCarLod` and `seriesCarPalette`,
`roofWells.endCarOnly`, `leafEdgeStripe`, `lodRoof.centreZ` and `railcarUnderside`
([shinkansen.md](shinkansen.md)); the car builder's `leafEdgeStripe` ([us-transit.md](us-transit.md)).
The Regio 2N adds two `unit` values, `singleDeckCar` and `singleDeckEnd`, with their OpenTTD ids.

### Units

- **TGV M** (`frTgvM.ts`, `frTgvMNose.ts`, `frTgvMCar.ts`; `test/face-sncf-tgv-m.test.ts`). The
  Avelia Horizon's nose is one skin measured with cameras fitted to six photographs: a deep blunt
  tip, one line rising into the crown, the headlamps inside the black mask, the grey skirt arched
  over the leading bogie. The power car has a windowless crew door, louvred roof shoulders and a
  pantograph well near its rear. Trailers 17.7 m on Jacobs bogies (`drawJacobsBogie`): five windows
  over four, one carmine door; the real 20.8 m trailer beside a power car is drawn at 17.7 m, its
  windowless equipment section in place of the first windows. `ouigo` follows the Ouigo Duplex sets
  (no TGV M in Ouigo colours is photographed).
- **Z 20500** (`frZ20500.ts`; the face `frZ20500Nose.ts`, the cars `frZ20500Car.ts`). Two 25.10 m
  Bo'Bo' motor cars with two or three 26.40 m trailers, measured through cameras fitted to eight
  photographs. The flat face leans in one plane between bevelled corners with upright rails; two
  panes under the destination box, round lamps in housings, plate and numbers, buffers on steps. The
  side is upright to 3.54 m, over the double deck only to 2.94 m; the cab's sunken roof deck, the
  pantograph's well at the inner end. `transilien` (20834 / 167A): slanted leaf, each door's fruit on
  a white pear (raspberry, green; trailers orange, light blue); `ileDeFrance` (20580 / 40A): red
  face, navy panel and band, red doors. The short trailers are not drawn.
- **MI 09** (`frMi09.ts`, the cab `frMi09Nose.ts`, sides, roof and underfloor `frMi09Car.ts`;
  `test/face-ratp-mi09.test.ts`). R+M+M+M+R, 112.0 m, measured with cameras fitted jointly to four
  photographs. The face is an own mesh: the leaning windscreen in its mask, the crease at 2.36 m, the
  bonnet bulging under it, the white cheeks drawn to a point at the headlight and cut away diagonally
  above the open coupler and ribbed buffer blocks. The grey band runs from 1.79 to 3.03 m behind the
  leaves, their glass (0.88 x 1.15 m) partly over the jade. Lowered roofs at the inner ends hold the louvred
  cases and the end cars' pantograph. Guessed: the cases under the floor, the end walls. 474 seats.
- **Regio 2N** (`frRegio2n.ts`, the cab `frRegio2nNose.ts`, sides, roof and underfloor `frRegio2nCar.ts`;
  `test/face-sncf-regio2n.test.ts`). Bombardier's Omneo from four kinds of car (the maker's data sheet),
  alternated by `regio2nTrain` on the Regiolis's Jacobs bogies: even trains led by the double-deck end car
  and closed by the single-deck one, odd trains with single-deck end cars at both ends. Measured by cameras
  fitted to six photographs: the sunken windscreen between coloured fins under a dark dome with three lamps,
  the smile under the dark bonnet, almond lamps, the open recess round the coupler. `ter` (003XL) and
  `transilien` (050R, 008R) differ in window layout too. The single-deck end car in either scheme is
  photographed only as the pre-series Z 55503; its paint is inferred from the access cars.
- **Regiolis** (`frRegiolis.ts`, the cab `frRegiolisNose.ts`, sides, roof and bogies
  `frRegiolisCar.ts`; `test/face-sncf-regiolis.test.ts`). The Coradia Polyvalent, measured on five
  photographs by fitted cameras: a rounded dome over the raked windscreen, the dark maker's panel, lamp
  clusters low at the corners, a tapering coupler opening. `ter` is B 84549 (cyan flank, sloped
  glazed bands, one door a side), `grandEst` the suburban B 83559 (blue narrowing to the lamps, two
  doors a side in the end cars). The pantograph is on car 2, whose roof differs from the other
  intermediates'. The six-car splitting cars are ordinary intermediates (103.5 vs 109.98 m).
- **X 3800 Picasso** (`frX3800.ts`). Matched to X 3817 and X 3853 (both sides), X 3998, X 4039, X 4042
  and a drawing of X 3896. The low wide body: crown 3.05 m, 3.04 m wide, the red sides down to
  0.5 m over the wheels' upper halves, bogies 14.2 m apart. The early cars' side: cab window,
  luggage door, louvred engine-room window, four windows, the central double door, the rear saloon.
  Cab faces at both ends: the flat centre panel with two big windows, the outer panels set back
  with the narrow ones, lamps in housings at the corners, the cream V 1.62 m down to 1.2 m,
  rectangular buffer heads without a beam. The turret 1.6 - 4.1 m from the engine end, right of
  the crown, with arched windscreens both ways; the distant model's turret off-centre
  (`lodRoof.centreZ`). The late cars' cab door and grilles are not drawn.
- **X 73500** (`frX73500.ts`; the cab `frX73500Nose.ts`, the body `frX73500Car.ts`). A diesel railcar with a cab at
  both ends, measured with cameras fitted jointly to six photographs: the lamp panel, grey strip and windscreen as one
  front, the blue band curving back over the cab to a joint 3.5 m behind the tip, dark glazing from that band through the
  cab's side to the second window and again from door to door, the engine housing with its swept top line, rounded
  fairings over the bogies, louvres under the blue roof edge. `ter` is X 73529 (Chartres, its number on the lip);
  `alsace` is X 73908 of the X 73900 sisters fitted out for Germany (stripes, blue doors, number on the corners). The
  X 73547's exposed bogies and the units' regional stickers are not drawn. Tests: `test/face-sncf-x73500.test.ts`.

### Locomotives

- **CC 6500** (`frCc6500.ts`; the skin and ends `frCc6500Nose.ts`, the rest `frCc6500Car.ts`). Measured with
  four cameras fitted together to 6549, 6572, 6530 and 6558: a shallow vee in plan between bevelled corners,
  the face leaning out 0.18 m to its brow at 2.27 m, a flat bonnet climbing to the panes 0.72 m back, the cab
  front leaning out over it, close lamp pairs in one housing, the rail under the panes; the sill deepening
  under each cab, a tall and a small coil at every axle box. Grilles by livery: `capitole` (6530, louvres),
  `maurienne` (6558, plastic panels, third-rail shoes, plough), `beton` (6568, stainless panels; the paint
  after the BB 22200: no CC photograph).
- **CC 40100** (`frCc40100.ts`). Redrawn as 40110 through six fitted cameras. The first nez casse: the face
  leans out to a crease at 2.4 m, the bonnet falls back to the belt, big panes lean out under a deep visor
  (`frCc40100Front.ts`, skin by `frNezCasse.ts`). The red field is a rectangle on the leaning face; both ends
  are alike, the band sweeping round the fluted panel in a red "D" by each door. Four single arms back to back
  in two pairs, the rear outer one raised (`frCc40100Body.ts`); every axle box of the C bogies between a tall
  and a small coil, and a trapezoid equipment box between them (`frCc40100Gear.ts`).
- **BB 22200** (`frBb22200.ts`). Redrawn from seven photographs through one set of fitted cameras. The
  broken nose is one skin of stacked outlines whose technique the other nez casse engines can take over
  with their own numbers (`frNezCasse.ts`); its foot, crease and shelf, the panes, paired lamps and plates
  are in `frBb22200Front.ts`, the walls and paint in `frBb22200Body.ts`, the running gear and roof (hood
  4.31 m, both breakers, the line on its posts) in `frBb22200Under.ts`. `beton` is 122342, `enVoyage`
  522266 (its printed side simplified to sky and clouds), `fret` 422369; the Fret field turns with the side.
- **CC 7100** (`frCc7100.ts`, `frCc7100Body.ts`, `frCc7100Gear.ts`; `test/face-sncf-cc7100.test.ts`). Alsthom's Co'Co' of
  1952 - 55, the NS 1300's sister, 18.92 m over buffers, one camera solution over six photographs: a bowed face with
  0.48 m corners under a brow that runs round the cab and turns down behind the door; the lid over the machine room with a
  dark slot under its edges; the aluminium band swelling into bell-shaped lamps and the SNCF disc; cheeks that end at the
  beam, no apron; twin horns; the number behind cab 1's door and S N C F ahead of cab 2's on both sides. Bogies with
  uneven axles (7.06, 4.81, 2.25 m), leaf and coil springs, brake cylinder, step box. `blue` is CC 7107 (Mulhouse, grey
  running gear), `green` CC 7102 (Chambery, brown, red markers); the late two-tone is not drawn.
- **BB 9200** (`frBb9200.ts`, `frBb9200Body.ts`, `frBb9200Under.ts`; `test/face-sncf-bb9200.test.ts`). The B-B of
  1957 - 64, one camera fit over five photographs: a face curved in plan, the window band set back under the roof's
  rim, the aluminium ribbon and the wings curving down to the SNCF disc, headlight fairings swept back to the side.
  `blue` (titled "SNCF green") is the 1957 blue-green "vert" as BB 9218: sheet metal in the band's corners, a flat
  green beam, diamonds; `capitole` BB 9291: the gris dauphin band, curved corner glass, the CAPITOLE shield, a grey
  beam over the red skirt, single arms, 4,240 kW, 200 km/h. The red lamps on the Capitole's beam are added (the real
  one hangs them on); the roof between the pantographs is simplified.
- **BB 27000 Prima** (`frBb27000.ts`, `frBb27000Nose.ts`, `frBb27000Car.ts`; `test/face-sncf-bb27000.test.ts`). Five
  cameras fitted together over the photographs: a green nose whose shelf runs 0.28 m out from the seam under the raked
  cab front, turns down in a tight round and is full round in plan; mesh grilles; the open buffer beam with corner
  boxes, steps, hoses and a low rail guard. The roof's edge is at 3.74 m (the published 4.31 m is over the folded
  pantographs), the deck sunk behind it, two staggered louvred housings. Corrugated sides, unlike each other; `fret`
  (427020) turns about the vertical axis. Guessed: the deck's equipment behind the roof's rim.
- **BB 67400** (`frBb67400.ts`, `frBb67400Body.ts`, `frBb67400Gear.ts`). Five cameras fitted together over 67587, 67579,
  67611, 67628 and 67517: the rounded upright face under a ledge, big panes leaning back beneath the domed cab roof's
  deep rim, which stands out 0.19 m at the front, 0.1 m round the corners and 0.05 m over the cab side windows (a dark
  underside, its shadow on the frame; the distant model keeps it); the lamp box let into the dome; the skirt cut up over the Y 217 bogies (round axle boxes,
  coils, laminated rubber blocks) and deep between them; the radiator grille with its front upper corner cut off, at
  cab 2 (+x) on both sides. `blueWhite` is 67587 (two bands at cab 1, one with a pointed end at cab 2, the white-edged
  navy arrow), `fret` 467579 (the leaning white field close behind the grille, a snow plough).
- **CC 72000** (`frCc72000.ts`, `frCc72000Nose.ts`, `frCc72000Car.ts`). Five cameras fitted together over 72084, 72064
  and 72163: the CC 6500's faceted nose (its facets, buffers, hoses and disc are shared from `frCc6500Nose.ts`)
  under a visor and a domed cab roof curving back to the 4.29 m crown; louvred roof slopes, silver cover with the
  exhaust outlets, arched fan hatch; the L-shaped ribbed grille behind cab 2; monomotor bogies with two coils an
  axle, a full-width tank between lockers. `blueWhite` is 72084 as restored (the stripe at cab 1 leans twice as far
  as the one at cab 2); `multiservice` (72068) follows the scheme on BB 22387: no free photograph of a CC 72000 in it was found.

### Steam

- **241 P** (`fr241p.ts`, tender `fr241pTender.ts`). 241 P 17 as preserved at Le Creusot with tender 34 P 325:
  dark green lined in red, black front end. Smoke deflectors stand clear of the smokebox, upright to 3.12 m
  and folded in above; the domed door carries the SNCF roundel at its centre between the two feed water
  drums and the pump. The outside low-pressure cylinder and its chest share a green casing (the high-pressure
  pair is inside); reversing gear, lubricators and pumps stand on the low board, right and left as photographed.
  Tender: raised coal hopper, tank step at 6.9 m, cast bogie frames. Measurements are in the modules.
- **141 R** (`fr141r.ts`). 141 R 1199 as preserved (Baldwin 1947, oil-fired), green with red lining,
  on nine cameras fitted together over the photographs: coupled axles 1.78 m apart, 24.13 m over all.
  Domed smokebox door in a bolted ring; short deflectors at 1.47 m, on a leg narrowing to the deck with a
  ladder behind it, folding in over the smokebox from 3.33 m; green cylinder casings; pierced Boxpok
  drivers (the gear's `ovals`); cast trailing truck; right side with the long reservoir and injector, left
  with the feed pump and four pipes under the board. The oil bunker drops in a round shoulder; no
  photograph shows the tender's rear, which is drawn after the class. Body `fr141rBody.ts`, gear `fr141rGear.ts`.

### Coaches

- **Corail** (`frCorail.ts`, parts `frCorailParts.ts`). The VTU 75 A10tu and B11tu share one 26.1 m body: from
  each end a 1.62 m bay, the recessed door over its step well, ten 1.48 m windows on a 1.96 m pitch. The ends
  differ: toilet windows at end 1 only, the roof intake and the grille on one side only. Each `unit` and `livery` is
  one photographed coach: `corail` `b11tu` the 1975 scheme (orange doors, green line), `a10tu` the later one
  (silver grey, red doors, no line: no photograph of a first-class VTU with the yellow line was found); `teoz` the
  film of 2003, whose colours change along the car (`SIDES`, `strips` by distance), with the large numerals.
- **Grand Confort** (`frGrandConfort.ts`, its parts `frGrandConfortParts.ts`). De Dietrich's 200 km/h coaches
  of 1969 - 74, 25.5 m over buffers, the upper body leaning in 7 %. Eight 1.53 m windows filling the red band, a
  plug door and a stack of two small windows at each end. `a8u`: 2.19 m pitch; `a7d` is the A3rtu bar car: 2.055 m,
  one tall window at its far end, a roof ventilator, BAR plates. The roof runs in full section to a flat red end wall: round
  tail lamps, separate gangway rolls, corners cut away for the buffers. `capitole` (inox grey) and `tee` (gris beton,
  the yellow line and the raised TRANS EUROP EXPRESS board, both on the `a8u` only). Guessed: the corridor side, the far side of the
  bar car, the bogie centres. Test: `test/face-sncf-grand-confort.test.ts`.
- **Wagons-Lits car** (`frCiwl.ts`, parts in `frCiwlParts.ts`). The 1920s steel body, measured with cameras fitted to Pullman 4141 and
  sleeping car 3552 (bogie centres 15.7 m, wheelbase 2.5 m): vestibules 1.4 m deep, set back 0.12 m under the roof, which runs out over the
  end wall; oval-windowed doors opening inward, brass rails and kick plates; lockers beside the bellows; swan-neck bogies in white. Serif
  lettering word by word, crest, route boards. `pullman`: seven windows 1.24 m wide, unevenly spaced, leaded ovals (4141; in blue 4164 with
  its grey ribbed roof); `sleeping`: 3552's corridor side, its sister 3555's compartment side. Guessed: the corridor side beyond the fifth
  window, the far end's names, the cases on the far side. Test: `test/face-ciwl-car.test.ts`.

## Deviations

- **Nez casse.** Each nez casse locomotive has its own measured end profile; but for the CC 6500 the
  plan curves of the real ends are still simplified to the box kit's end plan.
- **Ends and lengths.** The TGV M's 20.8 m end trailers, the Z 20500's short trailers and the
  Regiolis's splitting cars are drawn as their ordinary trailers; the Regio 2N's sides are
  mirror-symmetric.
- **Liveries.** The CC 6500's `beton` and the CC 72000's `multiservice` follow the BB 22200's scheme
  (no photograph of a CC in it); the TGV M's `ouigo` was never run.
- **CIWL.** One body for the Pullman and the sleeping car; the liveries are separate from the
  type of car, so a sleeping car can wear the Pullman's cream (no photograph of one).

## Tests

`test/worldTrains.test.ts` (gauge, budget, published length, country, button titles),
`test/seriesCabFace.test.ts` (the MI 09's and X 3800's cab faces and the X 3800's turret),
`test/shinkansen.test.ts` (the TGV M's series) and the catalog sweep.
