# renfe-s100 references

**Covers** - provenance of the `renfe-s100` model's references: photographs and published figures.
**Code** - see the design that names `references: "renfe-s100"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ave-en-sevilla-en-la-estacion-de-santa-justa-tren-serie-100-.jpg` | AVE en Sevilla, en la estación de Santa Justa, tren Serie 100 de Renfe.JPG | https://commons.wikimedia.org/wiki/File:AVE_en_Sevilla,_en_la_estaci%C3%B3n_de_Santa_Justa,_tren_Serie_100_de_Renfe.JPG | CARLOS TEIXIDOR CADENAS | CC BY-SA 4.0 | head-on view of the nose (Renfe AVE scheme): bumper and its centre seam, lamp slot and grille, visor, two-pane windscreen, canopy, roof lamp, "renfe" on the bonnet |
| `photo-ave-s100-001-en-puertollano-26-4-2019.jpg` | AVE S100-001 en Puertollano, 26-4-2019.png | https://commons.wikimedia.org/wiki/File:AVE_S100-001_en_Puertollano,_26-4-2019.png | Juan4025 | CC BY-SA 4.0 | 100 001 (2019), near side-on at the nose (about 60 px/m): nose hatch, quarter pane, the plain cab door between its handrails, the lid ahead of it, machine-room panel, band heights; running number of the `ave` livery |
| `photo-202201-renfe-s-100-216-217-at-barcelona-sants.jpg` | 202201 Renfe S-100-216 & 217 at Barcelona Sants.jpg | https://commons.wikimedia.org/wiki/File:202201_Renfe_S-100-216_%26_217_at_Barcelona_Sants.jpg | MNXANL | CC BY-SA 4.0 | 100 216 and 217: the face in perspective (lamps, grille, bumper, purple and grey line dipping under the bumper) |
| `photo-ave-adamuz-34380909866.jpg` | AVE. Adamuz (34380909866).jpg | https://commons.wikimedia.org/wiki/File:AVE._Adamuz_(34380909866).jpg | Pablo Nieto Abad from Spain | CC BY-SA 2.0 | whole train from above: window counts per trailer, graphite power-car roof, raised roof louvres |
| `photo-j29-336-bf-puertollano-9-100-210.jpg` | J29 336 Bf Puertollano, 9 100 210.jpg | https://commons.wikimedia.org/wiki/File:J29_336_Bf_Puertollano,_9_100_210.jpg | Falk2 | CC BY-SA 4.0 | 100 210, three-quarter (83 px/m at the face, 61 px/m on the trailers): profile heights (bumper 0.45 - 1.55 m, lamp slot 1.65 - 1.95, visor 2.72 - 2.88, windscreen 2.9 - 3.43), band heights, the end trailer's two vestibule doors, the intermediate trailer's door at its front end, windows 1.8 - 2.53 m, the raised pantograph at the leading power car's rear |
| `photo-sevilla-santa-justa-station-1992-1.jpg` | Sevilla Santa Justa station 1992 1.jpg | https://commons.wikimedia.org/wiki/File:Sevilla_Santa_Justa_station_1992_1.jpg | Smiley.toerist | CC BY-SA 4.0 | the original 1992 scheme (white, navy skirt line, navy canopy, AVE bird): not modelled, kept for a future livery |
| `photo-avlo-51001291620.jpg` | AVLO (51001291620).jpg | https://commons.wikimedia.org/wiki/File:AVLO_(51001291620).jpg | Jordi Santiveri from Barcelona, España | CC BY-SA 2.0 | Avlo scheme on an S-112 (magenta body, orange doors, orange and turquoise swashes, light roof); the S-100 never ran as Avlo, the `avlo` livery applies this paint to it |
| `photo-s01-784-bf-cordoba-100-212.jpg` | S01 784 Bf Córdoba, 100 212.jpg | https://commons.wikimedia.org/wiki/File:S01_784_Bf_C%C3%B3rdoba,_100_212.jpg | Falk2 | CC BY-SA 4.0 | 100 212, nose three-quarter: lamp housings with head and tail lamps, perforated grille, bumper seam, nose-cap seam, AVE logo, canopy and visor |
| `photo-ave-s-100-venta-de-alhama-23061757566.jpg` | AVE S-100. Venta de Alhama (23061757566).jpg | https://commons.wikimedia.org/wiki/File:AVE_S-100._Venta_de_Alhama_(23061757566).jpg | Pablo Nieto Abad from Spain | CC BY-SA 2.0 | whole train from above (18 px/m on the trailers in the 3x crop): window pitch about 1.95 m, end trailer layout, graphite roofs |

Measured with cameras fitted together to five of them (100 212 Cordoba, Santa Justa, Barcelona Sants, 001 and 100 210
Puertollano): 40 points of the nose met to about 5 cm; the figures stand in `generator/esS100Shape.ts` and `esS100Car.ts`.

## Published figures

Renfe (grupo.renfe.com, "S-100") and the English and Spanish Wikipedia articles (Renfe Class 100, Serie 100 de Renfe):
200.150 m over couplers (M-8R-M); power cars 22.130 m and 2.814 m wide, end trailers 21.845 m, intermediate trailers
18.700 m and 2.904 m wide; 4.28 m over the lowered pantograph; bogie wheelbase 3.000 m; 392.6 t empty, 421.5 t loaded;
8,800 kW under 25 kV, 5,400 kW under 3 kV; 300 km/h; 329 seats. The power car's bogie centres (14.0 m), the 920 mm
wheels and the raised machine-room roof follow the TGV Atlantique's (generator/tgv.ts).
