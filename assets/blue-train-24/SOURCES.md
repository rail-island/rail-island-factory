# Blue Train 24 series source references

**Covers** - provenance of the Blue Train 24 series model (`proc-vehicle-blue-train-24`): photographs, the measurements taken from them and published dimensions.
**Code** - `generator/blueTrain24.ts`, `generator/blueTrain24Body.ts`, `generator/blueTrain24Under.ts`
**See also** - [the reference](../../docs/models/jnr-locos.md)

## Photographs

Downloaded from Wikimedia Commons and scaled to at most 1600 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-24-series-jinyamachi.jpg` | 711 series 24 series Jinyamachi Rinkai Yard 20150703.jpg | https://commons.wikimedia.org/wiki/File:711_series_24_series_Jinyamachi_Rinkai_Yard_20150703.jpg | Sappoatu | CC BY 2.5 | an intermediate car end: gangway door, the tail lamps beside it, the roof-end air conditioner housing |
| `photo-jnr-pc-ohane25-118.jpg` | JNR PC ohane25-118.jpg | https://commons.wikimedia.org/wiki/File:JNR_PC_ohane25-118.jpg | 永尾信幸 | CC BY-SA 3.0 | the modelled sleeper (OHaNe 25 118, JNR stainless lines): berth side window row, folding door, louvre, toilet windows, the two lines and where they stop, underfloor; running number |
| `photo-jnr-pc-ohanefu25-211.jpg` | JNR PC ohanefu25-211.jpg | https://commons.wikimedia.org/wiki/File:JNR_PC_ohanefu25-211.jpg | 永尾信幸 | CC BY-SA 3.0 | the end face's heights (eaves, crown, lines, lamps, gangway door), the lines wrapping round the end, the berth side's window heights |
| `photo-jnr-pc-ohane25-29.jpg` | JNR PC ohane25-29.JPG | https://commons.wikimedia.org/wiki/File:JNR_PC_ohane25-29.JPG | ５１６ | CC BY-SA 3.0 | the berth side of a 25-0 car, whose windows are taller than the 25-100 type's (JR gold-line livery, not modelled): destination board, toilet panes, the air conditioner's side |
| `photo-jnr-pc-oshi24-101.jpg` | JNR PC oshi24-101.jpg | https://commons.wikimedia.org/wiki/File:JNR_PC_oshi24-101.jpg | 永尾信幸 | CC BY-SA 3.0 | the modelled dining car (OShi 24 101): kitchen sliding door, 4 + 5 windows, vent, water tanks; running number |
| `photo-jnr-pc-oshi24-704.jpg` | JNR PC oshi24-704.jpg | https://commons.wikimedia.org/wiki/File:JNR_PC_oshi24-704.jpg | 永尾信幸 | CC BY-SA 3.0 | a second OShi 24 (same side) confirming the window layout and the roof-end housings |
| `photo-jr-pc-ohanefu25-301.jpg` | JR PC ohanefu25-301.jpg | https://commons.wikimedia.org/wiki/File:JR_PC_ohanefu25-301.jpg | 永尾信幸 | CC BY-SA 3.0 | the corridor side of the 25-100 type (rebuilt from OHaNeFu 25-100): tall windows, emergency door, oval pane, louvre, folding door, water tank and cases |
| `photo-jnr-truck-tr217c.jpg` | JNR truck TR217C.jpg | https://commons.wikimedia.org/wiki/File:JNR_truck_TR217C.jpg | Muyo | CC BY-SA 3.0 | the TR217C bogie side-on |

## Measurements

The side photos are perspective views: each side's plane was rectified (a homography, with equal window pitch
fixing the spacing along the car), the end wall read from the Jinyamachi photo at 291 px/m and the bogie from its
side-on photo at 365 px/m. Positions in metres from the door end of the 20.3 m body. Uncertainty along the side
about 0.1 m; the underfloor cases and tanks about 0.3 m.

- **Section** - 2.9 m wide at the crease (1.62 m), tucked in to the foot at 1.03 m (0.94 m by the sleeper's door);
  eaves 3.47 m, crown 4.045 m, air conditioner 4.09 m; the roof is cut down 1.72 m from each end. Stainless lines
  1.115-1.178 m and 1.885-1.965 m.
- **Sleeper, berth side** - clear doorway 0.32-0.98 m, panes 2.03-3.01 m high; service window 2.03-2.5 m; eight
  windows 1.11 m wide, centres from 3.845 m at 1.912 m, 2.08-2.67 m high; toilets 18.27-18.83 and 19.37-19.95 m,
  2.57-2.81 m high.
- **Sleeper, corridor side** (301, measured from its far end) - windows 1.12 m wide at the berth side's own places,
  2.04-2.92 m high; emergency door 17.99-18.77 m, its pane 2.05-2.915 m high; oval 19.37-19.95 m; louvre 18.77-19.24 m;
  tank 11.23-14.2 m. 301 is a brake car one compartment shorter: the eighth window by the door and the narrow one
  (opposite the berth side's) are inferred.
- **Dining car** - kitchen door 0.83-1.72 m, its pane 0.975-1.555 m, its cover 0.72-2.61 m; kitchen windows centred
  from 3.235 m at 1.585 m, 2.39-2.98 m high; dining windows from 10.31 m at 1.77 m, 2.15-2.77 m high; vent 8.86-9.22 m.
- **Blue** - 118 in sun #30448a to #4359a2, 101 in shade #324471, 704 #2e4b79, 211 #3a4e71.

## Published figures

- **Dimensions** - Wikipedia "24 series": 20.8 m bodies (21.3 m over couplers), 2.9 m wide, 4.09 m high, from 1973 (the 25 sub-series' two-berth sleepers from 1974); bogie centres 14.15 m, TR217 bogies, 860 mm wheels.
- **Gauge** - the prototype's track is 1,067 mm; the model keeps its real body on the game's standard-gauge wheelsets.
