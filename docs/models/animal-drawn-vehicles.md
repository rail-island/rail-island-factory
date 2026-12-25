# Animal-drawn vehicles

**Covers** - the twelve animal-drawn vehicles on the animal vehicle kit - four trams, four railway
vehicles, four road coaches: the kit and its `AnimalVehicleSpec`, how the team is sectioned and
hitched on rail and on the road, the trailer, the budget, the distant model, game figures,
sounds, OpenTTD, references, deviations and tests. The former horse tram is the double-deck car.
**Code** - `generator/animalVehicleKit.ts` (`AnimalVehicleSpec`, `buildAnimalVehicle`,
`buildAnimalVehicleLod`, `animalVehicleDesign`), `generator/animalTrams.ts`,
`generator/animalRail.ts`, `generator/animalRailBudweisCoach.ts`, `generator/animalRailBudweisWagon.ts`, `generator/animalRailMineTub.ts`, `generator/animalRailTrolley.ts`, `generator/animalBuses.ts`, `generator/concordCoach.ts`,
`generator/coachKit.ts` (the road coaches' wheels, fore-carriage and curved coachwork), `generator/draftAnimals.ts` (the team),
`generator/rig.ts` (`VehicleRig.team`), `generator/soundMapping.ts` (`teamSounds`),
`generator/openttdTable.ts`, `generator/factTable.ts`, `test/animalDrawn.test.ts`
**See also** - [draft-animals.md](draft-animals.md), [vehicle-rig.md](vehicle-rig.md),
[sounds.md](sounds.md), [world-trams.md](world-trams.md), [buses.md](buses.md),
[recognisable-buses.md](recognisable-buses.md) (what each road coach shows); in the game,
`docs/gameplay/trams.md`, `docs/gameplay/trains.md`, `docs/gameplay/buses.md`

## The designs

| Id (`proc-vehicle-...`) | Title | Kind | After | Size (m, car alone) | Weight, own top speed |
|---|---|---|---|---|---|
| `animal-tram-double-deck` | Double-Deck Horsecar | tram | Victor Harbor's car 4 (the former horse tram) | 6.4 x 2.0 x 3.5 | 2.0 t, 15 km/h |
| `animal-tram-closed` | Closed Horsecar | tram | the Doebeln museum's car 1 | 5.96 x 2.0 x 2.8 | 2.6 t, 15 km/h |
| `animal-tram-toastrack` | Toastrack Horsecar | tram | the Douglas Bay Horse Tramway's car 45 | 7.6 x 2.0 x 2.9 | 2.2 t, 15 km/h |
| `animal-tram-bobtail` | Bobtail Horsecar | tram | the first car of Manchester, New Hampshire (1877), of the Stephenson pattern | 4.37 x 1.9 x 2.57 | 1.6 t, 12 km/h |
| `animal-rail-budweis-coach` | Budweis-Linz Coach | rail, 1106 mm | the Ceske Budejovice - Linz horse railway's "Hannibal" (1832) | 4.24 x 1.6 x 3.35 | 1.8 t, 15 km/h |
| `animal-rail-budweis-wagon` | Budweis-Linz Goods Wagon | rail, 1106 mm | the same railway's open salt wagon (the Kerschbaum replica) | 3.86 x 2.05 x 1.68 | 1.0 t, 12 km/h |
| `animal-rail-mine-tub` | Mine Tub | rail, 600 mm | a pit-pony hauled coal tub | 1.75 x 0.9 x 1.1 | 0.35 t, 10 km/h |
| `animal-rail-trolley` | Platelayers' Trolley | rail, 1435 mm | the platelayers' hand trolleys of 502482 and 9036T, with benches for six | 2.48 x 1.68 x 1.53 | 0.45 t, 20 km/h |
| `animal-bus-knifeboard-omnibus` | Knifeboard Omnibus | road | the London knifeboard horse buses (1850s-1880s) | 4.4 x 1.9 x 3.05 | 1.4 t, 15 km/h |
| `animal-bus-stagecoach` | Concord Stagecoach | road | Abbot-Downing Concord coaches | 4.2 x 1.8 x 2.8 | 1.1 t, 20 km/h |
| `animal-bus-paris-omnibus` | Paris Omnibus | road | the Compagnie generale des omnibus cars with their imperiale | 5.35 x 2.0 x 3.6 | 2.6 t, 15 km/h |
| `animal-bus-wagonette` | Wagonette | road | an excursion wagonette / charabanc | 4.4 x 1.95 x 2.9 | 0.9 t, 18 km/h |

Every one carries the team's two parameters (`animal`, `team`; [draft-animals.md](draft-animals.md)):
any of the six species, in the counts it is put to; a tram or railway vehicle also `none`, the
trailer coupled behind. A road coach's default team is a pair, everything else one horse.

## The kit

A design module states one `AnimalVehicleSpec` per vehicle - its kind, catalog fields, palette,
weight and own top speed, the hitch, where the driver holds the reins, the body (and a road
coach's fore-carriage and king bolt), its rolling wheels, its distant model and its references -
and exports `buildAnimalVehicle(spec, p)` and `buildAnimalVehicleLod(spec, p)` under its own names
(the JS model imports build functions by name). `animalVehicleDesign` gives the design its
parameters and its game figures (`teamGame`). Every design's catalog fields carry
`traction: "animal"` (`HORSECAR_CATALOG`, `ANIMAL_COACH_CATALOG` and its wagon group,
`ANIMAL_BUS_CATALOG`), which files it under the Animal chip of the site's Trains, Trams and
Road vehicles rows and the game's Animal picker pill ([export.md](export.md),
[../site/catalog-site.md](../site/catalog-site.md)).

### Rail and tram: the team a section ahead

The car is `section0`, the team `section1`, hinged at the car's draw hook (`hitch`) with no joint
- an articulated car whose front section is the team. The team stands on two lone supports
(`axleAt`) under its rear row's hind legs and its leaders' forelegs, so the game sets it on the
track's centre line and at the track's height wherever it is; the car rides its own wheelsets.
The rig's `team` is `{ section: 1, rehitchable: true }`. With the team `none` the vehicle is one
rigid car with neither sections nor gait.

### Road: the team and fore-carriage tow the body

A road coach is a semi-truck's two sections: `section0` is the team with the fore-carriage (the
front axle and its wheels on the turntable, the splinter bar and the pole), `section1` the body
with the rear axle, hinged at the turntable's king bolt (`kingpin`). The rig steers two empty nodes,
`wheel-front-left` and `wheel-front-right`, under the leaders' forelegs, its wheelbase back to the
king bolt: the game steers the team on its quarter mark and drags the body behind it as it drags
a semi-trailer. The rig's `team` is `{ section: 0, rehitchable: false }`.

