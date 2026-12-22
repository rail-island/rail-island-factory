# Rah tank wagon source references

**Covers** - provenance of the photographs the model is drawn after, and of the native files it first came from.
**Code** - `generator/rahTankWagon.ts`
**See also** - [freight wagons](../../docs/models/wagons.md) ("The Rah"), [recognisable trains](../../docs/models/recognisable-trains.md).

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch`, at most 1280 px on the long side. All four show the modelled
type, the CSD four-axle liquefied gas wagon (Zagkks) for chlorine. Only 7716 042-6 wears the modelled silver and
orange; the sisters are white with a red band and serve for shape only.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-w7716042-3356-stat-brniste2012.jpg` | W7716042-3356 stat Brniste2012.jpg | https://commons.wikimedia.org/wiki/File:W7716042-3356_stat_Brniste2012.jpg | Statistik | CC BY-SA 3.0 | the modelled unit and livery (33 56 7716 042-6, Studenka 1981), side view: every length and height, band, lettering, boards, ladder, dome, rails, sunshade, bogies |
| `photo-w7716021-3354-stat-nymburk2012.jpg` | W7716021-3354 stat Nymburk2012.jpg | https://commons.wikimedia.org/wiki/File:W7716021-3354_stat_Nymburk2012.jpg | Statistik | CC BY-SA 3.0 | sister 33 54 7716 021-2: the end, dished head under the sunshade, buffers with crash boxes, frame's front beam, saddle |
| `photo-w7916037-3354-stat-decin2011-09.jpg` | W7916037-3354 stat Decin2011-09.jpg | https://commons.wikimedia.org/wiki/File:W7916037-3354_stat_Decin2011-09.jpg | Statistik | CC BY-SA 3.0 | earlier sister 33 54 7916 037-6 (Studenka, boiler Kralovopolska Brno, 1968): the other end's platform and railing, dome, hoop and handrails |
| `photo-w7917095-3354-stat-nymburk2010.jpg` | W7917095-3354 stat Nymburk2010.jpg | https://commons.wikimedia.org/wiki/File:W7917095-3354_stat_Nymburk2010.jpg | Statistik | CC BY-SA 3.0 | sister 33 54 7917 095-3 (Studenka 1980), close three-quarter: saddle plates and flared skirt, open frame, end, solebar, sunshade's edge; its bogies are German type 931, not used |

No free photograph of the type lettered for ammonia, as the native drawing is, was found: Commons' ammonia wagon
(W7815489-8454, Kolin 2011) is another type, without the dome.

## Running number

`33 56 7716 042-6`: read from the board on photo-w7716042-3356-stat-brniste2012.jpg; the check digit verifies.

## Published and painted figures

Painted on the wagons: 12.79 m over buffers, 7.20 m between the pivots, 2.00 m wheelbase, 39,000 l, "R 75 m".
The Commons descriptions name the builder (Vagonka Studenka, 1981; the 1968 wagon with a vessel by Kralovopolska strojirna Brno).

## First version

The native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory
`db/train/truck/n_rah#1`: `native/n_rah_1/` holds the unchanged `vehicle.xml` (Windows-1250: "Rah#1", 40 t, 100 km/h,
author Vojtech Vohlidka), the model `index.xml` and its BMPs. The model followed them until it was redrawn from the
photographs, which show a wider vessel lying lower (radius 1.10 m at 2.25 m, not 0.95 m at 2.45 m) and an open frame; the
raster comparison was dropped with that. The drawing's lettering is "CPAVEK" with a caron, ammonia.
