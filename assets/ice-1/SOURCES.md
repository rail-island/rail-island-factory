# ICE 1 source references

**Covers** - the references of `proc-vehicle-ice-1`: the photographs it is drawn from, the published dimensions, and the vlakosimdb files the first version came from.
**Code** - `generator/ice1Face.ts`, `generator/ice1Cars.ts`, `generator/ice1.ts`, `test/face-ice1.test.ts`.
**See also** - [photos](PHOTOS.md), [foreign multiple units](../../docs/models/foreign-units.md), [recognisable-trains.md](../../docs/models/recognisable-trains.md) "ice-1".

## Photographs

The model's shape, paint and windows follow these. Three have their full record in [PHOTOS.md](PHOTOS.md):
`photo-401-584-side-offenburg-2007.jpg` (the side of the power car drawn: the nose curve, the cab window, the stripe,
the grilles, the door, the sill panels, the number), `photo-401-002-munich-2009.jpg` (the whole right side, the
lettering, the rear end) and `photo-401-front-2010.jpg` (head-on). The others were downloaded from Wikimedia Commons by
`pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side:

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-j23-662-bf-leipzig-hbf-401-xxx.jpg` | J23 662 Bf Leipzig Hbf, 401 xxx.jpg | https://commons.wikimedia.org/wiki/File:J23_662_Bf_Leipzig_Hbf,_401_xxx.jpg | Falk2 | CC BY-SA 4.0 | the front (telephoto): windscreen, lamp units, intake slots, cover seam, hatch, logo, wipers |
| `photo-db-ice1-401-585-dresden-hauptbahnhof-11-25.jpg` | DB ICE1 401 585 Dresden Hauptbahnhof 11 25.jpg | https://commons.wikimedia.org/wiki/File:DB_ICE1_401_585_Dresden_Hauptbahnhof_11_25.jpg | Rainerhaufe | CC0 | three-quarter view with the coaches: the nose curve, the ICE lettering, the joints, the pantograph |
| `photo-bordrestaurant.jpg` | Bordrestaurant.jpg | https://commons.wikimedia.org/wiki/File:Bordrestaurant.jpg | Sebastian Terfloth (User:Sese_Ingolstadt) | CC BY-SA 2.5 | the restaurant car from the side: raised roof, windows, kitchen door, lettering, louvres; the coach ends |
| `photo-stromabnehmer-ice-1.jpg` | Stromabnehmer ICE 1.jpg | https://commons.wikimedia.org/wiki/File:Stromabnehmer_ICE_1.jpg | Sebastian Terfloth (User:Sese_Ingolstadt) | CC BY-SA 3.0 | the roof well with the pantograph, its insulators and the grille |
| `photo-db-ice1-401-590-52508715939.jpg` | DB ICE1 401 590 (52508715939).jpg | https://commons.wikimedia.org/wiki/File:DB_ICE1_401_590_(52508715939).jpg | Nelso Silva | CC BY-SA 2.0 | a whole train from above: the grey roof deck, the white coach roofs |
| `photo-ice-altes-farbkonzept.jpg` | ICE altes Farbkonzept.jpg | https://commons.wikimedia.org/wiki/File:ICE_altes_Farbkonzept.jpg | Sebastian Terfloth (User:Sese_Ingolstadt) | CC BY-SA 2.5 | the flush window band close up: panes, blanks and black hairlines (its stripe is the older paint) |

## Dimensions

- Power car 20.56 m over couplers, 11.46 m bogie pivots, 3.0 m wheelbase, 1040 mm wheels (new); the train 3.02 m wide (the power car "up to 3.07 m"), 3.84 m high, the restaurant car 4.295 m (de.wikipedia "ICE 1").
- Coaches 26.40 m; 19.0 m bogie pivots, 2.5 m wheelbase and 920 mm wheels are the usual figures of German 26.4 m coaches (no ICE-specific figure was found).
- Everything else is measured: the side photograph by a camera model (about 211 px a metre at the side, 200 at the centre line), its rear part and the restaurant car by one-dimensional projective fits held to the published bogies and lengths (residuals up to 0.06 m).

## vlakosimdb

The first version was reconstructed from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/emu/ice/`, all three by Paul Burton. The files stay in `native/`; the ICE 2's power car and coach (`generator/deIce2.ts`) are still drawn from their boxes.

| folder | vlakosimdb | title (index.xml) | `unit` |
|---|---|---|---|
| `native/ice_loco/` | ice loco | "ICE Loco", 9600 kW, 280 km/h | powerCar (the default) |
| `native/ice_car/` | ice car | "ICE Car" | coach |
| `native/ice_restaurant/` | ice restaurant | "ICE Restaurant" | restaurant |

**The raster comparison is dropped** (`COMPARISON.md`, `ice_loco` in `generator/unitComparison.ts`). Its 13 boxes
measured the model against a drawing of 0.1 m a pixel which the photographs contradict on what makes the ICE 1
recognisable: it has a nose of three flat slopes, a square cab window, a level stripe with a pink line under it, the
lamps in a slot. A model held to those pixels cannot follow the photographs. `native/ice_loco/landmarks.json` and
`baseline.json` are its record.
