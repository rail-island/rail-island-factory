# Japanese conventional-line electric units

**Covers** - the seven Japanese conventional-line units (`proc-vehicle-jr-e235`, `-jnr-103`, `-odakyu-gse`, `-kintetsu-hinotori`, `-jr-e259`, `-jnr-485`, `-hankyu-9000`): their series specs on the Shinkansen series kit, their cab faces measured from photographs, doors and windows, liveries, the gauge and tests.
**Code** - `generator/jpEmus.ts` (`JP_EMUS`, `JP_EMU_SERIES`), `generator/jrE259.ts`, `jrE259Nose.ts` and `jrE259Car.ts` (the E259), `generator/odakyuGse.ts`, `odakyuGseNose.ts` and `odakyuGseCar.ts` (the GSE), `generator/jnr485.ts`, `jnr485Nose.ts`, `jnr485Skin.ts`, `jnr485Cab.ts`, `jnr485Marks.ts` and `jnr485Car.ts` (the 485), `generator/jnr103.ts`, `jnr103Nose.ts` and `jnr103Car.ts` (the 103), `generator/jrE235.ts`, `jrE235Nose.ts` and `jrE235Car.ts` (the E235), `generator/kintetsuHinotori.ts`, `kintetsuHinotoriNose.ts` and `kintetsuHinotoriCar.ts` (the Hinotori), `generator/shinkansen.ts` (`ShinkansenSeries`, `buildSeries`, `seriesDesign`), `generator/usTransit.ts` (`drawCar`), `test/jpEmus.test.ts`, `test/face-jr-e259.test.ts`, `test/face-jnr-485.test.ts`, `test/face-jnr-103.test.ts`, `test/face-jr-e235.test.ts`, `test/face-odakyu-gse.test.ts`, `test/face-kintetsu-hinotori.test.ts`, `assets/jr-e235/`, `assets/jnr-103/`, `assets/odakyu-gse/`, `assets/kintetsu-hinotori/`, `assets/jr-e259/`, `assets/jnr-485/`, `assets/hankyu-9000/`
**See also** - [shinkansen.md](shinkansen.md), [jnr-locos.md](jnr-locos.md), [jr-kiha40.md](jr-kiha40.md), [us-transit.md](us-transit.md)

## The designs

| id | title | `livery` (default first) | car (end / middle) | front |
|---|---|---|---|---|
| `proc-vehicle-jr-e235` | JR E235 | `yamanote`, `yokosuka` | 20.0 / 20.0 m, 4 doors a side | its own face (`jrE235Nose.ts`), a flat panel in a round-cornered frame; one per livery |
| `proc-vehicle-jnr-103` | JNR 103 series | `chuo`, `yamanote` | 20.0 / 20.0 m, 4 doors | the low cab or the high cab, a face per livery; diamond pantograph |
| `proc-vehicle-odakyu-gse` | Odakyu Romancecar GSE | `rose`, `lse` | 21.3 / 20.0 m | its own nose (`odakyuGseNose.ts`): the observation saloon under the cab's dome |
| `proc-vehicle-kintetsu-hinotori` | Kintetsu Hinotori | `hinotori`, `ace` | 21.6 / 20.5 m | own nose: dark face under a raised roof, upper glass, LED bar, red chamfers, apron and coupler |
| `proc-vehicle-jr-e259` | JR E259 Narita Express | `nex`, `original` | 21.43 / 20.5 m | its own nose (`jrE259Nose.ts`): the domed cab over the gangway door |
| `proc-vehicle-jnr-485` | JNR 485 series | `jnr`, `kyushu` | 21.0 / 20.5 m | the bonnet, diamond pantograph |
| `proc-vehicle-hankyu-9000` | Hankyu 9000 series | `maroon`, `allMaroon` | 19.0 / 19.0 m, 3 doors | cab face (`HK_FACE`) |

Each is a `ShinkansenSeries` ([shinkansen.md](shinkansen.md)) built by the same code: the end
car (the default), the car raising its pantograph and the train of 3 - 8 cars. Every one has its
own cab face (`cabFace`, the series kit's `SeriesCabFace`), measured from at least three photographs
listed with their scales in its `assets/<name>/SOURCES.md`, and its doors and windows laid out per
car from the photographs (`layout`); the sections below give each one's figures. The E235, the 103,
the GSE, the E259 and the 485 live in their own modules. The bodies keep their
real 2.79 - 2.95 m widths and run on the game's standard-gauge wheelsets inside the UIC gauge (JR's,
JNR's and Odakyu's track is 1,067 mm, [jr-kiha40.md](jr-kiha40.md), "Gauge"; Kintetsu's Osaka and
Nagoya lines and Hankyu are 1,435 mm).

