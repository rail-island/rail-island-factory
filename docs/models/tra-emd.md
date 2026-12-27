# TRA R20 and R100

**Covers** - `proc-vehicle-tra-r20` and `proc-vehicle-tra-r100`, Taiwan Railway's EMD export diesels of 1960 and 1970: what tells the two apart, their measures, the parts they share, the livery and what differs from the real engines.
**Code** - `generator/traR20.ts`, `generator/traR100.ts`, `generator/traEmd.ts` (shared parts), `generator/traEmdDesigns.ts` (the designs), `test/face-tra-r20.test.ts`, `test/face-tra-r100.test.ts`, `assets/tra-r20/`, `assets/tra-r100/`
**See also** - [us-diesels.md](us-diesels.md), [jnr-locos.md](jnr-locos.md), [recognisable-trains.md](recognisable-trains.md)

Both are 78 t A1A-A1A engines (the middle axle of each truck carries weight only, on a smaller wheel) for 1,067 mm track,
drawn at their real length and body width on the game's rails like the JNR engines. The cab end is +X.

## What tells them apart

| | R20 (EMD G12, 1960), as R38 | R100 (EMD G22U, 1970), as R134 |
|---|---|---|
| short hood | full height, 1.6 m wide, 1.6 m long; its end carries lamps and boards | low nose, 2.87 m high, 1 m long, folded to a prow over a pointed apron |
| cab front | two narrow windows beside the hood | four: two wide screens over the nose, two beside it |
| lamps and boards | under a projecting visor at both ends | in a housing under the cab roof's brow; in a housing on the hood's end |
| marker lamps | orange barrels turned outward, high beside the boards | in round rims at the ends of the nose's band; low under the housing at the rear |
| long hood | 1.8 m wide, corners rolled into the roof | 1.92 m wide, 0.24 m higher, soft roof |
| rear end | three grab irons up the middle | a door between two upright rails |
| radiators | one small screen high at the end, grilles in the roof | large screens low at the end, two fans under a wire guard |
| fuel | an angular tank and battery box | a round tank, two long air reservoirs over it on the right |

The two sides of each engine differ: the handbrake's recess, the louvres, the screens and the horn.

## Measures

Metres from the middle and above the rail, solved from photographs (`assets/*/SOURCES.md`).

| | R20 | R100 |
|---|---|---|
| over couplers / end plates | 14.226 / 13.10 | 15.80 / 14.45 |
| deck | 1.64 | 1.775 |
| cab, x | 3.04 - 4.835 | 4.34 - 6.234 |
| cab half width, eave | 1.35, 3.13 | 1.424, 3.40 |
| hood's top | 3.665 | 3.90 |
| truck centres | 8.04 | 8.90 |
| driving axles from the truck's centre | 1.50 in, 1.55 out | 1.65 in, 1.62 out |
| white band | 2.25 - 2.40 | 2.465 - 2.62 |

## Shared parts

`traEmd.ts` holds the paint, `hoodShell` (a hood from a plan with bowed ends and rounded corners, its bands painted by height),
`frame` (sills, striped end plate, plough, coupler, uncoupling rod, hoses, steps), `a1aTruck`, the number boards, lamps, wire
screens, handbrake and trumpets, and the TRA emblem. Each engine gives its own figures and draws its own hoods, cab and ends.
Wheel treads lie on the game's rails (0.665 - 0.80 m off the centre line), the side frames outside them.

The livery is the orange of service: a white band that falls to a point on the cab end and slopes down to the deck toward the
radiators, a white foot round the rear end, a grey roof, black running gear and yellow and black striped end plates. The stripes
are R38's and R134's own; sister engines carry theirs in another phase and slope. No other livery is offered.

## What differs

- The roof cooler is a plain box; its louvres are drawn, not cut. Louvres and screens are paint over the panels.
- The deck between the hood and the sill is plain; no crew or cab interior is drawn.
- The truck's springs, brake rigging and pipes are simplified, and the roof details of R134 follow R124 and R113.
- The small sign on the R20's long hood is a row of red marks, not text.
