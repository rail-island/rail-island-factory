# CD 812 / 912 Esmeralda source references

**Covers** - provenance, coordinate conversion, dimensions and reconstruction choices of `veh-cd-812`.
**Code** - `generator/dmu812.ts`, `generator/cd812Cab.ts`, `generator/cd812Under.ts`, `generator/cabNose.ts`, `generator/dmuKit.ts`, `generator/dmuComparison.ts`, `native/cd_812_613/landmarks.json`.
**See also** - [comparison (812)](COMPARISON.md), [photos](PHOTOS.md), [CD 810](../cd-810/SOURCES.md), [Czech diesel railcars](../../docs/models/czech-dmus.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`:

| folder | vlakosimdb (db/train/dmu/...) | author (index.xml) | model |
|---|---|---|---|
| `native/cd_812_613/` | 812/cd_812.613 ("CD Esmeralda", 240 kW) | Borek Hudak | `unit` motorCar (the default) |
| `native/cd_912_001/` | 812/cd_912.001 ("CD Esmeralda ridici") | Borek Hudak | drivingTrailer |

Each holds `vehicle.xml`, `index.xml` (unchanged) and the original BMPs (0.1 m a pixel). Until this design was split off, the two cars were `variant` values of `veh-cd-810`; the game's legacy ids `train-dmu-812-cd-812-613` and `train-dmu-812-cd-912-001` now map here.

## Dimensions and history

- CD 812 613-8: the 810 613 rebuilt by Pars nova Sumperk from spring to September 2001 with laminate cab noses that make it about 0.5 m longer: 14,470 mm over the buffers, 20.7 t, LIAZ M 1.2C engine of 242 kW, Voith hydromechanical transmission, 80 km/h; in passenger service from April 2003 (cs.wikipedia "Motorovy vuz 812"). The only one of its class; since 2026 it runs for AZD (PHOTOS.md) in the same green, white and grey with AZD lettering.
- 912 001-5: the matching driving trailer of 2002, redesignated Bfbdtanx 792 in 2010 and later used in the Cyklohracek trains. Same nose; a double door in a lowered centre section. Its own length is not published: with the 812's nose on the 13.97 m trailer it was rebuilt from, one cab end would give about 14.22 m; the model keeps the 812's 14.47 m.
- The 812 / 912 are the concept the 814 / 914 Regionova followed; they are not Regionova themselves.

## Coordinates and reconstruction

- z_dec = z_inc 160 x 60 px on 16 x 6 m, x_both 30 x 60 px (x_dec and x_inc are empty). The XML runs 0 to 15 m over the buffers: the comparison scales x by 14.47 / 15 (`K812`) about 7.5 m.
- **Measured on the photographs** (PHOTOS.md), not the BMP. The cameras of five of them were solved together (`kopidlno-side`, `kopidlno-front` and `masarykovo-cab` for the 812; `kladno` and `masarykovo-front` for the 912) from the lettered wheelbase and length (8.00 m, 14.47 m), the buffers, the lamp pairs and the windows; residuals 1 to 3 px. Plus Z is the side seen on the Kopidlno and Kladno photographs, plus X the 812's end 2 and the 912's cab.
- 812 side, alike about the middle: doors 4.72 to 5.51 m out, foot 0.525 m, light 1.62 to 2.75 m; six windows 1.27 m wide, 1.494 m apart, 2.01 to 2.855 m, the outer two without a transom; gutter 3.04 m, crown 3.42 m (the 810's section); paint: skirt to 0.945 m, white, grey line 1.075 to 1.18 m, white to 1.84 m, green to the shoulder. Skirts beside the doors to 0.515 m, their inner edge from 4.47 m (foot) to 4.27 m (top); engine covers 2.5 m either side, bulging to 1.525 m, foot 0.45 m, the cooler's grille on the left side only (2005, 2008).
- 812 roof: the silencer lying at the right edge, 3.64 to 2.84 m behind the middle, its outlet beside it, radio posts at 5.87 and 2.1 m behind the middle; triangulated from the two Kopidlno photographs.
- 912 side: tall narrow window 4.65 to 5.235 m, window 3.095 to 4.33 m, double door 0.765 m behind to 0.785 m ahead of the middle, low windows either side of it (a narrow one on the right ahead of the door in 2008, a wide one on the left), window and narrow window behind, the end window's edge at the corner (`kladno`).
- The noses: heights and widths at the head of `generator/cd812Cab.ts`.
- **Not photographed, drawn by assumption:** the 912's coupled end (after the class 810 family it was rebuilt from); the underframe of the 812's far side where the near one is shown; the 912's underframe between the wheels.
- Livery and lettering: CD's service of 2005 to 2008; the 2026 photographs of the repainted 812 give shape only.

## Running numbers

- 812 613-8 and 912 001-5, both photographed (PHOTOS.md).
