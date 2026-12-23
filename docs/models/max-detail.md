# Max detail of vehicles

**Covers** - the vehicles' close-up level above full detail: where it lives, its budget, its kit, the CD 163, how to add one
**Code** - `generator/maxModels.ts`, `generator/maxKit.ts`, `generator/cd163Max.ts`, `src/modelModule.ts` (`previewUrl`)
**See also** - [lod.md](lod.md) (the other levels), [js-format.md](js-format.md), [vehicles.md](vehicles.md) (the CD 163), [trees.md](trees.md) (the trees' own max level)

A proof of concept, on one vehicle: the CD 163 / 363. It is an addition. The full
model (up to 16,000 triangles for a locomotive) and the low level of 100 triangles
stay as they are, and **the game does not use the max level**.

## Where it lives

A vehicle's max level is listed in `MAX_MODELS` (`generator/maxModels.ts`) by model
id, not on its design. So a design's JS model, meta entry, build facts and
thumbnail do not change when it gains one, and no meta file names it.

- `pnpm build:models` checks each max model's budget and coplanar faces, then writes
  `export/js-max/<id>.js`. The module exports `buildMax(THREE, params)`,
  `maxTriangleBudget` and `params`, the same parameters as the design's.
- The catalog record (`catalog.json`, which only the site reads) carries
  `maxDetail: true` and `maxJsUrl`. The model page then offers *Max detail*, and the
  file is fetched only when that is chosen.
- `pnpm dev` bundles it on request (`devExport.ts`, `devMaxJs`).

## Budget

At most **100,000 triangles** for a vehicle. The CD 163 aimed at 80,000 and has
91,900 to 94,500, depending on the livery:

| Part | Triangles |
|---|---|
| Bogies | about 33,000 |
| Two cabs: faces, buffers and hoses, doors, interior | about 31,000 |
| Roof equipment | about 12,500 |
| Body, roof, ribs, louvres | about 10,500 |
| Underframe | about 5,000 |

## The kit

`MaxBuilder` extends the usual mesh builder with `smooth(degrees, fn)`: the normals
of what `fn` draws are averaged where faces meet at less than that angle, so a
cylinder of 16 sides reads round while its edges stay sharp. All other models keep
flat faces. `maxKit.ts` holds the shapes: `lathe`, `drum`, `pipe` along a `curve`,
`spring` (a real coil), `plate` and `frame` (bevelled), `wall` with openings,
`recess`, `cutout`, `bolt`. The number of sides falls with the radius.

A wall with openings cuts at every colour boundary (`rows`), so any livery of the
full model works without extra data.

## The CD 163

It is drawn on the full model's own dimensions (the exported constants of
`cd163.ts`), so both have the same size, bogies, pantograph linkage and clip. Added
over the full model: open windows with a furnished cab behind see-through glass;
doors, hinges, handles and footholds let into the wall; mirrors; round ribs that
stop at the portholes; all 296 shutter blades; cooler blades; bolted lamp housings
with reflectors; wiper arms; ladders of open grating; the hook and screw coupling,
brake hoses with their cocks and the jumper cable; spoked wheels, axle boxes, coil
springs, dampers, brake blocks and sand pipes; ribbed insulators, horns, the main
breaker; small painted markings.

Shapes not visible on the photographs are plausible, not measured: the cab's
interior, the traction motors and the inner brake gear.

## Adding one

1. Write `generator/<name>Max.ts` with an exported build function that takes the
   design's parameters.
2. Add it to `MAX_MODELS`.
3. Run `pnpm test maxModels`: it checks the budget, flicker, that size, rig and clips
   equal the full model's, and the JS file.
