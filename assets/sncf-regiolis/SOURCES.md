# Regiolis source references

**Covers** - provenance of the Regiolis model (`proc-vehicle-sncf-regiolis`): eight photographs and the published figures.
**Code** - `generator/frRegiolis.ts`, `generator/frRegiolisNose.ts`, `generator/frRegiolisCar.ts`, `test/face-sncf-regiolis.test.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide. Running numbers modelled: B 84549 (`ter`, TER Pays de la Loire) and B 83559 (`grandEst`, Fluo Grand Est).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-b84549-montreuil-bellay-2-par-cramos.jpg` | B84549 à Montreuil-Bellay (2) par Cramos.JPG | https://commons.wikimedia.org/wiki/File:B84549_%C3%A0_Montreuil-Bellay_(2)_par_Cramos.JPG | Cramos | CC BY-SA 3.0 | B 84549 (`ter`), nose three-quarter, fitted camera M: every corner of the cab (seals, lamps, bumper, seams, dome), the cyan flank with its darker lower part and the light wedge over it, the bonnet marks and number "84549 M", the first car's windows, door, stripes and roof |
| `photo-regiolis-livree-fluo-grand-est-b83559-gare-de-strasbourg-3.jpg` | Regiolis livrée Fluo Grand Est B83559, Gare de Strasbourg - 3.jpg | https://commons.wikimedia.org/wiki/File:Regiolis_livr%C3%A9e_Fluo_Grand_Est_B83559,_Gare_de_Strasbourg_-_3.jpg | Kevin.B | CC BY-SA 4.0 | B 83559 (`grandEst`), nose three-quarter from the other side, fitted camera T: the same corners, the blue band's two edges, the black edge under the windscreen, the plates, the number "83559 L"; two doors a side in its end car |
| `photo-regiolis-au-ter95850-par-cramos.jpg` | Régiolis au TER95850 par Cramos.JPG | https://commons.wikimedia.org/wiki/File:R%C3%A9giolis_au_TER95850_par_Cramos.JPG | Cramos | CC BY-SA 4.0 | Z 51615 (TER Bourgogne) from the rear: the roof equipment and the pantograph on the second car (shared with the modelled schemes) |
| `photo-b84549-a-montreuil-bellay-1-par-cramos.jpg` | B84549 à Montreuil-Bellay (1) par Cramos.JPG | https://commons.wikimedia.org/wiki/File:B84549_%C3%A0_Montreuil-Bellay_(1)_par_Cramos.JPG | Cramos | CC BY-SA 3.0 | B 84549 whole 4-car set: door and window groups along every car by a 1-D projective fit over the three joints and the rear end (residuals under 1.5 px; 6.5 px/m at the first joint, 4.3 px/m at the rear); the face head-on (72 px/m over the 2.85 m face): recess, lamps, black band, windscreen heights |
| `photo-regiolis-livree-fluo-grand-est-b83559-gare-de-strasbourg-1.jpg` | Regiolis livrée Fluo Grand Est B83559, Gare de Strasbourg - 1.jpg | https://commons.wikimedia.org/wiki/File:Regiolis_livr%C3%A9e_Fluo_Grand_Est_B83559,_Gare_de_Strasbourg_-_1.jpg | Kevin.B | CC BY-SA 4.0 | B 83559 (`grandEst`), nose three-quarter, fitted camera S: the bonnet, lamps, coupler and opening; the cab door open |
| `photo-regiolis-livree-fluo-grand-est-b85073-gare-de-paris-est-3.jpg` | Regiolis livrée Fluo Grand Est B85073, Gare de Paris-Est - 3.jpg | https://commons.wikimedia.org/wiki/File:Regiolis_livr%C3%A9e_Fluo_Grand_Est_B85073,_Gare_de_Paris-Est_-_3.jpg | Kevin.B | CC BY-SA 4.0 | B 85073 6-car (Fluo Grand Est) along the platform: the scheme on the intermediate cars (navy band, lime and light-blue blocks, yellow over the end windows) |
| `photo-regiolis-livree-fluo-grand-est-b85075-gare-de-paris-est-2.jpg` | Regiolis livrée Fluo Grand Est B85075, Gare de Paris-Est - 2.jpg | https://commons.wikimedia.org/wiki/File:Regiolis_livr%C3%A9e_Fluo_Grand_Est_B85075,_Gare_de_Paris-Est_-_2.jpg | Kevin.B | CC BY-SA 4.0 | B 85075 intermediate car nearly side-on, fitted camera Q: windows, door, header, louvres, sole bar, the fluo blocks and lettering |
| `photo-regiolis-livree-fluo-grand-est-b85075-gare-de-paris-est-3.jpg` | Regiolis livrée Fluo Grand Est B85075, Gare de Paris-Est - 3.jpg | https://commons.wikimedia.org/wiki/File:Regiolis_livr%C3%A9e_Fluo_Grand_Est_B85075,_Gare_de_Paris-Est_-_3.jpg | Kevin.B | CC BY-SA 4.0 | B 85075 cab end from the side, fitted camera P: the silhouette of windscreen and dome, the flank, the cab door and steps, the "fluo Grand Est" panel. Its lamp housing and bumper seam differ from B 83559's and are not modelled |

## Measurements

Places on the photographs were read in five fitted cameras (M, S, T, P, Q; mostly under 3 px) as metres
behind the bumper's face, over the rail and from the centre line: windscreen foot 0.37 / 2.35, lamp
housing's rear edge 0.42 / 2.08 to 0.59 / 1.79, lamps 1.67 over the rail at 1.03 and 0.81 from the
centre, windscreen top corner 1.81 / 3.48, dome 4.2 high from 2.6 back, cab door 2.46 - 3.38. The
dome is drawn 0.09 m under the first reading of the silhouette in P, as M, S and T show it. Both sides
of a car are drawn alike, and the roof equipment is placed from M and the train views, not from a plan.

## Published figures

- **Figures** - Wikipedia, [Régiolis](https://fr.wikipedia.org/wiki/R%C3%A9giolis) (fr): 3 cars 56 m, 4 cars 71.82 m, 6 cars 109.98 m; 2.85 m wide, 4.295 m high; 1.3 m doors; Jacobs bogies, the end car's own bogie at the cab, integral low floor; 160 km/h. With the photographs: end car 20.1 m, intermediate car 15.8 m (`generator/frRegiolis.ts`, `generator/openttdTable.ts`, [france-trains.md](../../docs/models/france-trains.md)).
