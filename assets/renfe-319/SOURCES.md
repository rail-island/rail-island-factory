# renfe-319 references

**Covers** - provenance of the `renfe-319` model's references: photographs and published figures.
**Code** - see the design that names `references: "renfe-319"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-319-205-manresa.jpg` | 319.205 Manresa.jpg | https://commons.wikimedia.org/wiki/File:319.205_Manresa.jpg | eldelinux from Cataluña, España | CC BY 2.0 | 319.205 (one of 319.201 - 220, the narrower 2.80 m body with three windscreens; not the modelled body), head-on: only the apron, buffers, plough and the red tail lamp low on the viewer's left |
| `photo-renfe-319-201-tcr-villaverde.jpg` | RENFE 319-201 TCR Villaverde.jpg | https://commons.wikimedia.org/wiki/File:RENFE_319-201_TCR_Villaverde.jpg | Iván Rivera | CC BY-SA 2.0 | 319.201 (also of the narrower body, not modelled), three-quarter: the bogies' boxes, sandboxes and brake cylinders, the apron and plough |
| `photo-renfe-clase-319.jpg` | Renfe clase 319.JPG | https://commons.wikimedia.org/wiki/File:Renfe_clase_319.JPG | No machine-readable author provided. Yrithinnd assumed (based on copyright claims). | CC BY-SA 3.0 | 319.254 (modelled for the mercancias key), side, cropped by its photographer (the camera's axis is not in the middle): every station along the side, the sill's notches, the bogies, tank and reservoirs, the big and small numbers, the pictogram |
| `photo-319323-estrella-592-el-ferrol-phil-richards.jpg` | 319323 Estrella 592 - El Ferrol - Phil Richards.jpg | https://commons.wikimedia.org/wiki/File:319323_Estrella_592_-_El_Ferrol_-_Phil_Richards.jpg | Phil Richards from London, UK | CC BY-SA 2.0 | 319.323 with an Estrella train at Ferrol, the louvre end: the face, the cab side, the radiator opening in the cant |
| `photo-bf-sevilla-s-j-319-302.jpg` | Bf Sevilla S.J., 319 302.jpg | https://commons.wikimedia.org/wiki/File:Bf_Sevilla_S.J.,_319_302.jpg | Falk2 | CC BY 3.0 | 319.302, three-quarter: the face, the ribbed number panel with the yellow 319.3, the intake grilles standing proud, the bogie |
| `photo-bf-bobadilla-319-310.jpg` | Bf Bobadilla, 319 310.jpg | https://commons.wikimedia.org/wiki/File:Bf_Bobadilla,_319_310.jpg | Falk2 | CC BY 3.0 | 319.310 (modelled for the estrella key, heading Estrella coaches in 1993), three-quarter: the face and its fittings, the raked apron under it, buffers, hoses, plough, the cast bogie, tank and cabinets, all lettering |
| `photo-j30-511-bf-moreno-319-317.jpg` | J30 511 Bf Moreno, 319 317.jpg | https://commons.wikimedia.org/wiki/File:J30_511_Bf_Moreno,_319_317.jpg | Falk2 | CC BY-SA 4.0 | 319.317 sold to Argentina, the louvre end from above: the cab's hipped roof, vents and horns, the headlight box, the apron, the hood's roof |
| `photo-rn-319-244.jpg` | RN 319-244.JPG | https://commons.wikimedia.org/wiki/File:RN_319-244.JPG | Jean-Pierre Vergez-Larrouy | CC BY-SA 3.0 | 319.244 in the AVE track-machine livery, from above: the intake mesh, hatches and fan on the roof, both cab roofs |
| `photo-rn319-2541.jpg` | RN319-2541.JPG | https://commons.wikimedia.org/wiki/File:RN319-2541.JPG | JP Vergez-Larrouy | CC BY-SA 3.0 | 319.254 itself, the intake end: the worn mark on a white disc, the face number, the buffer heads' cut corners |

## Measuring

Six photographs (319.310, 319.302, 319.254 side, 319.323, 319.317, 319.244) were solved together, one camera each over one
set of dimensions, to 2 - 3 px; the values stand in `generator/es319Body.ts` and `es319Gear.ts`. At 19.50 m length and 3.0 m
width they put the roof edge at 4.34 m, above the published height of 4.145 m; the model follows the photographs.

## Published figures

- Length over buffers 19.50 m, width 3.08 m (2.80 m for 319.201 - 220), height 4.145 m (4.034 m), wheels 1,067 mm, Co'Co' with GM D77 motors; weight 110 - 117 t; 319.2 1,870 hp, 319.3 / 319.4 2,027 hp (about 1,510 kW); 120 km/h (319.3 140 km/h): listadotren, Renfe sale annex (Via Libre 2010), via en.wikipedia "Renfe Class 319 (later versions)".
- Two 319.2 wore the brown and cream Estrella scheme in 1984 - 85 (es.wikipedia "Serie 319 de Renfe", "Diurno (Renfe)"); no photograph of them was found on Commons, so the estrella key shows the 319.3 that hauled the Estrella trains (319.310, 319.323).
