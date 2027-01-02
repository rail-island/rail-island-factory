# North American steam locomotives

**Covers** - the six North American steam designs (`proc-vehicle-up-big-boy`, `proc-vehicle-up-fef-3`, `proc-vehicle-prr-k4s`, `proc-vehicle-nyc-hudson`, `proc-vehicle-nyc-hudson-j1`, `proc-vehicle-american-440`): their specs on the steam kit, the US pilots and couplers, liveries, deviations and tests.
**Code** - `generator/usSteam.ts` (`US_STEAM`, `usSteamSpec`), `generator/upBigBoy.ts`, `generator/upBigBoyTender.ts`, `generator/upBigBoyParts.ts`, `generator/upFef3.ts`, `generator/upFef3Liveries.ts`, `generator/nycHudson.ts`, `generator/nycHudsonJ1.ts`, `generator/nycPtTender.ts`, `generator/usK4s.ts`, `generator/american440.ts` (with `american440Parts.ts`, `american440Boiler.ts`, `american440Cab.ts`, `american440Tender.ts`), `generator/steamLoco.ts`, `generator/steamGear.ts`, `test/usSteam.test.ts`, `test/face-nyc-hudson.test.ts`, `test/face-nyc-hudson-j1.test.ts`, `test/face-prr-k4s.test.ts`, `test/face-up-big-boy.test.ts`, `test/face-up-fef-3.test.ts`, `test/face-american-440.test.ts`, `assets/up-big-boy/`, `assets/up-fef-3/`, `assets/prr-k4s/`, `assets/nyc-hudson/`, `assets/nyc-hudson-j1/`, `assets/american-440/`
**See also** - [steam-locomotives.md](steam-locomotives.md), [loading-gauge.md](loading-gauge.md), [us-diesels.md](us-diesels.md), [openttd-figures.md](openttd-figures.md)

## The designs

| id | title | arrangement | drivers | parameters | triangles (loco / tender) |
|---|---|---|---|---|---|
| `proc-vehicle-up-big-boy` | UP Big Boy | 4-8-8-4, two engines | 68 in | `unit` | 15,900 / 6,700 |
| `proc-vehicle-up-fef-3` | UP FEF-3 | 4-8-4 | 80 in | `unit`, `livery` (nine, below) | 11,200 / 6,700 |
| `proc-vehicle-prr-k4s` | PRR K4s | 4-6-2, Belpaire firebox | 80 in | `unit` | 15,900 / 4,300 |
| `proc-vehicle-nyc-hudson` | NYC J-3a Hudson | 4-6-4, Dreyfuss streamlining | 79 in | `unit` | 14,900 / 5,200 |
| `proc-vehicle-nyc-hudson-j1` | NYC J-1 / J-3a Hudson | 4-6-4 | 79 in | `unit`, `version` (`j1b`, `j1d`, `j1c`, `j1e`, `commodore`, `j3a`, `j3late`) | 15,300 / 5,200 (`j1c`, `j1e`, `j3late` 7,700; `j3a` 6,000) |
| `proc-vehicle-american-440` | Golden Spike 4-4-0 | 4-4-0 American | 60 in | `unit`, `livery` (`jupiter`, `no119`) | 15,700 / 5,500 |

