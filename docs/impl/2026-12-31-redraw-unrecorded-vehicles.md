# Redrawing the 115 confirmed vehicles without a recorded making

**Covers** - the working list of the redraw the user asked for on 2026-12-31: every confirmed vehicle that had no `created` or `rebuilt` entry in the model history, worst quality score first, unscored ones last.
**Code** - `.agents/skills/detailed-vehicle/redraw-queue.md` (the way of working), `generator/historyTable.ts` (a vehicle is done when it has a `rebuilt` entry)
**See also** - [../site/model-history.md](../site/model-history.md), [../models/quality-score.md](../models/quality-score.md)

Batches of six, one agent per vehicle, landed on the session's branch and, once tested, on `master` (the user agreed on 2026-12-31).

| # | Vehicle | Title | Score |
|---|---|---|---|
| 1 | `proc-vehicle-glacier-express` | Glacier Express coach | 69 |
| 2 | `proc-vehicle-sbb-fv-dosto` | SBB FV-Dosto | 69 |
| 3 | `proc-vehicle-sbb-rae-tee` | SBB RAe TEE II | 69 |
| 4 | `proc-vehicle-shinkansen-n700s` | Shinkansen N700S | 69 |
| 5 | `proc-vehicle-siemens-alc42` | Siemens ALC-42 Charger | 69 |
| 6 | `proc-vehicle-sncf-x73500` | SNCF X 73500 | 69 |
| 7 | `proc-vehicle-cr-cr300bf` | Fuxing CR300BF | 70 |
| 8 | `proc-vehicle-cr-crh1a` | CRH1A | 70 |
| 9 | `proc-vehicle-db-423` | DB 423 | 70 |
| 10 | `proc-vehicle-db-ice4` | ICE 4 | 70 |
| 11 | `proc-vehicle-obb-cityshuttle-dd` | OBB CityShuttle double-deck coach | 70 |
| 12 | `proc-vehicle-prr-gg1` | PRR GG1 | 70 |
| 13 | `proc-vehicle-talgo-iii` | Talgo III | 70 |
| 14 | `proc-vehicle-budd-rdc` | Budd RDC | 71 |
| 15 | `proc-vehicle-cd-814` | CD 814 Regionova | 71 |
| 16 | `proc-vehicle-cr-df8b` | CR DF8B Dongfeng | 71 |
| 17 | `proc-vehicle-cr-hxd3d` | CR HXD3D | 71 |
| 18 | `proc-vehicle-csd-t499` | CSD T 499.0 / CD 759 Kyklop | 71 |
| 19 | `proc-vehicle-ir-icf-coach` | IR ICF coach | 71 |
| 20 | `proc-vehicle-ns-mat54` | NS Mat '54 Hondekop | 71 |
| 21 | `proc-vehicle-ns-sgm` | NS SGM Sprinter | 71 |
| 22 | `proc-vehicle-obb-4020` | OBB 4020 | 71 |
| 23 | `proc-vehicle-odakyu-gse` | Odakyu Romancecar GSE | 71 |
| 24 | `proc-vehicle-shinkansen-100` | Shinkansen 100 series | 71 |
| 25 | `proc-vehicle-sncf-cc40100` | SNCF CC 40100 | 71 |
| 26 | `proc-vehicle-sncf-cc72000` | SNCF CC 72000 | 71 |
| 27 | `proc-vehicle-cr-c70-wagon` | CR C70 / P70 wagon | 72 |
| 28 | `proc-vehicle-ir-wdg4g` | IR WDG-4G | 72 |
| 29 | `proc-vehicle-jnr-103` | JNR 103 series | 72 |
| 30 | `proc-vehicle-ns-3700` | NS 3700 | 72 |
| 31 | `proc-vehicle-obb-1099` | OBB 1099 | 72 |
| 32 | `proc-vehicle-obb-4010` | OBB 4010 Transalpin | 72 |
| 33 | `proc-vehicle-ship-cutty-sark` | Cutty Sark | 72 |
| 34 | `proc-vehicle-sncf-x3800` | SNCF X 3800 Picasso | 72 |
| 35 | `proc-vehicle-american-440` | Golden Spike 4-4-0 | 73 |
| 36 | `proc-vehicle-cr-hxn5` | CR HXN5 | 73 |
| 37 | `proc-vehicle-cr-sy` | CR SY | 73 |
| 38 | `proc-vehicle-db-472` | DB 472/473 | 73 |
| 39 | `proc-vehicle-ir-memu` | IR MEMU | 73 |
| 40 | `proc-vehicle-jr-e235` | JR E235 | 73 |
| 41 | `proc-vehicle-metrans-sggmrss` | Metrans Sggmrss 90' | 73 |
| 42 | `proc-vehicle-ns-ddz` | NS DDZ | 73 |
| 43 | `proc-vehicle-renfe-269` | Renfe 269 | 73 |
| 44 | `proc-vehicle-sbb-ew4-coach` | SBB EW IV coach | 73 |
| 45 | `proc-vehicle-sncf-bb27000` | SNCF BB 27000 Prima | 73 |
| 46 | `proc-vehicle-sncf-bb67400` | SNCF BB 67400 | 73 |
| 47 | `proc-vehicle-sncf-corail-coach` | SNCF Corail coach | 73 |
| 48 | `proc-vehicle-sncf-grand-confort` | SNCF Grand Confort | 73 |
| 49 | `proc-vehicle-ir-wdp4d` | IR WDP-4D | 74 |
| 50 | `proc-vehicle-jnr-dd51` | JNR DD51 | 74 |
| 51 | `proc-vehicle-jnr-ef66` | JNR EF66 | 74 |
| 52 | `proc-vehicle-kintetsu-hinotori` | Kintetsu Hinotori | 74 |
| 53 | `proc-vehicle-renfe-319` | Renfe 319 | 74 |
| 54 | `proc-vehicle-renfe-440` | Renfe 440 | 74 |
| 55 | `proc-vehicle-sncf-cc7100` | SNCF CC 7100 | 74 |
| 56 | `proc-vehicle-ciwl-car` | Wagons-Lits car | 75 |
| 57 | `proc-vehicle-cr-ss8` | CR SS8 Shaoshan | 75 |
| 58 | `proc-vehicle-dmrc-rs1` | Delhi Metro RS1 | 75 |
| 59 | `proc-vehicle-drg-e18` | DRG E 18 | 75 |
| 60 | `proc-vehicle-lisbon-metro-ml95` | Lisbon Metro ML95 | 75 |
| 61 | `proc-vehicle-sbb-roter-pfeil` | SBB Roter Pfeil | 75 |
| 62 | `proc-vehicle-ship-lng-moss` | Moss LNG Carrier | 75 |
| 63 | `proc-vehicle-blue-train-24` | Blue Train 24 series | 76 |
| 64 | `proc-vehicle-cd-812` | CD 812 / 912 Esmeralda | 76 |
| 65 | `proc-vehicle-db-650` | RegioShuttle RS1 | 76 |
| 66 | `proc-vehicle-db-vt98` | Uerdingen railbus VT 98 | 76 |
| 67 | `proc-vehicle-hankyu-9000` | Hankyu 9000 series | 76 |
| 68 | `proc-vehicle-ir-lhb-coach` | IR LHB coach | 76 |
| 69 | `proc-vehicle-obb-2016` | OBB 2016 Hercules | 76 |
| 70 | `proc-vehicle-obb-2043` | OBB 2043 | 76 |
| 71 | `proc-vehicle-ge-p42dc` | GE P42DC Genesis | 77 |
| 72 | `proc-vehicle-prague-metro-81-71m` | Prague Metro 81-71M | 77 |
| 73 | `proc-vehicle-us-caboose` | Cupola caboose | 77 |
| 74 | `proc-vehicle-cd-140` | CD 140 bobina | 78 |
| 75 | `proc-vehicle-cr-ss4` | CR SS4 Shaoshan | 78 |
| 76 | `proc-vehicle-db-120` | DB 120 | 78 |
| 77 | `proc-vehicle-ns-1300` | NS 1300 | 78 |
| 78 | `proc-vehicle-nyc-r160` | NYC Subway R160 | 78 |
| 79 | `proc-vehicle-amtrak-superliner` | Amtrak Superliner | 79 |
| 80 | `proc-vehicle-cr-ss1` | CR SS1 Shaoshan | 79 |
| 81 | `proc-vehicle-db-101` | DB 101 | 79 |
| 82 | `proc-vehicle-sf-cable-car` | San Francisco cable car | 79 |
| 83 | `proc-vehicle-obb-1110` | OBB 1110 | 80 |
| 84 | `proc-vehicle-cr-crh2g` | CRH2G | 81 |
| 85 | `proc-vehicle-ns-icr-coach` | NS ICR coach | 81 |
| 86 | `proc-vehicle-us-boxcar` | 50 ft boxcar | 81 |
| 87 | `proc-vehicle-cr-df11` | CR DF11 Dongfeng | 82 |
| 88 | `proc-vehicle-eas-open-wagon` | Eas Open Wagon | 82 |
| 89 | `proc-vehicle-sbb-ic2000` | SBB IC 2000 coach | 82 |
| 90 | `proc-vehicle-cta-5000` | Chicago 'L' 5000-series | 84 |
| 91 | `proc-vehicle-cd-cargo-habbillns` | CD Cargo Habbillns | 85 |
| 92 | `proc-vehicle-ns-1700` | NS 1600 / 1700 | 86 |
| 93 | `proc-vehicle-us-well-car` | Double-stack well car | 86 |
| 94 | `proc-vehicle-airbus-beluga` | Airbus Beluga A300-600ST | none |
| 95 | `proc-vehicle-airbus-h145` | Airbus Helicopters H145 | none |
| 96 | `proc-vehicle-boeing-737` | Boeing 737-800 | none |
| 97 | `proc-vehicle-boeing-747` | Boeing 747-400 | none |
| 98 | `proc-vehicle-br-mk1-coach` | BR Mk1 coach | none |
| 99 | `proc-vehicle-cabin-classic` | Classic Cable Car Cabin | none |
| 100 | `proc-vehicle-csd-be31` | CSD Be31 | none |
| 101 | `proc-vehicle-csd-bi20` | CSD Bi20 | none |
| 102 | `proc-vehicle-csd-m112` | CSD M 112.0 Steam Railcar | none |
| 103 | `proc-vehicle-legacy-covered-wagon` | Covered Freight Wagon | none |
| 104 | `proc-vehicle-legacy-heavy-wagon` | Uaaikk Low Loader | none |
| 105 | `proc-vehicle-legacy-open-wagon` | Vte Open Wagon | none |
| 106 | `proc-vehicle-mcdonnell-douglas-md11` | McDonnell Douglas MD-11 | none |
| 107 | `proc-vehicle-mercedes-atego-1224` | Mercedes-Benz Atego 1224 | none |
| 108 | `proc-vehicle-nas-flat-wagon` | Nas Flat Wagon | none |
| 109 | `proc-vehicle-ocean-liner` | Ocean Liner | none |
| 110 | `proc-vehicle-praga-rv` | Praga RV | none |
| 111 | `proc-vehicle-raj-hopper-wagon` | Raj Hopper Wagon | none |
| 112 | `proc-vehicle-small-airplane` | Small Airplane | none |
| 113 | `proc-vehicle-tatra-815-tipper` | Tatra 815 Tipper | none |
| 114 | `proc-vehicle-ua-open-wagon` | Ua Open Wagon | none |
| 115 | `proc-vehicle-vanoise-express` | Vanoise Express | none |
