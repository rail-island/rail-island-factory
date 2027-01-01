# SNCF X 3800 Picasso source references

**Covers** - provenance of the SNCF X 3800 Picasso model (`proc-vehicle-sncf-x3800`): photographs, a drawing and the published figures.
**Code** - `generator/frX3800.ts`, `generator/frX3800Ends.ts`, `generator/frX3800Turret.ts`, `generator/frX3800Car.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`). The model is X 3817. Cameras fitted to four photographs
(X 3817, X 3853, X 3998, X 4042) show the same side layout on early and late cars: a driver's door behind each
front corner, the cab's window, the luggage door. How they were fitted is in `generator/frX3800.ts`'s header.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-mine-museum-diesel-locomotive-autorail-picasso-x.jpg` | Mine museum diesel locomotive autorail Picasso X4042 at Petite-Rosselle pic-005.JPG | https://commons.wikimedia.org/wiki/File:Mine_museum_diesel_locomotive_autorail_Picasso_X4042_at_Petite-Rosselle_pic-005.JPG | AlfvanBeem | CC0 | X 4042: the turret's shape and windows, the lamp housings, the roof (exhaust, horns) |
| `photo-p1190507-picasso-x-3817.jpg` | P1190507 - Picasso X 3817.JPG | https://commons.wikimedia.org/wiki/File:P1190507_-_Picasso_X_3817.JPG | Claude villetaneuse | CC BY-SA 3.0 | X 3817, right side (+Z): window and door spans (projective fit), the turret's length and side windows, the ventilators; the model's number |
| `photo-p1190506-picasso-x-3853.jpg` | P1190506 - Picasso X 3853.JPG | https://commons.wikimedia.org/wiki/File:P1190506_-_Picasso_X_3853.JPG | Claude villetaneuse | CC BY-SA 3.0 | X 3853, left side (-Z): window and door spans (projective fit), the second cab window, the louvred window, sill/head and the red/cream edge, the radiator housing on the roof |
| `photo-autorail-picasso-cfv3v-img-2352.jpg` | Autorail Picasso CFV3V IMG 2352.jpg | https://commons.wikimedia.org/wiki/File:Autorail_Picasso_CFV3V_IMG_2352.jpg | Roehrensee | CC BY-SA 4.0 | X 3998 head-on (249 px/m): the end's windows, lamps, V, number, crown and buffers |
| `photo-mine-museum-diesel-locomotive-autorail-picasso-x4042-at-peti.jpg` | Mine museum diesel locomotive autorail Picasso X4042 at Petite-Rosselle pic-006.JPG | https://commons.wikimedia.org/wiki/File:Mine_museum_diesel_locomotive_autorail_Picasso_X4042_at_Petite-Rosselle_pic-006.JPG | AlfvanBeem | CC0 | X 4042 three-quarter: the turret's arched windscreen and side windows, its offset to the right, the skirt's foot |
| `photo-x-3896.jpg` | X 3896.jpg | https://commons.wikimedia.org/wiki/File:X_3896.jpg | Joël Thibault | CC BY-SA 4.0 | elevation drawing of the turret end (110 px/m): the turret's length and height, the crown, the bogie |
| `photo-autorail-x4039.jpg` | Autorail X4039.jpg | https://commons.wikimedia.org/wiki/File:Autorail_X4039.jpg | Jean-François Azens | CC BY-SA 4.0 | X 4039 end close-up: the three panels of the end and their seams, the dome's seam, rounded window corners, the V |
| `photo-x3823-du-chemin-de-fer-de-la-vendee.jpg` | X3823 du Chemin de Fer de la Vendée.jpg | https://commons.wikimedia.org/wiki/File:X3823_du_Chemin_de_Fer_de_la_Vend%C3%A9e.jpg | Antonin Spies | CC0 | X 3823, turret end: the number's place, the driver's door and the turret's front screen on an early car |
| `photo-x-3943-en-gare-attigny-blog.jpg` | X 3943 EN GARE ATTIGNY blog.JPG | https://commons.wikimedia.org/wiki/File:X_3943_EN_GARE_ATTIGNY_blog.JPG | 150p13 | Public domain | X 3943, turret end and left side: the four windows, the cream's point, the beam's box, the hoses, the lamps shown red, the second cab window, the turret's inner wall with the horns beside it |
| `photo-x-3997.jpg` | X 3997.jpg | https://commons.wikimedia.org/wiki/File:X_3997.jpg | Joël Thibault | CC BY-SA 4.0 | X 3997, elevation drawing of the left side: spans of the cab door, windows, luggage door and its rails, the turret's trapezium, the flaps, the bogie |
| `photo-x4042-rear-pic-009.jpg` | Mine museum diesel locomotive autorail Picasso X4042 at Petite-Rosselle pic-009.JPG | https://commons.wikimedia.org/wiki/File:Mine_museum_diesel_locomotive_autorail_Picasso_X4042_at_Petite-Rosselle_pic-009.JPG | AlfvanBeem | CC0 | X 4042, saloon end: its three windows, the plough, the coupling and hoses, the beam's corner bars |

## Published figures

- **Figures** - Wikipedia, [SNCF Class X 3800](https://en.wikipedia.org/wiki/SNCF_Class_X_3800) and fr.wikipedia [X 3800](https://fr.wikipedia.org/wiki/X_3800): 21.851 m over buffers, 3.09 m wide, 3.952 m high, bogie centres 14.201 m, bogie wheelbase 2.6 m, wheels 860 mm, 31.5 t, 250 kW, 120 km/h, 62 seats (`generator/frX3800.ts`, `generator/openttdTable.ts`, [france-trains.md](../../docs/models/france-trains.md)).
