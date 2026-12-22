# TGV source references

**Covers** - the photographs `veh-tgv` is drawn from, the vlakosimdb files its lengths and bogies come from, dimensions and reconstruction choices.
**Code** - `generator/tgv.ts`, `generator/tgvFace.ts`, `generator/unitParts.ts`, `generator/csdCoachParts.ts`, `generator/emuParts.ts`.
**See also** - [the photographs in full](PHOTOS.md), [recognisable trains](../../docs/models/recognisable-trains.md), [foreign multiple units](../../docs/models/foreign-units.md).

## Photographs

The shape, paint, windows and doors follow these; origin, date and what each shows are in [PHOTOS.md](PHOTOS.md).

| file | origin | author | licence | used for |
|---|---|---|---|---|
| `photo-pse-47-side-grenoble-1991.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:1991-09-09_Frankreich_Grenoble_Gare_de_Grenoble_b.jpg) | Lothar Weber (Wikimedia user Throttle lever) | CC BY-SA 4.0 | the nose's elevation, crease and paint, 125 px/m |
| `photo-pse-47-front-grenoble-1991.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:1991-09-09_Frankreich_Grenoble_Gare_de_Grenoble_c.jpg) | Lothar Weber (Wikimedia user Throttle lever) | CC BY-SA 4.0 | the nose's plan, the lamps, grilles and hood |
| `photo-pse-53-nose-mulhouse-2015.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV_n%C2%B0_53_(motrice_N%C2%B0_23105).jpg) | Aviator12 (Wikimedia user) | CC BY-SA 4.0 | the lamps, seams and windows |
| `photo-pse-04-chambery-1982.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV-04_%C3%A0_Chamb%C3%A9ry.jpg) | Bernard Pepellin | CC BY-SA 3.0 | the cover's grille and lettering |
| `photo-pse-16-praha-2022.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV_Praha-Hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD_2022.jpg) | Michal Louc (Wikimedia user Nadkachna) | CC BY-SA 4.0 | the side's lengths |
| `photo-pse-16-rennes-2024.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:Rame_TGV_Sud_Est_16_en_gare_de_Rennes.jpg) | Kapamez (Wikimedia user) | CC BY-SA 4.0 | the end trailer and the power car's rear |
| `photo-atlantique-330-side.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV_330.jpg) | Syltrain56 (Wikimedia user) | CC BY-SA 4.0 | the Atlantique's nose, roof line and paint, about 90 px/m |
| `photo-atlantique-front-quimper-2009.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV_Atlantique_en_gare_de_Quimper_(avril_2009).JPG) | Florian Pepellin | CC BY-SA 4.0 | the Atlantique's front |
| `photo-pse-12-front-marseille-1987.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:07.04.87_Marseille-St-Charles_TGV_(6169327127).jpg) | Phil Richards | CC BY-SA 2.0 | the PSE set drawn: its number on the cab panel, the grille |
| `photo-pse-82-paris-lyon-1992.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:04_554_Bf_Paris-Lyon,_TGV_PSE_82.jpg) | Falk2 (Wikimedia user) | CC BY-SA 3.0 | the PSE's side and first trailer |
| `photo-atlantique-314-guingamp-1990.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:30.07.90_Guingamp_TGV_314_%26_335.jpg) | Phil Richards | CC BY-SA 2.0 | the Atlantique's trailers, their red doors |
| `photo-atlantique-325-power-car-mulhouse-2023.jpg` | [Commons](https://commons.wikimedia.org/wiki/File:TGV_power_car_24049_of_TGV_train_set_325.jpg) | Pechristener (Wikimedia user) | CC BY-SA 4.0 | the Atlantique's band and roof |

## vlakosimdb

The first version of the model was drawn from these files; the present one keeps their bogie places and column mapping only.

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, directory `db/train/emu/tgv/`:

| folder | vlakosimdb | title (index.xml), author | model |
|---|---|---|---|
| `native/tgv_loco/` | tgv_loco | "TGV Loco", 3240 kW, 280 km/h; Jan Prochazka | powerCar, livery pse |
| `native/tgv_vag1/` | tgv_vag#1 | "TGV Vagon#1"; Jan Prochazka | endCoach, livery pse |
| `native/tgv_vag2/` | tgv_vag#2 | "TGV Vagon#2"; Jan Prochazka | coach, livery pse |
| `native/tgv_at_loco/` | tgv_at_loco | "TGV Atlantique Loco"; Paul Burton | powerCar, livery atlantique |
| `native/tgv_at_ch1/` | tgv_at_ch1 | "TGV Atlantique coach 1"; Paul Burton | endCoach, livery atlantique |
| `native/tgv_at_ch2/` | tgv_at_ch2 | "TGV Atlantique coach 2"; Paul Burton | coach, livery atlantique |

Each holds `vehicle.xml` (the unchanged Windows-1250 metadata), `index.xml`, `image.bmp` and the original BMPs, 0.1 m a pixel (power cars 220 x 60 sides, coaches 220 x 50 and 190 x 50). The PSE power car's `index.xml` is a raw `<model>`: a baked polygon list of 200 textured polygons, not a simplemodel. Its shapes are read from the simplemodel `source.xml` beside it (kept here too), which the polygon list was baked from; its `pant1` child (the pantograph, raised and folded as two conditional inlines of one collector) is not kept. The Atlantique power car's `index.xml` is a simplemodel with the same sections, nose and skirts as the PSE's `source.xml`; it differs only on the roof (below). The Atlantique coaches repeat the PSE coaches' XML and layout in another paint.

## Dimensions

- Power car 22.15 m over couplers, 2.814 m wide, 4.10 m high, bogie pivots 14.0 m, bogie wheelbase 3.0 m (fr.wikipedia "TGV Sud-Est": "Empattement M 14,000 m, R 18,700 m", "Empattement du bogie 3,000 m"); 920 mm wheels.
- Trailers 2.904 m wide, 3.42 m high; the end trailers 21.845 m from the coupler to the joint and the intermediate trailers 18.7 m between joints: 2 x 22.15 + 2 x 21.845 + 6 x 18.7 = 200.19 m (the PSE set), with 8 intermediate trailers 237.59 m (the Atlantique's 237.5 m).

## Coordinates and reconstruction

- The photographs were fitted as projections of the published lengths (bogie pivots, couplers) and read as metres behind the nose tip and over the rail; the tables are in `tgvFace.ts` and the main figures in docs/models/recognisable-trains.md, "tgv".
- Bogies: vlakosimdb's columns, body metres `b = 1.0114 * (22.0 - x)` for the power car, 14.0 m between pivots as published; the trailers' as before (the end coach's own bogie 3.05 m from its coupler, Jacobs bogies at the joints).

## Deliberate choices

- PSE set 12 and Atlantique set 330: both numbers are read off photographs of that livery. Set 12's own photograph shows the cover's dark grille with white SNCF letters (set 04 too); on set 47 they are dark, and set 53 has a plain cover.
- Real sets carry two pantographs on each power car, of different types for 1.5 kV and 25 kV; the model carries one raised single-arm pantograph.
- The trailers' windows and doors follow the first and second trailers of the photographs; the bar car and the first class cars' other window spacing are not drawn.
- Trailers carry half a Jacobs bogie at each joint (docs/models/foreign-units.md, "How the cars couple").
