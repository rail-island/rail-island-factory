# renfe-s120 references

**Covers** - provenance of the `renfe-s120` model's references: photographs and published figures.
**Code** - see the design that names `references: "renfe-s120"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-alvia-120-861-madrid-hendaya.jpg` | Alvia 120-861 Madrid Hendaya.jpg | https://commons.wikimedia.org/wiki/File:Alvia_120-861_Madrid_Hendaya.jpg | Galandil | CC BY-SA 3.0 | 120 061 (Alvia, 2010s), fitted camera: the cover's outline and lid, the groove, the hood's edge, the headlight housings, the lamp strip, the crew door and its window, the stripes, the skirt with its steps, "61" and "9-6-71-9-120-661-4", the leading bogie's pale boxes, the renfe logo's place |
| `photo-120-renfe-bembibre-06-05-2009-jtcurses.jpg` | 120 Renfe - Bembibre - 06-05-2009 - JTCurses.jpg | https://commons.wikimedia.org/wiki/File:120_Renfe_-_Bembibre_-_06-05-2009_-_JTCurses.jpg | JT Curses | CC BY-SA 4.0 | a 120 in 2009, fitted camera: the nose's shape and the crew door; an early unit with another mask and round lamps, not drawn |
| `photo-serie-121-de-renfe-llegando-a-roda-de-bara.jpg` | Serie 121 de Renfe llegando a Roda de Bará.jpg | https://commons.wikimedia.org/wiki/File:Serie_121_de_Renfe_llegando_a_Roda_de_Bar%C3%A1.jpg | MZC | CC BY-SA 3.0 | 121 set 20 (Media Distancia), fitted camera: the orange stripe over the purple one running on across the cover, the logo over them, the grey headlight panel, the plough, "20" under the stripe, the leading bogie |
| `photo-renfe-s121.jpg` | Renfe S121.jpg | https://commons.wikimedia.org/wiki/File:Renfe_S121.jpg | Nelso Silva | CC BY-SA 2.0 | a 121 from above: the four cars, the grey roof and its fairings, the black joint fairings, the pantograph wells over the end cars' inner ends, one door a side per car |
| `photo-alvia-120-y-470-100c.jpg` | Alvia 120 y 470-100C.jpg | https://commons.wikimedia.org/wiki/File:Alvia_120_y_470-100C.jpg | Galandil | CC BY-SA 3.0 | 120 061 nearer head-on, fitted camera: the lamp strip, the windscreen, the wiper, the housings, the lid, the lever, the stripes' bend |
| `photo-renfe-serie-120.jpg` | Renfe serie 120.jpg | https://commons.wikimedia.org/wiki/File:Renfe_serie_120.jpg | unknown | CC BY-SA 2.0 | the whole unit in Alvia livery: proportions, the pantograph over the leading end car's inner end |
| `photo-l04-329-bf-valencia-joaquin-sorolla-120-564.jpg` | L04 329 Bf Valencia Joaquín Sorolla, 120 564.jpg | https://commons.wikimedia.org/wiki/File:L04_329_Bf_Valencia_Joaqu%C3%ADn_Sorolla,_120_564.jpg | Falk2 | CC BY-SA 4.0 | 120 564 from above, fitted camera: the grey roof with its grilles, hump and pantograph well, the plug door, the skirt's panels, the logo |
| `photo-serie-120-en-el-bidasoa.jpg` | Serie 120 en el Bidasoa.JPG | https://commons.wikimedia.org/wiki/File:Serie_120_en_el_Bidasoa.JPG | Jean-Pierre Vergez-Larrouy | CC BY-SA 3.0 | side-on at a distance, fitted camera: the raised pantograph's place, the roof's hump, the joints |
| `photo-renfe-s120-32719577967.jpg` | Renfe S120 (32719577967).jpg | https://commons.wikimedia.org/wiki/File:Renfe_S120_(32719577967).jpg | Nelso Silva | CC BY-SA 2.0 | a 121 side three-quarter, fitted camera: every window and door of the end car and the intermediate car (windows 1.46 m at 1.86 m), the roof's panels, the white door breaking the stripes |
| `photo-s-120-san-sebastian.jpg` | S-120-san-sebastian.jpg | https://commons.wikimedia.org/wiki/File:S-120-san-sebastian.jpg | Remontees | CC BY-SA 4.0 | close three-quarter, fitted camera: the cover, the lid and the coupler's slot, the headlight panel, the groove, the wiper, the crew door |

## Measurement

Cameras (position, direction, focal length) of the eight fitted photographs solved together with 40 points of
the nose and their mirror images, scaled to the 2.92 m body, the 1.668 m gauge and the 27.35 m end car; most
points within 3 px. The paint's edges were then cast from the photographs onto the model's surface. The numbers
stand in `generator/esS120Nose.ts` and `generator/esS120Car.ts`.

## Published figures

es.wikipedia "Serie 120 de Renfe": MCT-MIT-MIP-MCP, 106.96 m over four cars, 2.92 m wide, 4.23 m high, 225 t empty, 4,000 kW (8 x 512 kW), 250 km/h, 237 + 1 seats (120.0). The split into 27.35 m end cars and 26.13 m intermediate cars is an estimate that sums to the published length. Running numbers shown: 120 061 (Alvia, photo-alvia-120-861-madrid-hendaya.jpg) and 121 020 (Media Distancia, set 20 in photo-serie-121-de-renfe-llegando-a-roda-de-bara.jpg).
