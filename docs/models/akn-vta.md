# AKN VTA

**Covers** - the AKN Eisenbahn's VTA two-part diesel-electric unit (LHB and ABB, 1993; `proc-vehicle-akn-vta`): the car and the unit, what makes it recognisable, how it was measured, the published figures, what still differs, and the tests.
**Code** - `generator/aknVta.ts` (series, sides, roof, paint), `generator/aknVtaFace.ts` (the front), `generator/shinkansen.ts` (the series kit), `test/aknVta.test.ts`, `assets/akn-vta/`
**See also** - [hha-dt2.md](hha-dt2.md) (LHB's metro unit on the same three-bogie plan), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/akn-vta/SOURCES.md)

## The design

18 units (VT 2.51 - 2.68) for the lines north of Hamburg, the last series of the LHB VT 2E family. One series
design (`seriesDesign`), filed with the diesel units:

| unit | what |
|---|---|
| `endCar` (default) | one part with its cab, 16.31 m over its couplers |
| `train` | the unit: two like parts back to back, 32.62 m |

A motor bogie under each cab and one shared running bogie under the joint (Bo'2'Bo', `jacobs`); a lone part keeps
its own axle of it. The one paint is VT 2.66 as photographed in July 2023; the parts are numbered 66-2 and 66-1.

## What makes it a VTA

- **Front**: upright and nearly flat with tight corners, red over white; one wide windscreen with its sun blind
  under a round-ended destination sign; a top lamp between two small dark ones; square lamp units standing off
  the white, the red lamp inside; louvred covers beside a wide coupler recess; the solid AKN letters
  underlined in red; a dark plough, its wings higher than its middle.
- **Side**: smooth (the older series are ribbed), red round the windows and white below; two red outside double doors
  under long white rails; four windows between the doors and two behind, the 2nd, 4th and 5th with an opening
  light; three blue lines over three red ones from the lamp units round the corner.
- **Roof and below**: a white upright box behind the cab with the unit's number; flat lids along the crown; a
  bent vent pipe; a smooth grey equipment box between the bogies.

## How it was measured

The windows', doors' and joint's places are one projective fit through both parts on two photographs (the second
part mirrored about the joint, 1 px root mean square), scaled by the published length. It puts the first door
over the cab bogie, where the published 12.46 m between the bogie centres puts the bogie. The face's heights
and widths are read off VT 2.62 nearly head-on, scaled by the published height of 3.55 m.

## Figures

32.62 m over the couplers, 3.03 m over the doors, 3.55 m high, wheelbase 2.1 m, wheels 870 mm, 485 kW, 105 km/h,
55.4 t (27.7 t a part), 96 seats and 124 standing (110 places a part). The unit has one engine; a part is given half
its power, so two parts coupled by hand draw what the unit draws.

## What still differs

- The bogie centres, wheelbase and wheels are those published for the FKE's VT/VS 2E of the same length.
- The conductor rail shoes of VT 2.51 - 2.57 and 2.68 are not drawn, nor the mirrors folded out.
- The bogies are the kit's. The joint is drawn as a door-sized bellows: no photograph shows it from close by.
- The roof lids' width and the exhaust's exact place are estimates; no photograph shows the roof from above.
- The body is 2.86 m wide by the head-on photograph; only the width over the doors is published.

## Tests

`test/aknVta.test.ts`: the default part and the published figures, both units over their couplers within the
gauge, the triangle budget and without coplanar faces, the shared bogie, the face's layout, the livery's lines
and the distant model's budget.
