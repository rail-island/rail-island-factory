# Solaris Urbino 15 references

Photographs for the three-axle Solaris Urbino 15 (generator/buses.ts). Not shipped with any
model.

- `photo-urbino15-mk1-front-three-quarter-right.jpg` - "Ostrava, Solaris Urbino I 15 c. 7601.jpg"
  by Oleksandr Dede, Wikimedia Commons, CC BY-SA 4.0,
  https://commons.wikimedia.org/wiki/File:Ostrava,_Solaris_Urbino_I_15_%C4%8D._7601.jpg.
  Cropped. First generation, DPO (Ostrava) No. 7601 in the white/blue/orange livery, front
  three-quarter from the right (door) side: the Mk1 front mask with the asymmetric windscreen,
  the open front door, door line and the two rear axles.
- `photo-urbino15-mk2-rear-three-quarter-right.jpg` - "Ceske Budejovice, Na Sadech, Solaris
  Urbino.JPG" by Aktron (attribution as given on the file page), Wikimedia Commons,
  CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File:%C4%8Cesk%C3%A9_Bud%C4%9Bjovice,_Na_Sadech,_Solaris_Urbino.JPG.
  Cropped. Second generation (Mk2, built 2004), DPMCB No. 155 in an all-over advert, rear
  three-quarter from the right: rear end (window, lamps, engine lid, bumper), the right-side
  doors and the closely spaced second and third axles.
- `photo-urbino15-mk3-front-three-quarter-left.jpg` - "Bus SolarisUrbino15 Plzen.501.jpg" by
  Viktor Fiala (Plzen), Wikimedia Commons, CC BY-SA 3.0,
  https://commons.wikimedia.org/wiki/File:Bus_SolarisUrbino15_Plzen.501.jpg. Cropped. Third
  generation (Mk3), PMDP (Plzen) No. 501 in the white/red livery, front three-quarter from the
  left: the full length with the tandem rear axles, window line and roof equipment. Mk3 has a
  redesigned front and rear compared with Mk1/Mk2.

The model is the third generation (Mk3), as Plzen No. 501. Photographs of it added for the curved
ends (docs/models/recognisable-buses.md), downloaded from Wikimedia Commons by `pnpm refs:fetch`:

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-chlumec-ul-ustecka-autobusove-stanoviste-autobus-dpmul.jpg` | Chlumec (UL), Ústecká, autobusové stanoviště, autobus DPMÚL.jpg | https://commons.wikimedia.org/wiki/File:Chlumec_(UL),_%C3%9Asteck%C3%A1,_autobusov%C3%A9_stanovi%C5%A1t%C4%9B,_autobus_DPM%C3%9AL.jpg | ŠJů | CC BY 4.0 | the right side of a white and red diesel Mk3: doors, windows, waistline |
| `photo-solaris-urbino-15iii-309-pkm-sosnowiec-16992219839.jpg` | Solaris Urbino 15III, -309, PKM Sosnowiec (16992219839).jpg | https://commons.wikimedia.org/wiki/File:Solaris_Urbino_15III,_-309,_PKM_Sosnowiec_(16992219839).jpg | Janusz Jakubowski from Warsaw, Poland | CC BY-SA 2.0 | the Mk3's tail |
| `photo-plzen-autobusove-nadrazi-solaris-urbino.jpg` | Plzeň, Autobusové nádraží, Solaris Urbino.jpg | https://commons.wikimedia.org/wiki/File:Plze%C5%88,_Autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD,_Solaris_Urbino.jpg | Aktron | CC BY-SA 3.0 | the tail |
| `photo-solaris-urbino-15-cng-1205-dp-bratislava-27928996957.jpg` | Solaris Urbino 15 CNG, -1205, DP Bratislava (27928996957).jpg | https://commons.wikimedia.org/wiki/File:Solaris_Urbino_15_CNG,_-1205,_DP_Bratislava_(27928996957).jpg | Janusz Jakubowski from Warsaw, Poland | CC BY 2.0 | the Mk3's tail and right side |

## Dimensions

| Item | Value |
|---|---|
| Length | 14 590 mm |
| Width | 2 550 mm |
| Height | 2 850 mm (without air conditioning) |
| Wheelbases | 6 800 mm (front axle to driven second axle) + 1 690 mm (second axle to the trailing third axle) |
| Front / rear overhang | 2 700 / 3 400 mm (2 700 + 6 800 + 1 690 + 3 400 = 14 590, adds up) |
| Doors | 3 doors in the right side, usually 2-2-2 (also offered 1-2-0, 2-2-0, 2-2-1) |
| Floor | low floor over the whole length, 320 mm at doors 1 and 2, 340 mm at door 3; kneeling about 70 mm |
| Engine | at the rear, standing in a tower (low-floor version); DAF or MAN engines |
| Built | 1999-2018: Mk1 1999-2002, Mk2 2002-2005, Mk3 2005-2018 |
| Notes | a later table column gives 14 890 mm with 7 000 + 1 690 mm wheelbases and 2 750 / 3 450 mm overhangs (variant not labelled); tyre size not given |

The third axle is a trailing axle (rigid or actively steered, depending on the variant).

Sources:
- https://cs.wikipedia.org/wiki/Solaris_Urbino_15
- https://pl.wikipedia.org/wiki/Solaris_Urbino_15 (generations, door layouts, floor heights, tower engine)

## Native vlakosimdb files

`native/solaris_urbino_15/` - vlakosimdb `db/motocar` at commit `b170acf` (`#` in a folder name becomes `_`):
`index.xml`, the model XML as `model.xml` and the original BMPs (10 pixels a metre;
`x_inc` the front, `x_dec` the rear, `z_inc` / `z_dec` the right and left sides,
`y_dec` the underside). The XML gives the shell's outlines; the BMPs the doors,
windows and paint; the photographs and dimensions above everything the textures
cannot resolve (docs/models/buses.md).
