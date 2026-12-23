# TGV M source references

**Covers** - provenance of the TGV M model (`proc-vehicle-sncf-tgv-m`): nine photographs and the published figures.
**Code** - `generator/frTgvM.ts`, `generator/frTgvMNose.ts`, `generator/frTgvMCar.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`). The running number of each
photographed set is in the `use` column. The nose was measured with cameras fitted together to six
views (four of 1402 at Tournai - two more of the same series than stored here - 997 at the Gare de
Lyon and at Plouaret), 34 common points, mostly within 3 px (`generator/frTgvMNose.ts`); the
trailers on 998 at Poitiers, 29.8 px/m (a trailer 185 px joint to joint = 17.7 m).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-tgm-m-gare-de-lyon-3-cropped.jpg` | TGM M à gare de Lyon (3) (cropped).jpg | https://commons.wikimedia.org/wiki/File:TGM_M_%C3%A0_gare_de_Lyon_(3)_(cropped).jpg | Rémi Simonnin | CC BY-SA 4.0 | set 997 (white): the nose three-quarter - the coupler cover, the windscreen's trapezoid, the lamps, the roof louvres and the pantograph |
| `photo-tgv-m-1402-in-tournai-power-car-profile-55145071456.jpg` | TGV-M 1402 in Tournai - power car profile (55145071456).jpg | https://commons.wikimedia.org/wiki/File:TGV-M_1402_in_Tournai_-_power_car_profile_(55145071456).jpg | Jon Worth from Germany | CC BY-SA 4.0 | set 1402 (power car 42003): the black mask's outline, the coupler cover, the lamps inside the mask, the cab side window, the grey skirt line |
| `photo-2026-10-05-tgv-m-rame-1021-acheminee-a-la-gare-de-nancy-02.jpg` | 2026-10-05 TGV-M rame 1021 acheminée à la gare de Nancy 02.jpg | https://commons.wikimedia.org/wiki/File:2026-10-05_TGV-M_rame_1021_achemin%C3%A9e_%C3%A0_la_gare_de_Nancy_02.jpg | Florian Cuny | CC BY-SA 4.0 | set 1021: the series inOui scheme - pale silver, the carmine inOui name and doors |
| `photo-2025-08-01-tgv-m-1005-near-la-rochelle.jpg` | 2025-08-01, TGV M 1005 near La Rochelle.jpg | https://commons.wikimedia.org/wiki/File:2025-08-01,_TGV_M_1005_near_La_Rochelle.jpg | Patrycja Rosa (ptrcnull) | CC BY 4.0 | set 1005 (the modelled inOui number): the logo's place behind the cab door, the trailers' carmine doors, the grey skirt |
| `photo-tgv-m-998-en-gare-de-poitiers.jpg` | TGV M 998 en gare de Poitiers.jpg | https://commons.wikimedia.org/wiki/File:TGV_M_998_en_gare_de_Poitiers.jpg | AFooz | CC0 | set 998 (trial scheme): the trailers side-on - five upper and four lower windows, the frosted panel, the door at the rear end and the small upper window behind it; the power car's bogie positions |
| `photo-tgv-m-plouaret.jpg` | TGV M Plouaret.jpg | https://commons.wikimedia.org/wiki/File:TGV_M_Plouaret.jpg | Spendeau | CC BY-SA 4.0 | set 997, nearly side-on: the nose's profile and rake, the windscreen, lamp, side window and cab door positions; the end trailer's layout |
| `photo-tgv-m-1402-in-tournai-nose-55145447085.jpg` | TGV-M 1402 in Tournai - nose (55145447085).jpg | https://commons.wikimedia.org/wiki/File:TGV-M_1402_in_Tournai_-_nose_(55145447085).jpg | Jon Worth from Germany | CC BY-SA 4.0 | set 1402 (power car 42004): the nose from the side - its one rising line, the skirt arched over the bogie, the side window, the crew door |
| `photo-tgv-m-1402-in-tournai-carriages-55145302764.jpg` | TGV-M 1402 in Tournai - carriages (55145302764).jpg | https://commons.wikimedia.org/wiki/File:TGV-M_1402_in_Tournai_-_carriages_(55145302764).jpg | Jon Worth from Germany | CC BY-SA 4.0 | set 1402: the trailers - slanting grey facets, air-conditioning panels, the door frame, the joint and its Jacobs bogie |
| `photo-rame-tgv-m-1008-ligne-ferroviaire-paris-lyon-marseille-saint.jpg` | Rame TGV M 1008 Ligne Ferroviaire Paris Lyon Marseille Saint Charles - Paris XII (FR75) - 2026-01-11 - 3.jpg | https://commons.wikimedia.org/wiki/File:Rame_TGV_M_1008_Ligne_Ferroviaire_Paris_Lyon_Marseille_Saint_Charles_-_Paris_XII_(FR75)_-_2026-01-11_-_3.jpg | Chabe01 | CC BY-SA 4.0 | set 1008 (inOui) from above: the roof's louvres, fan, outlets and pantograph well, the grey facets, the end trailer's windowless equipment section, the emblems' places |

The Ouigo scheme follows the Ouigo Duplex sets (`generator/tgvDuplex.ts`): no TGV M has run in Ouigo
colours yet (set 1403, planned for 2027, is the modelled number).

## Published figures

- **Figures** - fr.wikipedia, [Avelia Horizon](https://fr.wikipedia.org/wiki/Avelia_Horizon): 2.904 m wide, 4.318 m high, 11 bodies 202 m (power cars of about 18 m, trailers 1 m shorter than the Duplex's 18.7 m), Bo'Bo' power cars, 8 x 1,000 kW motors, 7,760 kW under 25 kV, 320 km/h, 413.5 t, 600 - 740 seats (`generator/frTgvM.ts`, `generator/openttdTable.ts`).
