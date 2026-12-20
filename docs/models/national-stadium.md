# National Stadium, Warsaw

**Covers** - the National Stadium in Warsaw `proc-building-national-stadium-warsaw` (a draft): what it reproduces and where it departs from the real one, its catalog fields, traffic, budget, low detail, references and checks.
**Code** - `generator/nationalStadium.ts`, `generator/generate.ts` (its family), `generator/trafficTable.ts`, `test/nationalStadium.test.ts`, `assets/national-stadium-warsaw/`
**See also** - [plaza-landmarks.md](plaza-landmarks.md) (the other large landmarks), [hospital.md](hospital.md) (the other building placed by hand), [traffic.md](traffic.md), [lod.md](lod.md), [../site/workshop.md](../site/workshop.md)

## The design

The Stadion Narodowy on the Vistula's right bank (2011), in real-size metres, +Y up, the
ground at y = 0, centred on the origin, the long axis along X. It has no parameters. The
plan is a superellipse (exponent 2.6, a rounded rectangle) like the real bowl, 144
segments round.

| part | size and character |
|---|---|
| embankment | the old stadium's earth bank: a 7 m grass berm (304 x 267 m at its foot), eight broad stair flights (14 steps, concrete cheek walls) and an apron of lawns and paving round the building |
| ground storey | dark glazing set back under the facade, 7-13 m, with a concrete mullion at every mast and the soffit over it |
| facade | 232 x 204 m at its foot, leaning out to 251 x 220 m at the roof edge (45 m); ten rows of mesh panels over a dark backing, staggered by half a panel row to row; red panels stand 0.45 m proud, silver ones 0.22 m, red most of the lower rows and thinning towards the top - the "woven basket" in the national colours |
| masts | 72 steel masts on every second vertex, leaning out with the facade from the apron to 66 m, past the roof edge, each tied back to the roof by a cable |
| fixed roof | a white fascia over the facade, then the quilted membrane: six rows of low cushions rising to the steel compression ring at 52 m (156 x 120 m) |
| inner roof | the retractable roof drawn closed: a grey pleated membrane gathered to the central hub |
| spire | a tapering needle from the hub to 100 m with a platform at 75 m and a red and white banded tip, stayed to the ring by 24 cables |

Departures: the stands and the pitch are under the closed roof and are not drawn; the
panels are a deterministic pattern, not the real layout; the masts are round rods; the
spire stands 100 m over the ground (published as 124 m over the river's level); the
car park, the fan zone and the access ramps under the berm are left out; sizes beyond
the published ones are estimated from the photographs (about +-5 m).

## Catalog and game

`NATIONAL_STADIUM_CATALOG`: category `Commercial`, group `civic`, which is no city pool:
cities never stand it, it is placed by hand (like the hospital). Default scale 1. The
id is not in `generator/catalogModels.json`: it is a **draft**, listed under Workshop
until it is confirmed.

Traffic (`trafficTable.ts`): 400 jobs with the stadium's offices, conference halls and
restaurants, mail, and a visitor site at the table's cap (20,000 at once, a 150-minute
stay: a match).

## Budget and low detail

21,190 triangles, within the 20,000-30,000 of a large landmark (the building skill),
eleven materials. The low detail (`nationalStadiumLod`, 312 triangles of the 500) is the
berm, the facade as a red and a silver band, the fascia, the roof sloping to the ring,
the inner roof and the spire to its full height.

## References

`assets/national-stadium-warsaw/` (`SOURCES.md`): four Commons photographs - the aerial
view (plan, roof, masts, spire), the view from across the Vistula (silhouette, spire),
an interior panorama (the quilted roof seen from below) and the facade close up at a gate (panel pattern, masts, ground storey).

## Checks

`test/nationalStadium.test.ts`: the family and its traffic and references, the landmark
budget, ground contact, the 100 m height, at most 12 materials, deterministic GLB bytes,
finite nondegenerate triangles, no coplanar overlaps, and a grounded LOD within 500
triangles with the full model's height and plan.
