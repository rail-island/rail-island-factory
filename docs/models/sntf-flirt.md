# SNTF FLIRT (Algeria, class 541)

**Covers** - the Stadler FLIRT of the Algerian railway SNTF (2008 - 2010) for the suburban lines of Algiers: the cars and the train, its two liveries, what it shares with SBB's FLIRT and what is its own, the figures and what was estimated.
**Code** - `generator/sntfFlirt.ts` (paint, windows, doors, liveries), `generator/sbbFlirtNose.ts` (`FlirtNoseStyle`), `generator/sbbFlirtCar.ts` (`FlirtCarStyle`), `test/face-sntf-flirt.test.ts`
**See also** - [switzerland-trains.md](switzerland-trains.md) ("FLIRT"), [shinkansen-0.md](shinkansen-0.md) (the series kit), `assets/sntf-flirt/SOURCES.md`

## The design

`proc-vehicle-sntf-flirt` is one series design (`seriesDesign`):

| parameter | values |
|---|---|
| `unit` | `endCar` (default), `middleCar`, `train` (the four cars all 64 trains have) |
| `livery` | `blue` (default), `redGreen` (unit 541-119) |

The body, the cab's shape, the roof equipment, the bogies, the coupler and the buffers are the RABe 523's. Its modules draw
another railway's paint when they are handed a style; without one SBB's FLIRT is byte for byte what it was.

## What makes it an SNTF train

- **Front**: a black panel under the windscreen running into the lamps, the unit's three-figure number on it in white; a
  white dome with two grey panes over the windscreen, no lit display.
- **Stripe**: blue or red, from the lamp along the windscreen's pillar over the cab window; behind the cab its lower edge
  sweeps down to the windows' heads, 2.81 m up, and runs on along the whole train.
- **Side**: blue or green below 1.38 m, level with the seam over the bumper; framed single windows instead of a black band,
  white doors reaching into the stripe, a locker with five rows of slots behind the cab. Unit 119 has the railway's emblem there.
- **Roof**: pale slopes over the stripe, three dark slanting panels behind the cab.

## Figures

120 km/h, 25 kV 50 Hz, eight doors on each side, 136 seats and room for up to 1000 standing (`assets/sntf-flirt/SOURCES.md`).

## Estimated, and what still differs

- Length, weight and power are those of SBB's four-car train: no figure of the class itself was found.
- The places (184 a car) take 600 of the 1000 standing, shared evenly between the cars.
- Heights were measured against the cab window of the RABe 523 on two photographs, to about 5 cm.
- Number 101 on the blue train is illustrative. The far side's emblem and the inner ends follow no photograph.
