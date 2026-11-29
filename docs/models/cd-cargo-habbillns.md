# CD Cargo Habbillns

**Covers** - the CD Cargo Habbillns(s) bogie sliding-wall wagon (`proc-vehicle-cd-cargo-habbillns`): what it is built on, its liveries, the published figures and photo measurements it follows, its markings, the distant model, the tests and what still differs.
**Code** - `generator/cdCargoHabbillns.ts` (registered in `generator/czModern.ts`), the `b` and `d` glyphs in `generator/strokeFont.ts`, `test/cdCargoHabbillns.test.ts`; `assets/cd-cargo-habbillns/`
**See also** - [freight-wagons.md](freight-wagons.md) (the older Habis from vlakosimdb and the shared wagon parts), [wagons.md](wagons.md) (the `Wagon` builder), [loads.md](loads.md), [traffic.md](traffic.md), [openttd-figures.md](openttd-figures.md)

## The vehicle

A four-axle covered wagon with two aluminium sliding walls a side that open half the side at a time,
for palletised goods that must stay dry. Ostravske opravny a strojirny (OOS) built it with Tatravagonka
Poprad (underframe, bogies, paint) on Bombardier DWA Niesky drawings, with Niesky's aluminium walls:
100 wagons for CD in 2002 (type 9-135.0, `31 54 2780 000` - `099`) and 200 in 2006 (9-135.1, lettered
Habbillnss). They passed to CD Cargo when it was founded in 2007. The model is a **draft** (not in
`generator/catalogModels.json`).

## Built on

The freight wagons' `Wagon` builder (`wagonParts.ts`: boxes in model coordinates with centre 0, the
Y25-style `freightBogie`, `drawGear` with standard buffers and screw coupling, `letters`) and
`boldText` (`freightWagonParts.ts`); the distant model on `freightWagonLod` (`lodSteam.ts`). No kit
behaviour changed; the stroke font gained the `b` and `d` the class lettering needs (additive: every
other design hashes the same, see "Tests").

- **Body**: one convex section swept along each half - the walls' foot at 1.20 m, vertical walls to the
  spring line at 3.42 m, quarter-ellipse roof arcs to the crown at 4.20 m and the fixed roof beam to
  4.27 m - from the centre portal (red-brown, 0.24 m) to 10.55 m, where the **end hood** begins: the walls
  and arcs run on as a 0.1 m rim with a red-brown lip to 10.98 m, and the dark end plate stands 0.4 m
  back inside it, with two posts, three beams, the two diagonal stays and the roof hood over the crown.
- **Sliding walls**: per wall nine bays between profile posts (end posts wider), the light bottom and top
  rails, four flutes of the profiled sheet, a rib over the roof arc above every post, the locking handle
  on the end post and four roller brackets under the foot; the walls' running rail along the sole bar.
- **Underframe**: sole bars, the fishbelly between the bogies (0.45 m deep under the rail over +-6.6 m,
  tapering to the sole bar by +-7.4 m) with its bottom flange, centre sill, bolsters and cross members,
  two brake cylinders, distributor, load sensor, reservoir and brake pipe, the red handbrake wheel on
  each side (turned symmetric: +2.7 m on the +z side), steps and yellow handrails at the corners, the
  yellow signal brackets.
- **Running gear**: two Y25 bogies (1.8 m wheelbase, 920 mm wheels) at +-8.55 m.

## Parameters

`livery`:

- `cdCargo` "CD Cargo" (default): the keeper `54 CZ-CDC` (C with a caron) and the CD logo with "Cargo"
  beside it in the logo's blue.
- `cd` "CD (2002)": as delivered and as photographed in 2007 - keeper `54 CZ-CD` and the CD logo alone.

Both carry the running number `31 54 2780 112-3` (Commons photograph, Szolnok 2007; the UIC check digit
is tested) and the class lettering `Habbillnss`.

## Figures

