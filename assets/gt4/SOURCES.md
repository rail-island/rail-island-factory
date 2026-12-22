# GT4 source references

**Covers** - provenance, coordinate mapping, dimensions, articulation and reconstruction choices of `veh-kvag-gt4`.
**Code** - `generator/gt4Stuttgart.ts` (`gt4Tram`, `GT4_MAP`), `generator/tramEnds.ts`, `generator/tramKit.ts` (`articulate`), `native/tram_kvag_gt4/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photos](PHOTOS.md), [trams](../../docs/models/trams.md), [vehicle rig](../../docs/models/vehicle-rig.md).

## Original evidence

`native/tram_kvag_gt4/` comes unchanged from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/tram/tram_kvag_gt4` ("Tram KVAG GT4", author Karola Meyer): `vehicle.xml`, the simplemodel `index.xml` and the native BMPs. No `_4x` texture was used.

The source is not an articulated tram: it draws one rigid, single-ended car of about 14.1 m with three double doors on the right and none on the left, and its style `tram2v` couples two copies of it back to back (vlakosimdb `scripts/models/articulate.ts`). The Factory model is the type the name gives - the Maschinenfabrik Esslingen GT4, a two-section articulated car - at its published dimensions, drawn as the photographed Stuttgart car 632. The drawing's cream and red is on no photograph, and none shows a KVAG car.

## Coordinates and mapping

`z_inc` / `z_dec` map 160 x 40 px to x 0..16 m, y 0..4 m; `x_inc` / `x_dec` 30 x 40 px to z -1.5..1.5 m, y 0..4 m.

X = (7.25 - x) * 18.2 / 14.1, Y = y * 3.3 / 3.6, Z = -z * 2.2 / 2.4

The drawing's body 0.3..14.4 m becomes the GT4's 18.2 m body and, with the couplings, its 18.8 m (de.wikipedia "Maschinenfabrik Esslingen GT4": 18,800 mm over the couplings, 2,200 mm wide, 3,800 mm high over the lowered pantograph, 10,000 mm between the bogie pivots, 1,700 mm bogie wheelbase). Most GT4 ran on metre gauge; eight were standard gauge, which the model uses as the brief asks.

## Articulation and the deviations from the drawing

- Body lengths were measured in metres back from the front on the photographs, scaled to the 18.2 m body and the 10.0 m between the bogie pivots.
- The joint: `section0` 0..9.3 m and `section1` 9.48..18.2 m, a narrow dark slit; the hinge in the middle of the gap. Bogies at 3.4 and 11.15 m (source), the published 10.0 m apart.
- Doors, windows, bands and roof boxes are the photographed car's, so none lies on the drawing's box: a double door behind the front end and a narrow one ahead of the joint, three windows between them; two narrow windows and four on the left; four a side on the rear section and a wide last one on the left.
- The rear right door is on no photograph: its place, mirroring the front one, is inferred.

## Livery and fleet number

Stuttgarter Strassenbahnen (SSB) 632: yellow under a black line, white, a dark roof; route 21, "HAUPTBAHNHOF". The flags, wreath and stickers of the photographed special workings are left out.

## Measurement record

`native/tram_kvag_gt4/landmarks.json` holds 13 native boxes (z_inc, x_inc) with the reasons why the photographed car departs from them; `baseline.json` the first authored geometry's. See [COMPARISON.md](COMPARISON.md).

## Direction indicators

The vlakosimdb drawing shows no indicators; their places come from the photographs already listed in [PHOTOS.md](PHOTOS.md) (the door side is on `photo-straenbahn-stuttgart-straenbahnmuseum-gt4-632.jpg`):

| file | URL | author | licence | use |
|---|---|---|---|---|
| `photo-gt4-632-side.jpg` | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_632.jpg | Joma2411 | CC BY-SA 4.0 | a small upright amber side repeater at the window sill of the front section, about half way along |
| `photo-gt4-629-three-quarter.jpg` | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_629.jpg | Joma2411 | CC BY-SA 4.0 | the same repeater on 629 |
| `photo-gt4-632-rear-side.jpg` | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_632_hinten.JPG | Joma2411 | CC BY-SA 4.0 | the repeater on the rear section, ahead of its rear windows |
| `photo-gt4-631-front.jpg` | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Stra%C3%9Fenbahnmuseum_GT4_631.jpg | Joma2411 | CC BY-SA 4.0 | the front carries head lamps and a red lamp only, no indicator |

The left side and the right side of the front section are photographed; the rear section's right repeater is the mirror image. The repeaters are the GT4's only indicators, one a side on each section, so the front section's pair is the front's and the rear section's the rear's. The model draws the amber lenses only (`indicator` scopes); see [trams.md](../../docs/models/trams.md).

## Photographs

| file | title | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-straenbahn-stuttgart-straenbahnmuseum-gt4-632.jpg` | Straßenbahn Stuttgart Straßenbahnmuseum GT4 632.jpg | https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Stra%C3%9Fenbahnmuseum_GT4_632.jpg | Joma2411 | CC BY-SA 4.0 | 632, the modelled car: the door side, both doors ahead of the joint, front |