A coach's body side is a `Skin` (`coachKit.ts`): a half width by height plus one by length, so the
side bulges both ways yet every cell between the breaks is flat, and `laid`, `panel`, `opening` and
`letters` cut panels, reveals, scrolls and inscriptions along those breaks to lie on it exactly.
Whatever hangs lower than the front wheels' tops stays outside the ring they sweep about the king bolt
(the stagecoach excepted: its reaches run to the bolt and its large front wheels meet the body past about 30 degrees, as on the real coach).

## Budget

At most **10,000 triangles for the vehicle and its team's budget on top** - 5,000 an animal alone or
in a pair, a bigger team's animals 10,000 together (`animalBudget`; at most 20,000 in all) - at
every species and team (`test/animalDrawn.test.ts`): the body keeps to about 6,000 (the double-deck and
toastrack trams to about 9,000 and 8,000, a road coach with its fore-carriage to 8,300), the animals
are drawn lighter in a team of three to six (`detailFor`; [draft-animals.md](draft-animals.md)). The distant model is the body's
boxes and the team's (`teamLod`), at most 500.

## Game figures, sounds and OpenTTD

The figures are derived per variant from the species table ([draft-animals.md](draft-animals.md)):
the team's power and weight, the species' pace as top speed, lowered where the power does not hold
it up a 5 % grade. The sounds are the team's (`teamSounds`, [sounds.md](sounds.md)): the hoof beat
as the engine, the species' call on the player's Horn, a tram's bell on departure; the trailer is
silent but for a tram's bell. Each has an OpenTTD entry (a passenger tram, train or road vehicle,
or a goods wagon) whose presets are the default, a pair or four-in-hand and the trailer.

## References and deviations

Each design's photographs and published figures are in `assets/<name>/SOURCES.md`; the weights
and seat counts are estimates (approx.). What each tram shows of its prototype is in
[recognisable-trams.md](recognisable-trams.md); their bowed dashes, roofs and lettering are drawn with
`generator/horsecarParts.ts`. The trams all run on standard-gauge treads, the Douglas
car's 914 mm gauge noted only in its sources. A road coach's front wheels are sized so the rear
wheel's turn is a whole number of quarter turns of theirs (`rollAll`: one clip rolls both), so
they differ slightly from the photographs. The platelayers' trolley (`animalRailTrolley.ts`,
`test/face-animal-rail-trolley.test.ts`) is a thin flat platform - two plain sheets with one crosswise joint
in a shallow steel edge - over black frame bars and eight-hole flanged wheels clear below its sides, after two
hand-pushed trolleys; its benches, handbrake and hitch are the model's own. The mine tub
(`animalRailMineTub.ts`, `test/face-animal-rail-mine-tub.test.ts`) follows the tubs of Bottrop and Lengede: upright sides turning
into a trough-shaped bottom, a rim band, slanting handles, a deep riveted plate frame, a humped buffer plate with ring and hook,
ribbed wheels; its frame plates stand wider than the 600 mm original's and stout axle housings reach out to the standard-gauge
wheels. The Budweis-Linz goods wagon (`animalRailBudweisWagon.ts`, `test/face-animal-rail-budweis-wagon.test.ts`)
is the salt wagon rebuilt at Kerschbaum: low sides of eleven stakes leaning outward to a round rail, two boards inside them, ends
open but for an iron bar, four spoked wheels close together under the middle, cross beams, longitudinal beams and double bolsters
between them and the deck, a long bent brake lever on the left. Its body is set out 0.12 m a side so that it overhangs the
standard-gauge wheels as the original does its 1106 mm ones; the draw iron on the end chain is the model's own.
The Budweis-Linz coach (`animalRailBudweisCoach.ts`, `test/face-animal-rail-budweis-coach.test.ts`) is "Hannibal":
a body whose belly is one arc, hung on straps from four heavy C-springs that stand on the frame's beams, and at each end
an outside seat under a leather hood that flares up and out to its lip, with a sagging apron before it. Heights follow a
side drawing; the body is 5 % and the hoods 15 % shorter than drawn, so that the coach keeps its length over couplings. The paired horses' collars touch a little in the
pair; any species may pull any vehicle, so some pairings are unhistorical by design.

## Checking

`pnpm exec vitest run test/animalDrawn.test.ts`: the species, hitches, parameters and derived
figures, and every vehicle at its default, each species' biggest team, a single elephant and the
trailer - rig, supports, gait, budget, distant model and sounds. Render one with
`pnpm exec tsx generator/renderGlbThumb.ts proc-vehicle-animal-tram-closed out.png side`.
