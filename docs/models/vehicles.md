# Vehicles

**Covers** - the procedurally generated road and rail vehicles (an articulated American
truck, the trucks reproduced from the game, and the vlakosimdb transfers: buses, electric, diesel and steam
locomotives, electric and diesel units, high-speed trains, coaches, freight wagons, trams and the metro car), their triangle budget and conventions, articulated vehicles'
parts, steered front wheels and animated running gear, the `sweep` primitive they are mostly built from, and
how to add one.
**Code** - `generator/vehicles.ts`, `generator/cd150.ts`, `generator/cd150Body.ts`, `generator/cd150Under.ts`, `generator/cd150Comparison.ts`, `generator/cd150Report.ts`, `test/cd150.test.ts`, `test/face-cd-150.test.ts`, `generator/cd163.ts`, `generator/cd163Family.ts`, `generator/cd230.ts`, `generator/cdLogo.ts`, `generator/vehicleParts.ts`, `generator/triangleBudget.ts`, `test/triangleBudget.test.ts`, `generator/design.ts`, `generator/meshCore.ts` (`sweep`, `part`), `generator/meshBuilder.ts` (`toGlb`), `src/viewerHighlight.ts`, `test/models.test.ts`, `test/cdLogo.test.ts`, `test/viewerHighlight.test.ts`, `generator/sliceBody.ts` (`drawShell`, `crownPane`), `generator/carbodyKit.ts` (`bandPainter`), `generator/boxLocoKit.ts`, `test/vehicleEnds.test.ts`, `.agents/skills/road-vehicle/SKILL.md`, `.agents/skills/railroad-vehicle/SKILL.md`, `.agents/skills/vlakosimdb-transfer/SKILL.md`
**See also** - [buses.md](buses.md) (the buses), [vehicle-rig.md](vehicle-rig.md) (steered wheels, sections, joints), [trucks.md](trucks.md), [loco-liveries.md](loco-liveries.md) (the locomotives' liveries and the CD 263), [cd-230.md](cd-230.md) (the laminatka), [cz-electrics.md](cz-electrics.md) (CD 110, 130, 140, 169), [csd-coaches.md](csd-coaches.md) (the CSD coaches), [wagons.md](wagons.md) (the freight wagons), [cd-green-white.md](cd-green-white.md), [bmo-double-deck.md](bmo-double-deck.md), [skyscrapers.md](skyscrapers.md) (the mesh builder, "Flicker"), [export.md](export.md), [source-tree.md](source-tree.md), [wagons.md](wagons.md) and [freight-wagons.md](freight-wagons.md) (the freight wagons), [trams.md](trams.md) (the trams and the metro), [mainline-electrics.md](mainline-electrics.md) (CD 180 / 181 / 182, DNT 184.5, DB 111, DR 243 / DB 143 / 112, OBB 1012, 1040), [vectron.md](vectron.md) (the Siemens Vectron), [small-diesels.md](small-diesels.md) (CD 704, 710, 714, 742, DB 212, MUV 69), [czsk-coaches.md](czsk-coaches.md) (the CD Y, ZSR and UIC-Z coaches), [german-coaches.md](german-coaches.md)

## The designs

| id | title | look |
|---|---|---|
| `proc-vehicle-tatra-815-tipper`, `proc-vehicle-praga-rv`, `proc-vehicle-mercedes-atego-1224` | Tatra 815 Tipper, Praga RV, Mercedes-Benz Atego 1224 | three photo-based rigid trucks with steered front wheels; see [trucks.md](trucks.md#photo-based-rigid-trucks) |
| `veh-american-truck` | American Truck | articulated: a red long-nose 6x4 conventional of the Peterbilt 379 type and a 53 ft dry van, measured on photographs (`assets/american-truck/`). Barred grille in a rounded chrome shell, square lamps on the fenders, split screen under a drop visor, vent windows, air cleaners, stacks in heat shields, high-roof sleeper, chrome guards over the tandem; the van's panels, sliding tandem, landing gear and swing doors. Steered front wheels, all outer wheels roll; no badge. 23.0 m, about 9,950 triangles (`generator/americanTruck.ts`, `generator/americanTruckCab.ts`, `test/face-american-truck.test.ts`) |
| `veh-karosa-short`, `veh-karosa-long`, ... | the buses | the vlakosimdb buses: two parametric Karosa families (rigid and articulated) and the single models; see [buses.md](buses.md) |
| `veh-cd-150` | CD 150 / 151 / ZSR 350 | parametric (`livery`: cd150, the default, and the CD 151, 151 CEZ and five ZSR 350 liveries, [loco-liveries.md](loco-liveries.md)): rigid cream/green electric locomotive 150 222-8 measured on photographs: straight ends raked above a crease, a twin headlamp pod, a green skirt lowered between the bogies, opposite grille/window sides, a hood with four grilles on one slope and two single-arm pantographs (rear raised, front folded, knees toward the cab ends), bogies with spoked wheels (each wheelset rolls, the `rolling` clip, [animation.md](animation.md#rolling-wheels)), round axle box covers between dampers, two thick coils a side under a console; 16.80 m over buffers, 5.88 m operating height (the game's contact wire), about 15,100 triangles. [Source notes](../../assets/cd-150/SOURCES.md), [measured comparison](../../assets/cd-150/COMPARISON.md) |
| `veh-cd-163` | CD 163 / 363 | parametric (`livery`: cd163, the default, and ten 162, 163, 362 and 363 liveries, [loco-liveries.md](loco-liveries.md)): rigid rail vehicle (`cd163.ts`, `cd163Family.ts`): the Czech Railways class 163 Bo'Bo' electric 163 244-7 in the green livery with the yellow band - ribbed sides, four portholes opposite continuous intake shutters, the raised cooler box and cant grilles, raked framed windscreens, an upright period CD monogram and condensed number plates, two single-arm pantographs on shedded insulators (rear raised, front folded, knees toward the cab ends), bogies with coil springs, axle boxes, motors and sandboxes; 16.80 m over the buffers, 5.88 m high with the rear collector raised to the game's contact wire, about 15,600 triangles. Modelled from photographs, the vlakosimdb elevation drawings and the official emblem (`assets/cd-163/`, see `SOURCES.md` there) |
| `veh-cd-110` | CD 110 / 111 / 210 | parametric (`livery`: cd110, the default, cd111, cd210, cd111Blue, [cz-electrics.md](cz-electrics.md)): the Skoda centre-cab "zehlicka" shunter 110 038-7, drawn from photographs: ribbed frame, narrow hoods lined with louvred doors, full-width cabinets with the ramp beside the cab, the tall cab with recessed doors, one raised half pantograph (the 210 with its AC breaker), railings, small-wheeled bogies; 14.40 m over buffers, about 15,000 to 15,900 triangles. [Source notes](../../assets/cd-110/SOURCES.md), [measured comparison](../../assets/cd-110/COMPARISON.md) |
| `veh-cd-130` | CD 123 / 130 | parametric (`livery`: cd130, the default, cd123, cd123No019, [cz-electrics.md](cz-electrics.md)): the Skoda 57E / 79E box-cab 130 036-7: bowed ends with framed screens, two pairs of lamps in a raised moulding, the roof headlamp's hood and wide buffers; four windows, the louvred roof hump and single-arm pantographs on the 130, three windows and a hatch, a plank-covered roof, diamond pantographs and longer bogies on the 123 (rear raised, front folded); 17.21 m over buffers, about 15,700 to 15,850 triangles. [Source notes](../../assets/cd-130/SOURCES.md), [measured comparison](../../assets/cd-130/COMPARISON.md) |
| `veh-cd-140` | CD 140 bobina | the Skoda 12E 140 004 in blue and pale green: the rounded cab with the silver whiskers, six portholes a side, the resistor box under two diamond pantographs (rear raised, front folded); 15.74 m over buffers, about 15,900 triangles ([cz-electrics.md](cz-electrics.md)). [Source notes](../../assets/cd-140/SOURCES.md), [measured comparison](../../assets/cd-140/COMPARISON.md) |
| `veh-cd-169` | CD 169 | the Skoda 85E prototype 169 001-5: the long raked windscreen over a dark buffer band with four lamps, ribbed sides with the white-blue-white stripe, roof-edge grilles, two single-arm pantographs (rear raised, front folded); 18.00 m over buffers, about 15,800 triangles ([cz-electrics.md](cz-electrics.md)). [Source notes](../../assets/cd-169/SOURCES.md), [measured comparison](../../assets/cd-169/COMPARISON.md) |
| `veh-cd-180` | CD 180 / 181 / 182 | parametric (`livery`: cd180, cd181, the default, cd181Okd, cd182, [mainline-electrics.md](mainline-electrics.md)): the Skoda Co'Co' "sestikolak" 181 105 on two three-axle bogies: bowed ends (the 180 with its own panoramic face), six machine-room windows (the 180's five and louvre banks), cab doors, the roof headlight, two diamond pantographs (rear raised, front folded); 18.80 m over buffers, about 15,500 to 15,800 triangles. [Source notes](../../assets/cd-181/SOURCES.md), [measured comparison](../../assets/cd-181/COMPARISON.md) |
| `veh-dnt-184-5` | DNT 184.5 | parametric (`livery`: dnt1845, the default, dnt1845No1, dnt1845No2, [mainline-electrics.md](mainline-electrics.md)): the Skoda 93E Bo'Bo'Bo' coal-line locomotive 184 503: raked windscreens, paired lamps, the white V, ribbed sides, windows on one side and five grille banks on the other, a louvred roof hood, single-arm pantographs; 20.35 m over buffers, about 15,800 triangles. [Source notes](../../assets/dnt-184/SOURCES.md), [measured comparison](../../assets/dnt-184/COMPARISON.md) |
| `veh-db-111` | DB 111 | parametric (`livery`: db111, the default, db111Bb, db111S, [mainline-electrics.md](mainline-electrics.md)): the DB 111 147-5 in verkehrsrot (ozeanblau-beige 111 174-9, S-Bahn 111 143-4): a wide flat face with two panes, sides leaning in above the waist, two grille banks and three windows, the roof cover, single-arm pantographs; 16.75 m over buffers, about 15,900 to 16,000 triangles. [Source notes](../../assets/db-111/SOURCES.md), [measured comparison](../../assets/db-111/COMPARISON.md) |
| `veh-dr-243` | DR 243 / DB 143 / 112 | parametric (`livery`: dr243, the default, db143, db143vr, db112, [mainline-electrics.md](mainline-electrics.md)): the LEW body measured on photographs: one frame round both windscreens, round lamps, the ribbed machine room, roof-edge louvres, coil-sprung bogies; the 112 on 8.4 m pivots; 16.64 m over buffers, about 14,700 to 15,700 triangles. [Source notes](../../assets/dr-243/SOURCES.md), [measured comparison](../../assets/dr-243/COMPARISON.md) |
| `veh-obb-1012` | OBB 1012 | the 1996 prototype 1012 001-2: blunt nose, a low windscreen under a dark brow, emblem and number on the nose, slatted red machine room and cab sweeps on white, single-arm pantographs; 19.30 m over buffers, about 15,500 triangles ([mainline-electrics.md](mainline-electrics.md)). [Source notes](../../assets/obb-1012/SOURCES.md), [measured comparison](../../assets/obb-1012/COMPARISON.md) |
| `veh-obb-1040` | OBB 1040 | the Floridsdorf 1040 013 in blood orange with the cream line: a creased face with rounded corners, big round headlamps and one on the dark domed roof, louvres and two windows, the open sprung bogie frame, two diamond pantographs; 12.92 m over buffers, about 15,900 triangles ([mainline-electrics.md](mainline-electrics.md)). [Source notes](../../assets/obb-1040/SOURCES.md), [measured comparison](../../assets/obb-1040/COMPARISON.md) |
| `veh-vectron` | Siemens Vectron | parametric (`livery`: cdEurocity, the default, regiojet, cdWhite, cdCargo383, metrans383, [vectron.md](vectron.md)): the Vectron MS of the Czech operators' leases - the CD Eurocity 193 298, the RegioJet 193 205, the white 193 574 in CD service: the waisted face with its crease, the raked two-part windscreen in a black surround, the louvred grille between the lamp units, one cab door a side at each end, bolted roof fairings, four single-arm pantographs; 18.98 m over buffers, about 13,600 to 15,950 triangles. [Source notes](../../assets/vectron/SOURCES.md) |
| `veh-cd-230` | CD 230 / 240 / 340 | parametric (`livery`: cd230, the default, cd240, cd240No047, cd340, cd242, cd242Blue, [cd-230.md](cd-230.md)): the Skoda 47E "laminatka" 230 025-9 reconstructed from native vlakosimdb XML/BMPs and photographs: rounded glass-fibre noses with the wrap-round windscreen, headlight housing, vents, lip grilles and lamps laid on the curved skin, louvred machine-room band under six windows, portholed cab doors, diamond pantographs (rear raised, front folded) and switchgear on ribbed insulators; the steel CD 242 with a body of its own; 16.44 m over buffers, 5.88 m operating height, about 14,800 to 15,700 triangles. [Source notes](../../assets/cd-230/SOURCES.md), [measured comparison](../../assets/cd-230/COMPARISON.md) |
| `veh-cd-263` | CD 263 / 371 / 372 | parametric (`livery`: cd263, cd263No015, cd371No002, cd371No005, cd372, db180, dbAg180 - the DB 180 is the 372 -, cd263Blue, cd371Blue): the CD 163's body, cabs, roof and running gear (`cd163Body`) with the 263's machine room - two banks of grilles on the right, square and divided windows on the left (four equal ones on the 371 005) - in the red liveries with a yellow or cream band, and the 263 001 and 371 002 in CD's current blue; about 15,200 to 15,500 triangles. See [loco-liveries.md](loco-liveries.md) and `assets/cd-263/SOURCES.md` |
| `veh-cd-704`, `veh-cd-710`, `veh-cd-714`, `veh-cd-742`, `veh-db-212`, `veh-muv-69` | CD 704 / CSD T 234.0, CD 710 Rosnicka, CD 714, CD 740 / 742 / 743, DB V 100 / 212, MUV 69 | small and shunting diesels from vlakosimdb: the two-axle CKD shunter (`livery`: cd704, the default, t2380), the rod-coupled T 334.0, the rebuilt 714, the T 448.0 / T 466.2 hood family (`variant`: viamont742, the default, viamont740, cd743), the DB centre-cab V 100.20 (`livery`: oldRed, the default, oceanBlue, trafficRed) and the two-axle track motor car with its loading deck; 6.76 to 14.24 m, about 12,900 to 15,500 triangles. See [small-diesels.md](small-diesels.md) |

| `veh-csd-classic-green-coach`, `veh-csd-balm` ... `veh-csd-dsk` | CSD Classic Green Coach, Balm, Bam, Bdmtee, Be31, Bi20, Dsk | rigid coaches and a luggage van reconstructed from native vlakosimdb XML/BMPs by a shared coach builder (`csdCoaches.ts`, `csdCoachParts.ts`), with running numbers: the Y-type classic green coach (parametric, `variant` classA/classB = vlakosimdb CSD A/B, [parameters.md](parameters.md)), the Balm and Bam trailers, the Bdmtee commuter coach, the two-axle Be31, Bi20 and Dsk; 10.5 to 26.4 m, 3,200 to 15,800 triangles. See [csd-coaches.md](csd-coaches.md) |
| `veh-bmo-double-deck-coach` | Bmo Double-Deck Coach | parametric (`livery` csd/cdBlue/cdBlueGrey/cdRedDoors = vlakosimdb CSD Bmo and CD Bmo#1..#3, cdNajbrt = CD's current blue from photographs): the double-deck coach with a dropped centre, 26.8 m, about 14,600 to 15,700 triangles. See [bmo-double-deck.md](bmo-double-deck.md) |
| `veh-cd-green-white-coach` | CD Green-White Coach | parametric (`variant` a/ab/b/bee/beel/bds/ds/bdmeer/bdmtee/beeBlue = vlakosimdb CD A ... CD Bdmtee, CD Bee 001): the CD green and white Y-type compartment coaches, luggage coach and van, and the 26.4 m BDmeer and Bdmtee; `livery` greenWhite (default) / cdBlue, CD's current blue on the A, AB, B, Bee, BDs and Bdmtee; about 6,000 to 6,500 triangles. See [cd-green-white.md](cd-green-white.md) |
| `veh-cd-y-coach` | CD Y Coach | parametric (`variant` bcc/beer/bnb/wrrm = vlakosimdb CD Bcc, Beer, Bnb, WRRm): CD Y-family coaches in later liveries (couchette, Beer, Bnb, the 26.4 m WRRm dining car); about 6,000 to 6,300 triangles. See [czsk-coaches.md](czsk-coaches.md) |
| `veh-zsr-coach` | ZSR Coach | parametric (`variant` a/ab/b/bh/bds/bdmeer/wrrm/apee = vlakosimdb ZSR A ... ZSR Apee): the Slovak red (Bh green) Y coaches, the 26.4 m BDmeer and WRRm, the white and blue Apee; about 13,800 to 15,200 triangles. See [czsk-coaches.md](czsk-coaches.md) |
| `veh-cd-green-white-coach` | CD Green-White Coach | parametric (`variant` a/ab/b/bee/beel/bds/ds/bdmeer/bdmtee = vlakosimdb CD A ... CD Bdmtee): the CD green and white Y-type compartment coaches, luggage coach and van, and the 26.4 m BDmeer and Bdmtee; `livery` greenWhite (default) / cdBlue, CD's current blue on the A, AB, B, Bee, BDs and Bdmtee; about 6,000 to 6,500 triangles. See [cd-green-white.md](cd-green-white.md) |
| `veh-db-dosto`, `veh-dr-sbahn-berlin` | DB Regio Double-Deck Coach, DR Double-Deck Coach (Berlin S-Bahn livery) | parametric German coaches from vlakosimdb (the n-Wagen are cars of `veh-db-628`): the Goerlitz double-deck coaches of DB Regio (`variant` firstClass/secondClass/drivingTrailer) and of the DR in the 1987 Berlin livery (`variant` coach/drivingTrailer, the DBmq); about 6,700 to 7,500 triangles. See [german-coaches.md](german-coaches.md) |
| `veh-uic-z-coach` | UIC-Z Coach | parametric (`variant` firstClass/secondClass/restaurant x `operator` cd/db/obb = vlakosimdb CD Ampz, Bmz, WRRmz, DB IC Ampz, Bmpz, WRmz, OBB Ampz, Bmpz, WRmz; cdBlue = CD's current blue and regiojet from photographs): the 26.4 m Eurofima-type coach with its skirt and plug doors; about 12,800 to 15,300 triangles. See [czsk-coaches.md](czsk-coaches.md) |
| `veh-nas-flat-wagon`, `veh-ua-open-wagon`, `veh-eas-open-wagon` | Nas Flat Wagon, Ua Open Wagon, Eas Open Wagon | the vlakosimdb load variants as hidden load parts (Nas wood/steel/goods, Ua and Eas coal/iron ore/grain/wood, [loads.md](loads.md)): a 20.9 m flat wagon with stakes and two high-sided open wagons (the Eas and its type Eanos after photographs), 4,000 to 15,900 triangles. See [wagons.md](wagons.md) |
| `veh-csd-433-0`, `veh-csd-456-0`, `veh-csd-475-1`, `veh-csd-477-0`, `veh-csd-498-1`, `veh-csd-556-0`, `veh-csd-636`, `veh-csd-386`, `veh-csd-m112` | CSD 433.0 ... CSD M 112.0 | the steam locomotives from vlakosimdb, their own family (`steamLocos.ts`): tank engines, tender engines with a `unit` parameter (`locomotive`, `tender`), a Mallet, a streamliner and a steam railcar, every wheelset and rod a part moved by the `running` animation clip; 3,000 to 14,400 triangles. See [steam-locomotives.md](steam-locomotives.md) and [animation.md](animation.md) |
| `veh-cd-471`, `veh-cd-680` | CD 471 CityElefant, CD 680 Pendolino | parametric electric units from vlakosimdb, one car per `unit` value: the Skoda double-deck set (motorCar 471, the default, trailer 071, drivingTrailer 971; `variant` cd471, vlakosimdb's repainted cd675, or cdBlue, CD's current blue after a photograph) with the low-floor centre between the bogies and both decks' windows, and the Alstom tilting train (endCar 681, the default, car683, car685, car686) with its tapered body; 25.7 to 27.7 m, about 8,400 to 15,900 triangles. See [czech-emus.md](czech-emus.md) |
| `veh-cd-750`, `veh-cd-749`, `veh-cd-781`, `veh-csd-t679-0`, `veh-csd-t499`, `veh-cd-771` | CD 750 / 753 / 754 Brejlovec, CD 749 Bardotka, CD 781 Sergej, CSD T 679.0 Pomeranc, CSD T 499.0 / CD 759 Kyklop, CD 770 / 771 Cmelak | the Czech mainline diesels from vlakosimdb, their own family (`dieselLocos.ts`): the T 478 Brejlovec and Bardotka, two designs with a body each (`livery`), the M62 and the hood unit (`livery`), the T 679.0 and T 499.0 prototypes; Bo'Bo' and Co'Co' bogies, 16.5 to 18.0 m over the buffers, 9,100 to 16,000 triangles. See [diesel-locos.md](diesel-locos.md) |
| `proc-vehicle-emd-gp9`, `proc-vehicle-emd-sd40-2`, `proc-vehicle-ge-es44ac`, `proc-vehicle-emd-sd70ace` | EMD GP9, EMD SD40-2, GE ES44AC, EMD SD70ACe | the North American hood units at their real size on the US loading gauge, their own family (`usDiesels.ts`, `usHoodKit.ts`), each with a `livery` of railroad schemes; B-B and C-C trucks, 17.1 to 22.6 m over the couplers, 6,900 to 9,100 triangles. See [us-diesels.md](us-diesels.md) |
| `proc-vehicle-emd-f7`, `proc-vehicle-emd-f40ph`, `proc-vehicle-ge-p42dc`, `proc-vehicle-siemens-alc42`, `proc-vehicle-prr-gg1`, `proc-vehicle-amtrak-acela` | EMD F7, EMD F40PH, GE P42DC Genesis, Siemens ALC-42 Charger, PRR GG1, Acela Express | the North American streamliners on the US gauge, their own family (`usCarbodies.ts`), lofted by the carbody kit (`carbodyKit.ts`); the Acela with its coaches and articulated train (`unit`, `cars`). See [us-carbodies.md](us-carbodies.md) |
| `proc-vehicle-up-big-boy`, `proc-vehicle-prr-k4s`, `proc-vehicle-nyc-hudson`, `proc-vehicle-nyc-hudson-j1`, `proc-vehicle-american-440`, `proc-vehicle-up-fef-3` | UP Big Boy, UP FEF-3, PRR K4s, NYC J-3a Hudson, NYC J-1 / J-3a Hudson, Golden Spike 4-4-0 | North American steam on the steam kit, their own family (`usSteam.ts`), each with its tender (`unit`). See [us-steam.md](us-steam.md) |
| `proc-vehicle-nyc-20th-century-limited` | NYC 20th Century Limited | the cars of the 1938 train behind the J-3a Hudson (`nycCentury.ts`): `unit` sleeper, roomette sleeper, 17 roomettes, 13 bedrooms, mail and baggage, crew and lounge, dining car, observation car. See [nyc-20th-century-limited.md](nyc-20th-century-limited.md) |
| `proc-vehicle-budd-rdc`, `proc-vehicle-nyc-r160`, `proc-vehicle-cta-5000` | Budd RDC, NYC Subway R160, Chicago 'L' 5000-series | North American passenger cars and metro cars on one car builder (`usTransit.ts`). See [us-transit.md](us-transit.md) |
| `proc-vehicle-pioneer-zephyr` | Pioneer Zephyr | The Burlington's 1934 stainless streamliner: a shovel-nose hull on the power car, the coach and observation car on the US car builder, articulated on Jacobs bogies (`pioneerZephyr.ts`). See [pioneer-zephyr.md](pioneer-zephyr.md) |
| `proc-vehicle-us-caboose`, `proc-vehicle-us-boxcar`, `proc-vehicle-us-well-car`, `proc-vehicle-sf-cable-car` | Cupola caboose, 50 ft boxcar, Double-stack well car, San Francisco cable car | North American freight cars and the cable car (`usFreight.ts`, `usCaboose.ts`, `usBoxcar.ts`, `sfCableCar.ts`). See [us-freight.md](us-freight.md) |
| `proc-vehicle-shinkansen-n700s`, `-e5`, `-500`, `-700`, `-e6`, `-100`, `-e4` | the later Shinkansen | one spec per series on the passenger car builder (`shinkansen.ts`): end car, middle car and train of 3 - 8 cars, two liveries each, on the Shinkansen gauge. See [shinkansen.md](shinkansen.md) |
| `proc-vehicle-thsr-700t` | THSR 700T | the Taiwan High Speed Rail's train: `unit` end car, middle car, pantograph car, business car and train of 3 - 8 cars (`thsr700t.ts`), on the Shinkansen gauge. See [shinkansen.md](shinkansen.md#the-thsr-700t) |
| `proc-vehicle-jr-e235`, `-jnr-103`, `-odakyu-gse`, `-kintetsu-hinotori`, `-jr-e259`, `-jnr-485`, `-hankyu-9000` | Japanese conventional-line units | on the series kit (`jpEmus.ts`). See [jp-emus.md](jp-emus.md) |
| `proc-vehicle-tra-temu1000` | TRA TEMU1000 Taroko | Taiwan's first tilting express on the series kit (`traTemu1000.ts`): end, motor and pantograph car, train of 3 - 8 cars. See [tra-temu1000.md](tra-temu1000.md) |
| `proc-vehicle-tra-temu2000` | TRA TEMU2000 Puyuma | Taiwan's tilting express on the series kit (`traTemu2000.ts`): end, motor and pantograph car, train of 3 - 8 cars. See [tra-temu2000.md](tra-temu2000.md) |
| `proc-vehicle-taipei-c301` | Taipei Metro C301 | The first third-rail metro of Taipei (`taipeiC301.ts`): end car, motor car with its flat set end, middle car (trailer), articulated train of 3 - 6 cars. See [taipei-c301.md](taipei-c301.md) |
| `proc-vehicle-tra-emu100` | TRA EMU100 | The British-built first Tzu-Chiang express on the series kit (`traEmu100.ts`): end car with the pantograph, motor, middle and driving trailer car and a train of 3 - 5 cars. See [tra-emu100.md](tra-emu100.md) |
| `proc-vehicle-tra-e1000` | TRA E1000 | Taiwan's push-pull express (`traE1000.ts`): the E1000 power car, a 35PPT1000 coach, train of 3 - 8 cars with a power car at each end. See [tra-e1000.md](tra-e1000.md) |
| `proc-vehicle-tra-dr2700` | TRA DR2700 | Taiwan's stainless diesel railcar of 1966 (`traDr2700.ts`): motor car, trailer, train of 2 or 3 cars. See [tra-dr2700.md](tra-dr2700.md) |
| `proc-vehicle-tra-emu500` | TRA EMU500 | Taiwan Railway's stainless commuter train on the series kit (`traEmu500.ts`): end car, pantograph and middle car and a train of 3 - 4 cars. See [tra-emu500.md](tra-emu500.md) |
| `proc-vehicle-jnr-ohafu33` | JNR OHaFu 33 | Japan's steel coach with a guard's compartment (`jnrOhafu33.ts`): `livery` brown or blue. See [jnr-ohafu33.md](jnr-ohafu33.md) |
| `proc-vehicle-tra-blue-coach` | TRA blue coach | Taiwan's blue coaches with opening windows, the Breezy Blue train (`traBlueCoach.ts`): `unit` TPK32200 or SPK32700. See [tra-blue-coach.md](tra-blue-coach.md) |
| `proc-vehicle-tra-dr1000` | TRA DR1000 | Taiwan's single diesel railcar of the branch lines (`traDr1000.ts`), a cab at each end, one with the gangway hood. See [tra-dr1000.md](tra-dr1000.md) |
| `proc-vehicle-tra-emu900` | TRA EMU900 | Taiwan Railway's commuter set on the series kit (`traEmu900.ts`): end, middle and pantograph car and a train of 3 - 8 cars. See [tra-emu900.md](tra-emu900.md) |
| `proc-vehicle-tra-chu-kuang` | TRA Chu-Kuang coach | Taiwan's orange express coach (`traChuKuang.ts`): automatic doors, folding doors or the generator van; coupled by hand. See [tra-chu-kuang.md](tra-chu-kuang.md) |
| `proc-vehicle-tra-emu3000` | TRA EMU3000 | Taiwan Railway's limited express on the series kit (`traEmu3000.ts`): end, middle, pantograph and business car and a train of 3 - 8 cars, two strip colours. See [tra-emu3000.md](tra-emu3000.md) |
| `proc-vehicle-tra-emu800` | TRA EMU800 | Taiwan Railway's smiling commuter unit on the series kit (`traEmu800.ts`): end, motor and pantograph car, train of 3 - 8 cars. See [tra-emu800.md](tra-emu800.md) |
| `proc-vehicle-jnr-c62`, `-jnr-d51`, `-jnr-ef66`, `-jnr-dd51`, `-blue-train-24` | JNR C62, D51, EF66, DD51, Blue Train 24 series | JNR locomotives and the Blue Train coach (`jpLocos.ts`). See [jnr-locos.md](jnr-locos.md) |
| `proc-vehicle-tra-ct270` | TRA CT270 | Taiwan's C57, CT273 of Changhua: `unit` locomotive or tender; barred pilot, six door clamps, folded deflector tops, cooler pipes on both flanks. See [jnr-locos.md](jnr-locos.md) |
| `proc-vehicle-tra-dt650` | TRA DT650 | Taiwan's D51, DT668 of Changhua: `unit` locomotive or tender; barred pilot, six door clamps, white-edged deflectors, high coal sides. See [jnr-locos.md](jnr-locos.md) |
| `proc-vehicle-tra-r20`, `proc-vehicle-tra-r100` | TRA R20, R100 | Taiwan Railway's EMD export diesels in orange and white: R38, a full-height G12, and R134, a low-nosed G22 (`traEmdDesigns.ts`), both A1A-A1A. See [tra-emd.md](tra-emd.md) |
| `proc-vehicle-fs-e656` | FS E.656 Caimano | The Italian articulated Bo-Bo-Bo electric (`fsE656.ts`): `livery` the original grey and blue (E656 590) or Trenitalia's (E656 569). See [fs-e656.md](fs-e656.md) |
| `proc-vehicle-fs-etr300` | FS ETR 300 Settebello | The Italian luxury electric of 1953 (`fsEtr300.ts`): `unit` the end car with its lounge and dome, a middle car, the kitchen car or the `train` of 4 - 7 `cars`. See [fs-etr300.md](fs-etr300.md) |
| `proc-vehicle-tra-e200` | TRA E200 | Taiwan's General Electric electrics (`traE200.ts`): `series` E200, E300 or E400 as E218, E338 and E410 wear them. See [tra-e200.md](tra-e200.md) |
| `proc-vehicle-alishan-shay` | Alishan Shay | The Alishan Forest Railway's 28-ton geared Shay No. 25 (`alishanShay.ts`): boiler left of the middle, three vertical cylinders and a line shaft on the right, two turning trucks. See [recognisable-steam.md](recognisable-steam.md) |
| `proc-vehicle-jnr-c62`, `-jnr-d51`, `-jnr-c57`, `-jnr-ef66`, `-jnr-dd51`, `-blue-train-24` | JNR C62, D51, C57, EF66, DD51, Blue Train 24 series | JNR locomotives and the Blue Train coach (`jpLocos.ts`). See [jnr-locos.md](jnr-locos.md) |
| `proc-vehicle-db-ice3` ... `proc-vehicle-db-ic-coach` | Germany's twenty trains | units on the series kit (`deUnits.ts`), locomotives on the box locomotive kit (`deLocos.ts`, [world-locos.md](world-locos.md)), steam (`worldSteamLocos.ts`, [world-steam.md](world-steam.md)), coaches (`worldCoaches.ts`, [world-coaches.md](world-coaches.md)). See [germany-trains.md](germany-trains.md) |
| `proc-vehicle-db-silberling` | DB Silberling coach | the n-Wagen commuter coach in bare stainless steel, or repainted in mint or traffic red: second class, first and second, and two driving trailers (`deSilberling.ts`). See [germany-trains.md](germany-trains.md) |
| `proc-vehicle-sncf-*`, `-ratp-mi09`, `-ciwl-car` | France's twenty trains | `frUnits.ts`, `frLocos.ts`, steam and coaches. See [france-trains.md](france-trains.md) |
| `proc-vehicle-ns-*` | the Netherlands' twenty trains | `nlUnits.ts`, `nlLocos.ts`, steam and coaches. See [netherlands-trains.md](netherlands-trains.md) |
| `proc-vehicle-sbb-*`, `-rhb-*`, `-mgb-hge442`, `-glacier-express` | Switzerland's twenty trains | `chUnits.ts`, `chLocos.ts`, `mgbHge442.ts`, coaches. See [switzerland-trains.md](switzerland-trains.md) |
| `proc-vehicle-renfe-*`, `-talgo-iii`, `-iryo-s109` | Spain's twenty trains | `esUnits.ts`, `esLocos.ts`, steam. See [spain-trains.md](spain-trains.md) |
| `proc-vehicle-br-*`, `-lner-*`, `-gnr-a1`, `-gwr-castle`, `-lms-black-five`, `-lms-coronation`, `-lu-1938-stock`, `-eurostar-373`, `-rocket` | the United Kingdom's trains | `ukUnits.ts`, `ukLocos.ts`, steam and coaches, on the `uk` gauge. See [uk-trains.md](uk-trains.md) |
| `proc-vehicle-ir-*`, `-eir-fairy-queen`, `-dhr-b-class`, `-ncrtc-namo-bharat`, `-dmrc-rs1` | India's twenty trains | `inUnits.ts`, `inLocos.ts`, steam, coaches and `worldWagons.ts`. See [india-trains.md](india-trains.md) |
| `proc-vehicle-cr-*` | China's twenty trains | `cnUnits.ts`, `cnLocos.ts`, steam, coaches and wagons. See [china-trains.md](china-trains.md) |
| `veh-cd-451`, `veh-cd-460`, `veh-cd-470` | CD 451 Zabotlam, CD 460, CD 470 | parametric older electric units from vlakosimdb, one car per `unit` value (motorCar, the default, or trailer): the 1964 Studenka set with its raked, lamp-podded nose and low floor (24.1 and 23.5 m; `livery` cd or cdBlue), the 1970s Ostrava unit with the forward-leaning windscreen, two pantographs and buffers (24.5 m; `livery` cd, cd003, cd007, csd, cdBlue), and the 1991 double-deck prototype whose single-deck motor car rises to the trailer's roof at its inner end (26.4 m); about 4,700 to 8,100 triangles. See [czech-emus-classic.md](czech-emus-classic.md) |
| `veh-cd-810`, `veh-cd-812`, `veh-cd-843`, `veh-csd-m131`, `veh-csd-m240`, `veh-csd-m296` | CD 810, CD 812 / 912 Esmeralda, CD 843 / 943 / 043, CSD M 131.1 Hurvinek, CSD M 240.0 Singrovka, CSD M 296.1 / CD 853 / 854 | Czech diesel railcars from vlakosimdb, bodies lofted from the XML and laid out from the native BMPs: the two-axle 810 (`livery` red, yellowBand, blueWhite, ivoryBand, cdBlue) and its rebuilt sister the 812 Esmeralda (`unit` motorCar, drivingTrailer), both with cab faces drawn from photographs, the 843 family (`unit` motorCar, drivingTrailer, trailer; `livery` red, cdBlue), the two-axle Hurvinek (`unit` motorCar, trailer), the M 240.0 and the M 296.1 (`variant` m296, cd853, cd854, cd854Blue); 12.1 to 25.2 m over the buffers, about 6,300 to 15,900 triangles. See [czech-dmus.md](czech-dmus.md) |
| `veh-db-628`, `veh-mav-mdmot`, `veh-ice-1`, `veh-tgv` | DB 628, MAV MDmot, ICE 1, TGV | parametric foreign units from vlakosimdb (the ICE 1's and the TGV's shape, paint and windows from photographs), one car per build: the DB 628 (motorCar, the default: the 628.2 motor car, 22.70 m to the short coupling; bn, abn, bdnrf: the set's 26.4 m n-Wagen coaches; `livery` mint, the default, or red; about 15,000 triangles a motor car), the MAV MDmot set (motorCar, the default, trailerAx, trailerBx, drivingTrailer; 15.52 to 22.40 m over buffers), the ICE 1 (powerCar, the default, coach, restaurant with its raised roof; 20.56 and 26.40 m) and the TGV (powerCar, the default, endCoach, coach; `livery` pse, the default, or atlantique; 22.15, 21.845 and 18.7 m, the coaches carrying half a Jacobs bogie at each joint); about 2,700 to 8,000 triangles, the TGV's power car 12,000. See [foreign-units.md](foreign-units.md) |
| `veh-dr-vt1816` | DR VT 18.16 Delfin | the Deutsche Reichsbahn's diesel-hydraulic express unit from its sectional drawing and photographs: `unit` powerCar (the default: the rounded nose, the raised cockpit, the portholes; 25.51 m over the couplers), the intermediate cars dining (VMc), firstClass (VMd) and trailer (VMe; 23.52 m), or train: the whole train articulated, `cars` 2 .. 8 (default 4), each car a section on its own bogies; bodies lofted through vertical slices so the hood and the red sweep are exact; about 8,400 to 14,400 triangles a car. See [dr-vt1816.md](dr-vt1816.md) |
| `veh-shinkansen-0` | Shinkansen 0 series | the JNR's first high-speed train from photographs and published figures: `unit` endCar (the default, a motor car: the round bullet nose, the framed cab, the plough with its V vane; 25.15 m), motorCar, pantographCar (the diamond pantograph), greenCar, buffetCar (25.0 m), or train: articulated, `cars` 2 .. 8 (default 4), each car on its own bogies; `livery` jnr, freshGreen, doctorYellow; a nose module of its own on the shared slice body; about 10,000 to 16,000 triangles a car. See [shinkansen-0.md](shinkansen-0.md) |
| `veh-mtr-m-train` | MTR M-Train | the Metro-Cammell units of Hong Kong's urban lines from photographs and published figures: `unit` aCar (the default: the cab car, a motor car; 22.85 m body), bCar (motor), cCar (motor, the diamond pantograph), dCar (trailer; 22.0 m), or train: articulated, `cars` 3 .. 8 (default 4) from the A-C+D+B-C+D+C-A formation; five double-leaf sliding doors a side; `livery` refurbished (the 1998 mask), retro (the 1979 front) or disneyland - offered only on aCar, cCar and the train (any length), drawn as the Disneyland Resort Line's P and Q cars and P-Q..Q-P (three doors, Mickey-head windows, the navy front); bodies lofted by the shared slice body; about 5,000 to 7,300 triangles a car. See [mtr-m-train.md](mtr-m-train.md) |
| `veh-tgv-duplex` | TGV Duplex | SNCF's double-deck TGV from photographs and published figures: `unit` powerCar (the default: the beak, one raised and one folded pantograph; 22.15 m), endTrailer, trailer, bar (21.845 and 18.70 m, two decks of windows), or train: `cars` 4 .. 8 (default 4), the trailers articulated on Jacobs bogies; `livery` carmillon, original, inoui, ouigo; about 5,400 to 15,800 triangles a car. See [tgv-duplex.md](tgv-duplex.md) |
| `veh-raj-hopper-wagon`, `veh-rah-tank-wagon` | Raj Hopper Wagon, Rah Tank Wagon | rigid: the Raj with four yellow pressure-discharge hoppers and the silver chlorine tank wagon with its orange band, about 4,200 and 15,800 triangles. See [wagons.md](wagons.md) |
| `veh-sqns-container-wagon`, `veh-pao-flat-wagon`, `veh-habis-sliding-wall-wagon`, `veh-hadgs-hopper-wagon`, `veh-faccs-hopper-wagon`, `veh-falls-hopper-wagon`, `veh-wap-hopper-wagon` | Sqns Container Wagon, Pao Flat Wagon, Habis Sliding-Wall Wagon, Hadgs Covered Hopper Wagon, Faccs, Falls and Wap Hopper Wagon | their own family (`freightWagons.ts`, `hadgsWagon.ts`, `hopperWagons.ts`, `faccsHopper.ts`, `fallsHopper.ts`, `wapHopper.ts`): the Sqns (a Maersk box) and Pao (steel tubes, plus the kit's lumber and cement) with their loads as hidden load parts, the Habis (`livery` tw1/tw2), Faccs (`livery` cd/viamont) and Falls (`livery` cd/sd/viamont) in their paints, the Hadgs and the Wap, the open hoppers' coal, iron ore, grain, stone and sand heaps load parts; 12.8 to 23.2 m, about 3,500 to 5,100 triangles (the Hadgs, Faccs, Falls and Wap, drawn from photographs, up to 16,000). See [freight-wagons.md](freight-wagons.md) |
| `veh-tatra-t3`, `veh-tatra-t6`, `veh-tatra-kt8`, `veh-tatra-kt4`, `veh-kvag-gt4`, `veh-metro-81-71` | Tatra T3, Tatra T6A5, Tatra KT8D5, Tatra KT4, GT4, Metro 81-71 | the trams and the metro car from vlakosimdb (`trams.ts`, `metro.ts`, `tramKit.ts`): the T3 (`variant` t3, t3m, t3prototype), the T6A5, the KT8D5 (`livery` redWhite, red, modern), the KT4 and the GT4 - the last three articulated, sections and joints in a rig without steering - and the 81-71 (`unit` headCar, middleCar; `livery` prague, budapest) with third-rail shoes and doors sliding into the wall; one raised pantograph per tram; 6,600 to 12,000 triangles. See [trams.md](trams.md) |

`VEHICLES` in `vehicles.ts` lists them as `{ id, title, build }`, the same
`ProceduralDesign` shape as the skyscrapers (`design.ts`). `VEHICLE_CATALOG`
beside it holds the game-catalog fields they share - category `Road vehicles`,
group `truck`, `defaultScale` 1, CC0 by Rail Island - which the build writes into
`vehicles.meta.json` ([export.md](export.md)). Those values are a first guess
for the game's vehicle import; settle them when the webapp side is written.

A design may carry its own `catalog` (`ProceduralDesign.catalog`) in place of
`VEHICLE_CATALOG`: the locomotives use `RAIL_CATALOG` (category `Rail vehicles`,
group `loco`) and its own palette; the CSD coaches use `COACH_CATALOG` (category
`Rail vehicles`, group `coach`) and the freight wagons `WAGON_CATALOG` (group `wagon`). A rail design is drawn to
the loading gauge it names (`loadingGauge`, [loading-gauge.md](loading-gauge.md)): the default UIC gauge
allows at most 3.1 m width and 4.7 m fixed-equipment height, the US gauge 3.3 m by 4.95 m and the
Shinkansen gauge 3.3 m by 4.7 m, with a separate 6.5 m operating height limit for extended pantographs. Rail vehicles aim at about **15,000 triangles** (tested at most 16,000, so a
small overflow for a detail worth keeping passes) instead of 10,000: it is 16.8 m long and seen up close along the track. The
test also pins the CD 163's length (16.80 m) and axle positions (the bogie
pivots 8.30 m apart, 3.20 m wheelbase). The shared helpers (`block`, `side`,
`plate`, `arc`) live in `vehicleParts.ts`; `vehicles.ts` re-exports `cd150`, `cd163`, `cd263` and the coaches'
builders so the JS bundle finds every vehicle's build function in one module.

The CD 150 (`cd150Body.ts`, `cd150Under.ts`) is measured on photographs with fitted cameras, scaled by the
locomotive's lettered 8.30 m between pivots and 3.20 m wheelbase; the figures stand in the two modules. The 39
native-raster landmarks (`cd150Comparison.ts`) keep the raster's box and carry a `photoBox` where the photographs
measure otherwise; `pnpm exec tsx generator/cd150Report.ts` writes the comparison. What names the type is pinned in
`test/face-cd-150.test.ts`: two short filter rows beside the hood's shutters, the hood in the roof's paint with four
grilles down the window side, the headlamp pod over wide flat screens, the facet beside them. The ZSR 350
liveries add their third filter row and, but for 350 004, the air conditioners over the cabs.

### Running numbers

Each locomotive shows one full national running number on its side and front
plates, in the CSD/CD scheme of 1988: `ABC DEF-G` - class, serial and a check
digit (from the right, weights 2, 1, 2, ...; digit sums of the products; the
difference to the next multiple of ten). The CD 150 is `150 222-8`
(`CD150_NUMBER` in `cd150.ts`, from its photograph), the CD 163 `163 244-7` (`CD163_GREEN.number` in `cd163.ts`, from its
photograph); every other livery's number comes from `runningNumber(class, serial)`
in `cd163.ts` ([loco-liveries.md](loco-liveries.md)). `test/cd150.test.ts` and
`test/cd163Family.test.ts` check the check digits. The
railroad-vehicle skill has the whole scheme.

The CD 163's body is lofted in plan rather than swept: horizontal octagons (the
cab ends' corners chamfered) stacked in colour bands, with both the upper and
lower cab faces raked inward from the nose, and a hipped roof. Cab and side
landmarks are calibrated to the original vlakosimdb BMPs, retained under
`assets/cd-163/native/`: `x_both.bmp` (30 by 60 pixels) and `z_dec.bmp` /
`z_inc.bmp` (170 by 60). The source XML maps these to 3 by 6 m and 17 by 6 m,
so each native pixel represents 0.10 m. The old 4x images are not measurement
sources. Photographs still establish mechanical dimensions, including buffer
spacing, wheel diameter and overall length.

The heights and lengths follow `photo-162-114-regiojet-side.jpg`, a near-orthogonal
side at 80.8 px a metre, wherever it and the BMPs disagree. The body runs from
0.85 to 3.70 m, with a yellow band at 1.70 to 2.30 m. The skirt (below 1.20 m) is
painted with the lowest band, as on every photographed engine; only the RegioJet
livery gives it a dark grey band of its own. The grey roof starts at the gutter
(3.48 m) on the sides, while the front stays green to 3.70 m. The projecting nose
is at the band's upper edge: the face recedes 0.20 m toward the eave and 0.10 m
toward the skirt. A body-coloured step (1.30 m) runs across the face over the
buffers. Each front glass is 1.20 by 0.70 m, inside a painted surround and a
rubber gasket; the 110 mm corner chamfers leave room for frames extending to
1.35 m either side of the centreline.

Each cab is 2.2 m long, its seam at 5.52 m where the machine room's ribs end. The
side window's front edge leans with the face, 0.05 m behind it; the door stands
6.25 to 6.93 m from the middle, with its handle at the edge toward the middle, two
footholds with yellow edges in and under it and a two-rung ladder below. The +X
cab is number 1, the other 2, on the smooth panel behind the door. One tall
handrail stands on each face, at the reader's left. The roof ramps up from the
windscreen's top to the full height 5.92 m from the middle; a hood with two
grilles sits on the ramp and the horns behind it. The intake shutters end at
5.38 m. The cooler box (-1.97 to 1.90 m) leans in from 3.46 to 4.16 m. `roofPanels`
chooses the roof slope's pressed ribs or the later engines' bolted covers.

Both red and white lower marker lenses are circular, 200 mm across, in equal
300 mm housings centred at 1.50 m above rail. Their lateral centres are 0.85
and 1.21 m either side of the centreline. The 1 by 2 pixel lens patches do not
justify stretching a circular lens to a narrow rectangle. Housings stay below
the yellow band, with about 150 mm above the buffer heads. The front number
plate's red field is 1,000 by 300 mm, inside a 1,040 by 340 mm surround; the
upper twin headlight has a 600 by 200 mm housing. The side number plates are
1,100 by 300 mm. Upright badges retain their outline proportions at 400 mm
height rather than copying the pixel stair steps.

Buffer heads are rounded 700 by 400 mm plates at the standard 1,750 mm spacing,
with separate housings and plungers; the locomotive stays 16.80 m long. The
coarse bitmap head outlines are ambiguous, so they do not override the standard
spacing. Broad, nearly upright yellow track clearers span 0.10 to 0.56 m above rail and
0.36 to 1.40 m either side of the centreline, hung on brackets, with a shunter's
step on one of them. Horizontal corrugations use a 133 mm pitch and stop below the
gutters. Four 700 mm porthole panes sit at 2.85 m on the +Z side. The opposite
intake frame extends from 2.40 to 3.30 m, matching `z_inc`. The central cooler
reaches 4.20 m (see above).

`assets/cd-163/native/landmarks.json` records 50 independently annotated
native-pixel boxes and their model scopes; 19 of them (the cab doors and side
windows, D01-D06 and I01-I06, the intake band I09, the cooler box D13 and I13,
and the buffers seen from the side D14-D15 and I14-I15) carry a `superseded` note
naming the photograph that contradicts the BMP, and the test checks the other 31. Regression checks project the actual
GLB vertices onto the same canvases: front `u = 1.5 - Z`, side `u = X + 8.5`,
vertical `v = 6 - Y`. Both side comparisons follow the bitmap's longitudinal
axis; the intake side is mirrored relative to a normal outside view. Tests
compare left/top coordinates and width/height within one pixel for clear
landmarks, two for ambiguous doors/buffers/ploughs. The painted band's
horizontal silhouette has a three-pixel tolerance because the texture extends
beyond the mesh; its vertical position and height are also covered by the
cab-profile and clearance tests. These are raster-layout tolerances, not claims
of engineering accuracy.

Across the same 50 annotated boxes, mean absolute error in normalized left, top,
width and height decreased from 1.736 percentage points in `421c9ce` to 0.356
(about 80%). Front error decreased from 1.732 to 0.657 pp; the porthole side
from 1.685 to 0.124 pp and the intake side from 1.804 to 0.153 pp. The metric
weights all four box components equally on the full texture canvases; it does
not measure photographic realism or the unannotated roof/underframe details.

Windows, lamps and plates are `slab`s laid on a face through a small `Surface`
mapping (the side wall and the two sloped cab faces). Marker lights, number
plates, the badge and lower handrails follow the lower plane and its outward
normal; the twin headlight follows the upper plane. Buffer heads remain
upright on the chassis, preserving the overall length. Lettering
uses connected condensed numeral strokes with diagonal legs and curved bowls,
rather than seven-segment digits. The period upright CD badge is an approximate
reconstruction: the official SVG outlines in `cdLogo.ts` are de-skewed and
narrowed to the photographed badge's proportions, normalized and triangulated
by ear clipping. It is not an exact historic logo tracing. These markings are
one-sided `facets` decals a few millimetres off their supporting surfaces.
Coil springs (`coil`, shared with the CD 150's bogies) are one lofted tube whose
radius swells and narrows once per turn, capped only on top; insulators are a
core with a few sheds. Round parts use as few sides as their size allows
(portholes 16, lamps 12, tanks and axle boxes 8-10): the model was trimmed
from about 22,400 to about 15,500 triangles this way; ribs and shutter blades are
`ridge`s, drawn as their visible faces only. The intake shutters keep
their fine slats at the same pitch (82 over the photographed, shorter band):
thinning them made the side read worse.

The rear (-X) pantograph is raised to the game's 5.88 m contact wire
([animation.md](animation.md)); the front one
remains folded at 4.64 m. On both locomotives the lower arm hinges toward the
middle of the roof and the knee points to the nearer cab end, as on the
photographs; the tests check this in both poses. The lower arm is one stout tube,
the upper arm two thin ones. This is a static operating pose in the rigid model,
not an animation. The raised linkage is solved from the folded arm lengths:
the knee moves at the intersection of hinge/head distance circles, preserving
both arm lengths while lifting the contact head 1.24 m. The collector strips
stay level, the base remains anchored, and the upper arm attaches 20 mm above
the lower knee. Tests cover exactly one raised collector, folded and operating
heights, constant arm lengths and joint continuity. Electric locomotives with
two pantographs use one raised and one folded in their default displayed pose.

Regression checks in `test/models.test.ts` cover the cab glazing aspect ratio
and rake, both cab setbacks and the upright skirt, the actual GLB surface
distances of lower fittings, door/window alignment, equal marker sizes and
clearances to the band, plate and buffers, snow-plough height and lean, buffer
head sizes, upright
badge proportions, and the different machine-room sides, alongside the overall
dimensions, axle positions, triangle budget and coplanar-overlap checks.

The CD 163 / 363 also has a max level of about 92,000 triangles on the same body:
[max-detail.md](max-detail.md).

**The ids are stored in the game's saved maps**: never rename one that has
shipped. Vehicle ids start with `veh-`.

Use [road-vehicle](../../.agents/skills/road-vehicle/SKILL.md) for road models
and [railroad-vehicle](../../.agents/skills/railroad-vehicle/SKILL.md) for rail
models. When vlakosimdb is a source, also follow
[vlakosimdb-transfer](../../.agents/skills/vlakosimdb-transfer/SKILL.md): use XML
shapes and original BMPs, optimize an element-comparison table, and present
the final table and before/after errors to the user.

## Budget

A **bus, truck, van or tram** has a budget by its length (`streetBudgetOf(model)`,
generator/triangleBudget.ts): **6,000 + 500 a metre + 1,500 a joint**, to the nearest 500 and never
under **10,000**. The 6,000 stand for the two ends and the running gear, which cost about the same
at any length; the metres for the sides and the roof. It counts the exterior, with a truck's largest
load ([loads.md](loads.md)); the length is over everything drawn, a semi-truck's with its trailer,
whose hitch is no joint.

| Vehicle | Length | Joints | Budget |
| --- | ---: | ---: | ---: |
| van, short truck | up to 8 m | 0 | 10,000 |
| city bus | 12 m | 0 | 12,000 |
| Tatra T3 | 15 m | 0 | 13,500 |
| articulated bus | 18 m | 1 | 16,500 |
| semi-truck | 23 m | 0 | 17,500 |
| Tatra KT8 | 31 m | 2 | 24,500 |
| seven-section tram | 44 m | 6 | 37,000 |

`roadTriangleBudget` (rig.ts) and `tramTriangleBudget` (worldTramKit.ts) are the rules before it,
used by nothing: removing them re-keys every design ([../guide/build-cache.md](../guide/build-cache.md)),
so they go with the next change those files need anyway.

A **rail vehicle** has about **15,000** a car (tested at most 16,000), an animal-drawn vehicle its
own rule ([animal-drawn-vehicles.md](animal-drawn-vehicles.md)). There is no file-size budget. The
budget a model was made to is recorded in its history ([../site/model-history.md](../site/model-history.md)).
A vehicle's GLB is the same format as a skyscraper's: non-indexed triangle
soups with **flat normals stored** per face (tested). The normals are
redundant - a loader could compute the same ones - but storing them means no
step of the game's pipeline that recomputes normals on shared vertices (which
smooths every hard edge) can get them wrong.

## Steered front wheels

Every road vehicle's front wheels are parts of their own, children of the
front body's node (`truck`, a bus's `body` or `section0`), named for the
factory's frame on every vehicle: `wheel-front-left` at -Z and
`wheel-front-right` at +Z (the 8x4 mixer's second steered axle
`wheel-front-2-left` and `-right`; the rig's `steer.axles[].nodes` list each
pair, the -Z wheel first), each with its pivot at the wheel's centre: the game turns a wheel by rotating its node about its own Y axis,
as it spins the wind turbine's rotor. `steeredWheels()` (`vehicleParts.ts`) draws
them; the axle beam stays in the body. The model's `rig` names them, with the
inner wheel's lock, the wheelbase and the track for Ackermann angles
([vehicle-rig.md](vehicle-rig.md)). The truck's wheels lock at 40 degrees; the
tyre turns inside the fender's arch (its farthest point stays 0.54 m from the
wheel's centre, the arch's inside is 0.6 m out).

## Articulated vehicles: truck and trailer

A tractor with a semi-trailer is one model with **two named parts**, divided at
the coupling's rotation point - the king pin on the fifth wheel:

```ts
m.part("truck", [0, 0, 0], () => tractor(m));
m.part("trailer", PIVOT, () => trailer(m)); // PIVOT = the king pin
```

The design draws both in world coordinates as usual. `toGlb` writes a node per
part, named after it and translated to its pivot, with its mesh's positions
relative to that pivot: the `truck` node sits at the origin, the `trailer` node
at the king pin, so **the game turns the trailer by rotating that node about its
own Y axis**. Each part is also a top-level scope of the source tree, and a
material's triangle numbering runs across the parts in node order
([source-tree.md](source-tree.md)). Parts are top level, used once each, and
once a model has parts every triangle must be in one (`part()` and `toGlb`
throw otherwise).

An articulated bus is the same with more parts: `section0`, `section1`, ... each
hinged at the middle of the gap the bellows covers, and a `joint<i>` part per gap
whose triangles are drawn by the rig's joint renderer ([buses.md](buses.md),
[vehicle-rig.md](vehicle-rig.md)). A part may also name a parent part: its node is
then a child of the parent's node (the steered wheels inside the truck).

**Animated parts.** A rigid vehicle stays one node unless something must move.
A rail vehicle's turning bogies are such nodes (`bogie0`, ..., beside its `vehicle`
body; [vehicle-rig.md](vehicle-rig.md#rail-supports-and-turning-bogies)).
The steam locomotives are the exception: a static `body` part, then a part per
wheelset, rod and valve-gear link, each pivoted at its joint and driven by an
animation clip ([animation.md](animation.md)).

The American truck's king pin is at x = 1.05 m, on the fifth wheel's top
(y = 1.18 m), 0.6 m behind the trailer's front. Its front corners sweep a
1.43 m circle about it and the sleeper starts 1.55 m ahead, so the trailer can
swing without touching the tractor; nothing of the trailer hangs below the fifth
wheel's top ahead of the landing gear (the body's rails start 1 cm above it), and
the landing gear stands behind the tractor's rear wheels. Its rig hinges the
trailer at the king pin and allows 75 degrees either way, which `test/rig.test.ts`
checks triangle by triangle; the model page's Trailer slider swings it.

## Conventions

- Metres, **+X forward**, +Y up, +Z to the vehicle's right; centred on z = 0.
- The wheels **stand on y = 0**. A tyre is a 16-gon with a flat side down, so the
  axle sits at `WHEEL_R * cos(pi / 16)`, not at the radius.
- Real proportions: the tests hold a vehicle under 2.7 m wide (2.6 m legal,
  plus mirrors) and 4.115 m high (13 ft 6 in), and longer than twice its width.
- The GLB's generator string is `Rail Island procedural vehicle (<id>)`; a rigid
  rail vehicle's body node is named `vehicle`, beside its `bogie<n>` nodes (a steam locomotive's are `body`,
  `wheelset-<n>` and its rods', `main-rod-right`, ...); a road vehicle's are its parts
  (`truck`, `trailer`, `body`, `section0`, `joint0`, and the steered wheels inside
  the front one).
- Chrome is only mildly metallic (0.45): the game and the site light models with
  no environment map, where a fully metallic surface renders nearly black.

## Sweeps

A building is lofted between horizontal rings; a vehicle is mostly the same loft
laid on its side. `m.sweep(mat, axis, s0, a0, s1, a1, caps = true)` draws the
walls between two vertical cross-sections at `a0` and `a1` along the horizontal
`axis` (`"x"` or `"z"`), with both end caps unless `caps` is false:

- a section's points are **(x, y) for a sweep along z** and **(z, y) for one
  along x**, in either winding - the sweep normalises it, so the walls always
  face out (tested);
- both sections must be convex (caps are triangle fans) and of equal length.

What the truck builds with it:

| part | sweep |
|---|---|
| a wheel, an axle | an `ngon` in (x, y) along z |
| the cab, the sleeper, the visor | the side profile in (x, y) along z |
| the hood | a chamfered (z, y) section along x, to a slightly smaller one |
| a fuel tank, an air horn | an `ngon` in (z, y) along x |
| the trailer's body, rails, posts, doors | `block()`s |
| a closed box (`block()`) | a (z, y) rectangle along x - six faces, unlike `box()`, which has no floor |
| a fender (`plate()`) | quads between two parallel side-view polylines, each along z |

A non-convex outline, such as a fender's arch, is several convex sweeps: `plate()`
makes one quad per segment, and neighbouring quads meet back to back.

Vertical cylinders (exhaust stacks, air cleaners) are ordinary `prism`s.

## Closed ends

The game culls every back face, so a part wound inside out, or a shell left open,
is a hole the player sees through. Three rules hold for rail vehicles:

- **A lofted shell is closed at both ends** (`drawShell`, `carbodyShell` in
  `sliceBody.ts` and `carbodyKit.ts`): a flat wall and a nose's tip alike. A blunt nose
  (the series kit's `tip`, e.g. the first ICNG's 0.3) ends in a slice of real width; it was
  once left open and showed the cab through the front of some 56 units.
- **Rings for `prism`, `loft` and `cap` wind counter-clockwise seen from above**
  (`ngon`'s order: from +x toward -z). A rectangle is `[[x1, w], [x1, -w], [x0, -w],
  [x0, w]]`; the other order turns the walls inward (the box locomotive kit's frame
  and roof boxes, the CD 130/140/169/704/714 and DB 212 roofs were drawn that way).
  `sweep` and `block` orient themselves; these do not.
- **A windscreen follows the shell facet for facet** (`crownPane`): its rows on the
  shell's stations, its columns on the slices' points over the shoulder and the arc,
  each cell split along the shell's own diagonal, so no chord of the glass dips under
  a curved nose. `shapedCrownPane` does the same for a pane whose edges follow functions
  of d (`roundedPane`: rounded corners, a taper toward the roof), with extra rows where
  its corners turn. `bandPainter`'s `roofFrom` (the series kit and the car builder pass
  the body's shoulder) keeps the roof colour above the shoulder: below it a nose's arc
  takes the side's colour just under the shoulder (one colour, so no stripe steps across
  the nose's facets) instead of the roof colour running down to its tip.

`test/vehicleEnds.test.ts` casts rays at both ends of a sample of each kit's designs
(a first hit on a face turned away from the ray is a hole) and checks that the body
does not cover a windscreen's glass seen from straight ahead.

## Flicker

The same rule as the skyscrapers ([skyscrapers.md](skyscrapers.md), "Flicker"),
and the same build guard. Details that sit on a surface (windows, lamps, door
handles, a grille's bars) are **sunk into it**, a centimetre or two behind the
face they sit on, and stand a centimetre or more proud of it: never flush with a
face of another material. The grille's dark mesh starts 1 cm inside the chrome
shell for that reason - flush, its back face shared a plane with the bars'.

## Adding a vehicle

Follow the applicable road or railroad vehicle skill linked above:

1. Write a function in `vehicles.ts` that returns a `MeshBuilder` over
   `VEHICLE_PALETTE`, and add it to `VEHICLES` with a `veh-` id and a title.
   Wrap every part in a named `m.scope(...)` - chassis, each axle, hood, cab - so
   the site's Source tab reads like the design. An articulated vehicle draws
   its tractor and trailer in `m.part("truck", ...)` and `m.part("trailer", pivot, ...)`.
   Give it its game properties, `game: { weight, power, maxspeed, accel }`: the
   build fails without them ([game-properties.md](game-properties.md)).
2. `pnpm build:models`, then look at `export/thumbs/<id>.png` and the triangle
   count.
3. `pnpm test` - every design's z-fighting, scope and source-tree checks (the
   catalog sweep, `test/catalogSweep.ts`) run over the vehicles too, plus the vehicle shape and triangle budget checks above.

The former Nas tram load and Pao Karosa bus load are intentionally omitted. Legacy IDs map to their corresponding empty wagon with scale multiplier 1.
