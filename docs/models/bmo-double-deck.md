# Bmo double-deck coach

**Covers** - the parametric `veh-bmo-double-deck-coach`: the CSD Bmo and the three CD Bmo liveries from vlakosimdb and CD's current blue (Najbrt) from photographs as values of one `livery` parameter, the shared body, the paint of each livery, running numbers, the measured comparison and tests.
**Code** - `generator/bmoCoach.ts`, `generator/bmoGear.ts` (bogies, gangway, buffers), `generator/csdCoachParts.ts`, `generator/coachTransfers.ts`, `test/csdCoaches.test.ts`, `test/face-bmo-double-deck-coach.test.ts`, `assets/bmo-double-deck/`
**See also** - [csd-coaches.md](csd-coaches.md) (the shared builder, coordinates, comparison method), [cd-green-white.md](cd-green-white.md), [parameters.md](parameters.md)

## The design

`veh-bmo-double-deck-coach` ("Bmo Double-Deck Coach") replaces `veh-csd-bmo`,
which was never published to the game. vlakosimdb's csd_bmo and cd_bmo#1..#3
share one XML geometry; only their BMPs differ, so they are one design (CD's
current blue, read from photographs, is a fifth value on the same body):

| `livery` | vlakosimdb | paint | running number |
|---|---|---|---|
| `csd` (default) | csd_bmo | dark blue, grey roof, yellow line, yellow emblem wings and "ČSD" | 50 54 26-18 134-1 (photographed) |
| `cdBlue` | cd_bmo#1 | blue, grey roof, grey doors | 50 54 26-18 118-4 (illustrative) |
| `cdBlueGrey` | cd_bmo#2 | light grey roof from the eave, light blue upper band, grey middle, blue lower band sloping down beside the doors, blue doors | 50 54 26-18 127-5 (illustrative) |
| `cdRedDoors` | cd_bmo#3 | as cdBlueGrey with red doors (the 2014 photographs) | 50 54 26-18 134-1 (photographed) |
| `cdNajbrt` "CD Najbrt blue" | - (photographs) | CD's current blue: white to a navy line at 2.1 m, light blue to a white line on the eave, from there the navy roof; navy doors and ends, light blue canopies; the navy emblem and "Ceske drahy" on the end section, white "2" after each door | 50 54 26-18 109-3 (photographed) |

The older CD liveries carry the CD emblem on the end section at the reader's left (black on the
grey of the red-door coach, white on the blue of the others) and the number between the decks.
26.80 m over buffers, 4.6 m high, 14,600 to 15,000 triangles (15,700 in the Najbrt blue).

The four vlakosimdb liveries are pinned in the tests. The Najbrt paint and markings follow
[the source notes](../../assets/bmo-double-deck/SOURCES.md) ("CD Najbrt blue"): the
logo group (`najbrtMarkings`) stands on the end section at the reader's left of each
side, the number under the lower deck's windows. `cdBlue`
remains vlakosimdb's older all-blue paint.

## Body

Measured on the photographs, which win over the 0.1 m raster ([the source notes](../../assets/bmo-double-deck/SOURCES.md)):
upright sides to the eave at 3.2 m and one curve from there to a narrow top at 4.6; the foot at 1.05 m
over the bogies, 0.55 round the doors and 0.67 between them over a black underframe box; six windows a
deck, the upper ones on the eave. Both sides look alike to the reader (`on` turns a box to the left side).
`bmoGear.ts` draws the Goerlitz VI K bogies, the rubber-tube gangway, the square buffers and the steps.

The blue and grey liveries' lower blue on the end sections is a decal (`end panels`) 4 mm off the skin,
ending in the slope beside the door. `bmoCoachFar` is a plainer body the far level is derived from.

## Measured comparison

Each livery has its own `native/<key>/landmarks.json` (60 boxes) and `COMPARISON-<livery>.md`: about
2.0 pp mean absolute error, nearly all of it two boxes the raster has at the wrong end (the toilet's
window of the left side, the flap of the right); the rest stay within 2.4 pixels.

## Tests

`test/csdCoaches.test.ts`: every vlakosimdb livery within its landmark tolerances, length,
axles, section, the foot over the bogies and between them, the CSD lettering or the CD emblem reading
correctly from outside, check digits, the five liveries on one body (same
band bounds, the livery materials), and the Najbrt blue (bands, navy doors, the
logo group at the reader's left on both sides, white numerals) with the other
four liveries pinned by hash. `test/face-bmo-double-deck-coach.test.ts`: the roof curve, the paint edges, the bogies, the ends, both sides alike. The catalog sweep (`test/catalogSweep.ts`) builds the defaults and a fixed sample of the other combinations (every one with `TEST_ALL_VARIANTS=1`, [../guide/setup-and-build.md](../guide/setup-and-build.md)).
