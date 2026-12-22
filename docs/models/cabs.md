# Vehicle cabs

**Covers** - the drawings the game shows round its Driver, Rear and Passenger cameras:
the driver's cabs and passenger interiors, their artwork, slots, colour schemes and
layouts, which vehicle gets which, the checks, the export and the review page.
**Code** - `generator/cabs/` (`contract.ts`, `kit.ts`, `colours.ts`, `rail.ts`, `city.ts`,
`airWater.ts`, `interiors.ts`, `index.ts`, `preview.ts`, `cabPage.ts`),
`generator/cabMapping.ts`, `generator/cabTable.ts`, `generator/catalog.ts` (`withCab`,
`vehicleCabs`), `test/cabs.test.ts`
**See also** - [export.md](export.md), [vehicles.md](vehicles.md),
[traffic.md](traffic.md) (which cars have seats); in the game,
`docs/rendering/cab-views.md` (how a cab is drawn and what feeds its instruments)

## Who does what

| The factory | The game |
|---|---|
| the vector artwork of each cab, in pieces, with marked empty places (slots) | draws the live dials, texts and buttons into the slots |
| the colour schemes, and which scheme a model has | paints the artwork and the slots with the scheme |
| the cab each model and each car of a train has | picks the cab of the car the camera sits in |
| an arrangement for each of the three screen shapes | picks the arrangement and fits it to the window |

**The artwork holds no text.** Every word and number comes from the game's message
catalogs or the simulation, so a cab needs no translation. A cab's title is English and
stays on the review page.

## The cabs

22 driver's cabs and 7 passenger interiors; `cablecar` is both, so there are 28 drawings.

| Group | Ids |
|---|---|
| Rail | `steam`, `electric-classic`, `diesel-classic`, `diesel-us`, `loco-modern`, `railcar-classic`, `unit-modern`, `highspeed` |
| City | `metro`, `tram-classic`, `tram-modern`, `bus-classic`, `bus-modern` |
| Trucks | `truck-euro`, `truck-us` |
| Air | `plane-small`, `airliner`, `helicopter` |
| Water | `ship-modern`, `ship-historic` |
| Other | `cablecar`, `coachman` |
| Interiors | `coach-classic`, `coach-modern`, `city-interior`, `air-cabin`, `saloon`, `carriage` (and `cablecar`) |

The ids are not stored in saved maps: a cab may be renamed or split, as long as the game
imports the vehicles' meta and the cab files together, which `pnpm import:factory` does.

## A cab file

`contract.ts` is the format, `CAB_FORMAT` its version. A cab has 3 to 5 `schemes` and three
`layouts`: `desktop`, `landscape` (a phone on its side) and `portrait`. The two phone layouts
drop the decoration and keep the instruments.

A layout is a window over a desk. Its artwork is three SVG fragments:

| Piece | Drawn | Scaled |
|---|---|---|
| `frame` | the walls round the window, blinds, wipers, curtains; the window is a hole | stretched over everything above the desk |
| `surface` | the desk's plain background | stretched over the desk's full width |
| `fittings` | panels, hoods, levers, pipes | evenly, in desk units, centred |

Colours in the fragments are tokens (`{wall}`, `{desk}`, `{accent}`, ...; `CAB_TOKENS`), which
a scheme gives values. `slots` are in desk units:

| Slot | What the game puts there |
|---|---|
| `dial` | an `analog` or `arc` gauge of `speed`, `effort`, `altitude` or `heading` |
| `digits` | the same value as a number |
| `horizon` | an aircraft's artificial horizon |
| `lamps` | running, braking, stopped |
| `info` | next stop, time, status, load: a `screen` or a paper `plate` |
| `cameras` | the camera buttons, as many as fit the box, in rows |
| `horn` | the horn button |
| `mover` | a piece of artwork turned by `speed`, `effort` or `turn`: a lever, a wheel |

`cabProblems` checks each cab: the scheme count and every token's colour, no text, script,
image or link in the artwork, exactly one info, cameras and horn slot, a speed, slots inside
the desk and not on top of each other. The build and `test/cabs.test.ts` both fail on any.

## Which vehicle gets which

`cabMapping.ts` derives it from the category, group, traction, year in service, top speed,
weight and country; `cabTable.ts` states the exceptions, keyed by the exported id.

| Vehicle | Driver's cab |
|---|---|
| steam traction | `steam` |
| electric / diesel locomotive | `electric-classic` before 1987, `diesel-classic` before 1996, then `loco-modern`; a North American diesel `diesel-us` |
| unit | `highspeed` from 200 km/h, else `railcar-classic` before 1994, then `unit-modern` |
| metro, tram, bus | `metro`; `tram-` and `bus-classic` before 1994, then `-modern` |
| truck | `truck-us` for North America and Australia, else `truck-euro` |
| aircraft | `helicopter`; `plane-small` under 9 t and 600 km/h, else `airliner` |
| ship | `ship-historic` before 1965, then `ship-modern` |
| animal-drawn | `coachman` |
| coach, wagon | none, unless a value of it is a driving trailer |
| cable car | none |

A passenger interior goes only to a build with seats ([traffic.md](traffic.md)): trains
`coach-classic` before 1990, then `coach-modern`; metro, tram and bus `city-interior`;
aircraft `air-cabin`, ships `saloon`, animal-drawn vehicles `carriage`, cable car cabins
`cablecar`.

**Cars of a train.** The `unit` parameter (or a coach's `variant` with a driving trailer) says
which car a build is. `DRIVING` and `NOT_DRIVING` list the values with and without a driving
place; an unknown value stops the build until it is on one of them or in the table's `cars`.

**The scheme** is one of the country's colours that the cab has, or one that follows from the
model's id; about every other model takes the id's, so a country's fleet varies. The table
may state it.

## In the export

Each entry of `vehicles.meta.json` carries

```json
"cab": {
  "driver": { "id": "highspeed", "scheme": "silver" },
  "passenger": null,
  "variants": [{ "params": { "unit": "set" }, "driver": null, "passenger": { "id": "coach-classic", "scheme": "blue" } }]
}
```

`null` means the game shows its status bar there. `variants` lists only the cars that differ
from the default build, both places stated. `cabs/<id>.json` holds the drawings.

**Gaps fail the build**: a vehicle with a driving place no rule covers, a table entry naming
an unknown model, cab, scheme or place.

## The review page

A build writes `cabs/index.html`, served at `/cabs/` and linked from the site's footer: every
drawing in its layouts and schemes with sample values (`preview.ts`), and every vehicle with
its cabs, the inbox and drafts included. Look there after changing the rule or adding a model.

## Adding or changing a cab

1. Draw it in the family's file with `kit.ts` helpers, or change it there. `middle()` lays out
   the desktop desk's shared centre (speed, effort, lamps, screen, cameras).
2. Add it to the rule or the table; a cab no vehicle uses fails the test.
3. `pnpm test test/cabs.test.ts`, then `pnpm build:models` and look at `/cabs/`.
4. The driver has to see the track: keep pillars off the middle of the window.
