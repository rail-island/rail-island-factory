# World trucks

**Covers** - the 100 trucks and lorries from around the world on the world truck kit: the kit's `TruckSpec` (cab library, chassis and axle layouts, bodies, trailers), the chain of trailers in the rig and its clearances, the steered axles, the low detail, the parameters, game properties, OpenTTD figures and sounds, references, deviations and tests.
**Code** - `generator/truckKit.ts`, `generator/truckBodies.ts`, `generator/worldTruckPresets.ts`, `generator/worldTrucks.ts`, `generator/worldTruckVolvoFmx.ts`, `generator/ivecoDaily.ts`, `generator/fordTransitMk1.ts`, `generator/typeHVan.ts`, `generator/westernStar4900.ts`, `generator/volvoFh16.ts`, `generator/truckGranite.ts`, `generator/ivecoSWay.ts`, `generator/peterbilt379.ts`, `generator/kenworthC500.ts`, `generator/kenworthW900.ts`, `generator/rig.ts`, `generator/vehicleParts.ts` (`steeredWheels`, `plate`, `arc`), `generator/lodKit.ts` (`fitLod`), `generator/openttdTable.ts`, `generator/soundTable.ts`, `generator/worldFleet.ts` (`truckFeatures`), `test/worldTrucks.test.ts`, `test/rig.test.ts`, `test/worldFleet.test.ts`
**See also** - [loads.md](loads.md), [trucks.md](trucks.md) (the reproduced trucks and their cab shell, which the kit's shell follows), [vehicles.md](vehicles.md) (the American truck), [vehicle-rig.md](vehicle-rig.md), [world-fleet.md](world-fleet.md) (references, data checks, the sweep sample), [lod.md](lod.md), [openttd-figures.md](openttd-figures.md), [sounds.md](sounds.md), [../specs/2026-11-05-world-vehicle-fleet-list.md](../specs/2026-11-05-world-vehicle-fleet-list.md)

## The designs

All at their real size, in the `truck` group (`TRUCK_CATALOG`, category `Road vehicles`),
modelled on the photographs in `assets/<references>/` (the folder named like the id without
`veh-`), whose `SOURCES.md` gives the published figures and marks the estimates. **The ids
are stored in saved maps: never rename one.** The kit column is the cab kind (and hood
style), the axle layout of the truck or tractor (wheels x driven wheels, each axle counted
as two wheels) and the trailers; sizes are over everything at the defaults (length x width
over the mirrors x height); OpenTTD is the introduction year, the payload (tonnes, a tank's
kilolitres) and the cargo at the defaults; triangles at the defaults.

| id | title | kit | params (default first) | size (m) | OpenTTD | triangles |
|---|---|---|---|---|---|---|
| `veh-scania-r` | Scania R 500 | cabover, 4x2, semi | body: curtain, box, tank | 16.55 x 3.21 x 4.00 | 2004 / 25 GOOD | 3,054 |
| `veh-scania-s-v8` | Scania S 730 V8 | cabover, 6x2, semi | body: curtain, reefer | 16.70 x 3.21 x 4.14 | 2016 / 25 GOOD | 3,314 |
| `veh-scania-lb141` | Scania LB 141 | cabover, 4x2, semi | body: box, tank | 14.70 x 2.84 x 4.00 | 1976 / 22 GOOD | 2,730 |
| `veh-volvo-fh16` | Volvo FH16 | cabover, 6x4, semi | body: lowLoader, curtain | 18.76 x 3.21 x 4.12 | 1993 / 45 STEL | 4,920 |
| `veh-volvo-f88` | Volvo F88 | cabover, 4x2, semi | body: box, tank | 13.60 x 2.84 x 4.00 | 1965 / 18 GOOD | 2,730 |
| `veh-volvo-fmx-tipper` | Volvo FMX Tipper | cabover (own face), 8x4 | - | 9.40 x 3.13 x 3.50 | 2010 / 18 COAL | 4,098 |
| `veh-mb-actros` | Mercedes-Benz Actros | cabover, 4x2, semi | body: curtain, box | 16.60 x 3.17 x 4.00 | 2018 / 25 GOOD | 2,994 |
| `veh-mb-arocs` | Mercedes-Benz Arocs Tipper | cabover, 6x4 | - | 7.90 x 3.21 x 3.24 | 2013 / 15 COAL | 2,302 |
| `veh-mb-unimog` | Mercedes-Benz Unimog U 5023 | cabover, 4x4 | body: flatbed, plough | 5.55 x 3.02 x 3.09 | 2013 / 5 STEL | 1,608 |
| `veh-mb-kurzhauber` | Mercedes-Benz L 911 | bonnet/round, 4x2 | body: dropside, tipper | 7.20 x 2.74 x 2.54 | 1959 / 5 GOOD | 1,850 |
| `veh-mb-ng` | Mercedes-Benz NG 1632 | cabover, 4x2, semi | body: box, tank | 15.30 x 2.84 x 4.00 | 1973 / 22 GOOD | 2,790 |
| `veh-man-f8` | MAN F8 | cabover, 4x2, drawbar | body: box, dropside | 18.55 x 2.84 x 3.70 | 1967 / 22 GOOD | 2,960 |
| `veh-man-tgl` | MAN TGL Box Truck | cabover, 4x2 | body: box, curtain | 7.70 x 2.96 x 3.55 | 2005 / 5 GOOD | 1,758 |
| `veh-daf-xf` | DAF XF | cabover, 4x2, semi | body: container, curtain | 15.50 x 3.21 x 3.99 | 2017 / 25 GOOD | 3,306 |
| `veh-daf-2600` | DAF 2600 | cabover, 4x2, semi | body: box, tank | 13.19 x 2.84 x 4.00 | 1962 / 15 GOOD | 2,730 |
| `veh-daf-cf-refuse` | DAF CF Refuse Truck | cabover, 6x2 | livery: white, green | 9.10 x 3.21 x 3.52 | 2001 / 10 GOOD | 1,946 |
| `veh-iveco-s-way` | Iveco S-Way | cabover (own face), 4x2, semi | body: curtain, tank | 16.59 x 3.21 x 4.00 | 2019 / 25 GOOD | 4,766 |
| `veh-iveco-turbostar` | Iveco TurboStar | cabover, 6x2, semi | body: box, curtain | 16.50 x 3.12 x 4.00 | 1984 / 24 GOOD | 3,126 |
| `veh-iveco-daily` | Iveco Daily | van (own shell), 4x2 | body: van, dropside | 6.13 x 2.48 x 2.68 | 1978 / 1 GOOD | 3,938 |
| `veh-fiat-682` | Fiat 682 | bonnet/round, 4x2 | body: dropside, tank | 9.00 x 2.84 x 2.64 | 1952 / 9 GOOD | 1,874 |
| `veh-renault-t` | Renault Trucks T | cabover, 4x2, semi | body: curtain, box | 16.60 x 3.21 x 4.00 | 2013 / 25 GOOD | 3,018 |
| `veh-renault-magnum` | Renault Magnum | cabover, 4x2, semi | body: curtain, reefer | 16.60 x 3.21 x 4.04 | 1990 / 24 GOOD | 3,030 |
| `veh-berliet-t100` | Berliet T100 | hood/square, 6x6 | - | 13.40 x 5.04 x 5.10 | 1957 / 50 COAL | 2,396 |
| `veh-citroen-h-van` | Citroen H Van | van (Type H shell), 4x2 | colour: grey, red, blue | 4.26 x 2.53 x 2.22 | 1947 / 1 GOOD | 4,071 |
| `veh-pegaso-comet` | Pegaso Comet | cabover, 4x2 | body: dropside, box | 7.30 x 2.84 x 2.79 | 1964 / 8 GOOD | 1,698 |
| `veh-tatra-148` | Tatra 148 | hood/round, 6x6 | body: tipper, dropside | 8.30 x 2.94 x 2.89 | 1969 / 14 COAL | 2,540 |
| `veh-tatra-815` | Tatra 815 | cabover, 8x8 | body: tipper, crane | 9.60 x 3.22 x 3.24 | 1983 / 20 COAL | 2,794 |
| `veh-tatra-phoenix` | Tatra Phoenix | cabover, 6x6 | body: tipper, mixer | 8.20 x 3.22 x 3.34 | 2011 / 18 COAL | 2,316 |
| `veh-avia-a31` | Avia A31 | cabover, 4x2 | body: dropside, box | 5.90 x 2.54 x 2.34 | 1968 / 3 GOOD | 1,722 |
| `veh-liaz-100` | Liaz 100 | cabover, 4x2, semi | body: box, tank | 14.70 x 3.12 x 4.00 | 1974 / 22 GOOD | 2,706 |
| `veh-praga-v3s` | Praga V3S | bonnet/square, 6x6 | body: canvas, dropside | 6.90 x 2.74 x 2.90 | 1953 / 5 GOOD | 2,382 |
| `veh-skoda-706-rt` | Skoda 706 RT | cabover, 4x2, drawbar | body: dropside, box | 18.05 x 2.89 x 2.89 | 1957 / 15 GOOD | 2,900 |
| `veh-star-266` | Star 266 | cabover, 6x6 | body: canvas, dropside | 7.00 x 2.94 x 3.00 | 1973 / 4 GOOD | 2,302 |
| `veh-csepel-d450` | Csepel D-450 | bonnet/round, 4x2 | body: dropside, tipper | 6.70 x 2.79 x 2.44 | 1960 / 5 GOOD | 1,826 |
| `veh-kamaz-5320` | KamAZ-5320 | cabover, 6x4 | body: canvas, dropside | 7.45 x 3.22 x 3.40 | 1976 / 8 GOOD | 2,304 |
| `veh-kamaz-54901` | KamAZ-54901 | cabover, 4x2, semi | body: curtain, tank | 16.60 x 3.21 x 4.00 | 2019 / 25 GOOD | 3,018 |
| `veh-zil-130` | ZIL-130 | hood/round, 4x2 | body: dropside, tanker | 6.67 x 2.94 x 2.44 | 1964 / 6 GOOD | 1,826 |
| `veh-gaz-51` | GAZ-51 | bonnet/round, 4x2 | - | 5.72 x 2.64 x 2.17 | 1946 / 3 GOOD | 1,778 |
| `veh-gaz-66` | GAZ-66 | cabover, 4x4 | body: canvas, dropside | 5.65 x 2.76 x 2.54 | 1964 / 2 GOOD | 1,764 |
| `veh-maz-500` | MAZ-500 | cabover, 4x2 | body: dropside, tipper | 7.14 x 2.94 x 2.69 | 1965 / 8 GOOD | 1,698 |
| `veh-belaz-75710` | BelAZ 75710 | mining, 8x8 | - | 20.60 x 10.12 x 8.30 | 2013 / 450 COAL | 2,644 |
| `veh-kraz-255` | KrAZ-255 | hood/square, 6x6 | body: dropside, canvas | 8.65 x 3.19 x 2.98 | 1967 / 7 GOOD | 2,146 |
| `veh-ural-4320` | Ural-4320 | hood/round, 6x6 | body: canvas, dropside | 7.37 x 2.94 x 3.00 | 1977 / 6 GOOD | 2,238 |
| `veh-bedford-tk` | Bedford TK | cabover, 4x2 | body: dropside, box | 7.00 x 2.74 x 2.49 | 1960 / 5 GOOD | 1,698 |
| `veh-aec-mammoth-major` | AEC Mammoth Major | bonnet/square, 8x4 | body: dropside, tanker | 9.10 x 2.79 x 2.64 | 1948 / 15 GOOD | 2,568 |
| `veh-scammell-contractor` | Scammell Contractor | hood/square, 6x4, semi | - | 18.80 x 3.32 x 3.77 | 1964 / 100 STEL | 4,052 |
| `veh-ford-transit-mk1` | Ford Transit Mk1 | van (own shell), 4x2 | colour: white, red, blue | 4.43 x 2.24 x 1.99 | 1965 / 1 GOOD | 3,930 |
| `veh-dennis-fire-engine` | Dennis Sabre Fire Engine | cabover, 4x2 | - | 8.40 x 3.17 x 3.15 | 1995 / 0 GOOD | 2,094 |
| `veh-magirus-ladder` | Magirus Turntable Ladder | cabover, 6x2 | - | 10.00 x 3.22 x 3.60 | 2010 / 0 GOOD | 2,200 |
| `veh-rosenbauer-panther` | Rosenbauer Panther | cabover, 6x6 | - | 12.00 x 3.72 x 3.97 | 2005 / 0 GOOD | 2,386 |
| `veh-liebherr-ltm` | Liebherr LTM 1100 Mobile Crane | cabover, 10x4 | - | 13.80 x 3.34 x 4.00 | 2010 / 0 GOOD | 2,788 |
| `veh-lohr-car-transporter` | Car Transporter | cabover, 4x2, semi | - (the cars a hidden load part) | 16.20 x 3.21 x 4.09 | 2010 / 12 GOOD | 3,382 |
| `veh-peterbilt-379` | Peterbilt 379 | hood/square (own drawer), 6x4, semi | body: dryVan, flatbed | 22.11 x 2.87 x 4.10 | 1987 / 20 GOOD | 4,968 |
| `veh-peterbilt-579` | Peterbilt 579 | hood/aero, 6x4, semi | body: dryVan, reefer | 22.48 x 3.16 x 4.10 | 2012 / 20 GOOD | 3,444 |
| `veh-kenworth-w900` | Kenworth W900 | hood/square (own: W900L), 6x4, semi | body: dryVan, tank | 22.44 x 2.72 x 4.10 | 1961 / 20 GOOD | 6,584 |
| `veh-kenworth-t680` | Kenworth T680 | hood/aero, 6x4, semi | body: dryVan, flatbed | 22.33 x 3.16 x 4.10 | 2013 / 20 GOOD | 3,432 |
| `veh-kenworth-k100` | Kenworth K100 | cabover, 6x4, semi | body: dryVan, tank | 17.91 x 3.16 x 4.10 | 1960 / 20 GOOD | 3,284 |
| `veh-kenworth-c500-log` | Kenworth C500 Log Truck | hood/square (its own cab), 6x4, drawbar | - | 22.66 x 3.27 x 4.00 | 1970 / 30 WOOD | 6,840 |
| `veh-kenworth-t909-road-train` | Kenworth T909 Road Train | hood/square, 6x4, semi, drawbar+dolly | load: 2, 3 | 33.51 x 3.22 x 3.80 | 2009 / 75 COAL | 5,594 |
| `veh-freightliner-cascadia` | Freightliner Cascadia | hood/sloped, 6x4, semi | body: dryVan, reefer | 22.38 x 3.16 x 4.10 | 2007 / 20 GOOD | 3,432 |
| `veh-mack-b61` | Mack B-61 | bonnet/round, 6x4, semi | body: box, tank | 15.37 x 2.84 x 3.80 | 1953 / 15 GOOD | 3,448 |
| `veh-mack-anthem` | Mack Anthem | hood/aero, 6x4, semi | body: dryVan, tank | 22.23 x 3.16 x 4.10 | 2018 / 20 GOOD | 3,444 |
| `veh-mack-granite-dump` | Mack Granite Dump Truck | hood/square (granite), 6x4 | - | 8.17 x 3.04 x 3.53 | 2002 / 14 COAL | 3,604 |
| `veh-international-transtar` | International Transtar Cabover | cabover, 6x4, semi | body: dryVan, tank | 16.86 x 3.16 x 4.10 | 1968 / 20 GOOD | 3,172 |
| `veh-international-acco` | International ACCO | cabover, 6x4 | body: dropside, tipper | 7.60 x 2.89 x 2.89 | 1965 / 10 GOOD | 2,164 |
| `veh-western-star-4900` | Western Star 4900 | own cab (photoDraw), 6x4, semi | body: dryVan, flatbed | 22.10 x 3.05 x 4.10 | 1990 / 20 GOOD | 4,260 |
| `veh-volvo-vnl` | Volvo VNL 860 | hood/aero, 6x4, semi | body: dryVan, reefer | 22.73 x 3.16 x 4.10 | 2018 / 20 GOOD | 3,444 |
| `veh-tesla-semi` | Tesla Semi | cabover, 6x4, semi | body: dryVan, reefer | 20.61 x 3.18 x 4.10 | 2022 / 19 GOOD | 3,052 |
| `veh-ford-model-tt` | Ford Model TT | bonnet/square, 4x2 | body: stake, box | 4.70 x 2.09 x 2.29 | 1917 / 1 GOOD | 1,874 |
| `veh-white-3000` | White 3000 | cabover, 4x2, semi | body: box, tank | 12.36 x 2.74 x 3.60 | 1949 / 13 GOOD | 2,718 |
| `veh-autocar-acx-refuse` | Autocar ACX Refuse Truck | cabover, 6x4 | - | 9.60 x 3.17 x 3.77 | 2005 / 12 GOOD | 2,052 |
| `veh-pierce-arrow-xt` | Pierce Arrow XT Fire Engine | cabover, 4x2 | - | 10.20 x 3.22 x 3.20 | 2010 / 0 GOOD | 2,226 |
| `veh-american-lafrance` | American LaFrance 700 | cabover, 4x2 | - | 9.40 x 2.79 x 2.55 | 1947 / 0 GOOD | 2,058 |
| `veh-cat-797` | Caterpillar 797F | mining, 4x2 | - | 15.08 x 10.14 x 8.24 | 2009 / 363 COAL | 1,834 |
| `veh-mb-l1113` | Mercedes-Benz L 1113 | hood/round, 4x2 | body: dropside, tanker | 7.70 x 2.84 x 2.59 | 1969 / 7 GOOD | 1,898 |
| `veh-vw-constellation` | Volkswagen Constellation | cabover, 6x4 | body: dropside, tipper | 8.70 x 3.17 x 3.04 | 2005 / 15 GOOD | 2,140 |
| `veh-scania-111` | Scania 111 | hood/square, 6x4, semi | body: box, tank | 16.96 x 3.22 x 4.00 | 1976 / 22 GOOD | 3,816 |
| `veh-ford-cargo` | Ford Cargo | cabover, 4x2 | body: box, dropside | 8.20 x 3.07 x 3.60 | 1981 / 9 GOOD | 1,734 |
| `veh-hino-300` | Hino 300 | cabover, 4x2 | body: box, dropside | 6.20 x 2.29 x 3.05 | 1999 / 3 GOOD | 1,698 |
| `veh-hino-profia` | Hino Profia | cabover, 8x4 | body: wing, tipper | 11.90 x 3.21 x 3.75 | 1992 / 13 GOOD | 2,692 |
| `veh-isuzu-elf` | Isuzu Elf | cabover, 4x2 | body: dropside, box | 6.00 x 2.30 x 2.24 | 1959 / 3 GOOD | 1,674 |
| `veh-isuzu-giga` | Isuzu Giga | cabover, 8x4 | body: wing, tipper | 11.80 x 3.21 x 3.75 | 1994 / 13 GOOD | 2,692 |
| `veh-fuso-canter` | Mitsubishi Fuso Canter | cabover, 4x2 | body: box, dropside | 5.40 x 2.14 x 2.85 | 1963 / 3 GOOD | 1,734 |
| `veh-fuso-super-great` | Mitsubishi Fuso Super Great | cabover, 6x4, semi | body: box, tank | 15.30 x 3.21 x 4.00 | 1996 / 22 GOOD | 2,908 |
| `veh-ud-quon` | UD Quon | cabover, 8x4 | body: box, mixer | 11.60 x 3.21 x 3.75 | 2004 / 13 GOOD | 2,692 |
| `veh-kei-truck` | Kei Truck | cabover, 4x2 | colour: white, silver, red, green | 3.38 x 1.91 x 1.82 | 1961 / 1 GOOD | 1,446 |
| `veh-dekotora` | Dekotora | cabover, 8x4 | colour: gold, blue, pink | 11.60 x 3.21 x 3.75 | 1975 / 13 GOOD | 4,024 |
| `veh-hyundai-xcient` | Hyundai Xcient | cabover, 6x2, semi | variant: diesel, fuelCell | 16.60 x 3.21 x 4.00 | 2013 / 25 GOOD | 3,318 |
| `veh-tata-lpt` | Tata LPT 1613 | hood/round, 4x2 | colour: orange, blue, green | 8.00 x 2.84 x 3.00 | 1980 / 10 GOOD | 2,522 |
| `veh-ashok-leyland-captain` | Ashok Leyland Captain | cabover, 6x4 | body: tipper, dropside | 8.40 x 3.17 x 2.99 | 2010 / 18 COAL | 2,306 |
| `veh-pakistani-truck-art` | Pakistani Truck Art | bonnet/square, 4x2 | colour: red, green, blue | 8.00 x 2.79 x 3.60 | 1970 / 10 GOOD | 2,594 |
| `veh-faw-jiefang-ca10` | FAW Jiefang CA10 | bonnet/round, 4x2 | body: dropside, canvas | 6.60 x 2.74 x 2.22 | 1956 / 4 GOOD | 1,826 |
| `veh-faw-j7` | FAW Jiefang J7 | cabover, 6x4, semi | body: curtain, tank | 16.70 x 3.21 x 4.00 | 2018 / 30 GOOD | 3,460 |
| `veh-dongfeng-eq140` | Dongfeng EQ140 | hood/round, 4x2 | body: dropside, canvas | 6.90 x 2.84 x 2.34 | 1978 / 5 GOOD | 1,850 |
| `veh-sinotruk-howo` | Sinotruk HOWO A7 | cabover, 6x4, semi | body: curtain, tank | 16.70 x 3.21 x 4.00 | 2007 / 30 GOOD | 3,472 |
| `veh-shacman-x3000` | Shacman X3000 | cabover, 8x4 | body: tipper, mixer | 9.60 x 3.21 x 3.44 | 2012 / 20 COAL | 2,762 |
| `veh-mb-zetros` | Mercedes-Benz Zetros | hood/square, 6x6 | body: canvas, dropside | 7.60 x 3.22 x 3.40 | 2008 / 8 GOOD | 2,214 |
| `veh-bell-b60e` | Bell B60E | hood/sloped, 2x0, drawbar | - | 13.30 x 3.64 x 4.10 | 2017 / 55 COAL | 2,256 |
| `veh-man-cla` | MAN CLA | cabover, 6x4 | body: tipper, dropside | 8.60 x 3.17 x 3.09 | 2006 / 18 COAL | 2,282 |
| `veh-mb-econic` | Mercedes-Benz Econic | cabover, 6x2 | body: refuse, sweeper | 9.00 x 3.22 x 3.52 | 1998 / 10 GOOD | 1,958 |

**Western Star 4900** (`generator/westernStar4900.ts`, drawn through the kit's `photoDraw` hook) is
modelled on the 4900EX/SA/SF and dump truck photographs in `assets/western-star-4900/`: the
set-back front axle 1.05 m behind the bumper's face under deep fenders arched over the wheel (the
arch 4 cm outside the steered tyre's sweep), the twin rectangular head lamps in a chrome bezel low in
the fender noses and the indicator above them, the hood tapering from 2.04 m at the cowl to 1.6 m at
the grille and falling from 2.09 m to 1.93 m, the 1.32 x 1.04 m chrome grille surround with its fine
vertical bars, centre bar and emblem, the wrap-round chrome bumper (0.42-0.88 m), the chrome air
cleaners with their lamp strips on the cowl, the split flat windscreen under the chrome visor and its
five lamps, the West Coast and the fender-stalk convex mirrors, the cab 1.2 m long (BBC 3.1 m), the
72 in high-roof (Stratosphere) sleeper whose crown rises from the cab roof to 3.9 m, the stacks
with their heat shields beside the sleeper's front (held to 4.08 m), the step box under the door.
Its flatbed (deck 16.15 m long, its top 1.44 m, 2.5 m wide, as the kit's) adds the deep main beams
dropping behind the king pin and rising over the tandem and the strap winches; its dry van the
slider over the tandem and side markers. The flatbed is 4,560 triangles without its load; LOD 176
(van) and 196 (flatbed, with its two load masses).
### The Peterbilt 379 in detail

`generator/peterbilt379.ts` draws the 379 from four photographs and a flatbed's
(`assets/peterbilt-379/SOURCES.md`) and the published 127 in (3.23 m) bumper to back of cab
of the extended hood: the deep chrome bumper 0.42-0.84 m standing 0.28 m ahead of the
radiator shell; the tall chrome shell (1.14 m wide, 0.74-1.99 m) with its dark mesh, six
vertical bars and a cross bar, the red oval emblem on its top band (and on the hood's
sides); the square hood as tall as the shell, rising to 2.05 m at the cowl 2.03 m back of
the bumper, where the fender ends under the door; the fenders sweeping out of the hood's
sides over the set-forward axle (1.28 m back), a flat front face under the lamp housings,
2.54 m over them; the rectangular twin head lamps the 379 made standard, the turn signals
at the housings' outer ends (the earlier round lamps on brackets are not drawn); the
narrow cab (2.15 m) with the split flat windscreen 2.1-2.58 m under a chrome drop visor,
the five clearance lamps, the West Coast mirrors, the air cleaners and the amber lamp
strip on the cowl; the 63 in sleeper raised to 3.45 m with its rounded front over the cab's
roof, its window, baggage door and markers; the chrome stacks to 4.10 m between the cab
and the sleeper, with heat shields; the step box and the round chrome tanks. The hood's
sides carry no louvres: none of the photographs shows them. Its trailers add a dry van's
posts and red and white tape, and a flatbed's two tapered main beams under the deck
(0.5 m deep between the landing gear and the axles); the flatbed's deck is the kit's:
1.44 m, 2.50 m wide, its whole 16.15 m length. 4,968 triangles with the dry van, 4,584
with the flatbed and its loads hidden (the cement, its largest load, 3,840 more); its low
detail keeps 188 triangles so the flatbed's second load mass fits the 200.

No list row was replaced; the titles and years are the list's. Two hold an approximation
the list does not state: `veh-lohr-car-transporter` is a generic Lohr-style car carrier
semi-trailer behind a European day-cab tractor, and `veh-magirus-ladder` is a Magirus
M32-class ladder on a generic crew cab.

**The Iveco Daily** (`generator/ivecoDaily.ts`) is the sixth generation (2014) 35S13 MWB and
is drawn by its own shell on the van cab's `dailyShell` hook, not the generic `vanCab`. The
`van` (default, the parcel and post van: 5.99 m, 3.52 m wheelbase, the H2 high roof at
2.65 m, single 225/65 R16 rear tyres) is lofted between levels of a plan with big rounded
front corners: the upright face, the bonnet's front edge at 1.32 m, its slope to the
windscreen's foot (1.52 m, 0.92 m behind the nose), the windscreen raked 0.55 m to 2.06 m and
the high roof's cap rising another 0.6 m behind it. Laid on that surface a centimetre proud
(`skin`): the black upper grille with its smile and its ends under the lamps, the swept head
lamps (chrome reflectors, two lamp units, the indicator at the tip running back along the
wing), the badge, the windscreen wrapping into the corners in its black surround. Below: the
white panel under the grille and the black bumper wrapping round to the arches with its
lower grille, fog lamp pods and day-running strips. The sides carry the black lower band to
0.86 m, wide black arch flares, the cab door's window with its black frame and front
quarter, the tall black mirrors on two arms, the sliding door (to 3.5 m) and its rail cover,
the pressed panels' beads; the rear the two doors with their pressings, the tall pillar lamp
clusters, the third brake lamp and the stepped bumper. The `dropside` is the single-cab
chassis cab (back wall 2.40 m behind the nose, roof 2.30 m, a small rear window), 3.45 m
wheelbase, the frame rails behind the cab and an aluminium dropside body 3.7 m long with a
headboard to 2.02 m (3,354 triangles). Modelled from the four photographs in
`assets/iveco-daily/` (the 35S13 side three-quarter and the Mk6 front for the face and sides,
a facelift van's rear for the doors and lamps, the 35-150 chassis cab for the dropside's cab).

## The kit

A truck is a `TruckSpec` (`truckKit.ts`): its `livery` (colours by role: cab, cab2, body,
canvas, chassis, rim, bumper, art, load), its `cab`, its `chassis`, the `body` on the
truck and its `trailers`. Lengths are `u`, metres back from the unit's front (the truck's
nose, a trailer's front wall); the assembly (`truckBodies.ts` `layoutTruck`) places the units
and centres the whole on x = 0. The presets (`worldTruckPresets.ts`) give the trades' shapes:
`euCab` (day, sleeper, high roof), `oldCab`, `usCabover`, `narrowCab`, `usHood` (square or
aero), `oldBonnet`, `squareBonnet`; `euSemi`, `usSemi`, `drawbar`; `tractor`, `rigid`,
`behindCab`.

### Cabs

- **cabover**: a shell lofted between levels of a rounded plan (the shell of
  [trucks.md](trucks.md)): an upright lower front, the raked windscreen, a roof edge rounded
  in, a high roof's visor band; the windscreen (whole or split), side windows and door
  seams, grille (bars, slots, mesh, chrome), lamps (round, rectangular, slim), bumper with
  indicators and plate, steps and mudguards behind the front wheel, mirrors (arm, camera,
  West Coast post, small), roof deflector, beacons or a light bar, clearance lamps, a colour
  band and a stripe; a crew cab's second doors; an open cab (body to the belt, the
  windscreen on its posts). A **low cab** (Econic, Autocar ACX, Tesla Semi, Rosenbauer
  Panther) whose bottom is below the front wheels' sweep is cut round the arch: the shell
  starts above the arch, the lower band ahead of and behind it. A cab may sit off the centre
  line (`offset`: the crane carrier's, the mining trucks').
- **hood** and **bonnet**: a hood whose core between the front wheels stays narrower than
  the steered tyres' sweep and widens over them (square, round, aero, sloped), the grille
  and lamps on it, fenders arched over the wheels, the bumper; the cab box behind, a US
  sleeper (raised and faired in when taller), chrome stacks and air cleaners. A `bonnet`
  (historic) has round fenders with the lamps on them and running boards.
- **granite** (`CabSpec.granite`, `truckGranite.ts` `graniteCab`): the Mack Granite's own
  hood cab, drawn instead of the kit's (below, "The Mack Granite").
- **van**: bonnet, windscreen and box in one shell, cut round both axles' arches. A van may
  draw its own shell instead (see "A design's own drawing" below): `dailyShell` (the Iveco
  Daily's, which draws its tail too, so the chassis adds no van tail), `transitShell` (the
  Ford Transit Mk1's, given the same place and returning the same result; it sets
  `drewOwnBody` on the result as it draws its arches and tail itself, so the chassis adds no
  mudguards and no tail) or `typeHShell` (the Citroen H Van's, below).
- **mining**: the deck across the front over the radiator, its handrails and the diagonal
  stair, the cab on the deck's left, the bumper; the dump body's canopy reaches over it.
- **a design's own drawer**: a cab whose face the kind cannot express names its own
  `CabSpec.cabDrawer`, drawn in place of its kind's (the kind still names it for the fleet's
  features), and its trailers an optional `TrailerSpec.trailerExtras` (the Peterbilt 379; the
  Kenworth C500's cab, below; see "A design's own drawing" below).

#### The Ford Transit Mk1

The short-wheelbase panel van at its published size - 4.43 m over the bumpers, 2.69 m
wheelbase, 1.97 m wide (2.24 m over the wing mirrors), 1.99 m high, 0.63 m tyres - measured
on the four photographs in `assets/ford-transit-mk1/` (the side photo at about 241 px/m from
its 4.43 m length; the arch radius, belt, bonnet, windscreen and door from it). Its own shell:
the upright face from the sill to the bonnet's edge at 1.03 m, the short bonnet rising 0.67 m
back to the windscreen's foot at 1.33 m, the windscreen raked 0.44 m back to 1.86 m and
wrapped round its corners, the roof rounded in front and behind; the lower body cut round
round wheel arches (a 9-piece crown and a lip each). The face from the 1966 camper's front
photo: the head lamps in body-coloured pods at the very corners (chrome rings), the dark band
under the bonnet's edge with the chrome FORD letters drawn in strokes, the silver grille with
five dark slots and its uprights wrapping round the corners under the lamps, the round
indicators in it, the chrome bumper round the corners with the plate. The sides: the cab
doors with their windows and quarter-light posts, the door seams (the front edge rising from
the arch), the belt crease the whole length, the swage between the arches, the drip rails;
blank panel sides with the nearside (left) load door. The rear from the 1966 camper's rear
photo: the twin doors with their windows, the tall tail lamps on the corners (indicator over
the tail lamp, in a housing) with the reflectors, the split chrome bumper round the corners
with the plate between, the tail pipe. Wing mirrors on stalks. The colour changes only the
paint; the low detail keeps the lower body round the arches, the body to the belt, the
bonnet, the cab and van box with its windscreen, the grille and both bumpers.

#### The Citroen H Van

The **Citroen H Van**'s shell (`typeHShell`, `typeHVan.ts`) is measured on the side-on photograph
(247 px/m from the 2.53 m wheelbase) and checked against the front three-quarter, right
side and rear photographs in `assets/citroen-h-van/`. A loft of levels whose plan has a
flat face and corners that run from straight (the bonnet's raked cheeks, 0.24-0.40 m deep
from the 0.72 m wide grille shell to the full 1.99 m) to quarter ellipses (the cab's
corners, the roof's dome reaching back from the brow over the windscreen to full height at
the B-pillar). The face: the upright grille shell (u 0.13, 0.44-1.35 m) with its slats,
centre bar and double chevron, two vents and the plate; the cheeks' horizontal ribs, their
two top vents and the round head lamps standing forward of them; the wings flaring 3 cm
out of the side round the front wheels with a stone guard and the indicators; a tube
bumper on brackets at 0.36 m. The one-piece windscreen (1.36-1.88 m, 0.14 m rake) in its
rubber, wipers, chrome mirrors on arms. The sides: the rear-hinged cab doors with their
raked front edge, rounded windows, ribs, handle and hinges; the belt crease at 1.30-1.36 m
over two rows of horizontal ribs (0.066 m pitch) split by the seam at 0.91 m, the smooth
upper panel, the gutter; the sliding door on the right, ribbed full height; the lockers'
seams on the left; the arches' lips. The rear: the tailgate over the two ribbed doors.
Front-wheel drive (the front axle driven), 0.70 m tyres, the floor-low sill at 0.28 m.
The kit's van tail lamps and rear bumper are kept (the real lamps are round, on the
corner pillars).

### The Kenworth C500's cab

`veh-kenworth-c500-log` draws its own cab (`kenworthC500Cab` on `CabSpec.cabDrawer`, `generator/kenworthC500.ts`),
modelled on the photographs in `assets/kenworth-c500-log/`: a C500 mixer of the 1970s in a
maker's photograph (front three-quarter: the hood, grille, fenders, lamps, bumper and air
cleaner), a C500 dump truck abandoned in British Columbia (the fenders, the air cleaner on the
cowl, the cab), an oilfield C500 side-on (hood to cab proportions, the stacks behind the cab)
and an Oregon log truck with its pole trailer (a T800, the trade's equipment: the headache rack,
bunks and stakes, the load's height). Measured in the side photo at about 27 px/m (1,280 px wide; the cab's
3.2 m roof and the bumper's 0.55 m bottom): the hood's top level with the windscreen's foot,
bumper to back of cab 3.75 m. The parts:

- the **square hood**, 1.32 m wide, flat-topped at 2.12 m, from the grille's face 0.28 m behind
  the bumper's to the cab; below it the radiator's face ahead of the front wheels and a narrow
  core between them (inside the steered tyres' sweep);
- the **grille** over the whole face, a dark field with eleven vertical bars and a cross bar,
  the emblem on the surround, the badge and the hinge seam on the hood's sides;
- the **square fenders**: flat steel tops at 1.46 m from the aprons to the cab, the aprons
  down to the bumper ahead of the wheels' sweep with the **twin round lamps** in a dark
  housing, the indicators and clearance lamps, a deep outer lip over the tyre, the side
  skirt ahead of the wheel and the splash plate behind it;
- the **deep box bumper** (0.37 m deep, 0.47 m tall), its tow pin and hooks;
- the **air cleaners**: drums 0.46 m across standing on the fenders at the cowl, to 2.66 m,
  with their bands, caps and elbows into the hood;
- the square upright **day cab** (1.6 m, roof 3.2 m) with its split windscreen, door, back
  window, handles and grab rails, the two-tread steps, the West Coast mirrors, the roof's
  clearance lamps;
- the **twin exhaust stacks** behind the cab to 4.0 m, in their shields and sleeves; the
  headache rack (posts, top beam, two rails and seven bars, to 3.95 m) stands behind them.

The kit draws the log truck's bunks (a beam, two stakes standing 0.3 m over the load and
their chain hooks), the swivel bunk's bolster on the truck, the pole and the pole trailer's
frame, its lamp bar and mud flaps behind the tandem. The logs lie close-packed, each upper row
in the grooves of the one below (6, 5, 6, 5, 6: 28 logs, two a step) to 3.54 m. Deviations:
the cab and hood are boxes with small radii, not the real panels' curves; the grille's bars
and the lamps are painted on; the wheels are discs where many C500 loggers run spoke wheels.

### Chassis

Frame rails (inside the steered tyres' sweep), the engine block, axles with differentials,
single or dual tyres (16-gons with a flat side on the road; `lite` 12-gons for a road
train's trailers; spoked for the Model TT), mudguards below whatever rides over them
(none with `noRearBlades`: a US dump truck's bare tandem), box or
round fuel tanks and side guards fitted into the gaps between the wheels' sweeps, the fifth
wheel, a hitch. Any number of axles may steer (8x4 tippers, the AEC Mammoth Major, the
BelAZ, the crane carrier): each steered axle is a pair of parts in the truck's node
(`wheel-front-left`, `wheel-front-2-left`, ...), its wheelbase to the mean of the fixed
axles, so the rig's Ackermann angles turn the second axle less.

### Bodies

`box`, `curtain`, `reefer` (unit on the front wall), `container`, `tank` (round or
elliptical, bands, walkway, manholes, saddles), `tipper` (bin, headboard, ribs, ram; with
`load: gravel` a coal, an iron ore, a grain, a stone and a sand heap, each a hidden load part on the bin's floor,
[loads.md](loads.md)), a `tipper` with `usDumpBin` is the US dump body (`truckGranite.ts` `usDumpBin`: below, "The Mack Granite"), `dump` (a mining body with its canopy), `flatbed` (with no `load`, bundles of
lumber and pallets of cement, each a hidden stepped load part on the deck: a bundle or a pallet a step,
the bottom layer first), `dropside`, `canvas` (dropside and
tilt), `logs` (the logs a hidden `wood` load part on the bunks, stepped a log or two at a time, the bottom row first), `mixer` (the tilted drum, its stripe, water tank, hopper and chute), `refuse`
(rounded body, rear loader), `crane` (loader crane behind the cab), `boom` (a mobile
crane's superstructure; the boom is a part), `carCarrier` (two decks; with `load: cars` the
cars a hidden `goods` load part on the lower deck, stepped a car a step, the lower deck first),
`fire` (roller-shutter lockers, roof ladder or monitor), `ladder` (turntable; the ladder set
is a part), `sweeper`, `plough` (front blade), `lowLoader` (gooseneck, well deck, an
excavator as `load: machine`, part of the model: no commodity), `artBox` (painted panels and lamps), `van`/`none`.

### A design's own drawing

A design drawn from its photographs (a detail pass, "Detailed designs" below) draws what the
kit's generic parts cannot in its own module, through optional hooks on the spec; the kit still
lays out the truck, its parts, rig and low detail, and every design that leaves a hook unset
builds as before. Each hook is one design's, with that design's meaning:

- **Whole cab or body** - `TruckSpec.ownCab(k, cab, place)` replaces the kit's cab of
  `cab.kind` (returning the same `CabResult`) and `TruckSpec.ownBody(k, body, place)` the truck
  body of `body.kind`, whose kind still names the cargo (`OwnBodyPlace`; the Volvo FMX Tipper).
  `TruckSpec.photoDraw.cab(k, cab, place)` likewise replaces the cab, and
  `photoDraw.trailer(k, trailer, { ox, rear, frameTop, pivot })` adds to each trailer's part
  after the kit has drawn it (`PhotoTrailerPlace`); the cab spec still states the cab's sizes
  (hood, cab and sleeper lengths), which the layout uses to place the fifth wheel (the Western
  Star 4900). `CabSpec.granite` draws the Mack Granite's hood cab (`truckGranite.ts`
  `graniteCab`) in place of the kit's hood cab, `BodySpec.usDumpBin` its US dump body in place
  of the kit's tipper bin, and `ChassisSpec.noRearBlades` leaves out the flat mudguard blades
  over the rear axles (the Mack Granite, below). `CabSpec.cabDrawer(k, cab, place)` is a
  design's own cab drawer, used in the truck's part instead of the kind's (returning the same
  `CabResult`), and `TrailerSpec.trailerExtras(k, trailer, { ox, rear, frameTop })` adds a
  design's own trailer detail, drawn last in the trailer's part (the Peterbilt 379; the Kenworth
  C500 and the Kenworth W900 draw their cabs on `cabDrawer` too; `cabDrawer`'s `CabResult` gives
  the back wall, the steps' end for the fuel tanks and the width the tanks reach).
  `BodySpec.bespokeBody(k, body, place)` draws a truck or trailer body in place of the kit's
  body of its kind (`BodyPlace`), while its `kind` still tells the rest of the kit what it is
  (the trailer's swing radius, its cargo), and `TrailerSpec.sideGuards: false` leaves a
  semi-trailer's side guards out (a US trailer has none; a skirt or hose tubes stand there;
  both the Kenworth W900).
- **Van shells** (a `van` cab), each in place of the kit's `vanCab`: `CabSpec.dailyShell` (the
  Iveco Daily's; it draws its tail too, so the chassis adds no van tail), `CabSpec.transitShell`
  (the Ford Transit Mk1's; it sets `drewOwnBody` on its `CabResult` as it draws its wheel
  arches and tail, so the chassis adds no rear mudguards and no tail) and `CabSpec.typeHShell`
  (the Citroen H Van's `typeHVanCab`).
- **Cab-over faces** - `CabSpec.ownFace(k, at)` is called in place of the kit's grille, head
  lamps, bumper, sun visor and mirrors, with the shell's levels, front, back, bottom, half width
  and the cab's placement (`OwnFaceAt`); the kit still draws the shell, windscreen, side glass,
  steps, fenders and roof equipment (the Volvo FH16). `CabSpec.caboverFace(k, face)`: the kit
  draws no grille, head lamps, bumper or sun visor (it keeps the mirrors) and calls the hook
  last in `caboverCab`, inside the truck's part, with the shell's levels, front, back, half
  width and bottom and the front axle's place and sweep (`CaboverFace`); the hook may draw
  anything else on the cab too (deflectors, fairings, skirts) and keeps its own masses for the
  low detail. `CabSpec.quarterWindow: false` leaves out the rear quarter window the kit draws on
  a long cab-over without a sleeper box (both the Iveco S-Way).
- **Fittings and trailer bodies** - `TruckSpec.ownFittings.truck(k, at)` and `.trailer(k, at)`
  are called in the truck's part after its chassis and body, and in each trailer's part after
  the trailer (`OwnFittingsAt`: the unit's x frame, hinge, the drawn cab, tyre radius and track,
  the trailer's spec; the Volvo FH16). `TrailerSpec.trailerOwnBody(k, body, place)` draws the
  trailer's body in place of the kit's body kind; the kit still draws the underframe, landing
  gear, axles, mudguards, side guards and rear end (`TrailerBodyPlace`: the trailer's front and
  rear, the underframe's top, the tyres and the axles' x), and the body kind stays what the
  parameters and OpenTTD read (the Iveco S-Way).

Masses drawn with `Kit.mass`/`keep` in a hook join the low detail like the kit's own.

### Trailers: a chain of sections

The rig ([vehicle-rig.md](vehicle-rig.md)) holds any number of sections hinged in a chain, so
a truck is the part `truck` and one part per trailer: `trailer`, `trailer2`, `trailer3`, each
pivoted at its hinge with the unit ahead, no joints (no bellows):

- a **semi-trailer** hinges at the king pin on the tractor's fifth wheel. `tractor()` places
  the fifth wheel so the trailer's front swings clear of the cab's back (`swingRadius` plus
  12 cm) and the drive axles just behind it; the trailer's underframe starts 1 cm above the
  fifth wheel; what of it hangs lower (landing gear, a low loader's well deck, a car
  carrier's lower deck) stands outside the circle the tractor's rear wheels sweep;
- a **drawbar trailer** (MAN F8, Skoda 706 RT) hinges at the hitch behind the unit ahead. Its
  drawbar and front axle are rigid with it: the real turntable is a second hinge the chain
  leaves out;
- a **road train** (Kenworth T909, `load`: 2 or 3 trailers) is a semi-trailer with a rear
  hitch and one or two converter dollies, each dolly rigid with the semi-trailer it carries,
  hinged at the hitch ahead (the dolly's fifth wheel is the hinge left out);
- the **log truck** (Kenworth C500) hinges at the truck's swivel bunk: the logs, the pole
  and the trailer's bunk and axles turn about it, as a real pole trailer is pulled through
  its load;
- the **articulated dump truck** (Bell B60E) is two units: the front unit and the dump unit
  hinged behind the cab. The real truck steers by its hinge alone; every road vehicle here
  has steered front wheels (the rig and its test require them), so the front axle has a
  nominal 12-degree lock.

The largest bend is the rig's `maxBendDeg` (70 degrees by default; the road train 45, the log
truck 40, drawbar trailers 55). The game's truck import names its nodes `truck` and
`trailer`; a road train's `trailer2` and `trailer3` need the game to follow the chain (it
moves an articulated bus's sections the same way).

### The low detail

`buildTruckLod` draws the masses the full model keeps (`Kit.keep`/`mass`: the shells' bounds,
the bodies, bumpers, tanks, fenders), each a box in its colour in its section, the
windscreens and side windows in the LOD glass on their shells' boxes, the wheels as hexagonal
discs, within 100 triangles a section (at most 300; `fitLod` drops the ranked details
first). The sections are the full rig's.

### The Mack Granite

`veh-mack-granite-dump` is drawn from its photographs rather than from the kit's
generic shapes (`truckGranite.ts`, switched on by `CabSpec.granite` and `BodySpec.usDumpBin`;
every other design builds byte-identical). It is a Granite GU 6x4 dump truck with the 2008
face, measured on the left-side photograph in `assets/mack-granite-dump/` at about 170 px/m
(tyres 1.07 m, tandem spread 1.33 m), the face and fittings from the head-on and three-quarter
photographs:

- the **set-forward front axle** 1.05 m behind the bumper; the cowl 2.11 m and the cab's back
  3.45 m back; the tandem 5.80 and 7.13 m back (5.46 m to its centre);
- the **square hood** 2.12-2.22 m high, its face narrower than the hood with chamfered cheeks,
  a crest along its top, the bulldog on the nose, three vents on each side ahead of the cowl;
- the **tall grille**: a chrome surround with its dipped top on a dark shadow line, the black
  insert with six chrome bars and the MACK band; the head lamps (two lenses) in dark housings on
  the fascia's corners, the indicators on the cheeks;
- the black **fender flares** round the front arches (clear of the tyres' sweep at lock) down to
  a mud flap; the polished **steel bumper** with the plate and tow eyes;
- the **day cab**: floor 1.34 m, roof 2.93 m, a raked split windscreen (2.25-2.80 m), the door
  window and seams, the grab handle, the back window, five roof lamps, air horns, West Coast
  mirrors on two chrome arms, spot mirrors on stalks on the hood;
- under the cab the **step box** with chrome treads and a hanging step, behind it the fuel tank
  and the DPF on the right, the battery box and a round tank on the left; the **exhaust stack**
  behind the cab's left corner; mud flaps behind the tandem and no blades over it;
- the **US dump body** (3.71-7.93 m, floor 1.37 m, rim 2.53 m): a smooth bin whose lower edge
  is rounded in, boxed top rails and a rub rail, the headboard and the **cab protector** reaching
  0.62 m forward over the roof to 3.27 m, the tailgate between tall posts (2.73 m) with the tail
  lamps, its apron, the hoist ahead of the bin, the **tarp arms** from pivots on the sides to the
  tarp roll on the protector. The bulk heaps are the kit's five load parts (`load-coal-truck`, ...),
  shaped to the bin's section and heaped 8 cm over the rim.

It counts 3,604 triangles with a heap shown (3,972 with all five); the low detail keeps the
cab, the hood from the bumper's top, the flares as one black band, the bumper, the body and the
protector within its 100 triangles (no heap: the body's box stands to the rim). The front axle,
cab and body positions differ from the earlier draft (which put the axle 1.0 m back and the body
higher and longer); the face is the GU's, not the 2002 CV713's body-coloured grille surround.

## Parameters, game properties, OpenTTD and sounds

- `body` picks the trailer's or the rigid's body (2 to 3 values); `colour` and `livery` only
  recolour (`finishParams`); `load` is the road train's trailers (no cargo: there is no
  loaded/empty parameter);
  `variant` the Xcient's diesel tractor or fuel cell rigid.
- `game`: weight in tonnes (gross, a combination's), power in kW, top speed in km/h, from
  the makers' figures; variants where a body changes the weight.
- OpenTTD (`openttdTable.ts`): the payload, the year being `factTable.ts`'s; cargo and refits follow
  the body - a tank `OIL_`/liquid, a tipper or dump `COAL`/bulk, a log truck `WOOD`, a flatbed
  or low loader `STEL`, a box or curtain `GOOD`/piece, covered, express, a reefer with the
  refrigerated class; fire engines, the ladder, the crane and the sweeper carry nothing
  (capacity 0). Presets: the default and every other body, colour or load.
- Sounds: the derived truck diesel; the Tesla Semi and the fuel cell Xcient run on the
  inverter motor (`soundTable.ts`).

## Real sizes

The mining trucks are at their real size: the BelAZ 75710 20.6 x 10.1 x 8.3 m (over its body's ribs), the
Caterpillar 797F 15.1 x 10.1 x 8.2 m, the Berliet T100 13.6 m long; the road train with three trailers is
47 m long. No shared test holds them to the road envelope: `test/models.test.ts` checks the
2.7 m width and 4.115 m height of the `VEHICLES` list only, and the fleet's own checks hold
each truck to its spec instead (`test/worldTrucks.test.ts`). The game needs a size class for
them (the spec's open risk).

## Detailed designs

**Kenworth W900** (`kenworthW900.ts`): the long-hood W900L with a 72 in raised-roof sleeper,
from the six photographs in `assets/kenworth-w900/` (its `SOURCES.md` gives each one's use, the
scales and the figures). Bumper to back of cab 3.31 m (130 in), the front axle 0.85 m behind the
bumper, wheelbase 6.6 m (260 in), the fifth wheel 7.15 m back. Of the 130 in, the hood takes
2.1 m from the grille face to the windscreen foot and the cab 0.95 m to the sleeper (the two
W900L photographs give a hood about 2.2 times the cab). Modelled: the chrome bumper with
its ends wrapped back, indicators, fog lamps and tow slots; the narrow grille (1.24 x 1.2 m) in
its chrome surround with 13 vertical bars and the emblem rising over the crown (front photos);
the flat-sided hood with a crowned top and its nameplate, widening back from 1.14 m at the
grille to 1.44 m at the cowl, so the grille stands narrower than the hood and over its crown;
the full swept fenders round the steered wheels from the hood's sides out to 2.44 m, starting
at the bumper's top, wrapping forward of the wheel and running back in a long tail to the step
box, a rolled outer edge, their inner arch widened rather than lifted for the clearance at full
lock, the twin rectangular lamps in chrome pods on their fronts and an amber marker on top; the
tall chrome air cleaners at the cab's front corners with their bands and intakes; the
cab 2.08 m wide with its split flat windscreen, drop visor with five cab lamps, air horns, door
seams, window and handle, chrome sill strip; the West Coast mirrors on two arms with a spot
mirror; chrome step boxes with two treads; the sleeper rising 0.5 m over the cab's roof, its
tall window with cut corners and luggage door; the twin stacks at the cab's back corners with
perforated heat shields, their tops cut back. The kit's chassis adds the frame, the round
chrome fuel tanks under the sleeper and the drive tandem. The **dry van** (default) is a 53 ft
sheet-and-post van: 25 logistic posts a side, top and bottom rails with DOT tape, side markers,
aero skirts in place of the side guards, the front wall's caps, two rear doors with hinges,
four locking bars and the ICC guard's posts. The **tank** is a 42 ft DOT 406 petroleum trailer
(the Loves and Haycock photographs): an elliptical barrel 2.44 x 1.9 m with dished heads and
four compartments, the walkway with a manhole a compartment, low rollover rails and the
fold-down hand rail, the rear ladder, side rails along the barrel's lower edge with their red and
white tape, hose tubes either side, the valve cabinet on the left, the belly's product
manifold, saddles front and rear. Triangles: dry van 6,584, tank 7,060 (the draft's 3,708 and
4,290); the low detail 196 each, the tank as three stacked masses. The livery stays the draft's
black; makers' lettering is left out.

- **Volvo FMX Tipper** (`worldTruckVolvoFmx.ts`, detail pass): the current FMX (2013 on) day cab
  measured on `assets/volvo-fmx-tipper/` - the face (from the head-on photo, scaled on the 2.49 m
  cab): the shell from 1.30 m (over the front wheels' sweep) leaning 5 cm back to the windscreen's
  foot at 2.17 m, the screen raked 0.25 m to its head at 2.93 m, roof 3.15 m, plan corners 0.25 m;
  the black upper panel (1.74 m to the screen) with its chrome strip, the diagonal iron mark and the
  logo, the VOLVO grille band (1.40-1.66 m) with lettering and the FMX badge; the lower front of
  cab-coloured lamp corners (0.84-1.34 m) with the tall head lamps behind four-bar guards and the
  black lower grille, the three-piece steel bumper (0.53-0.88 m) with tow eye, fog lamps and the
  silver skid plate; the steps ahead of the front wheel under a cab-coloured door corner (the 2.Gen
  side photo), the thick black arch flares, the door and window outline (cab back 0.35 m behind
  the front axle), the black sun visor with its orange stripe, the main and wide-angle mirrors and
  the kerb mirror, two beacons. The chassis: two steered axles 1.9 m apart, the bogie 1.37 m (the
  460 8x4 photo), the fuel and AdBlue tanks on the left, the battery box on the right, the stack
  behind the cab's right corner; rims in the cab's blue (the 20200507 photo). The half-pipe bin
(the 420, 460 and gravel photos): a U section swept along the truck, 2.45 m over the top rails and
1.15 m deep (floor 1.45 m, rails 2.60 m), its 1.2 m flat bottom curving up into the sides, the rear
end raked 0.35 m; the straight top rail with a reflective strip, the headboard rising 0.5 m into a
cab protector, the tailgate following the U, the ram; its five bulk heaps are the kit tipper's load
parts (`heap`, coal, iron ore, grain, stone, sand) with a section fitted 3 cm inside the U. The
door window reaches back to the B-pillar, 0.12 m short of the cab's back. 4,098 triangles with the
largest heap (2,746 before); the low detail 98 (100).

- **`veh-iveco-s-way`** (`generator/ivecoSWay.ts`, `assets/iveco-s-way/`). The AS high-roof
  cab (2.30 m, roof 3.95 m) on a 3.80 m wheelbase, the fifth wheel 4.55 m back of the nose, so
  the curtainsider combination is 16.55 m (16.59 m over the grille and the rear door bars). Its
  face, measured on the Edeka head-on photo (107 px/m on the 2.49 m cab): the black inverted
  trapezoid grille from 0.44 m (1.20 m wide) up to 1.66 m (1.76 m wide) with five silver chevron
  bars rising to its sides (the Madrid, prototype and cropped head-on photos), the slim LED head
  lamps rising outward from beside the fourth bar round the lower corners with the indicators at
  their outer ends, the body-coloured bumper band and the black lip with the plate, the black
  band under the windscreen (2.00-2.72 m) and up its sides, and the black visor wedge over it
  (to 2.98 m) leaning out ahead of the roof cap (the IMG 2022 and Nufam three-quarters). The
  sides: the door window dipping toward the mirror, no rear quarter window, the cab-coloured
  step fairing with its two step recesses over the kit's steps, the side deflectors from the
  fairing up to the roof standing 0.30 m back of the cab (Nufam, Vilanova), and cab-coloured
  skirts with a black foot between the fairing and the drive wheels. Bodies: `curtain` a
  European curtainsider 13.6 m (white roof and front wall with its corner posts and clearance
  lamps, the blue curtains with 23 tensioning straps a side on their buckles, the rails, the
  marker lamps, the rear portal, two doors and four locking bars); `tank` a European
  multi-compartment aluminium fuel tank semi-trailer 12.4 m (Stokota, Pforzheim and Polizei
  photos: a flattened elliptical section 2.47 m wide from 1.27 to 3.20 m, raised to 1.52 m over
  the fifth wheel for its first 3.0 m and stepping down by 3.5 m, the front 0.25 m back of the
  trailer's front, five compartments with four bulkhead bands and a manhole dome each, the
  walkway and the folded rails on six posts, the loading cabinets ahead of the axles and two
  hose tubes a side over them, the rear valve box with the orange ADR plate and the outlets,
  the ladder up the rear head); 15.36 m over everything. Triangles: 4,766 with the curtain,
  4,940 with the tank (LOD 176 and 186; before the pass 3,018 and 3,302, LOD 166 and 176).

- **Volvo FH16** (`veh-volvo-fh16`, `generator/volvoFh16.ts`): the current FH (2021 on), FH16
  Globetrotter XL cab (2.49 x 2.3 m, roof 3.98 m, windscreen 2.22-3.12 m) on a 6x4 tractor
  (front axle 1.45 m back of the nose, drive axles at 4.5 and 5.82 m: 3.7 m to the bogie's centre,
  tyres 1.1 m, fifth wheel 1.2 m high at 4.85 m). Its face (`fh16Face`), from the IAA 2024 FH16 780
  and the 2024 FH16 photographs (heights scaled to the published roof): the lower front with the dark
  air dam (0.3-0.5 m) and the plate, the lower grille's chrome frame (1.6 m wide, 0.5-1.14 m)
  narrowing at its foot round two dark insets with their bars and its comb, the upper grille's
  vertical slats (1.2-1.52 m) in a dark surround, the tall V-shaped head lamps at the corners (lens,
  the running light down the inner edge and along the foot, fog lamp, the housing wrapping onto the
  side with its indicator), the iron mark (ring, dark centre, arrow) with its diagonal across the panel
  under the wiper cowl (1.98-2.2 m, two vents), the windscreen's black frame and wipers, the dark sign
  band with its light and the sun visor's lip over the windscreen, and the big mirrors (main and
  wide-angle glass) on arms from the door's top. Its fittings (`fh16Tractor`): the step casings behind
  the front wheels, the side deflectors back of the cab's rear corners, and side skirts over the tanks
  from the steps to the drive axles (the Globetrotter and the tow truck photographs). The
  `lowLoader` trailer (`fh16Trailer`; the Langendorf semi-low-loader photographed behind an FH) is a
  3-axle semi-low-loader of 15.5 m: the gooseneck rests on the fifth wheel (floor 1.21 m, top 1.66 m)
  with a wooden deck, the **well deck flat at 0.92 m**, 2.54 m wide, from 4.5 to 10.65 m back of the
  trailer's front (6.15 m, where the loads stand), the deck over the axles (1.43 m) with its wooden
  deck, lashing points, side marker lamps and cross-members along the well, and the red-and-white
  warning boards on the rear corners; the `curtain` trailer (the FH12 curtainsider photograph) has a
  light grey curtain with its straps and buckles along the foot. The low loader carries the flat
  loads (`load: "flat"`, [loads.md](loads.md)): the excavator as goods, logs, steel tubes, lumber
  and cement. 4,920 triangles (low loader with the excavator, counted before the flat loads) and
  5,856 (curtain), the low detail 144 and 114.

## Deviations

- Cab shapes are generic per kind: a design is its sizes, axles, colours and kit options, not a
  surface traced from photographs; makers' badges, lettering and liveries' logos are left out. The
  designs drawn from their photographs (the detail passes: "A design's own drawing", "Detailed
  designs") add their own shells, faces, bodies and fittings, the Ford Transit Mk1's FORD letters
  among them.
- Doors open nowhere; cabs have no interiors.
- Drawbar trailers and road train dollies have one hinge each, not two (above).
- The mobile crane's boom and the turntable ladder are parts (`boom`, `ladder`) the game may
  turn, with no clip; the tipper bins do not tip.
- The Bell B60E's nominal front-wheel lock (above).
- The Pakistani and Indian trucks' painting is panels in three colours, not the real art.

## Checks

- `test/worldTrucks.test.ts`: all 100 in the catalog with their OpenTTD entries; cargo by
  body; the electric motors; real sizes (BelAZ, kei truck, road train); colours change only
  colours; for every design's sampled parameters the budget (10,000), standing on y = 0, its
  length, the rig's steered axles and chain, the LOD within its budget, as long, glazed and on
  the road, the head lamps; and for **every** truck (not only the sample) the steered tyres
  at full lock and each hinge at its largest bend and half of it, triangle against triangle.
- `test/rig.test.ts` swings every hinge of the sampled trucks' chains (the "semi-trucks" check,
  generalised from one trailer to a chain).
- `test/worldFleet.test.ts`: references, licences, published figures, the covering sample.
- The catalog sweep (`pnpm exec vitest run catalog -t "<id>"`) for the sampled trucks; `pnpm
  build` builds all 100 with their budgets and the z-fighting guard.
