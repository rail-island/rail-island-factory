# Remaining Creator models
**Covers** - fountains, castles and other historical buildings, remaining transport models and freight variants.
**Code** - `generator/fountains.ts`, `generator/legacyBuildings.ts`, `generator/legacyVehicles.ts`, `generator/wagonExtras.ts`, `generator/vteWagon.ts`, `generator/wagons.ts`, `generator/freightWagons.ts`, `generator/hopperWagons.ts`
**See also** - [legacy-mapping.md](legacy-mapping.md), [reproductions.md](reproductions.md), [wagons.md](wagons.md), [freight-wagons.md](freight-wagons.md)

## Buildings

Three fountains retain their recognizable layouts and real sizes: classical
6.7 m round tiered fountain, 6.4 m square modern basin with nine nozzles, and
6.6 m octagonal obelisk fountain. The classical bowls have shaped undersides,
raised lips, inset water and pedestal fluting. Basins have a bevelled plinth and
contrasting coping; nozzles have bronze footings. The game animates the water, but
where it is - each pool's surface and outline, each jet's nozzle, arc and landing,
and the fountain's style - is the factory's, recorded where the stone is drawn
([emitters.md](emitters.md)).

The castle is one parametric family with `layout=courtyard|keep|fortress`.
It has curtain walls, an actual gate opening, projecting round corner towers,
crenellations, arrow slits and (except the low fortress) a tall roofed tower and great hall. The old
castle/medieval-castle pair uses the courtyard family; the keep and fortress use
their corresponding layouts. These are architectural reinterpretations, not exact
copies of each old castle's individual tower arrangement.

Other additions are an open oval Colosseum with three arcade tiers and seating,
a three-storey pagoda with curved tile roofs and timber galleries, an onion-roof palace silhouette and a station hotel with
its taller end block. The old generic cathedral and church map to existing gothic
and baroque families. Real-world landmark dimensions are approximate except where
an explicit dimension is documented in the owning family reference.

Detailed geometry, budgets and references for Castle and Pagoda are documented in
[historical.md](historical.md).

## Air, water and rope

The classic cabin keeps its registry entry in `legacyVehicles.ts`; it is drawn by
`generator/classicCabin.ts` after a real one ([cable-cabins.md](cable-cabins.md#classic-cabin)).

The Boeing 737-800 now lives with the other aircraft in `aircraft.ts`
([aircraft.md](aircraft.md)); it still faces -X with yaw 0. The four-funnel ocean liner is 269 m long with a 28 m
beam, tiered deckhouses, lifeboats, masts and stays. This replaces the old game-sized
liner with metre geometry; the legacy mapping compensates only old placements.

## Freight additions

The Pao and Wap draw their loads as hidden load parts ([loads.md](loads.md)); the
`cargo` parameter they once gained is gone. Nas with a tram and Pao with a bus are intentionally omitted; both legacy IDs map to their corresponding empty wagon. The covered wagon's `body=box|beer|sliding` (Z, Lp,
Zaz) was redrawn after photographs ([wagons.md](wagons.md), "The covered wagon"). Vte is
a short two-axle open wagon, Uaaikk a bogie low loader with a dropped deck, stakes
and two end booths; its well carries a power transformer (goods, one unit in two
steps: the tank on its bearers, then the radiators and bushings) or a flat bed's steel
tubes, logs, lumber bundles and cement pallets, each a stepped load
([loads.md](loads.md)). The three were first drawn from XML
profiles and native textures (kept in `assets/remaining-wagons/native/`); today each is a photographed wagon.

The low loader (`generator/uaaiLowLoader.ts`, `assets/legacy-heavy-wagon/`, held by
`test/face-legacy-heavy-wagon.test.ts`) is CD Cargo's ten-axle Uaai 82 54 9950 366-2 after photographs: 26.68 m, an
8 m well between two curved goosenecks, each on a turntable ring over a five-axle bogie. Booths, brake gear, steps and
buffers stand on the bogies and turn with them, so on a curve they follow the track and the girder does not. 14,000
triangles empty, 15,900 with the cement; its distant model keeps the two booths' panes (`LOD_GLASS`).

The Vte (`generator/vteWagon.ts`) is drawn after one photographed wagon, 21 54 553 8 567-8 of
the Ceska Lipa batch: 10.00 m over the buffers, 6.00 m between the axles, 8.76 m inside, one
double door a side, tipping end walls and truss rods. Its heights, posts and door were measured
by solving the photograph's camera (the module's head gives the figures); the running gear
comes from a sister in colour. The sources are in `assets/legacy-open-wagon/`.

## Verification

The standard suites check deterministic GLB/JS parity, valid parameter combinations,
finite geometry, named source scopes, triangle budgets and coplanar overlaps. The
legacy mapping test separately checks complete coverage, target parameters,
old/new ID separation, scale composition and preservation of stored references.
All previews are rendered headlessly; no browser automation is used.
