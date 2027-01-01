# Spain's trains

**Covers** - the twenty Spanish designs of the eight-country plan: the AVE S-100 and S-103, the Talgo S-102 "Pato", S-106 Avril and S-130 Alvia and the Talgo III coaches, the S-120, the Civia, the 446, 440 and 592, Iryo's Frecciarossa 1000; the 354 "Virgen", 252, 269, 277, 319 and 333 locomotives; the 141F and 242F steam engines. Their modules, figures, the detail pass that matched each to its photographs, deviations and tests.
**Code** - `generator/esUnits.ts` (`ES_UNITS`, the units' registry), `generator/esLocos.ts` (`ES_LOCOS`, the locomotives' registry), one module per vehicle: `generator/esS100.ts` (with `esS100Shape.ts`, `esS100Nose.ts`, `esS100Car.ts`), `esS103.ts` (with `esS103Nose.ts`, `esS103Car.ts`, `esS103Marks.ts`), `esS102.ts` (with `esS102Nose.ts`, `esS102Car.ts`), `esS106.ts` (with `esS106Nose.ts`, `esS106Car.ts`), `esS130.ts` (with `esS130Nose.ts`, `esS130Car.ts`, `esRenfeMark.ts`), `esTalgoIii.ts` (with `esTalgoIiiShape.ts`, `esTalgoIiiTail.ts`, `esTalgoIiiCar.ts`), `esS120.ts` (with `esS120Nose.ts`, `esS120Car.ts`), `esCivia.ts`, `esCiviaNose.ts`, `esCiviaCar.ts`, `es446.ts` (with `es446Nose.ts`, `es446Car.ts`), `es440.ts` (with `es440Shape.ts`, `es440Nose.ts`, `es440Car.ts`), `es592.ts`, `es592Nose.ts`, `es592Car.ts`, `esIryoS109.ts` (its nose `iryoNose.ts`), `es354.ts` (with `es354Body.ts`, `es354Gear.ts`), `es252.ts`, `es252Nose.ts`, `es252Body.ts`, `es252Under.ts`, `es269.ts` (with `es269Body.ts`, `es269Gear.ts`), `es277.ts` (with `es277Body.ts`, `es277Under.ts`), `es319.ts`, `es333.ts` (with `es333Body.ts`, `es333Gear.ts`), `es141f.ts`, `es242f.ts`; `generator/worldSteamLocos.ts`, `generator/strokeFont.ts` (the f, l and v of "renfe" and "avlo"), `test/worldTrains.test.ts`, `test/face-renfe-354.test.ts`, `test/loneJacobsCars.test.ts`, `test/seriesCabFace.test.ts`, `test/face-iryo-s109.test.ts`, `test/face-renfe-s106.test.ts`, `test/face-renfe-s130.test.ts`, `test/face-talgo-iii.test.ts`, `test/face-renfe-s120.test.ts`, `test/face-renfe-civia.test.ts`, `test/face-renfe-446.test.ts`, `test/face-renfe-440.test.ts`, `test/face-renfe-592.test.ts`, `test/face-renfe-277.test.ts`, `test/face-renfe-252.test.ts`, `test/face-renfe-269.test.ts`, `test/face-renfe-333.test.ts`, `assets/renfe-*/`, `assets/talgo-iii/`, `assets/iryo-s109/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [france-trains.md](france-trains.md) (the same pass for France), [netherlands-trains.md](netherlands-trains.md), [world-locos.md](world-locos.md), [world-steam.md](world-steam.md), [germany-trains.md](germany-trains.md) (the ICE 3, whose shell the S-103 shares)

The catalog had no Spanish train before. Every design is filed under Spain.

## The designs

| id | title | built on | parameters (default first) | figures (game) |
|---|---|---|---|---|
| `proc-vehicle-renfe-s100` | AVE S-100 | series, own nose, power cars and Jacobs trailers (`esS100.ts`) | `unit`, `cars` 3 - 8, `livery` (`ave`, `avlo`) | power cars 22.15 m, trailers 18.7 m; 68 / 32 t, 300 km/h |
| `proc-vehicle-renfe-s103` | AVE S-103 | series, the ICE 3's shell, own nose paint and cars (`esS103.ts`) | `unit`, `cars` 2 - 8 | 200.32 m for eight; 425 t, 8,800 kW, 350 km/h |
| `proc-vehicle-renfe-s102` | AVE S-102 Pato | series, own nose, Talgo coaches (`esS102.ts`) | `unit`, `cars` 3 - 8, `livery` (`ave`, `avlo`) | power cars 20.0 m, coaches 13.14 m; 72 / 15 t, 330 km/h |
| `proc-vehicle-renfe-s106` | Talgo Avril S-106 | series, own cab face, Talgo cars (`esS106.ts`) | `unit`, `cars` 3 - 8, `livery` (`avlo`, `ave`) | power cars 19.37 m, cars 13.21 m; 68 / 16 t, 330 km/h |
| `proc-vehicle-renfe-s130` | Alvia S-130 | series, own nose, Talgo coaches (`esS130.ts`) | `unit`, `cars` 3 - 8 | power cars 20.0 m; 72 / 18 t, 250 km/h |
| `proc-vehicle-talgo-iii` | Talgo III | series, unpowered, tail face, single axles at the joints (`esTalgoIii.ts`) | `unit`, `cars` 3 - 8 | 11.1 m boxes on an 11.6 m pitch; 160 km/h |
| `proc-vehicle-renfe-s120` | Renfe S-120 | series, own cab face (`esS120.ts`) | `unit`, `cars` 2 - 4, `livery` (`alvia`, `mediaDistancia`) | 27.35 / 26.13 m (106.96 m for four); 1,000 kW a car, 250 km/h |
| `proc-vehicle-renfe-civia` | Renfe Civia | series, own nose, Jacobs (`esCivia.ts`) | `unit`, `cars` 3 - 5 | end 22.4 m, middle 17.75 m (98.05 m for five); 440 kW a car, 120 km/h |
| `proc-vehicle-renfe-446` | Renfe 446 | series, cab face (`es446.ts`) | `unit`, `cars` 2 - 3 | M-R-M 75.99 m; 59 / 48.6 t, 2,400 kW, 100 km/h |
| `proc-vehicle-renfe-440` | Renfe 440 | series, cab face (`es440.ts`) | `unit`, `cars` 2 - 3, `livery` (`regional`, `cercanias`) | 80.16 m; 150.4 t, 1,160 kW, 140 km/h |
| `proc-vehicle-renfe-592` | Renfe 592 | series, cab face, diesel (`es592.ts`) | `unit`, `cars` 2 - 3, `livery` (`regional`, `mediaDistancia`) | 23.66 / 22.9 m (70.22 m); 47 / 36 t, 120 km/h |
| `proc-vehicle-iryo-s109` | Iryo Frecciarossa 1000 | series, own nose (`esIryoS109.ts`, `iryoNose.ts`) | `unit`, `cars` 2 - 8 | 27.6 / 24.47 m (202 m for eight); 9,800 kW, 360 km/h |
| `proc-vehicle-renfe-354` | Renfe 354 Virgen | own lofted body, diesel (`es354.ts`) | - | B'B', 19.92 m, 80 t, 3,070 kW, 200 km/h |
| `proc-vehicle-renfe-252` | Renfe 252 | measured from photographs (`es252.ts`) | `livery` (`ave`, `mercancias`) | Bo'Bo', 20.38 m, 5,600 kW, 220 km/h |
| `proc-vehicle-renfe-269` | Renfe 269 | box locomotive, own profile (`es269.ts`) | `livery` (`taxi`, `estrella`) | B'B', 17.27 m, 3,100 kW, 140 km/h |
| `proc-vehicle-renfe-277` | Renfe 277 | own shell, double-ended (`es277.ts`) | `livery` (`green`, `blue`) | Co'Co', 20.567 m, 120 t, 2,208 kW, 110 km/h |
| `proc-vehicle-renfe-319` | Renfe 319 | measured from photographs, diesel (`es319.ts`) | `livery` (`estrella`, `mercancias`) | Co'Co', 19.50 m, 116 t, 1,500 kW, 120 km/h |
| `proc-vehicle-renfe-333` | Renfe 333 | own shell, double-ended, diesel (`es333.ts`) | `livery` (`mercancias`, `talgo`, `operadora`) | Co'Co', 22.33 m, 120 t, 2,460 kW, 120 km/h (160 in `talgo`) |
| `proc-vehicle-renfe-141f` | Renfe 141F Mikado | steam, own spec (`es141f.ts`) | `unit` | 1'D1', 1.56 m drivers, 19.57 m with tender; 103 + 63.5 t, 1,460 kW, 90 km/h |
| `proc-vehicle-renfe-242f` | Renfe 242F | steam, own spec (`es242f.ts`) | `unit` | 2'D1', 1.9 m drivers; 142.5 + 70.2 t, 1,990 kW, 135 km/h |

The figures are the published ones (each `assets/<name>/SOURCES.md`). A power-car train's
game power is the kit's power a vehicle times its vehicles, unpowered coaches included (the
S-102's, S-106's and S-130's trains state more than the real ones).

## The detail pass (2026-11)

Every design was reshaped from photographs with the detailed-vehicle skill
(`.agents/skills/detailed-vehicle/`), one agent per vehicle, each reviewed against the
photographs before it was merged: at least three photographs of the class and livery (stored
in `assets/<name>/` with their `SOURCES.md`), measured in px/m with projective fits along the
side, published figures overriding photo estimates, and a render-and-compare loop. Each
vehicle moved to its own module; the registries only list them, and the shared `velaro()` and
`talgo()` bodies are gone. Published figures that contradicted the draft were corrected in
`game`, `factTable.ts` (the 354's year, 1983) and the OpenTTD capacities (seats of the S-100,
S-102, S-106, S-120, Civia, 446, 440, 592 and S-109; [openttd-figures.md](openttd-figures.md)).
The kits were only extended with optional fields whose defaults keep every other design
byte-identical (hash-checked, `.agents/skills/detailed-vehicle/scripts/hash.mts`): the series
kit's `endCarBogie`, `endCarRunningGear`, `jacobsEndTrailerLayout`, `loneJointAxleInset`,
`jointShroudProfile`, `bufferHeadShape`, `windowFrameMat`, `bufferGap`, `pantographKneeForward`,
the fittings' `rearEndCar`, `lodMiddleRoofBlocks` and `endLettering`'s `letterStroke`
([shinkansen.md](shinkansen.md)); the car builder's `bufferHeadShape` and `letterStroke`
([us-transit.md](us-transit.md)); `sideLettering`'s stroke width (`sliceBody.ts`); the stroke
font's f, l and v. The French designs added more ([france-trains.md](france-trains.md)).

### Units

- **S-100** (`esS100.ts`, `esS100Shape.ts`, `esS100Nose.ts`, `esS100Car.ts`). The nose is one painted
  surface measured with cameras fitted to five photographs: the full upright coupler cover, two deep lamp
  glasses in wells beside the punched panel, the finned visor, the small quarter pane. The power car has a
  plain crew door, the hood with louvres and the pantographs' sunk well; the end trailers carry the hood on
  over their first metres, two doors and five windows, the others one door and six. Bogies from the
  Eurostar e300. `ave` is the refurbished sets' paint, `avlo` the S-112's (never run on an S-100). All
  trailers are 18.7 m (the real end trailers 21.845 m). Tests: `test/face-renfe-s100.test.ts`.
- **S-103** (`esS103Nose.ts`, `esS103Car.ts`, `esS103Marks.ts`; paint and formation `esS103.ts`). Cameras fitted to six
  photographs lay the ICE 3's shell, glass, lounge window and lamp unit on it within 2 - 3 cm, so it is drawn on
  `deIce3Nose.ts`, 2.95 m wide. Its own: two round lamps in the long clear lens, the steel-grey collar and roof, the
  purple band (1.215 - 1.455 m) under the grey line, both down the nose across the coupler cover, the marks; the end
  car's window field 1.4 m shorter on the right; low air conditioning with a long ramp, the short steep dome.
  Pantographs on the second and next-to-last cars. 103 019. Deviations: no cafeteria layout; the pane rhythm of the
  intermediate cars and their right side's louvres are the ICE 3's. Tests: `test/face-renfe-s103.test.ts`.
- **S-102 Pato** (`esS102Nose.ts`, `esS102Car.ts`; paint and formation `esS102.ts`). The nose is one surface over a chart
  (`noseChart.ts`) fitted to four photographs and a line scan: the broad blunt bill with the deep coupler cover in two halves
  and two corners, lamps in bays at the bonnet's corners with the name once between them, the hood with its two intakes, the
  long triangular side window. Power car: a plain crew door between long handrails, 2.6 m bogies with long yaw dampers.
  Coaches on single axles at the joints, five windows; beside a power car four, an axle of its own under the raised roof end
  carried on 4.4 m. AVE: a grey line over a purple stripe that dip round the lip; Avlo (S-112 sets): purple with a silver hood,
  orange, turquoise and white ribbons, orange coach doors, no window band. Numbers 9671 91-02 002-3 and 9671 9-112 058-3.
- **S-106 Avril** (`esS106Nose.ts`, `esS106Car.ts`; paint and formation `esS106.ts`). Two power cars without passengers (their
  doors do not open) on two-axle bogies, 13.21 m cars with a lower roof on single axles at the joints, five windows. The nose
  is one smooth surface fitted to five photographs: the coupler cover in two halves behind a seam, continuing the slope; a
  large dark hood with a small windscreen high in it, the lamp window and the grille below; lamps in black-edged bays beside
  it; the crew door with its rails. The roof carries a raised and a folded pantograph; the cars beside the power cars have a
  raised roof end and an equipment bay. Avlo's sweeps run over the cab's shoulder up to the hood; AVE has the grey and purple
  sill line and the names. 3.02 m wide for the UIC gauge (3.2 m real); the 14.94 m end trailers are drawn as long as the
  others. Tests: `test/face-renfe-s106.test.ts`.
- **S-130 Alvia** (`esS130Nose.ts`, `esS130Car.ts`, `esRenfeMark.ts`; paint and formation `esS130.ts`). The Talgo 250
  "Patito", measured with cameras fitted to six photographs: one skin with a ridge from the coupler hatch (half round
  below, flush under the lamps) up the dark seam to the roof's edge, the paint cut into its triangles; the solid grey hood
  round windscreen, lamp pane and teardrop side windows. Power cars 4.0 m high, bogies 5.72 and 16.42 m behind the tip,
  a crew door that does not open, the two sides' roof panels different. Coaches 3.36 m high on single axles at the
  joints: a plug door and five windows; the one beside a power car three windows, no door, an axle of its own 3.4 m in
  and a raised roof end (`middleCarAt`); a lone coach stands on two axles (`s130Series`). `test/face-renfe-s130.test.ts`.
- **Talgo III** (`esTalgoIii.ts`). The riveted aluminium set of 1964 - 2010, not the gauge-changing RD:
  11.1 m boxes on an 11.6 m pitch, 3.33 m high, ribbed all round but for the smooth red band; one wheel pair
  per joint, its top hidden by the sides, and the tail car's own; a lone car stands on its own pairs 0.85 m
  inside its ends. The tail (Granada's TG1-26): a drum 1.5 m deep under a full riveted dome, on its centre line
  the red door with the porthole in a flat ring and the "Talgo" script, the pocket and automatic coupler under
  it, two red markers over a white and a red lamp, bent buffer plates 0.1 m ahead of the tip. Doors are red in
  the band with a round-oval window, nearly as wide as high (the photographs foreshorten it). Section, plan and
  distances come from three photographs' cameras solved together (`esTalgoIiiShape.ts`).
- **S-120** (`esS120.ts`, `esS120Nose.ts`, `esS120Car.ts`). CAF and Alstom's dual-gauge 120/121, its nose
  one skin measured with cameras fitted to eight photographs: the bulging coupler cover 2.29 m wide in a
  thin dark outline, its lid with "renfe"; the headlight panel and the raked screen; the grey hood down
  both sides of it; the dark skirt sweeping up behind the cover. White crew door with a small window in
  the band. The grey roof rises over the door and drops into the pantograph's well (its own cover on a low
  kit body); the distant model takes a taller body instead (`FAR`). Alvia (stripes end at the cover, set
  61) and Media Distancia (orange over purple across it, set 20) differ in the nose: one series each.
- **Civia** (`esCivia.ts`, `esCiviaNose.ts`, `esCiviaCar.ts`). CAF's front, set 076, fitted on cameras
  recovered from four photographs. Two to five cars (A1, A5, A3, A4, A2): end cars 22.4 m, intermediates
  17.75 m on Jacobs bogies. The nose leans back about 45 degrees: a wide oval grey shield in a red hood
  that stands over the roof's edge, almond lamps, the round coupler cover between boxy cheeks; on the side
  a narrow crew door and a quarter pane on a dark panel. One flush dark band of glass from door to door.
  The A3 (second car of three, third of four and five; the lone middle car) steps its band down round the
  low-floor door and carries both pantographs. The middle cars' "076 R" follows 206's pattern.
- **446** (`es446.ts`, front `es446Nose.ts`, cars `es446Car.ts`; `test/face-renfe-446.test.ts`). The Cercanias unit
  M-R-M of 1989 as 180M, 75.99 m; cameras fitted to five photographs. The face leans back 15 degrees in one plane over an
  upright white wedge and a ribbed bumper; black glass turns the tight corners, a thin red line under it. The cab side has
  one slanted grey field with the crew's window, no other door; "renfe" in purple on the nose and sides. Three 1.57 m
  double doors a side; motor cars with the nine-part resistor fairing, the trailer with both pantographs. Heights are
  0.965 of the fit so the fairing keeps the published 4.185 m; car lengths are estimated within the published total.
- **440** (`es440.ts`, measures `es440Shape.ts`, front `es440Nose.ts`, cars `es440Car.ts`;
  `test/face-renfe-440.test.ts`). The unrebuilt 440 of the 1990s: two cab halves with the gangway door standing back in
  a channel between them, open down to the coupler over the folded bridge plate; square bumper pads, no round buffers;
  the double headlamp and the markers on the roof dome, no brow over the screens. The skirt steps up over the bogies and
  drops round each door. The motor car (M) has one cab window, two louvred cowls along the roof and between them the
  resistor cases and two single arms, knees inward (`pantographKneeForward`); the driving trailer (Rc) the cab door,
  three windows and small ventilators (`rearEndCar`). `regional` is Regionales R2 as 088, `cercanias` as 125; the
  ends read M and C, each livery its own series (`seriesOf`). 80.164 m, 260 seats. Blue and yellow is not drawn.
- **592** (`es592.ts`, `es592Nose.ts`, `es592Car.ts`). MAN and Macosa's three-car diesel-hydraulic
  M-R-M "camello", 2.86 m wide. The livery picks the build (`r592Series`): `regional` the
  original 592.0 (592 015, 1997) with its creased flat face, gangway door and square lamps;
  `mediaDistancia` the rebuilt 592.2 (239M, 2018) with one raked black windscreen under a square hood
  over a bulging white panel and oval lamps. Both: two short boxy humps a car (top 3.91 m) over the
  doors, steep ends, black grilles in the sides; the exhaust under a flat lid behind the first one on
  the right; narrow doors reaching below the hem; the right side has a blank panel behind door 1.
- **Iryo S-109** (`esIryoS109.ts`). The Frecciarossa 1000: 27.6 m end cars and 24.47 m
  intermediates (202 m), bogie centres 17.4 m, the leading bogie 5.4 m behind the tip under the
  nose. The nose is a painted loft of its own (`iryoNose.ts`) that meets the kit's body 9.35 m
  back, behind the cab door; what makes it recognisable is in
  [recognisable-trains.md](recognisable-trains.md), "iryo-s109". Silver below, the red band, the
  black window band between silver lines, red over the shoulder, dark roof. `fittings` adds the
  skirt's grilles, the roof's panels and the wordmarks. Doors at both ends of each intermediate and the inner end of each end car;
  single arms on cars 2, 4, 5 and 7. The cap is not a separate bumper; the car lengths come from
  photographs.

### Locomotives

- **354 "Virgen"** (`es354.ts`, `es354Body.ts`, `es354Gear.ts`). The Krauss-Maffei B'B' diesel-hydraulic "4000-T" of
  1982 - 84, 354 001 "Virgen de Covadonga" in the Talgo's dark blue and cream, measured through five photographs' cameras
  solved together: 19.92 m, a face of flat planes swept back over 1.1 m with five panes all but touching, the cream
  bumper stepped out to large oblong buffer plates, blue aprons raked back over the leading wheels, bogies 11.24 m apart
  (wheelbase 3.22 m) with bare wheels. The published 3.45 m is the top of the roof's spine, which runs level from headlight
  to headlight; the cooler hump of 002, 003 and 006 came later and is not drawn. Same turned half round.
- **252** (`es252.ts`, `es252Nose.ts`, `es252Body.ts`, `es252Under.ts`). Siemens and Krauss-Maffei's Eurosprinter,
  redrawn through six photographs' cameras solved together: 20.38 m, 3.0 m wide, bogie centres 10.5 m. The face leans
  forward from 1.40 m to an edge at 2.02 m, then back in one plane past the two-pane windscreen (2.62 - 3.44 m, upper
  corners cut) to the twin top headlight; lamp boxes with ribbed inserts; an open dark beam between large buffer
  housings; the side window right ahead of the cab door; domes higher than the machine room's roof; coil springs outside
  the wheels. `ave` (252-003) and `mercancias` (252-024, lamps and number in one black band, a grey arch from cab to
  cab, green domes). The side turned half round is the other side; the mirrors are drawn folded.
- **269 "Japonesa"** (`es269.ts`, `es269Body.ts`, `es269Gear.ts`, `test/face-renfe-269.test.ts`). The Mitsubishi and CAF
  B'B', redrawn through cameras solved together for six photographs: an upright face at 8.09 m with 0.3 m corners, the
  jumper cable looping from its box to the inlet, a socket beside it, a wide low plough; bogies 5.28 m from the centre on
  paired tall coil springs over a low cradle. Each livery is its own photographed unit: `taxi` 269-038 (first subseries: flat
  windscreens beside a painted corner pillar, twin top lamp, two barrel-topped resistor housings), `estrella` 269-307
  (windscreens that do wrap round the corners in a bright frame, one big top lamp, one tall louvred hood). The front pantograph
  is raised, the rear one folded. 269-307's left roof side is not photographed; 160 km/h for the Estrella is not set.
- **277 "Inglesa"** (`es277.ts`, `es277Body.ts`, `es277Under.ts`, `test/face-renfe-277.test.ts`). English Electric and
  Vulcan's 7700 of 1952, double-ended (one half the other turned round), redrawn from seven photographs solved together:
  the bonnet a half ellipse in plan with its face at 9.55 m, 3.47 m high at the screens; no door under the cab's window, one
  door a side into the machine room; the roof 4.21 m over the cabs with the diamonds (3.35 m either side) in a well between
  them; pivots 10.4 m, axles 2.4 m apart, wheels on the game's standard gauge (the prototype's is 1,668 mm), equalising arms and
  hanging leaf springs. `green` is 277-047-7 (old 7747) at
  Gijon; `blue` (the stored value, titled "Light green") is the museum engine 7702.
- **319** (`es319.ts`, `es319Body.ts`, `es319Gear.ts`, `es319Marks.ts`, `test/face-renfe-319.test.ts`). The GM-EMD Co'Co' as
  rebuilt into the two-windscreen 319.2 / .3, redrawn from six photographs solved together: a face upright to 2.96 m, then one
  plane leaning back to the roof, and under its foot an apron raked in, so the yellow overhangs the beam plate by 0.28 m; a small
  framed twin headlight; a hipped roof on each cab; intake grilles behind the -x cab, louvres before the +x cab; cast bogies, the
  tank as wide as the body. The roof comes out at 4.34 m, not the published 4.145 m. `mercancias` is 319.254, `estrella` 319.310,
  which hauled the Estrella trains (ribbed panel, yellow "319.3"); no photograph of the brown and cream 319.2 was found.
- **333** (`es333.ts`, `es333Body.ts`, `es333Gear.ts`). The rebuilt 333.3 / .4 (new cabs, 2002 - 06), measured with
  cameras fitted together to eight photographs: a face with a crease at 2.42 m, broad corner facets from 3.5 m up to a
  1.72 m roof, one trapezoid windscreen; a cab window and a separate door; twelve ribs broken by a blank panel at the
  rear; oblong buffer plates (0.76 x 0.41 m), a folded plough, flexicoil springs under gussets, deep tanks. The body
  is 2.92 m wide (the published 3.16 m fits the mirrors). `mercancias` is 333 301, `talgo` 333 407 (grey upper face,
  the bronze in two waves, the "Tren de la Fresa" scroll it wears in the photographs), `operadora` 333 333 with the
  sides of 352, 353 and 359. The bronze of the unphotographed right side mirrors the left.

### Steam

- **141F** (`es141f.ts`, `es141fParts.ts`). The preserved 141F 2413, measured with cameras fitted together
  to eight photographs: 1,560 mm drivers, 10.85 m engine wheelbase, 19.57 m with the tender. Thin red-edged
  deflectors clear of the smokebox with a long cut at the front corner; the oval double chimney behind
  the heater box; a long sand casing and a separate round dome; one casing round cylinder and valve
  chest; red rods, edges and crescent counterweights (`counterweight` in the running gear's spec). The
  cab's rear wall stands on the tender, whose bogies have outside frames with round-lidded boxes. The
  distant model keeps the deflectors and the running board's slope.
- **242F** (`es242f.ts`, `es242fParts.ts`). The preserved 242F 2009, a 2'D2' with a two-bogie oil tender,
  measured with cameras fitted together to the photographs: engine 17.48 m, 1.9 m drivers 2.08 m
  apart. The red footplate edge drops steeply, then slopes to the beam over cut-out plates; the flat
  steam chest casing over the cylinder; the domed graphite door; deflectors that lean in at the top;
  an inside-framed bogie; dark tyres, red hubs and rods. The tender steps down to a low rear part.
  15,800 triangles. Buffers at the game's spacing (the real ones stand wider); no beam between
  engine and tender; the published wheelbases do not fit the photographs and are not used.

## Deviations

- **Gauge.** The Iberian broad gauge (1,668 mm) stock keeps its bodies on the game's
  standard-gauge wheelsets; the broad bodies are drawn within the UIC gauge (the S-106 at
  3.02 m, the 319 at 3.0 m), the 333 in the `us` gauge.
- **Talgo.** The S-102, S-106 and S-130 coaches and the Talgo III share one wheel pair at each
  joint as the real trains do; the car ends at the joints are square, and the end coaches'
  special shapes (the S-130's ramped roof, the S-106's shorter end trailers, the Talgo III's
  baggage van) are not drawn.
- **S-100.** Drawn on the series kit with its own nose, not on the TGV builder (`tgv.ts`);
  every trailer is 18.7 m long.
- **Power.** A power-car train's game power counts its unpowered coaches (above).

## Tests

`test/worldTrains.test.ts` (gauge, budget, published length, country, button titles; the
S-106's power cars keep their doors shut), `test/loneJacobsCars.test.ts` (the Talgo III's lone
cars on their own axles), `test/seriesCabFace.test.ts` (the cab faces) and the catalog sweep.