## The E235

`generator/jrE235.ts` holds the series, `jrE235Nose.ts` the face and the gear under it, `jrE235Car.ts` the sides, doors, roof,
underfloor and bogies; their comments carry the measurements (`assets/jr-e235/SOURCES.md`), `test/face-jr-e235.test.ts` the
features. Each livery is one photographed unit: `yamanote` set 01 (halftone from black, one plough, green doors), `yokosuka` the
1000 subseries' F-12 (halftone from cream, two-part plough, electric coupler, yaw dampers, striped sides). The intermediate
car is a Moha E235; the 1000's carries the class alone, as no photograph names one.

## The 103 series

`generator/jnr103.ts` holds the series, `jnr103Nose.ts` the two faces and the gear under them, `jnr103Car.ts` the sides, roof,
underfloor and bogies; their comments carry the measurements (`assets/jnr-103/SOURCES.md`), `test/face-jnr-103.test.ts` the
features. Each livery is one photographed car with its own face: `chuo` the low cab of Kuha 103-1 as preserved (twin lamps on the
old round housing, black blinds, no door-pocket windows), `yamanote` the high cab of Kuha 103-347 (the windscreen 0.3 m higher over
a steel band, white blinds, pocket windows in bright frames). Intermediate cars carry the class alone: no photograph names one.

## JR E259

