# CD 843 / 943 / 043 source references

**Covers** - provenance, coordinate conversion, the three cars, dimensions and reconstruction choices of `veh-cd-843`.
**Code** - `generator/dmu843.ts`, `generator/cd843Cab.ts`, `generator/cd843Under.ts`, `generator/dmuKit.ts`, `generator/dmuComparison.ts`, `native/cd_843/landmarks.json`.
**See also** - [comparison (843 motor car)](COMPARISON.md), [photos](PHOTOS.md), [Czech diesel railcars](../../docs/models/czech-dmus.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`:

| folder | vlakosimdb (db/train/dmu/...) | author (index.xml) | `unit` |
|---|---|---|---|
| `native/cd_843/` | cd_843 (CD 843, 56 t, 423 kW, 100 km/h) | Jan Prochazka | motorCar (default) |
| `native/cd_943/` | 843/cd_943 (CD 943, 120 km/h) | Borek Hudak | drivingTrailer |
| `native/cd_043/` | 843/cd_btn753-043 (CD 043) | Borek Hudak | trailer |

Each holds `vehicle.xml`, `index.xml` (unchanged, Windows-1250) and the original BMPs (0.1 m a pixel). No 4x texture was used. dmu/843 holds no motor car of its own: cd_843 is the only one.

## Dimensions

CD 843 (MSV Studenka, 1995-97, Bo'Bo', 2 x 300 kW diesel-electric): 25,200 mm over the buffers, 56 t (cs.wikipedia "Motorovy vuz 843"); 25.20 m and 17.20 m between the pivots are lettered on the cars. 920 mm motor and 840 mm trailer wheels as the Czech railcars of the period. The real 943 and 043 are lower and shorter than the motor car (vlakosimdb: 19.3 and 19.4 m); the model keeps them at 25.2 m, the length the game couples them at, and spreads the extra length between their windows, which keep the photographed order.

## Reconstruction

The native files gave the first model: the 24.1 m body, the order of the windows, the bands. The model now follows photographs; where they differ from the 0.1 m drawing, `native/cd_843/landmarks.json` and COMPARISON.md say so.

- Measured from two photographs solved together for their cameras (843 004 in Liberec, 843 010 at Novy Bor, 1.5 px rms), and window by window along each side from 843 004, 001, 020, 024, 943 003, 943 010 and the 043 prototype. The figures stand in the generator modules.
- The aprons differ from car to car (dark red with a yellow lip on 843 010, weathered khaki on 843 024 and 943 002, black on 843 020). The motor car takes 843 010's, the 943 its own car's.
- 843 001, 843 030, 943 010's other side, 029 008, 043 023 and close-ups of 843 021 and of a Bftn 791 bogie on Wikimedia Commons were looked at as well and are not kept here. Estimated: the machinery's right side where it is dark, and the well's contents between the photographed stretches.

## Running numbers

Red: 843 024-1, 943 002-6 (lettered 80-29 002-0) and 043 001-7, all photographed; in the blue see below.

## CD blue livery

The `livery` value `cdBlue` (every car in CD's current blue, the Najbrt scheme) is read from three photographs from Wikimedia Commons, downscaled to 1600 px and saved as JPEG (quality 85):

| file | Commons page | author | licence | use |
|---|---|---|---|---|
| `photo-843-007-cd-blue.jpg` | https://commons.wikimedia.org/wiki/File:CD_843_007_Liberec.jpg (2020-07-18) | Rainerhaufe | CC BY-SA 4.0 | the motor car 843 007-6: the light blue cab front up over the roof's rounding, the windows and door in one black surround, the navy line across the front with the white number, a red and a white lamp each side over it, the navy emblem on the white under the door, the navy apron; the side's emblem with "Ceske drahy" near the -X end, the navy doors |
| `photo-943-010-cd-blue.jpg` | https://commons.wikimedia.org/wiki/File:Liberec,_n%C3%A1dra%C5%BE%C3%AD,_%C5%99%C3%ADd%C3%ADc%C3%AD_v%C5%AFz_943.jpg (2014-12-21) | PatrikPaprika | CC BY-SA 4.0 | the driving trailer, lettered 80-29 010-3 (the former 943 010-9, the model's number): the cab front without the black surround, the emblem with the wordmark near the gangway end |
| `photo-043-liberec-cd-blue.jpg` | https://commons.wikimedia.org/wiki/File:Liberec,_v%C5%AFz_Btn.jpg (2013-11-02) | SJu (Commons user "ŠJů") | CC BY-SA 3.0 | the band heights on the side (white to 1.58 m, the navy line to 1.74 m, light blue to the eave, the grey roof) and the trailer's emblem without a wordmark, the number small under it; its number reads "...29 007", taken as 043 007-4 |

Running numbers in the blue: 843 007-6 and 943 010-9 (photographed; the 943 lettered 80-29 010-3), 043 007-4 (read from the trailer's photograph, uncertain). The UIC number's prefix is left out.

## Photographs added for the redrawing

Downloaded from Wikimedia Commons by `pnpm refs:fetch`.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-liberec-nadrazi-motorovy-vuz-843.jpg` | Liberec, nádraží, motorový vůz 843.jpg | https://commons.wikimedia.org/wiki/File:Liberec,_n%C3%A1dra%C5%BE%C3%AD,_motorov%C3%BD_v%C5%AFz_843.jpg | PatrikPaprika | CC BY-SA 4.0 | the 843's -X end and +Z side: the angular cab, cab door, luggage door, window order, machinery (camera solved) |
| `photo-motorovy-vuz-843-020-9.jpg` | Motorovy vuz 843 020-9.jpg | https://commons.wikimedia.org/wiki/File:Motorovy_vuz_843_020-9.jpg | Michal Maňas | CC BY 4.0 | the red cab close up: windscreens, gangway door, lamps, bridge plate, roof slopes |
| `photo-80-29-003-bftn-cd-ostrava-kuncice.jpg` | 80-29 003 Bftn CD Ostrava-Kuncice.jpg | https://commons.wikimedia.org/wiki/File:80-29_003_Bftn_CD_Ostrava-Kuncice.jpg | Petr Štefek | CC BY-SA 3.0 cz | the 943's -Z side: cab door, window order, bogies and boxes |
| `photo-olomouc-hlavni-nadrazi-043-001.jpg` | Olomouc, hlavní nádraží, 043.001.jpg | https://commons.wikimedia.org/wiki/File:Olomouc,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_043.001.jpg | Harold | CC BY 3.0 | the red 043 001-7, the model's number: side, roof and lettering |
| `photo-vlak-v-hradci-kralove.jpg` | Vlak v Hradci Králové.jpg | https://commons.wikimedia.org/wiki/File:Vlak_v_Hradci_Kr%C3%A1lov%C3%A9.jpg | Dezidor | CC BY 3.0 | the trailers' red gangway end |
| `photo-843-021-cd-roof-02.jpg` | 843 021 ČD roof 02.jpg | https://commons.wikimedia.org/wiki/File:843_021_%C4%8CD_roof_02.jpg | PetrS. | CC BY-SA 4.0 | the 843's open roof well |