| figure | value | source |
|---|---|---|
| length over buffers | 23.264 m (model 23.264) | parostroj.net data sheet |
| width / height | 3.038 m / 4.27 m (model 3.09 with handles and rails / 4.285 with the end hoods) | parostroj.net |
| floor | 1.202 m (model 1.20 - 1.205) | parostroj.net |
| bogie centres | 17.1 m | measured (below) |
| tare / payload | 29.84 t / 60 t; game weight 30 t | parostroj.net |
| speed | 120 km/h empty, 100 km/h loaded; game 120 | parostroj.net |

Capacity (`capacity/railCars.ts`): 60 t of goods, lumber or cement; OpenTTD: 60 t GOOD, refits piece,
covered and express, presets the default and `cd`. Year 2007 (the CD Cargo livery), the `cd` livery 2002
(`factTable.ts`).

## Measurements

On the near side-on `photo-cd-hbbillnss.jpg` (1280 px) a 1-D projective fit through the wall ends
(taken at +-11.0 m) and the right bogie's 1.8 m wheelbase gives 46 px/m at the far end, 54 at the centre
and 64 at the near end; the near bogie's wheel (920 mm, 55 px) agrees. Measured: bogie centres -8.52 and
+8.60 m (17.1 m apart; the left bogie's wheelbase comes out 1.69 m), the posts 1.1 - 1.25 m apart (nine
bays a wall), the roof ribs over the posts, the fishbelly's deep part -6.9 to +6.3 m (taken symmetric,
+-6.6), the handbrake wheel +2.7 m, the logo +2.9 to +5.2 m and 1.63 to 3.10 m high, the two label boards
in the first two bays of the -x wall. Heights at the near end (60 px/m, rail at 575 px): roof 4.30 m,
the walls' top rail 3.37 m, the walls' foot 1.17 m, the shallow sole bar's foot 0.88 m, the fishbelly's
foot 0.45 m. The end wall and its frame were measured on `photo-w2780000-3154-stat-ctrebova2006-11.jpg`
(about 113 px/m at the end): beams at 2.0, 2.7 and 3.1 m, the stays from +-0.15 m under the roof hood to
+-0.8 m at 2.2 m, the roof hood +-0.6 m wide from 3.96 m.

## Distant model

`cdCargoHabbillnsLod`: the shell over the section (red-brown sill band, aluminium walls and arcs, the dark
end), the label boards, logo field and centre portal, the fishbelly plates, the bogies and the buffer
beams; within 100 triangles.

## Triangles

About 10,900 (cdCargo) and 10,700 (cd); the distant model under 100.

## What still differs

- **The CD Cargo livery is not confirmed by a photograph of this type.** No free photograph of a 2780
  in CD Cargo days was found; the keeper `CZ-CDC` follows the CD Cargo Habbins 2770 of 2017
  (`photo-2017-09-07-...jpg`, a steel-walled type that carries no logo). Whether CD Cargo's 2780s kept the
  CD logo, gained "Cargo" beside it or lost the logo is open; the `cd` livery is the photographed one.
- The logo is traced from a 145 px wide photo crop as stroked centre lines: its curves are polygons.
- The data tables and pictograms on the second board are simplified to white bars.
- The bogie centres are measured, not published (Niesky types of this length run 17.7 m; the photo fit
  gives 17.1 m).
- The end hood's rim shows aluminium inside where the real recess is dark.

## Tests

`test/cdCargoHabbillns.test.ts`: the registry entry, the running number's check digit, the stroke font's
lettering, per livery the length over buffers, width, height, triangle budget, no coplanar faces and the
distant model's budget. `test/worldTrains*.test.ts` (the CZ_MODERN registry is a kit-family module:
filed under `cz`, gauge, budget, z-fighting, LOD), `test/openttdIds.test.ts`, `test/factTable.test.ts`,
`test/traffic*.test.ts`. The stroke font's two new glyphs leave every other design byte-identical
(`.agents/skills/detailed-vehicle/scripts/hash.mts`, before and after).