`generator/jrE259.ts` holds the series, `jrE259Nose.ts` the nose, `jrE259Car.ts` the cars behind it; their comments carry
the measurements (`assets/jr-e259/SOURCES.md`), `test/face-jr-e259.test.ts` the features. The cab is a dome: a tall raked
windscreen over the gangway door, side windows under a white arch, five-sided lamps. The train's cars differ: the Green car
Kuro E259 in front, Moha E258 and E259 (pantograph) by turns, the Kuha E258 with a rear door at the other end.
**Liveries**: `nex` is the paint of 2023 (door and shoulders silver, "SERIES E259"), `original` that of 2009 (door black with
N'EX and the aeroplane, red lettering along the roof, the grey sign behind the windows). **Deviations**: the Moha E259 500's
spare pantograph is not drawn; the rear lettering of `nex` follows the published description, no photograph shows it.

## Kintetsu Hinotori

`proc-vehicle-kintetsu-hinotori` has its own modules: `kintetsuHinotoriNose.ts` (the premium end as one grid, measured with
cameras fitted to six photographs; the kit's `cabFace` is left open), `kintetsuHinotoriCar.ts` (sides, doors, roof, cases, KD323
bogies) and `kintetsuHinotori.ts` (liveries, formation: set HV52's numbers, a pantograph on every motor car). The premium car's
raised roof (4.08 m) runs from the glass over the windscreen to a slope 1.35 m before the rear; its panes reach up to the kink,
the regular cars' long band sits lower. **Liveries**: `hinotori`, and `ace`, the 22600 "Ace" colours on the same body.

## The GSE

`proc-vehicle-odakyu-gse` is Odakyu's 70000 series (2018) in its own modules: `odakyuGseNose.ts` (the
observation end, drawn as rows of points solved from six photographs; the kit's `cabFace` is left open),
`odakyuGseCar.ts` (doors, paint, roof fairings, covers, bogies) and `odakyuGse.ts` (liveries, formation).
The set is **not articulated**. Cars 2, 4 and 6 carry pantographs, car 4 is the service car (trains of
five cars and more), the cars behind the middle are turned; a train of another length keeps that order and
raises the leading pantograph alone. 35 t an end car and 40 t a middle car, 435 kW a car on average,
110 km/h; OpenTTD capacities 56 and 60 seats.

## Hankyu 9000 series

Rebuilt from four photographs (assets/hankyu-9000/SOURCES.md) on a `cabFace` (`HK_FACE`), its
own layout (`HK_LAYOUT`) and fittings (`hkFittings`) in place of the generic flat cab:

- **Face** (head-on photo of 9002, 197 px/m upright, 190 px/m across): upright at the lamps,
  leaning back 8 cm up the windscreens and rounding over into the roof (join 0.45 m behind the
  tip); plan corners 0.22 m, swept 0.3 m back, bowed 5 cm. Two windscreens (lat 0.49 - 1.24 m,
  1.93 - 3.38 m) in white frames with the destination and type boards behind their heads; the
  gangway door between them (leaf +-0.37 m, 1.17 - 3.03 m, its window 1.76 - 2.92 m) in a
  stainless frame (+-0.44 m) running from 1.08 m up into the headlight box (+-0.31 m,
  3.3 - 3.56 m, four LED lamps); tail and marker lamp boxes (0.64 - 1.08 m, 1.37 - 1.56 m), the
  number "9000" over the left one, thin bright strips under the windscreens, chrome strips at
  1.1 m; the pale grey skirt (0.28 - 1.0 m) in a bar under the coupler and two cheeks turning back
  round the corners; the coupler at 0.88 m.
- **Sides** (projective fit over the side of 9000): doors 1.3 m wide every 5.75 m (end car
  tip-d 3.65, 9.4, 15.15 m; intermediate car 3.5, 9.25, 15.0 m from its end), each with two
  narrow windows; one 2.8 m two-pane window (a bright mullion at its middle, no pier) between doors and a 1.5 m one at each plain end, a 0.55 m one
  behind the end car's crew door (tip-d 0.65 - 1.3 m, its grab rails beside it); windows
  1.94 - 2.91 m in bright frames; two LED boards under the eaves.
- **Paint**: maroon all over, the roof ivory from the shoulder (3.22 m) up - the band over the
  eaves; `allMaroon` the same face with a grey roof.
- **Roof and running gear**: a long low cover over the air conditioning along the crown; bogies
  13.0 m apart centred on the body. The single-arm pantographs are on the end cars
  (`endPantograph: true`, `pantographAt`: tip-d 15.6 m, over the inner bogie, photo of 9100): the
  lone end car raises its own, in a train both end cars raise theirs, the intermediate cars have
  none (the test checks the end car reaches the wire and the middle car stays in the gauge).


## The 485 series

`generator/jnr485.ts` (`S485`): the KuHa 481 in the bonnet form of the 0 and 100 numbers, 481-26 in JNR colours
("Hibari") and 481-33 as JR Kyushu's Red Express. The kit's cab face is left open; `jnr485Nose.ts` draws the hood as
its own mesh, painted by cutting the fields into it (`jnr485Skin.ts`), with the lamp boxes, emblem, skirt and coupler
cover, `jnr485Cab.ts` the cab and the lamp pod, `jnr485Marks.ts` the headboard and lettering, `jnr485Car.ts` the roof
units, bogies and underfloor. The measurements (cameras fitted to four photographs) stand in those files. The lone
intermediate car is a MoHa 484 with both pantographs, one raised; a train's other motor cars are MoHa 485s.

## Deviations

Each section above names what its model still leaves out; in short:

- **E235** - the sign is painted white, not lit; the yellow `yokosuka` door buttons stand for the real lit ones; trains have
  neither the 1000 subseries' double-deck Green cars nor trailers; the distant model shows no green doors.
- **103** - the single round headlight of 1963, the non-cooled roof and the Moha 102 are not drawn (every intermediate car
  is a Moha 103); longer trains still raise one pantograph.
- **GSE** - one of its three pantographs is raised (all three on the prototype); the rear end of the service
  car and the front window's place on the other middle cars are not in any photograph used and are guessed.
  The `lse` livery is the LSE's colours, which the GSE never wore.
- **Hinotori** - the underfloor cases of the cars' far halves, the regular cars' other end and the roof between pantograph and
  air conditioners are guessed; the `ace` livery was never worn and has no photograph.
- **E259** - the spare pantograph on car 5 is not drawn; the cab cap's rear end is square; the red roof's
  slanted edge shows the kit's strips; the coupler sits at 1.0 m (0.88 m real); the other end car is a
  mirrored KuRo, not a KuHa E258.
- **485** - the underfloor boxes and the MoHa 484's roof are simplified, the KuHa's roof has no cooling-unit
  pipes; the Red Express board's small print is drawn as bars; the distant model's window band runs on to the cab.
- **Hankyu 9000** - the Mc 9000 carries two pantographs, the kit one per end car; the skirt's facets and
  the underfloor equipment are simplified.

## Checking

`pnpm exec vitest run test/jpEmus.test.ts` (ids, parameters and two liveries each; the end and
middle cars at their lengths and real widths inside the UIC gauge, in budget, without coplanar
faces, on two bogies, the pantograph car's pantograph raised (the middle car's, the Hankyu's end car's); the commuter cars' four doors).
