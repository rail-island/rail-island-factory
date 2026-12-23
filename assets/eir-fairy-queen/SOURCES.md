# Fairy Queen source references

**Covers** - provenance of the Fairy Queen model (`proc-vehicle-eir-fairy-queen`): three photographs of East Indian Railway No. 22 and the published figures.
**Code** - `generator/inFairyQueen.ts`, `generator/worldSteamLocos.ts`
**See also** - [the reference](../../docs/models/india-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). All three show the one engine,
EIR No. 22, at the National Rail Museum, New Delhi. No free side-on photograph exists on Commons
(the class's article and its category hold these three and a builder's plate), so the sizes come from
a camera fit through several views (below).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-the-queen-in-a-somewhat-dilapidated-condition-ne.jpg` | The Queen in a somewhat dilapidated condition. Nevertheless, my tenth visit was of worth^^ - Flickr - Dr. Santulan Mahanta (cropped).jpg | https://commons.wikimedia.org/wiki/File:The_Queen_in_a_somewhat_dilapidated_condition._Nevertheless,_my_tenth_visit_was_of_worth%5E%5E_-_Flickr_-_Dr._Santulan_Mahanta_(cropped).jpg | Santulan Mahanta | CC BY 2.0 | right front three-quarter, out of steam: outside plate frames with their arches, the long footboard, the cylinder casings and covers, the bar guard, the splasher, canopy and cab sides, heights scaled from the buffer centres (1.09 m) |
| `photo-fairy-queen-engine.jpg` | Fairy Queen Engine.jpg | https://commons.wikimedia.org/wiki/File:Fairy_Queen_Engine.jpg | Ramesh lalwani | CC BY-SA 4.0 | left front three-quarter in the running livery: green casing and splasher with FAIRY QUEEN, black boiler with brass bands, copper dome and chimney top, blue bases, canopy with gold stars, yellow pillars, red beam; the bolted covers with their black burst, the S of the smokebox sheet, the chimney's two ornaments (one before, one behind) |
| `photo-fairy-queen-in-hdr.jpg` | Fairy Queen in HDR.jpg | https://commons.wikimedia.org/wiki/File:Fairy_Queen_in_HDR.jpg | Dipsbarua | CC BY-SA 4.0 | head-on: the buffer beam lettered EIR 22, buffers and guard, the smokebox door, cylinder covers beside it, the headlamp before the chimney (about 289 px/m at the beam, buffer centres taken as 1.956 m apart) |

## Published figures

- **Figures** - Wikipedia, [Fairy Queen (locomotive)](https://en.wikipedia.org/wiki/Fairy_Queen_(locomotive)): 2-2-2WT (well tank) built 1855 by Kitson, Thompson and Hewitson (works no. 481), 5 ft 6 in gauge, 6 ft (1,829 mm) driving wheel, two outside cylinders 12 in x 22 in, 26 t, tender 2 t and 3,000 l, 130 hp, 40 km/h (`generator/inFairyQueen.ts`, `generator/worldSteamLocos.ts`, `generator/openttdTable.ts`, [india-trains.md](../../docs/models/india-trains.md)).
- **Measured** - a camera fit through the three photographs above and four that are not stored (their licences are unknown): <https://www.loco-info.com/view.aspx?id=14229> (front three-quarter, left), <https://traintrackers.com/locomotives/steam/steam_html/EIR-22_Fairy_Queen.html> (front three-quarter, right, 2019), <https://irfca.org/gallery/Heritage/gwoodshh/preserved/8391313905_10329ab12b_o.jpg.html> (left side three-quarter, 1978) and a head-on telephoto view in <https://irfca.org/gallery/Steam/heritageruns/fqperumbur>, which also shows the rear end, the motion and the driving wheel without its splasher. Scales: buffers 1.956 m apart at 1.10 m, the 6 ft driver. The results are in the head of `generator/inFairyQueen.ts`.
- **Estimated** - the carrying wheels (3 ft 6 in; the fit gives 1.03 to 1.19 m). The fit gives about 9.2 m over buffers and a 4.9 m wheelbase; the model keeps its shipped 7.7 m. The four-wheeled tender is not photographed: a guess after the engine.
