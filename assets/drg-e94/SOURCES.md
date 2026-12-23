# DRG E 94 source references

**Covers** - provenance of the DRG E 94 model (`proc-vehicle-drg-e94`): nine photographs and the published figures.
**Code** - `generator/deE94.ts`, `generator/deE94Gear.ts`
**See also** - [the reference](../../docs/models/germany-trains.md)

## Photographs

Downloaded from Wikimedia Commons (the photographs of the German article "DR-Baureihe E 94"). Three
cameras were solved from known lengths (wheels, buffers, axles): 194 051 side-on (residual 2.3 px), E 94 192 (2.1 px)
and the bogie of 254 106 (3.5 px); every outline in the source was read through them. The end marked 2
(H on DR engines) is +X. The two long sides are mirror images; the coil of pipe hangs at end 2 on one side only.
End 1 of E 94 192 and the roof's middle from above are not photographed: they follow the
other engines. End 1 shows no front louvres on 194 051 and E 94 080.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-german-class-194-279.jpg` | German Class 194 279.JPG | https://commons.wikimedia.org/wiki/File:German_Class_194_279.JPG | Hans-Peter Scholz Ulenspiegel | CC BY-SA 2.0 de | side layout, roof ventilator, pantographs |
| `photo-e94-056-leipzig-hauptbahnhof.jpg` | E94 056 Leipzig-Hauptbahnhof.jpg | https://commons.wikimedia.org/wiki/File:E94_056_Leipzig-Hauptbahnhof.jpg | Rainerhaufe | CC BY-SA 4.0 | side and front: the hoods, the cab, paint |
| `photo-dr-e94-088-schiebend-dresden-freiberger-strae-04-26.jpg` | DR E94 088 schiebend Dresden Freiberger Straße 04 26.jpg | https://commons.wikimedia.org/wiki/File:DR_E94_088_schiebend_Dresden_Freiberger_Stra%C3%9Fe_04_26.jpg | Rainerhaufe | CC0 | DR livery and front (compared, not used: covered louvres, red wheels) |
| `photo-e94279.jpg` | E94279.jpg | https://commons.wikimedia.org/wiki/File:E94279.jpg | ANDE9 at German Wikipedia | CC BY-SA 3.0 | side view: lengths, hoods, louvres, running gear |
| `photo-mueost08122012e94192c99.jpg` | Mueost08122012e94192c99.jpg | https://commons.wikimedia.org/wiki/File:Mueost08122012e94192c99.jpg | Fentriss | Public domain | **the modelled engine**: E 94 192, end 2, side, roof, paint, plates |
| `photo-drb-baureihe-e-94-1.jpg` | DRB Baureihe E 94 (1).jpg | https://commons.wikimedia.org/wiki/File:DRB_Baureihe_E_94_(1).jpg | Magnus Gertkemper at de.wikipedia | CC BY 3.0 | side-on view (194 051): lengths, girder and its openings, the bogies |
| `photo-00-832-254-106-drehgestell-1.jpg` | 00 832 254 106, Drehgestell 1.jpg | https://commons.wikimedia.org/wiki/File:00_832_254_106,_Drehgestell_1.jpg | Falk2 | CC BY-SA 4.0 | one bogie side-on (DR 254 106): sandboxes, axle covers, frame, steps |
| `photo-hugh-llewelyn-194-051-5898259020.jpg` | Hugh llewelyn 194 051 (5898259020).jpg | https://commons.wikimedia.org/wiki/File:Hugh_llewelyn_194_051_(5898259020).jpg | Hugh Llewelyn | CC BY-SA 2.0 | front and side from low down (194 051) |
| `photo-drb-baureihe-e-94.jpg` | DRB Baureihe E 94.jpg | https://commons.wikimedia.org/wiki/File:DRB_Baureihe_E_94.jpg | Stahlkocher | CC BY-SA 3.0 | the other side (E 94 080, end 1 on the right) |

## Published figures

- **Figures** - Wikipedia, [DRG Class E 94](https://en.wikipedia.org/wiki/DRG_Class_E_94) and [DR-Baureihe E 94](https://de.wikipedia.org/wiki/DR-Baureihe_E_94): length over buffers 18,600 mm, width 3,150 mm, height 4,650 mm (pantographs folded), bogie pivots 10,000 mm apart, bogie wheelbase 4,600 mm (2,450 + 2,150 mm), total wheelbase 13,700 mm, wheels 1,250 mm; power, top speed and first year as the design states them (`generator/deE94.ts`, `generator/deLocos.ts`, `generator/openttdTable.ts`, [germany-trains.md](../../docs/models/germany-trains.md)).
- **Running number** - E 94 192 (DB, preserved, photographed at Munich Ost in 2012, number legible on side and front): green, black girder, brown-black running gear, red pantographs, grey roof. Before this the model carried E 94 088, a DR engine with red wheels.
