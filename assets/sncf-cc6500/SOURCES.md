# SNCF CC 6500 source references

**Covers** - provenance of the SNCF CC 6500 model (`proc-vehicle-sncf-cc6500`): the photographs, what each was measured for, and the published figures.
**Code** - `generator/frCc6500.ts`, `generator/frCc6500Nose.ts`, `generator/frCc6500Car.ts`
**See also** - [the reference](../../docs/models/france-trains.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), at most 1280 px on the long side.
Running numbers: the `capitole` livery shows 6530 (first series, long horizontal louvres), `maurienne`
6558 (second series, seven plastic panels, as delivered in 1972 with its third-rail shoes, which went in
1976; the photographs show it after its 2000 repaint, without them), `beton` 6568 (third series, seven
stainless panels).

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-cc-6572-mulhouse-fra-001.jpg` | CC-6572 Mulhouse FRA 001.JPG | https://commons.wikimedia.org/wiki/File:CC-6572_Mulhouse_FRA_001.JPG | ignis | CC BY-SA 3.0 | 6572 (third series): the stainless panels in one recessed frame set off toward one end, the slotted vent, the face |
| `photo-cc6545-chambery.jpg` | CC6545 Chambery.jpg | https://commons.wikimedia.org/wiki/File:CC6545_Chambery.jpg | Bernard Pépellin | CC BY-SA 2.5 | 6545 head-on from low: the bonnet, the face's band, the plough, the roof's horns |
| `photo-sncf-cc6549-lyon-perrache-16-09-23.jpg` | SNCF - CC6549 - Lyon Perrache - 16-09-23.jpg | https://commons.wikimedia.org/wiki/File:SNCF_-_CC6549_-_Lyon_Perrache_-_16-09-23.jpg | Neimedia_ | CC BY-SA 4.0 | 6549 head-on (128 px/m over the 3.0 m face): windscreens, wipers, disc, lamps, plate, step ledge, headstock, buffers, plough; the seven panels, the diagonal behind the door, the roof |
| `photo-artemare-cc-6558.jpg` | Artemare CC.6558.JPG | https://commons.wikimedia.org/wiki/File:Artemare_CC.6558.JPG | JulienSNCF | Public domain | 6558 in Maurienne green: the white bands on the face and along the sides |
| `photo-cc-6558-14440133560.jpg` | CC 6558 (14440133560).jpg | https://commons.wikimedia.org/wiki/File:CC_6558_(14440133560).jpg | Markus Eigenheer from Genève | CC BY-SA 2.0 | 6558 side-on: 1-D projective fit over the axles, the ends and the seven equal panels (36 - 65 px/m along, 62 px/m upright): bogie centres, door, panels (-3.34 to 6.88 m), lower vents, the white bands, the lettering, the folded pantograph |
| `photo-sncf-cc6527.jpg` | SNCF CC6527.jpg | https://commons.wikimedia.org/wiki/File:SNCF_CC6527.jpg | Jean-Pierre Vergez-Larrouy | CC BY-SA 3.0 | 6527 in the 1970s: the red field's shape, the raised pantograph (knee inward), the rheostat box |
| `photo-cc-6530-paris-lyon-sept-2013.jpg` | CC-6530 Paris-Lyon sept 2013.jpg | https://commons.wikimedia.org/wiki/File:CC-6530_Paris-Lyon_sept_2013.jpg | Didier Duforest | CC BY-SA 4.0 | 6530 side (fit over its axles: 100 px/m along, 118 px/m upright at the cab door): the nose profile, seam, door, the red field, orange lines and dark grey cab side, the long louvres, the vent, the red sill |

The `beton` livery (only 6512 and 6568 wore it) has no photograph on Commons; it is drawn after the
BB 22200's beton livery, `assets/sncf-bb22200/photo-bb22394-antibes.jpg` (a sister class, used only for
the orange band's course and the dark grey cab sides).

## Measuring

Four cameras (6549, 6572, 6530, 6558) were fitted together with the nose's corners as unknowns, over the
axles (bogie centres 11.99 m, wheelbase 3.216 m), the buffers (10.095 m, 1.055 m up) and the 3.0 m body:
about 2 px rms, heights uncertain by about 0.05 m and lengths far along a side by about 0.2 m. This replaces
the single-photograph fits named in the table (the brow at 2.27 m, the panes from 2.8 to 3.44 m, the crown
at 3.84 m, the door at 7.42 - 8.02 m).

## Published figures

- **Figures** - French Wikipedia, [CC 6500](https://fr.wikipedia.org/wiki/CC_6500) (after Defrance, Redoutey,
  Zalkind and Hérubel): 20.19 m over the buffers, 3.002 m (first series) and 3.066 m wide, 4.30 m high,
  bogie centres 11.99 m, bogie wheelbase 3.216 m, wheels 1,140 mm, 115 - 119 t, 5,900 kW, 200 km/h;
  the side grilles by series; the liveries (Arzens's "coup de soleil" metallic grey with the Capitole red,
  later on beton grey 804; the Maurienne units' dark blue-green 312 with white bands; the beton livery of
  6512 and 6568) and the Maurienne units' third-rail shoes.
