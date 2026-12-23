# Steam locomotives in a few measures

**Covers** - the parametric steam generator (`steamEngineSpec`, `steamTenderSpec`) and the steam designs of the eight-country plan drawn with it: the layout it derives, its couplers and tenders, its guards, and the designs.
**Code** - `generator/steamWorld.ts` (`WorldSteam`), `generator/worldSteamLocos.ts` (`WORLD_STEAM`, `WORLD_STEAM_DESIGNS`), `generator/deSteam01.ts`, `generator/deSteam01Parts.ts`, `generator/deSteam01Tender.ts` (the DRG 01), `generator/deSteam52.ts` (the DR 52), `generator/deSteamP8.ts` (the Prussian P 8), `generator/cnQj.ts` (the China Railways QJ), `generator/cnSy.ts` (the CR SY), `generator/cnJs.ts` (the CR JS), `generator/nl3700.ts` (the NS 3700), `generator/gwrCastle.ts` (the GWR Castle), `generator/lmsBlackFive.ts` (the LMS Black Five), `generator/br9f.ts` (the BR 9F), `generator/steamLoco.ts`, `generator/lnerA3.ts` (the LNER A3), `generator/lodSteam.ts`
**See also** - [steam-locomotives.md](steam-locomotives.md) (the kit), [jnr-locos.md](jnr-locos.md), [germany-trains.md](germany-trains.md)

The steam kit draws a locomotive from a `LocoSpec`: boiler, chimney, domes, running
boards, frames, cab, firebox, deflectors, running gear, lamps and numbers, all in source
metres. `WorldSteam` states a tender engine in a few measures and derives the spec:

- **Axles.** `lead`, `coupled`, `trail` and their diameters lay the wheels out from the
  front buffer heads: the leading axles 1.15 m in, the drivers 0.2 m apart, the trailing
  axles behind the firebox. The cylinders stand over the leading truck (ahead of the
  drivers without one); the main rod drives the middle driver.
- **Boiler and cab.** The boiler's centre rises with the drivers (at least 2.5 m); the
  chimney, domes and cab roof stop at `top` (4.65 m on the UIC gauge). A round or
  `belpaire` firebox stands under the cab's front.
- **Deflectors.** `wagner` (large plates beside the smokebox), `witte` (small ones on
  it) or `none`.
- **Couplers.** `buffers` (beams with buffers and the kit's lamps) or `knuckle` (an
  automatic coupler front and rear, a drawbar to the tender).
- **Tender.** Its length, four axles on two bogies or a rigid row, the wheel diameter.
  A rigid row stands 1 m in from the ends; where that would bring the wheels closer
  than 0.3 m between treads (a short two-axle tender), it is centred at that pitch.

