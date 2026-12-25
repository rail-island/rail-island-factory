# CD green and white coaches

**Covers** - the parametric `veh-cd-green-white-coach`: the nine CD green and white coaches transferred from vlakosimdb (cd_a, cd_ab, cd_b, cd_bee, cd_beel, cd_bds, cd_ds, cd_bdmeer, cd_bdmtee) and the blue and white Bee (cd_bee001) as values of one `variant` parameter, CD's current blue (the Najbrt scheme) on the types photographed in it (`livery`), their bodies, per-side layouts, paint, running numbers, deviations, the measured comparison and tests.
**Code** - `generator/cdGreenWhiteCoach.ts`, `generator/cdGreenWhiteParts.ts`, `generator/cdYCoachBody.ts`, `generator/zsrCoachParts.ts`, `generator/csdGreenCoach.ts` (`goerlitz`), `generator/liveryCoach.ts` (`cdCoachLogo`), `generator/coachTransfers.ts`, `test/csdCoaches.test.ts`, `test/face-cd-green-white-coach.test.ts`, `assets/cd-green-white/`
**See also** - [csd-coaches.md](csd-coaches.md) (the shared builder, coordinates, comparison method), [bmo-double-deck.md](bmo-double-deck.md), [parameters.md](parameters.md), [the vlakosimdb-transfer skill](../../.agents/skills/vlakosimdb-transfer/SKILL.md)

## The design

