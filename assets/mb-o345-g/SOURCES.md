# Mercedes-Benz O 345 G references

Photographs for the articulated 18 m O 345 G (Conecto G) (generator/buses.ts). Not shipped
with any model.

- `photo-o345g-front-three-quarter-left.jpg` - "Mercedes O345G MPK Lodz.jpg" by Jakub
  Pietrasiak, Wikimedia Commons, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File:Mercedes_O345G_MPK_%C5%81%C3%B3d%C5%BA.jpg. Cropped.
  MPK Lodz No. 2673 (yellow/red), front three-quarter from the left: the front mask derived
  from the O 405, the windscreen and destination display, both sections, the black bellows and
  all three axles.
- `photo-o345g-front-three-quarter-right.jpg` - "MB Conecto.jpg" by Kiki273, Wikimedia Commons,
  CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:MB_Conecto.jpg. Cropped. Autotrolej
  (Rijeka) Conecto G (white/orange) in Lovran, front three-quarter from the right (door) side:
  all four double doors (2-2-2-2), the window rhythm of both sections, the joint and the wheel
  positions, plus the front mask.
- `photo-o345g-front.jpg` - "Bialystok - Mercedes-Benz O345G Conecto - BKM660 - BI 78335 -
  2016-09-09 13-08-31.jpg" by Radoslaw Drozdzewski, Wikimedia Commons, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File:Bia%C5%82ystok_-_Mercedes-Benz_O345G_Conecto_-_BKM660_-_BI_78335_-_2016-09-09_13-08-31.jpg.
  BKM Bialystok No. 660 (green/white) almost head-on: the front mask, windscreen split,
  headlamps, grille panel, bumper and mirrors.

More photographs, downloaded by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-2665-77-1.jpg` | 2665 77-1.jpg | https://commons.wikimedia.org/wiki/File:2665_77-1.jpg | Qubal | CC BY 3.0 | a second bus of the default livery |
| `photo-darzini-autobus-na-konecne-stanici.jpg` | Dārziņi, autobus na konečné stanici.jpg | https://commons.wikimedia.org/wiki/File:D%C4%81rzi%C5%86i,_autobus_na_kone%C4%8Dn%C3%A9_stanici.jpg | Dezidor | CC BY 3.0 | the door side at the tail: the window and the louvred grille behind the last door |
| `photo-mercedes-benz-autobusy-haje-zezadu-01.jpg` | Mercedes-Benz autobusy, Háje, zezadu (01).jpg | https://commons.wikimedia.org/wiki/File:Mercedes-Benz_autobusy,_H%C3%A1je,_zezadu_(01).jpg | ŠJů (cs:ŠJů) | CC BY-SA 3.0 | the tail (of a rigid O 345): window, star, lamp blocks |
| `photo-mercedes-benz-conecto-n12327-vue-arriere-buscool-chambery.jpg` | Mercedes-Benz Conecto n°12327 (vue arrière) - Buscool (Chambéry).jpg | https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Conecto_n%C2%B012327_(vue_arri%C3%A8re)_-_Buscool_(Chamb%C3%A9ry).jpg | Anthony Levrot | CC BY-SA 4.0 | the tail close (of a rigid Conecto), its heights |

## Dimensions

| Item | Value |
|---|---|
| Length | 17 940 mm |
| Width | 2 500 mm (de.wikipedia gives 2 550 mm for the family) |
| Height | 2 994 mm |
| Wheelbase | 5 725 mm (only one value given; the second wheelbase and the overhangs are not given) |
| Doors | 4 on the right side, 2-2-2-2; door width 1 250 mm |
| Floor | mid / high floor (step entrance): 540 mm at doors 1-4 |
| Engine | Mercedes OM 457 hLA, 6-cylinder diesel, at the rear; the Wikipedia pages do not state the position or the driven axle |
| Built | 1996-2007 (de.wikipedia); as Conecto G from 2002; built by Mercedes-Benz Turk at Hosdere, Turkey |
| Notes | 52 seats / 166 total; solo O 345 (Conecto C): 11 825 mm, wheelbase 5 875 mm, height 2 865 mm, doors 2-2-2; tyre size not given |

Sources:
- https://pl.wikipedia.org/wiki/Mercedes-Benz_O345 (infobox for O345 / O345 G: length, height, wheelbase, doors, floor)
- https://de.wikipedia.org/wiki/Mercedes-Benz_O_345 (production years, engine, mid floor, Turkey)
- https://cs.wikipedia.org/wiki/Mercedes-Benz_O_345 (Conecto G 2002-2007 articulated mid-floor)

## Native vlakosimdb files

`native/bus_mb_o345/` - vlakosimdb `db/motocar` at commit `b170acf` (`#` in a folder name becomes `_`):
`index.xml`, the model XML as `model.xml` and the original BMPs (10 pixels a metre;
`x_inc` the front, `x_dec` the rear, `z_inc` / `z_dec` the right and left sides,
`y_dec` the underside). The XML gives the shell's outlines; the BMPs the doors,
windows and paint; the photographs and dimensions above everything the textures
cannot resolve (docs/models/buses.md).