`noValveGear` and `noCab` draw an early engine; the Rocket's entry gives only its title
and parameters, its engine and tender are drawn by `generator/rocket.ts`
([uk-trains.md](uk-trains.md)). On a narrow gauge the
buffer beams and the outside cylinders come in with the running boards' half width.
The generator keeps clear of two heights where the kit's own parts stand: a running
board at 1.6 m (the valve gear's top) moves to 1.62 m, and a boiler whose saddle would
end at 1.29 m (the cylinder block's top) grows by 2 cm.
A design is the engine and its tender as `unit` (`locomotive`, `tender`), with an
optional `livery` that swaps the paint and number. The kit's smokebox saddle is 1.5 r
wide, so a boiler radius whose saddle would lie on the frame plates' faces (0.69 -
0.8 m) throws: choose 0.83 m or more, or 0.68 m or less.

## The designs

| id | country | wheels | drivers | deflectors | tender |
|---|---|---|---|---|---|
| `proc-vehicle-drg-01` | Germany | 2'C1' | 2.0 m | Wagner | four axles |
| `proc-vehicle-dr-52` | Germany | 1'E | 1.4 m | curved, on the smokebox | four axles (tub) |
| `proc-vehicle-kpev-p8` | Germany | 2'C | 1.75 m | none (small Wagner in DR black) | four axles |
| `proc-vehicle-sncf-241p` | France | 2'D1' | 2.02 m | Wagner | four axles |
| `proc-vehicle-sncf-141r` | France | 1'D1' | 1.65 m | none | four axles |
| `proc-vehicle-ns-3700` | the Netherlands | 2'C | 1.85 m | none | three axles (own spec, `nl3700.ts`) |
| `proc-vehicle-renfe-141f` | Spain | 1'D1' | 1.56 m | none | four axles |
| `proc-vehicle-renfe-242f` | Spain | 2'D2' | 1.9 m | Wagner | four axles |
| `proc-vehicle-lner-a4` | the United Kingdom | 2'C1' | 2.03 m | none | four axles (own spec, `lnerA4.ts`) |
| `proc-vehicle-lner-a3` | the United Kingdom | 2'C1' | 2.03 m | none; German type in BR green (own parts, `lnerA3.ts`) | four axles |
| `proc-vehicle-gwr-castle` | the United Kingdom | 2'C | 2.045 m | none | three axles (own spec, `gwrCastle.ts`) |
| `proc-vehicle-lms-black-five` | the United Kingdom | 2'C | 1.83 m | none | three axles (own spec, `lmsBlackFive.ts`) |
| `proc-vehicle-br-9f` | the United Kingdom | 1'E | 1.52 m | BR's own | three axles (own spec, `br9f.ts`) |
| `proc-vehicle-rocket` | the United Kingdom | A1 | 1.435 m | none | two axles |
| `proc-vehicle-ir-wp` | India | 2'C1' | 1.7 m | none | four axles |
| `proc-vehicle-ir-wg` | India | 1'D1' | 1.56 m | none | four axles |
| `proc-vehicle-eir-fairy-queen` | India | 1A1 | 1.83 m | none | two axles |
| `proc-vehicle-dhr-b-class` | India | B | 0.66 m | none | none: a saddle tank engine (`generator/inDhrB.ts`) |
| `proc-vehicle-cr-qj` | China | 1'E1' | 1.5 m | curled, ribbed | six axles |
| `proc-vehicle-cr-sy` | China | 1'D1' | 1.37 m | none | four axles (narrowed rear) |
| `proc-vehicle-cr-js` | China | 1'D1' | 1.37 m | none (its own module, `generator/cnJs.ts`; [china-trains.md](china-trains.md)) | four axles, two bogies |

The DRG 01 is not derived: `generator/deSteam01.ts` draws the engine and `deSteam01Tender.ts` its 2'2' T 32 tender
from the dimensioned DEWAG drawing and photographs of 01 118 with its original boiler: the domed door with its
handwheel and eight dogs, the Wagner plates bent in at the top, one-piece cylinder casings, red wheels and fluted
rods under the red link carrier, and the tender's cut rear corners with their hatches. It draws its body, slide
bars, rods and truck frames itself through the kit's `extras`, `ownSlideBars`, `rodShape`, `treadMat` and
`ownTruckFrames`; the distant model reads a plain spec (`drg01LodSpec`).

The DR 52 is not derived either: `generator/deSteam52.ts` states the DR's rebuilt 52.80 (52 8154 as it runs
today) and its 2'2' T 30 tender from a side-on photograph measured at 49.9 px/m against the published 22.975 m
over buffers and 19.0 m wheelbase - the 50E boiler on 3.15 m with its long smokebox, the curved smoke
deflectors standing off the smokebox's flanks (thin sheets with a round rear end and a turned-in top), the
mixing preheater's box ahead of the chimney and its vessels on the running board, the feed dome, two sand boxes
either side of the round steam dome, the dark plate frames with red top edges and horn guides, the plain cab
with its open entrance and oval front windows, and the tub tender: a round-bottomed tank whose ends round up
in side view and whose rear corners round in plan, the coal box on its front half, pressed red truck side
frames outside the wheels (`drawOnTruckFrame`). Its distant model draws the deflectors as flat plates and the
tub as a prism of its middle section.

The Prussian P 8 is not derived either: `generator/deSteamP8.ts` states the engine and its Prussian 2'2' T 21.5
tender from 38 3650's side-on photograph (52.8 px/m) and the published figures (18.585 m over buffers, axles
2.2 + 1.57 + 2 x 2.29 m, 15.565 m with the tender) - the boiler on 2.8 m with its long smokebox and tall chimney,
the small feed dome, the round dome, sand box and second dome (round caps drawn by the module, the kit's domes in
the distant model), the feed-water heater's drums on the running boards, the high running board on 1.9 m sweeping
down to the buffer beam, the outside cylinders between the bogie's axles driving the middle coupled axle, the cab
with its pointed "Windschneide" front (two faces meeting 0.32 m ahead of the side sheets, a round-topped window in
each, the roof following them) drawn by the module, and the tender's tank with its diagonal seam, the flared coal
rails and the round tool box across its rear wall. Both liveries share the shape; DR black adds the small Wagner
plates beside the smokebox (38 1772), KPEV green (2455 Posen) has none and carries Posen's brass plate on the
smokebox. Its distant model draws the cab as a prism from the middle of the pointed front.

The China Railways QJ is not derived either: `generator/cnQj.ts` states QJ 2204 and its six-axle tender from
the dimensioned works diagram (16,140 mm, measured at 83 px/m on a 3x copy) and photographs (29,181 mm with the
tender) - the boiler on 3.02 m, the long casing along its top over the feed-water heater, the big deflectors
whose ribbed plates curl in over the smokebox (sheets swept through stations, their front corner rounded), the
red front plate with the emblem, the red beam and slatted pilot, the knuckle couplers, the running board on 2.6 m
with its white edge, white bands and tyres, and the tender's tall box with the coal space's step and two
three-axle bogies. Its distant model draws the deflectors as flat plates and the casing as a long dome
([china-trains.md](china-trains.md), "The QJ's body").

Each design's published figures and photographs are in its `assets/<name>/SOURCES.md`;
the layout is the class's in proportion, not to the centimetre.

The CR SY is not derived either: `generator/cnSy.ts` states the engine and its sloped-back tender from SY 1702's
side-on photograph fitted to the published 4.42 m driving wheelbase and 21.643 m over both
([china-trains.md](china-trains.md), "The SY's body").