`veh-cd-green-white-coach` ("CD Green-White Coach"), rigid, one GLB node,
`category: "Rail vehicles"`, `group: "coach"`. Two parameters, `variant` and
`livery` ([CD's current blue](#cds-current-blue)):

| `variant` | vlakosimdb | body | what it is |
|---|---|---|---|
| `a` | cd_a | Y 24.5 m | 1st class, 9 compartments, two toilets, the yellow 1st class line |
| `ab` | cd_ab | Y 24.5 m | 1st and 2nd class, 9 compartments, the yellow line over the 1st class half |
| `b` (default) | cd_b | Y 24.5 m | 2nd class, 10 compartments |
| `bee` | cd_bee | Y 24.5 m | modernised B, grey roof, red end doors |
| `beel` | cd_beel | Y 24.5 m | air-conditioned, khaki-grey roof with two roof units, low entrances, banded ends, red end doors |
| `bds` | cd_bds | Y 24.5 m | 2nd class with a luggage compartment: a lookout bay and a double luggage door |
| `ds` | cd_ds | Y 24.5 m | luggage van: lookout bay, two double luggage doors, four small windows |
| `bdmeer` | cd_bdmeer | 26.4 m | open coach with a luggage double door, low entrances at the very ends |
| `bdmtee` | cd_bdmtee | 26.4 m | open coach, two double doors set in from the ends (the CSD Bdmtee body) |
| `beeBlue` | cd_bee001 | Y 24.5 m | the Bee in blue and white: vlakosimdb's CD Bee 001 is the Bee's texture with blue for its green (pixel for pixel), so it is the `bee` layout with the `green` material in blue |

All ten stay under 16,000 triangles outside (13,900 to 15,950; at most 100 far away), are 3.1 m wide at most, wheels on y = 0, buffers at 1.0 m, standard
1.75 m buffer spacing, Goerlitz-style bogies 2.5 m wheelbase (Y: 17.1 m apart;
26.4 m bodies: 19.0 m apart).

## How it is built

`cdGreenWhiteCoach(params)` turns one `VariantSpec` (body, roof colour, yellow line,
class signs, number, ventilators, underframe, a `SideSpec` per side) into the spec and
details of `buildYCoach` (`cdYCoachBody.ts`): rounded alloy frames on sunk glass, an
arched end with a black roller gangway, yellow-edged steps. The Y coaches run on the
Goerlitz V bogie, the BDmeer on `laterGoerlitz`, the Bdmtee on its own trailing-arm bogie.
`cdGreenWhiteParts.ts` draws the lined class signs, the lettering, the luggage signs and the
Bdmtee's fittings. The right side is `z_dec`, the left `z_inc`; they are not mirrored
copies. The paint is white 0.9..1.84 m, green to the eave at 3.2 m, the roof above. Where a
photograph contradicts the native BMP it wins (the reason stands in the landmark's `uncertainty`).

## CD's current blue

`livery` is `greenWhite` ("Green and white", the default: every variant as above,
without the blue) or `cdBlue` ("CD blue"), CD's Najbrt scheme on the variant's own
measured layout. It is a conditional value (`ParamValue.when`,
[parameters.md](parameters.md)), offered only on the types photographed in it
(`CD_BLUE`, [the photographs](../../assets/cd-green-white/SOURCES.md)):

| variant | number | the paint | photograph |
|---|---|---|---|
| `a` | 51 54 19-41 068-0 | white to the navy line, light blue window band, a **yellow** line under the grey roof (its first class line), navy doors and ends | `photo-a-51-54-19-41-068-0-cd-blue.jpg` |
| `ab` | 50 54 39-40 276-7 | as the B under a grey roof without a white line; the yellow line over the first class half | `photo-cd-class-ab-coach-1.jpg` |
| `b` | 51 54 20-41 866-4 | white to 1.72 m, the navy line to 1.86 m, light blue to the eave (3.2 m), a white line to 3.32 m, the weathered navy roof; navy doors and ends | `photo-b-51-54-20-41-866-4-cd-blue.jpg` |
| `bee` | 51 54 20-41 789-8 (illustrative) | as the B under a light grey roof; navy side and end doors | `photo-bee-243-cd-blue-praha-holesovice-2022.jpg` |
| `bds` | 50 54 82-40 340-7 | light blue below the navy line too, the white line, a grey roof; navy passenger doors, the luggage doors and lookout bay in the bands; the emblem, wordmark and number in white | `photo-bds-50-54-82-40-340-7-cd-blue.jpg` |
| `bdmtee` | 50 54 20-82 232-0 (illustrative, the photographed series) | as the B on the 26.4 m body; navy double doors, no emblem | `photo-bdmtee-cd-blue-nove-mesto-2018.jpg`, `photo-bdmtee-cd-blue-praha-liben.jpg` |

The blue coaches carry the CD emblem (`cdCoachLogo` in `liveryCoach.ts`), navy on the white
and white on the BDs, near the reader's left end; "Ceske drahy" follows it on the Bee and the
BDs, the photographed Bdmtee has neither. The end arch is the roof's colour. The colours
are the railcars' (navy #1f3a7a, light blue #3c97de, white #eef0f2,
[czech-dmus.md](czech-dmus.md)). The roofs follow each photograph: weathered navy
over the B and Bdmtee, grey over the A, AB and BDs, light grey over the Bee (as on
the train of the 162 039 photograph, `assets/cd-163/`).

Not offered: **Beel**, **Ds**, **BDmeer** and the blue Bee. No Commons photograph
of a Beel, a BDmeer or a Ds in the blue was found (the Ds category's photographs
show the green; the Bee categories hold the Bee 243 and the rebuilt Bee 272, not
the Beel); the blue Bee is vlakosimdb's own blue.

The BDs's bicycle and suitcase signs belong to the blue; no photograph shows them on the
green. Simplified: the small inscriptions along the foot are bars.

## Choices and deviations

- The BDs/Ds lookout bay reaches 1.542 m from the centreline (XML 1.6 m) to stay
  inside the 3.1 m envelope.
- The Ds's left (`z_inc`) BMP is drawn about two pixels toward x = 0; its windows
  and doors follow it, the lookout bay stays at the XML position.
- Running numbers (`GREEN_WHITE_NUMBERS`): those of the B, the Ds and the Bdmtee are
  photographed, the others illustrative with valid check digits
  ([source notes](../../assets/cd-green-white/SOURCES.md)).
- No photograph of a Bee, Beel or BDmeer in green and white was found: they keep the native
  layout and colours in the B's and the Bdmtee's build.

## Measured comparison

`assets/cd-green-white/native/cd_<variant>/landmarks.json` holds 455 native
boxes (46 to 58 per variant): every window, door outline, door window, the class
plates, lookout bay windows on both sides, and the gangway, end door, lamps and
buffers at both ends. Windows, door windows and class marks were found as connected
components of the window-frame pixels; door outlines were read from the seam
columns. Mean absolute error over (left, top, width, height), in percentage
points of the canvas: `COMPARISON-<variant>.md`. Regenerate with
`pnpm exec tsx generator/csdCoachReport.ts cd_a cd_ab ...`.

## Tests

`test/csdCoaches.test.ts`: every variant within its landmark tolerances, the
XML length and axles, section height and width, the CD emblem reading correctly
from outside and the running number on both sides, valid check digits, and the
variant list (window counts, the lookout bay only on BDs and Ds, an invalid value
rejected), and the class marks drawn as white numerals; the blue offered only on `CD_BLUE`'s types,
with valid numbers, the green and white layout's windows and doors, navy doors and
the wordmark read after the emblem from outside. `test/face-cd-green-white-coach.test.ts`: frames, bogies, gangway, steps, the luggage signs, the ends, budget, overlaps and holes of every variant and livery. The catalog sweep (`test/catalogSweep.ts`) builds the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)) (determinism, no flicker,
envelope, budget, GLB/JS agreement).
