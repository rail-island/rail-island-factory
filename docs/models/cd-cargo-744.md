# CD Cargo 744.1 EffiShunter

**Covers** - the CD Cargo 744.1, CZ LOKO's EffiShunter 1000 diesel-electric hood locomotive: what it is built on, its figures and their sources, the measurements that matched it to the type drawing and the photographs, its distant model and what still differs.
**Code** - `generator/cdCargo744.ts` (`CD_CARGO_744_DESIGN`, registered in `generator/czModern.ts`); `assets/cd-cargo-744/`
**See also** - [small-diesels.md](small-diesels.md) (the CKD 740 / 742 / 743 hood locomotives and `smallDieselKit.ts`), [diesel-locos.md](diesel-locos.md), [cz-electrics.md](cz-electrics.md) (`czElectricKit.ts`'s shell), [lod.md](lod.md)

## The model (`proc-vehicle-cd-cargo-744`)

`generator/cdCargo744.ts`, "CD Cargo 744.1 EffiShunter": the Bo'Bo' diesel-electric hood locomotive
CZ LOKO has built at Ceska Trebova since 2016 (the prototype 744 101; CD Cargo's series from 2019) for
heavy shunting, industrial sidings and light line freight, in CD Cargo's blue as **744 111-6**.
No parameters: one livery, one unit. The hoods and the cab are `czElectricKit.ts`'s lofted `shell`; all
else is the module's own geometry.

- **The hoods**: wholly light blue, 1.84 m wide, 3.25 m high, the noses bevelled back at the corners and
  rolled over to the top: the framed top lamp, the hatch with the CD emblem, the number, two horns. The
  sides carry door seams, louvres, the intake screen, the slope's vents and warning triangles.
- **The guards**: dark blue sheets with white-edged cut-outs, standing on the walkways' edge 0.56 m off the
  hood (which shows through them), "Cokoliv Kamkoliv" on their foot, the white handrails over them.
- **The cab**: dark blue, plain below one glazed band of three leaning panes, the CD emblem with "Cargo",
  the UIC number on the grey board under it; each end has the windscreen in one half and the walkway's
  door in the other; a thin roof drawn out into visors, the white air conditioner.
- **The ends**: slim lamp units pointed toward the middle, the dark shield over the coupling, railings,
  rectangular buffers, brake hoses, a bowed dark plough blade with a yellow lip.
- **The frame and running gear**: the frame steps up over the bogies and once more over their springs;
  ladders at both ends; the bogie's yoke dips between the axles, where a tall coil carries the body, with
  two coils either side of each axle; the fuel tank between the bogies.
- **The exhaust** behind the cab, right of the middle, with the smoke emitter on its mouth.

Game properties: 80 t, 895 kW, 100 km/h. No capacity entry (a locomotive, `generator/capacityTable.ts`);
OpenTTD: a `loco(RAIL)` with the default preset; facts: Czechia, CZ LOKO, 2016.

## Figures and sources

| figure | value | source |
|---|---|---|
| length over buffers / over frame | 16.40 m / 15.10 m | CZ LOKO type drawing, cs.wikipedia |
| width | 3.06 m | type drawing (end view), cs.wikipedia |
| height | 4.28 m (over the roof unit) | type drawing; cs.wikipedia gives 4.173 m |
| bogie centres, wheelbase, wheels | 8.50 m, 2.40 m, 1,100 mm | type drawing |
| weight, power, speed | 80 t, 895 kW (CAT C32B), 100 km/h | CZ LOKO product sheet |

The product sheet (the maker's copyright) is not stored; its figures and the measurements are listed in
`assets/cd-cargo-744/SOURCES.md`.

## Measurements

- **Photographs**: the cameras of eight photographs of 744 110, 111, 113 and 120 were fitted together from
  the wheelsets, buffers, cab corners, hood edges and handrail feet, holding the figures above; the model
  projected through each camera lies on the photograph to about 2 - 5 cm. The dimensions stand as comments
  at the head of `generator/cdCargo744.ts`.
- **Type drawing** (side about 111 px/m, end about 192 px/m, a 400 dpi rendering): the hoods' and the cab's
  outline, the roof, the windows' heights and the fuel tank agree with them.

## Distant model

`cdCargo744Lod`: `lodLocos.ts`'s `locoLod` with the shells of the hoods and the cab, the cab's windows,
the long hood's guards as bands, the frame, the roof, the tank and the bogies: 86 triangles.

## What still differs

- The CZ LOKO and EffiShunter badges, the depot's name and most small markings are left out.
- Not seen in the photographs, so guessed: the roofs of the hoods from above, the inner side of the bogies
  and the underside.
- The type drawing shows guards of another pattern; the model follows CD Cargo's units.

## Tests

`test/worldTrains*.test.ts` (the kit families' sweep, `test/worldTrainsSuite.ts`: no z-fighting, gauge,
budget, 16.4 m over the buffers, the LOD), `test/openttdIds.test.ts` and `test/face-cd-cargo-744.test.ts`
(the features that name the type).

`test/cdCargo744.test.ts` checks the hand-written prism rings: MeshCore's `prism` and `cap` want a
ring wound counter-clockwise seen from above, and the frame's rings were wound the other way, so their
walls faced inwards and the game (which culls back faces) showed a hole between the hoods and the
bogies while the offline thumbnail, which does not cull, looked whole. The module now winds every such
ring through `upward`, closes the frame underneath, and the test checks that the frame's sides face
out along the whole length, that the frame is closed below and that the cab roof's edges face out.
Look at the model with `renderGlbThumb(..., { cull: true })` to see it as the game does.
