# CD Cargo Habbillns

**Covers** - the CD Cargo Habbillns(s) bogie sliding-wall wagon (`proc-vehicle-cd-cargo-habbillns`): what it is built on, its liveries, the published figures and photo measurements it follows, its markings, the distant model, the tests and what still differs.
**Code** - `generator/cdCargoHabbillns.ts`, `generator/cdCargoHabbillnsGear.ts` (registered in `generator/czModern.ts`), the `b` and `d` glyphs in `generator/strokeFont.ts`, `test/cdCargoHabbillns.test.ts`; `assets/cd-cargo-habbillns/`
**See also** - [freight-wagons.md](freight-wagons.md) (the older Habis from vlakosimdb and the shared wagon parts), [wagons.md](wagons.md) (the `Wagon` builder), [loads.md](loads.md), [traffic.md](traffic.md), [openttd-figures.md](openttd-figures.md)

## The vehicle

A four-axle covered wagon with two aluminium sliding walls a side that open half the side at a time,
for palletised goods that must stay dry. Ostravske opravny a strojirny (OOS) built it with Tatravagonka
Poprad (underframe, bogies, paint) on Bombardier DWA Niesky drawings, with Niesky's aluminium walls:
100 wagons for CD in 2002 (type 9-135.0, `31 54 2780 000` - `099`) and 200 in 2006 (9-135.1, lettered
Habbillnss). They passed to CD Cargo when it was founded in 2007.

## The body

`cdCargoHabbillns.ts` draws body and underframe, `cdCargoHabbillnsGear.ts` the bogies, buffers and couplings. Both
sides are laid out in u = s * x, left to right as seen from outside: the wagon is turned symmetric.

- **Section**: upright panels from the foot at 1.19 m to the bend at 3.22 m, then three flat slopes up to 4.09 m, a
  shaded gap and the fixed roof beam to 4.27 m. Each half is one closed shell; the brown centre portal stands between them.
- **Sliding walls**: recessed panels of four lapped planks, eight raised posts a wall with shaded flanks, the
  two-step bottom rail, the strong bent rail under the roof, a roof rib over every post, wide end posts running
  over the roof, two lifting lugs and two bow handles a wall. The walls do not open: no freight wagon has door clips.
- **Boards**: two dark brown bays at the left end of each side with the number, the "do not hump" sign, load
  table, floor area, tare, volume and card holder. The CD logo is cut to the panels and posts it is painted over.
- **Ends**: the plate with its rim, two deep posts, three tapering beams, the hood over the roof beam's end, two stays,
  the yellow locking handles with their cranks, and on one side of each end the handrail, bent grab rod and step.
- **Underframe**: the flange in the walls' shade with cross member ends and roller brackets, the lifting rods, rope
  hooks, and the fishbelly with flange, handwheel, grab bar, openings, test plate and lettering.
- **Bogies**: the Y25 with its bowed, slotted side frame, flanges, axle box covers, coil springs, damper caps,
  Lenoir links, keels and brake hangers.

## Parameters

`livery`:

- `cdCargo` "CD Cargo" (default): `31 54 2780 112-3` of 2006 (`photo-cd-hbbillnss.jpg`, the sign above the
  number), with the keeper `54 CZ-CDC` (C with a caron) that CD Cargo's wagons carry.
- `cd` "CD (2002)": `31 54 2780 000-0`, the first of the series (`photo-w2780000-3154-...jpg`), lettered
  `54 CD` and Habbillns, the sign at the foot, the blue field round the card holder.

Both check digits are tested.

## Figures

| figure | value | source |
|---|---|---|
| length over buffers | 23.264 m (model 23.264) | parostroj.net data sheet |
| width / height | 3.038 m / 4.27 m (model 3.034 over the rails, 3.10 over the handles / 4.275) | parostroj.net |
| floor | 1.202 m (model 1.195) | parostroj.net |
| bogie centres | 17.70 m | type drawing; also painted on the fishbelly |
| tare / payload | 29.84 t / 60 t; game weight 30 t | parostroj.net |
| speed | 120 km/h empty, 100 km/h loaded; game 120 | parostroj.net |

Capacity (`capacity/railCars.ts`): 60 t of goods, lumber or cement; OpenTTD: 60 t GOOD, refits piece,
covered and express, presets the default and `cd`. Year 2007 (the CD Cargo livery), the `cd` livery 2002
(`factTable.ts`).

## Measurements

The type drawing on parostroj.net (31 px/m over the 23.264 m between the buffer heads; not free, not stored) gives the bogie
centres 17.70 m apart, the posts' pitch, the brackets' places and the fishbelly. The cameras of both 2780 photographs
were then solved together from 43 points (residuals mostly under 2 px): posts at 1.48 + k * 1.165 m,
walls out to 10.97 m, the fishbelly deep over +-5.05 m and run out at +-6.73 m, panels 1.41 to 3.11 m high. The
centre portal is exactly in the middle: it only looks off centre in perspective. The earlier 17.1 m between the
bogies came from one photograph without its lens distortion. The bogie is measured on `photo-eanos-plzen3.jpg` (347 px/m).

## Distant model

`cdCargoHabbillnsLod`: the shell over the section with the lighter roof, the boards, the logo as one field, the centre
portal, the fishbelly and the bogies; 92 triangles of 100.

## Triangles

About 15,900 in either livery, against 16,000.

## What still differs

- **No photograph of a 2780 0xx-299 lettered for CD Cargo was found**: the default livery combines the photographed 2780 112-3
  with the keeper of the CD Cargo Habbins 2770 932-6 of 2017. The "Cargo" once drawn beside the logo is gone: no photograph shows it.
- The blue field of the `cd` livery is from the works photograph of the sister 2780 001-8; graffiti hide it on 2780 000-0.
- The small print is drawn as bars, the words at the locking handles are left out.

## Tests

`test/face-cd-cargo-habbillns.test.ts`: the posts, rail, portal, boards, section, bogies and fishbelly where the
photographs show them. `test/cdCargoHabbillns.test.ts`: the registry entry, the running number's check digit, the stroke font's
lettering, per livery the length over buffers, width, height, triangle budget, no coplanar faces and the
distant model's budget. `test/worldTrains*.test.ts` (the CZ_MODERN registry is a kit-family module:
filed under `cz`, gauge, budget, z-fighting, LOD), `test/openttdIds.test.ts`, `test/factTable.test.ts`,
`test/traffic*.test.ts`. The stroke font's two new glyphs leave every other design byte-identical
(`.agents/skills/detailed-vehicle/scripts/hash.mts`, before and after).
