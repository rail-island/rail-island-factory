# vario-lf references

**Covers** - provenance of the `vario-lf` model's references: photographs, published figures and the measurements taken from them.
**Code** - see the design that names `references: "vario-lf"` (`varioLfSpec` in generator/worldTramsEurope.ts)
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md), [docs/models/world-trams.md](../../docs/models/world-trams.md)

The model is Brno's VarioLFR.E **1551** (DPMB, built 2006 in place of the T3 1551), the car three
of the photographs show; its fleet number is on the nose and the sides.

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-vario-lf-v-brne.jpg` | Vario LF v Brně.jpeg | https://commons.wikimedia.org/wiki/File:Vario_LF_v_Brn%C4%9B.jpeg | Dezidor | CC BY 3.0 | 1551 from the right front: the right side's doors and windows, the livery's drop round the low-floor middle, the nose's lamp panel, wiper and mirror |
| `photo-brno-nadrazni-variolfr-e-c-1551-2013-04-27-01.jpg` | Brno, Nádražní, VarioLFR.E č. 1551 (2013-04-27; 01).jpg | https://commons.wikimedia.org/wiki/File:Brno,_N%C3%A1dra%C5%BEn%C3%AD,_VarioLFR.E_%C4%8D._1551_(2013-04-27;_01).jpg | Harold | CC BY-SA 3.0 | 1551 nearly head-on: the face's heights and widths (lamps, panel, screen, display, bumper recess) |
| `photo-tram-vario-lf-brno.jpg` | Tram Vario LF Brno.jpg | https://commons.wikimedia.org/wiki/File:Tram_Vario_LF_Brno.jpg | User:Harold17 | Public domain | 1551's left side: window layout and paint heights (projective fit), the screen's rake, roof boxes, the pantograph's place |
| `photo-tram-vario-rear-view-in-olomouc.jpg` | Tram Vario (rear view) in Olomouc.JPG | https://commons.wikimedia.org/wiki/File:Tram_Vario_(rear_view)_in_Olomouc.JPG | Radek Bartoš | CC BY 2.5 | Olomouc's VarioLF.E 252 (a sister with plug doors): confirms the right side's layout (front door, two windows, low window, middle door, low window, windows, rear door) |

## Published figures

- Czech Wikipedia "Vario LF": built by Aliance TW Team (KOS Krnov, Pragoimex, VKV Praha), prototype 2004,
  166 cars 2005-2020 (Brno 32 VarioLFR.E, Ostrava 63, Olomouc 21, Plzen 26, Most-Litvinov 2, others abroad);
  15,100 mm long without couplers, 2,480 mm wide, body 3,058 mm high; 21.2 t empty; 4 x 90 kW; 65 km/h;
  32 seats and 84 standing (116); a single-arm pantograph; the middle section between the bogies is low-floor.
  Prague runs none (its partly low-floor T3 rebuilds are the T3R.PLF, `veh-tatra-t3r-p`).

## Measurements (approx.)

- Heights over the rail, from the head-on photograph (about 330 px/m on the crop, skirt to roof) and the
  left side at the first window (112 px/m): skirt 0.28 m; white to 0.74 m, red belt to 1.16 m, a white
  stripe to 1.38 m, the dark window band (glass 1.45-2.56 m) to the eave at 2.64 m, the grey roof to 3.06 m.
  The low-floor middle: its window band down to 1.06 m (glass from 1.1 m), white 0.82-1.06 m, the red
  0.43-0.82 m, each edge dropping on a slant of about 0.45 m along per metre of height.
- Lengths from the nose along the left side (a 1-D projective fit between the face corner, u = 0, and the
  rear end, 15.1 m, the local scale taken from the body height at each end): cab window to 1.72 m, windows
  1.88-3.95, 4.05-5.75, 5.85-7.35 m, low windows 7.55-8.75, 8.85-10.4, 10.5-11.55 m, rear windows
  11.75-12.95, 13.05-14.2, 14.3-14.85 m; the right side's doors 1.85-3.2 m (four leaves), 9.0-10.35 m
  (four leaves) and 14.0-14.8 m (two leaves). The two photographs' fits disagree by about 0.4 m at the
  low section; the figures are their mean. Bogie centres 4.8 and 12.5 m are read off the wheels and the
  skirt's panels (no published figure found); the rear bogie sits 0.3 m ahead of the photographs'
  estimate (12.8 m) so the kit keeps the rear door clear of it.
- The face: the white lamp panel 1.04-1.23 m across +-1.0 m, the lamps 1.15 m high at +-0.52 and +-0.72 m,
  the screen's glass 1.45 m to the display's head at 2.86 m, raked about 0.2 m back, the dark recess in the
  bumper 0.4-0.6 m across +-0.85 m; one wiper pivoting at the middle, parked toward the right.