Each is a `LocoSpec` drawn by `buildLoco` (steamLoco.ts) in source x from the front coupler
face, the locomotive and its tender as the `unit` parameter (`UNIT_PARAM`), animated by the
steam kit's `running` clip (cylinders, rods and Walschaerts valve gear; the 4-4-0 has its
Stephenson gear inside and no outside valve gear). The Big Boy's two engines (`front`,
`rear`) are the articulated arrangement the CSD 636 Mallet uses. Like every long steam
wheelbase its running gear rides turning units the game turns on the track
([steam-locomotives.md](steam-locomotives.md), "On curves"): the four-wheel lead truck
(`bogie0`), the front engine - four drivers, cylinders, rods, valve gear and its frame to
source x 12.0 (`bogie1`), the rear engine (`bogie2`) and the trailing truck (`bogie3`), with
the body resting on the two trucks. The real Big Boy's rear engine is fixed to the boiler; here
it turns too, so its drivers stay on the rails (they stood two studs off them on a 40-stud
curve). The K4s, the Hudson and the 4-4-0 ride their trucks and their engine the same way.
The front pilots reach back to the frames, so no gap shows between the
pilot and the frames behind it. All are on the US loading
gauge: the Big Boy is 3.29 m over its cylinders and 4.93 m high over its sand domes (the real engine is 11 ft 2 in
wide over its cab: narrowed to the gauge's 3.3 m), the others 2.7 - 3.13 m.

US fittings replace the buffer beams (`beams: { front: false, rear: false }`): a pilot at the
front - a slatted plate leaning back from the coupler, or the 4-4-0's V-shaped cowcatcher -
and an AAR knuckle coupler (`knuckleCoupler`, usHoodKit.ts) at both ends of the train; a
drawbar to the tender; the headlight on the smokebox front (the 4-4-0's big oil headlamp
box), the bell, the railroad's name on the tender sides.

## Liveries

- **Big Boy** - 4014 as it ran in October 2019, restored and oil fired: black to the cylinder covers and the
  running board's edge, graphite smokebox and stack casing, "UNION PACIFIC" on the tender; 4014 on the cab
  sides, the headlight's number boxes and the shield, X4014 on the number boards.
- **FEF-3** - 844 on its excursions in October 2016: black, graphite smokebox front, white tyres, a white edge along the
  running board and the cab, polished cylinder covers and bright rods; X-844 on the number boards.
  That is `livery=black844`, the default; the others are data in `upFef3Liveries.ts` (palette, number, stripes, tender):
  `black8444` the same as 8444, with a silver stack casing and firebox sheet; `black837`, `black839` in everyday service,
  black to the tyres and covers; `grey844`, `grey8444` the "Greyhound" two-tone grey with yellow lines, `grey843` with silver
  ones; and two that never ran, `maroon842` (maroon, gold and red, grey deflectors) and `yellow838` (brown, yellow and red).
  The jacket's stripes paint whole facets; the deflectors' follow the foot, closing up toward the toe. The black engines share one
  tender, 844 and 8444 in grey another.
- **K4s** - 1361 as displayed at Horseshoe Curve: Brunswick green, the smokebox, its door and the stack
  graphite, the red keystone with its gold rim and number, white numbers on the headlight, 1361 in gold
  under the cab's red-framed windows, "PENNSYLVANIA" spaced wide in gold along the tender.
- **J-3a Hudson** - Dreyfuss's grey casing and nose, a lighter shroud, aluminium fin, covers and drivers, black
  truck wheels; the tender's dark band with two aluminium stripes that "NEW YORK CENTRAL" interrupts;
  the dark blue NEW YORK CENTRAL SYSTEM herald on the shroud; number 5453 over a dark line on the cab sides.
- **J-1 Hudson** - `j1b`: 5249 as delivered in 1927, near black with a graphite smokebox, white tyres, white lines along
  the running board, under the cab and round the tender; `j1d`: 5296 after the war, without them; `j1c`: 5272, the same with the long tender; `j1e`: 5344 without its casing; `commodore`: 5344 in
  gunmetal with bright beading and the NEW YORK CENTRAL LINES oval. `j3a`: 5405 as delivered, black with white tyres and a bright board edge; `j3late`: 5444, all black. The version also chooses the body.
- **4-4-0** - both replicas have a dark Russian iron (blue-grey) boiler jacket with brass bands, a
  black smokebox and stack, brass-cased cylinders and steam chests, a brass steam dome and red drivers.
  `jupiter`: blue cab, sand dome (with 60), headlamp box, bracket, cowcatcher and tender, with red
  window frames, roof, panels and coping and gold leaf; the JUPITER name board on the cab, C.P.R.R. on
  the coping and JUPITER on the tender's red panel; dark tyres; the balloon (funnel) stack; cordwood.
  `no119`: a varnished wooden cab with arched windows and a deep cornice, maroon headlamp, sand dome
  (red scaled top), bell yoke and cowcatcher (red lines), white tyres, a red tender lined in gold with
  UNION PACIFIC R.R. on its wooden coping and 119 in an oval and on the rear; the straight stack; coal.

## The Big Boy's shape

Measured on 4014 (`assets/up-big-boy/SOURCES.md`, "Measurements"), its body in modules of its own (`upBigBoy.ts`, `upBigBoyTender.ts`):
a sloping slotted pilot and beam, the louvred pump shield and the decks stepping up to a smokebox that stands
back over the front cylinders; cylinder and valve in one black casting on each engine, the front one between the lead
truck's wheels, further from its drivers than the rear one; every axle by the dimensioned elevation in Railway Age,
4 October 1941 (the tender's measured, its last axle by the published wheelbase); the steam pipes,
reservoirs and pumps under the running board; a multiple-bearing guide, fluted rods and Boxpok drivers drawn by the
gear kit's `rodShape` and `ownWheel` options. What belongs to an engine rides its turning unit; the pipes,
which flex on the real one, stay on the body. The tender is the centipede: a four-wheel truck and five axles in one bed.

## The FEF-3's shape

Its own module, `upFef3.ts`, measured with a camera solved on the drivers (`assets/up-fef-3/SOURCES.md`, "Measurements").

- **Front** - two tall smoke deflectors curling in over the smokebox, their feet sweeping down and forward ahead of the
  cylinders; the flat louvred pump casing with leaning cheeks; the big clamped door with headlight, number plate and shield;
  bell, angled number boards and marker lamps round its crown; the slotted pilot over a folded coupler.
- **Side** - four 80 in Boxpok drivers, the second one driven, a domed cylinder cover under a flat valve cover, one long dome,
  the double stack's casing, twin pipes stepping down through the running board, the bare firebox sheet.
- **Shared with the Big Boy** - the wheels (`wheel`), the rods (`rodShape`) and the fourteen-wheel tender, the same pattern in
  life; the published 98 ft 5 in total wheelbase agrees with it to 2 mm. Its lettering is set 1.2 m further back (`bigBoyTenderSpec(1.2)`); a livery paints it through a `TenderDress`.
- **Simplified** - the front coupler is folded away, so the engine is half a metre shorter than the published length over couplers.

## The K4s's shape

Its own module, `usK4s.ts`: 1361 with the postwar front end, parts unreadable on it taken from 3750 with the
same front, never from the prewar slatted pilot (`assets/prr-k4s/SOURCES.md`, "Measurements").

- **Boiler** - the Belpaire firebox is a square box with a hard shoulder edge, its flat front plate leaning back
  downward where the round barrel ends; its top, straps and rivet heads are lighter than the sides, and the green is
  lighter than life, or the faces merge in the thumbnail. Bands on the barrel, the long sand dome, the turret's pipes.
- **Front** - the small door on its ring with dogs, keystone and curved grab irons, a rivet ring, the headlight over
  the turbo-generator's shelf, the platform, the braces, the solid cast pilot arched over the drop coupler.
- **Gear** - cylinder and piston valve in one upright jacket under the ringed steam pipe, deep rods (the kit's
  `rodHalf`), the link between the first drivers, an own guide (`ownGuides`); disc truck wheels, the lead truck framed
  inside, the trailing truck an outside casting arched over its box (`bogies[].own`, drawn by `drawOnTruckFrame`).
- **Tender** - the 130-P-75: raised coal sides with sloped coping, two four-wheel cast trucks. Its 13.4 m is the
  model's earlier length; the photographs show it shorter (10 to 11 m).

## The Hudson's shape

Drawn in its own module, `generator/nycHudson.ts` (the kit draws only the frames, wheels and rods), from
measurements on four photographs whose cameras were solved together (`assets/nyc-hudson/SOURCES.md`,
"Measurements"); the shape is described in [recognisable-trains.md](recognisable-trains.md), "nyc-hudson".

- **Lead truck** - its frames lie inside the wheels (`bogies[].z`), whose tyres are dark (`carryingTyreMat`).
- **Drivers** - aluminium discs (the gear's `driverMaterial`) with six round holes (`discOpenings`
  with `discOpeningSides`).
- **Length** - the photographs put the cab's rear about 1.1 m further back than this engine's fixed 16.3 m
  allows (the tender would be shorter by as much), so everything behind the last driver is drawn at 0.78 of its length.
- **Distant model** - its own parts (`hudsonLod`, 198 triangles; the tender 82).

## The J-1 Hudson's shape

Its own module, `generator/nycHudsonJ1.ts`; every length is read from the side elevation of 5249 through a map fitted
to its axles (`assets/nyc-hudson-j1/SOURCES.md`, "Measurements"). Features: [recognisable-steam.md](recognisable-steam.md), "nyc-hudson-j1".

- **One chassis** - wheels, cylinders, cab and trucks are the same in all versions: twenty-spoked drivers, the cylinder
  and valve in one jacket (`cylinderBlock`), the trailing truck's long cast frame (`truckFrame`).
- **`j1b` and `j1d`** - share the boiler and front; the domes, the running board, the reservoirs and the deck shields differ.
- **`commodore`** - the casing (`commodoreCasing`): a front of half ellipses in plan rounding back into the roof
  (`COMMODORE_PROFILE`), a flared apron, and a skirt cut in an arch over the drivers (`COMMODORE_ARCH`). One photograph
  shows it, from the front left; the cab, the roof behind the stack and the tender are drawn plain and are guesses.
- **`j1c`** - 5272 with the PT tender the railroad gave it in October 1946 (`nycPtTender.ts`), 1.3 m longer than the others'
  and 190 t loaded. Drawn from the builder's side photograph of a Niagara with the same tender; the engine is `j1d`'s, renumbered.
- **`j1e`** - 5344 between 1945, when its second casing came off, and 1953, also with the PT tender. `j1d`'s body with Scullin
  disc drivers (`discOpenings`), a straight stack and the raised board and reservoir further back (`HUDSON_J1_STEP`).
- **`j3a` and `j3late`** - the plain J-3a on the same boiler, front and cab, with its own axles (`HUDSON_J3_AXLES`),
  drums for domes and pierced cast drivers (`BOXPOK`). `j3a` is 5405 as delivered in 1937, with its own twelve-wheeled
  tender (`j3TenderSpec`, nycPtTender.ts); `j3late` is 5444 after the war, with the PT tender. 163 t and 3,500 kW, as the
  streamlined J-3a, which stays a design of its own.
- **Distant model** - the kit's adapter (152 triangles), the casing as volumes (182).

## The 4-4-0's shape

Two engines of one wheel arrangement, each measured through cameras fitted to its own photographs
(`assets/american-440/SOURCES.md`, "Measurements"; its modules `generator/american440*.ts`, the two engines' figures in `ENGINES`).
- **Jupiter** - a short smokebox with the number 60 on a blue disc, the funnel, a blue lamp on a brass-edged shelf over open scroll brackets, bell
  on two turned posts, a brass bottle of a steam dome, a cab with one red-framed window (sash forward) over the JUPITER board.
- **No. 119** - a long smokebox with a broad brass number ring, a straight stack, a maroon lamp with urns on a shelf over short posts, a scrolled bell yoke, a
  taller steam dome between mouldings, a wooden cab with two arched lights, white tyres and fender edges, ROGERS on the steam chests.
- **Both** - a slatted cowcatcher to a prow at the rail with the link bar lying on its ridge (no coupler stands over it; the coupling point stays at the prow's tip),
  one flat smokebox front, open spoked wheels under fenders, strapped rods, a tender with a flared coping, lockers and painted panels.
- **Distant model** - the kit's adapter with domes, funnel or stack, lamp, cowcatcher and brass cylinders.

## Deviations

- Wheels are the kit's spoked or disc wheels; the Hudson's Scullin drivers and the Big Boy's Boxpok drivers are
  discs with their openings drawn on them. The K4s's and the Hudson's air pumps, feedwater heaters and pipework
  are reduced to a few cylinders.
- The Big Boy's drop coupler is folded behind its cover, and it has no smoke deflectors (4014 has none).
- The tenders' lengths are their published lengths over the drawbar end and rear coupler;
  the 4-4-0's tender body is about 1.5 m longer than the photographs show. The 4-4-0's leaf scrollwork and
  painted vignettes are reduced to a few flat shapes; its Stephenson gear is inside and not drawn.

## Checking

`pnpm exec vitest run test/usSteam.test.ts` (ids, parameters; the published wheel arrangement
and driver diameters; every combination inside the US gauge, 16,000 triangles, without
coplanar faces, a smoke emitter on each locomotive; the distant models; the Big Boy's two
engines, its trucks and engines as four bogies, each engine's motion in its own, animated
within the bogies exactly as on a rigid frame; Jupiter's taller balloon stack);
`test/steamOnCurve.test.ts` checks every wheel on the rails on a curve and the pilots against
the frames. The motion and its posed frames are also checked
by the steam kit's generic tests.
