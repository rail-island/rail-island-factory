# Pioneer Zephyr

**Covers** - the Burlington's Pioneer Zephyr (`proc-vehicle-pioneer-zephyr`, Budd 1934): the cars and the train as `unit` values, the measures taken from the 1934 drawing, the two round-end hulls, the corrugated sheathing, the articulation, the distant model, deviations and tests.
**Code** - `generator/pioneerZephyr.ts` (`PIONEER_ZEPHYR`, `pioneerZephyr`, `zephyrTrain`, `ZEPHYR_LENGTH`), `generator/pioneerZephyrEnds.ts`, `generator/pioneerZephyrShell.ts`, `generator/usTransit.ts` (`drawCar`, `carLodBody`, `truckSpec`), `generator/carbodyKit.ts`, `generator/sliceBody.ts`, `test/usTransit.test.ts`, `test/pioneerZephyr.test.ts`, `test/face-pioneer-zephyr.test.ts`, `assets/pioneer-zephyr/`
**See also** - [us-transit.md](us-transit.md), [us-carbodies.md](us-carbodies.md), [vehicle-rig.md](vehicle-rig.md), [loading-gauge.md](loading-gauge.md), [lod.md](lod.md)

## The design

| `unit` | what | length | triangles |
|---|---|---|---|
| `powerCar` (default) | the power car: shovel nose, cab, engine room under the cowl, railway post office, storage mail | 22.60 m from the tip | about 13,900 |
| `coach` | baggage and express, the buffet-grill, the entrance, the 20-seat smoking compartment | 17.60 m | about 9,700 |
| `observation` | the 40-seat compartment, the entrance, the 12-seat lounge with its round end | 19.80 m to the tail | about 13,400 |
| `train` | the three cars articulated on two Jacobs bogies | 60.00 m | about 31,700 (16,000 a car at most) |

Each car's length is its span between the joint planes (the power car from its pilot's tip,
the observation car to its tail): the Railway Age drawing's 13 ft 6 in from the tip to the
motor truck, 60 ft 8 1/2 in to the first Jacobs bogie, 57 ft 8 in between the Jacobs bogies,
53 ft 7 in to the rear truck and 11 ft 5 in beyond it - 197 ft over the train, as published
(assets/pioneer-zephyr/SOURCES.md). The section is the published 9 ft 1 in wide; the power car's cowl over the engine room rises to 3.77 m and falls to the 3.48 m
roof 8.6 - 10.2 m behind the tip. The motor truck has 36 in wheels, the others 30 in, all on 8 ft.

Game properties: 42, 26 and 26 t (the train 94 t, published 208,061 lb), the Winton 201-A's
600 hp (447 kW) on the power car and the train, 180 km/h.

## The two round ends

The nose and the lounge end are hulls of their own (`generator/pioneerZephyrEnds.ts`,
`makeHull`): at every height the car's section rounds in plan as an ellipse, set back by the
end's side profile (`NOSE_SHAPE`, `TAIL_SHAPE`), and the last column is the straight body's own
slice, so the hull closes on the body without a seam. A point is (q, y): q 0 on the centre
line, 1 where the side starts, 2 at the joint. Everything on an end is laid on that surface.

**The nose** (3.05 m, `zephyrNose`) has no flat front. Over the raked pilot, whose foot rises
in an arch to the skirt, come three bold ribs; the smooth face with the red-bordered
**BURLINGTON ROUTE** plate and **9900** on each side; four panes a side round a broad centre
post, the engineman's two front ones with an opening sash; the two arched **grilles**, an open mesh
of level slats and thinner uprights in a stainless rim; and the big round **headlight** standing out
over them, its housing tapering back into the cowl. The marker lamps are green.

**The lounge end** (3.00 m, `zephyrTail`): the flutes and the belt run round to a smooth blank
panel, over them one tall band of glass (an end window and two long curved ones a side), a
smooth dome with the single 1934 lamp on top, and a chin tucked under the belt. The name
**BURLINGTON-ZEPHYR** starts on the straight side and runs on round the curve (`NAME`).

## The bodies and their sheathing

Between the ends every car is the carbody kit's slice body on one section (`SEC`); the coach
and the observation car are `CarDef`s of the US car builder (`drawCar`, us-transit.md).
`generator/pioneerZephyrShell.ts` holds what they share: eight flutes from the belt to the sill
(`FLUTES`), the fine belt ribs, the skirt's and the roof's corrugations, each rib three long quads
(shade, crest, shade) running the whole car (`sideSheath`). A flute stops only at a door that
opens, and the middle two for a lettering panel (`letterPanel`); doors that never open are seams
over the running flutes. The cowl is corrugated only low on its flanks. The trucks
(`zephyrTruck`) are shrouded except the motor truck, over which the skirt is plain.

## The train and single cars

`zephyrTrain()` lays out the three cars front to back, centred. As a train they are three
sections (`articulate`) hinged at the joint planes, the power car's motor truck and the
observation car's rear truck under the ends and a Jacobs bogie under each joint, carrying both
sections: four supports. The joint covers follow the body's section. A single car stands on
its own: it has its own truck 2.20 m inside each joint plane, the diaphragm and a knuckle
coupler there, and the skirt cut over those trucks instead.

## Low level of detail

`pioneerZephyrLod`: the power car's unit body takes the nose's profile and plan as its front
end, the windscreen as its window and the cowl as a roof part; the trailers use the car
builder's `carLodBody`. About 90 triangles a car, under 300 for the train.

## Deviations

- Heights lie between the 1934 drawing and the restored train's photographs, which differ by
  about 0.1 m (assets/pioneer-zephyr/SOURCES.md): the cowl is 3.77 m high, published 3.69 m.
- The plate reads BURLINGTON ROUTE in capitals (the stroke font has no small letters), and the
  grilles have about half the real mesh's bars.
- A power car standing alone shows two red tail lamps at its rear, which the real one had not.
- The joint covers are about half the drawing's width, to keep the joints.
- The cars' interiors beyond the generic cabin (the railway post office, the buffet, the
  lounge's chairs) and the engine are not drawn; the side door and window positions follow
  the drawing to about 0.2 m.
- The later twin headlights, the tail's lamp fin and PIONEER ZEPHYR lettering and the fourth car of
  1935 are not modelled: the model is the train as delivered in 1934.

## Checking

`pnpm exec vitest run test/usTransit.test.ts test/pioneerZephyr.test.ts test/face-pioneer-zephyr.test.ts`: every unit inside the
US gauge and the budget without coplanar faces, each car at its length on two supports, the
train's three sections on four supports; the nose's tip, belt, window band and cowl where the
drawing puts them; the hull closing on the body; deterministic bytes. The doors, cabins and
supports are also checked by the generic suites.
