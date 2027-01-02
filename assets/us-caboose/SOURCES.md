# Cupola caboose source references

**Covers** - provenance of the Cupola caboose model (`proc-vehicle-us-caboose`): photographs, measurements and published dimensions.
**Code** - `generator/usCaboose.ts`, `generator/usCabooseParts.ts`
**See also** - [the reference](../../docs/models/us-freight.md)

## Photographs

Fetched from Wikimedia Commons with `pnpm refs:fetch` (at most 1280 px on the long side). The
livery chooses the car as photographed: `santaFe` is Santa Fe Ce-3 999457, `unionPacific` is UP 25687.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-santa-fe-caboose-999457.jpg` | Santa Fe Caboose 999457.png | https://commons.wikimedia.org/wiki/File:Santa_Fe_Caboose_999457.png | CTUS1867 | CC0 | Santa Fe: near-orthographic side of a Ce-class steel cupola caboose (999457): body, offset cupola, windows, stripe, lettering, trucks |
| `photo-marshall-station-union-pacific-caboose-25687.jpg` | Marshall Station Union Pacific caboose 25687.jpg | https://commons.wikimedia.org/wiki/File:Marshall_Station_Union_Pacific_caboose_25687.jpg | Adam Moss | CC BY-SA 2.0 | Union Pacific: near side-on view of a steel cupola caboose (25687): centred cupola, window layout, lettering, red roof and railings; length and heights measured |
| `photo-atsf-caboose-999520-kingman.jpg` | ATSF Caboose 999520 Kingman.jpg | https://commons.wikimedia.org/wiki/File:ATSF_Caboose_999520_Kingman.jpg | Didier Duforest | CC BY-SA 4.0 | Santa Fe: three-quarter view of the cupola end of a sister Ce-class caboose (999520): end door and window, number over the door, ladder, brake wheel, steps, curved white grab irons, roof overhang, cupola end |
| `photo-union-pacific-caboose-no-25599-at-the-western-america-railro.jpg` | Union Pacific Caboose No. 25599 At The Western America Railroad Museum - May 2022.jpg | https://commons.wikimedia.org/wiki/File:Union_Pacific_Caboose_No._25599_At_The_Western_America_Railroad_Museum_-_May_2022.jpg | Forsaken Fotos | CC BY 2.0 | Union Pacific: three-quarter view of a sister steel cupola caboose (25599): end platform, door, ladder, red railings and steps, the cupola's two-lamp signal and windows, roof overhang |
| `photo-marshall-october-2016-42-union-pacific-caboose-no-25687.jpg` | Marshall October 2016 42 (Union Pacific caboose No. 25687).jpg | https://commons.wikimedia.org/wiki/File:Marshall_October_2016_42_(Union_Pacific_caboose_No._25687).jpg | Michael Barera | CC BY-SA 4.0 | Union Pacific: the modelled car, sharp, from 29 degrees off the side: body, cupola and window positions by a projective fit, the shield, both letterings, the gabled roofs, the end wall |
| `photo-atsf-caboose-999543-27344541487.jpg` | ATSF Caboose 999543 (27344541487).jpg | https://commons.wikimedia.org/wiki/File:ATSF_Caboose_999543_(27344541487).jpg | Tyler Silvest from Olathe, Kansas | CC BY 2.0 | Santa Fe: three-quarter view of a sister Ce-class caboose (999543): the number between the cupola end's two windows, hoops, roof boards, end wall, steps, trucks, cross herald |
| `photo-union-pacific-railroad-caboose-25590-at-the-owyhee-county-hi.jpg` | Union Pacific Railroad Caboose 25590 at the Owyhee County Historical Museum - December 2013 - 01.jpg | https://commons.wikimedia.org/wiki/File:Union_Pacific_Railroad_Caboose_25590_at_the_Owyhee_County_Historical_Museum_-_December_2013_-_01.jpg | The Greater Southwestern Exploration Company | CC BY 2.0 | Union Pacific: three-quarter view of a sister (25590): the pipe hoops and boards over the ladder, the cupola's rails and two-lens signal, trucks |

## Measurements

- **999457** (side-on, 1280 px file): scale 104 px/m from the 33 in wheels (88 px) and the truck
  wheelbase (176 px = 1.69 m, a 5 ft 6 in caboose truck). Rail top at y 714, car centre at x 664.5.
  Body sides 8.68 m (x 213-1116), the roof and platforms over 10.14 m (x 135-1190), truck centres
  5.68 m apart. The camera stands about 18 m off the side, so what lies on the car's centre line is
  8 % further away: corrected for that, eave 3.22 m, roof crown 3.45 m, cupola eave 4.25 m and crown
  4.53 m, stove pipe top 4.66 m. Side sheet's bottom 0.90 m, stripe 1.81-1.87 m; cupola 1.74 m long
  from 0.86 m inside the -x end wall; side windows 0.41 by 0.58 m at -1.44 and +1.58 m; the cross
  herald 1.81 m across, centred at -2.96 m and 2.17 m up; "ATSF" 1.21 m long at 1.49 m, the number
  1.35 m long at 1.16 m; the stove pipe at -0.34 m, the equipment box from -0.70 to +0.34 m.
- **25687** (the sharp photograph, a projective fit along the side: the roof 10.14 m as on the Santa Fe
  car, the camera 25 m off at 29 degrees): body 8.40 m, bottom 0.95 m, eave 3.10 m, crown 3.25 m; the
  cupola centred, 1.72 m long, eave 4.22 m, crown 4.40 m, its one side window 1.06 by 0.60 m; windows
  centred at -2.86 m (0.42 by 0.59), -1.42 m (0.34 by 0.38) and +2.75 m (0.42 by 0.60); the shield
  0.72 m high at -2.14 m; "UNION PACIFIC" 0.36 m high, 4.1 m long at 2.44 m; "UP 25687" 0.36 m high,
  2.42 m long at 1.19 m. The older side-on photograph, from nearer, gave a cupola 2.48 m long by
  counting its end wall into the side.
- **The hoops**: they rise about 0.65 m over the roof's edge on 999457 and 999543, 0.85 m on 25599 and 25590.
- Not photographed and assumed: the Santa Fe car's other side (drawn mirrored across the car), the UP
  car's other side (the same layout turned end for end), the ends of 999457 (as on 999520 and 999543),
  the far end of each car (as the near one). The preserved 25687 has lost the hoops and boards over its
  ladders: they are drawn as on 25599 and 25590. The marker lamps (white ahead, red behind) are a
  convention. The stencils too small to read in the photographs are left out.

## Published figures

- **Length** - about 36 ft 5 in (11.1 m) over the couplers: the end sills at the roof's measured 10.14 m
  and the knuckle couplers 0.49 m beyond them.
