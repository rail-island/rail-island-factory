# Golden Spike 4-4-0 source references

**Covers** - provenance of the Golden Spike 4-4-0 model (`proc-vehicle-american-440`): photographs, published dimensions and running numbers.
**Code** - `generator/american440.ts` (with `american440Parts.ts`, `american440Boiler.ts`, `american440Cab.ts`, `american440Tender.ts`)
**See also** - [the reference](../../docs/models/us-steam.md)

## Photographs

Downloaded from Wikimedia Commons (`pnpm refs:fetch`), the first three at 1920 px scaled to 1600 px on the long side.
Used for: The National Park Service's replicas of Jupiter (Central Pacific 60) and Union Pacific No. 119 at Golden Spike: the balloon and straight stacks, the headlamps, the cowcatchers, the colours.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-jupiter-replica.jpg` | Central Pacific locomotive the Jupiter (45492ef1-4ed6-4b7a-914b-04f9ac758094).JPG | https://commons.wikimedia.org/wiki/File:Central_Pacific_locomotive_the_Jupiter_(45492ef1-4ed6-4b7a-914b-04f9ac758094).JPG | NPS Photo | Public domain | Jupiter close side: the cab's window and name board, the funnel, the headlamp's panel, the domes, the red drivers |
| `photo-119-replica.jpg` | Replica of Union Pacific Railroad - 119 steam locomotive (4-4-0) (Golden Spike National Historic Site, Utah, USA) 1 (23194846536).jpg | https://commons.wikimedia.org/wiki/File:Replica_of_Union_Pacific_Railroad_-_119_steam_locomotive_(4-4-0)_(Golden_Spike_National_Historic_Site,_Utah,_USA)_1_(23194846536).jpg | James St. John | CC BY 2.0 | No. 119 front three-quarter: stack, headlamp, bell yoke, domes, the wooden cab's arched windows, cowcatcher, brass cylinders, white tyres |
| `photo-60-and-119-replicas.jpg` | Replicas of Central Pacific Railroad - 60 and Union Pacific Railroad - 119 steam locomotives (4-4-0) (Golden Spike National Historic Site, Utah, USA) (22852991529).jpg | https://commons.wikimedia.org/wiki/File:Replicas_of_Central_Pacific_Railroad_-_60_and_Union_Pacific_Railroad_-_119_steam_locomotives_(4-4-0)_(Golden_Spike_National_Historic_Site,_Utah,_USA)_(22852991529).jpg | James St. John | CC BY 2.0 | Both front ends near side-on: truck wheelbase, cylinder and pilot positions and heights |
| `photo-jupiter-side34.jpg` | Replica of Central Pacific Railroad - 60 steam locomotive (4-4-0) (Golden Spike National Historic Site, Utah, USA) 1 (22825879887).jpg | https://commons.wikimedia.org/wiki/File:Replica_of_Central_Pacific_Railroad_-_60_steam_locomotive_(4-4-0)_(Golden_Spike_National_Historic_Site,_Utah,_USA)_1_(22825879887).jpg | James St. John | CC BY 2.0 | Jupiter and tender, side three-quarter: every height and the positions along the engine (Measurements) |
| `photo-jupiter-front34.jpg` | Replica of Central Pacific Railroad - 60 steam locomotive (4-4-0) (Golden Spike National Historic Site, Utah, USA) 2 (23220025425).jpg | https://commons.wikimedia.org/wiki/File:Replica_of_Central_Pacific_Railroad_-_60_steam_locomotive_(4-4-0)_(Golden_Spike_National_Historic_Site,_Utah,_USA)_2_(23220025425).jpg | James St. John | CC BY 2.0 | Jupiter front three-quarter: the funnel's size, headlamp box and bracket, smokebox plate, cowcatcher, steam chests |
| `photo-jupiter-tender.jpg` | Side view of Central Pacific no. 60 replica, Feb 17.jpg | https://commons.wikimedia.org/wiki/File:Side_view_of_Central_Pacific_no._60_replica,_Feb_17.jpg | An Errant Knight | CC BY-SA 4.0 | Jupiter's tender: the coping with C.P.R.R., the JUPITER panel, scrolls, sill panels, truck boxes |
| `photo-119-domes.jpg` | Closer side view of Union Pacific no. 119 replica, Feb 17.jpg | https://commons.wikimedia.org/wiki/File:Closer_side_view_of_Union_Pacific_no._119_replica,_Feb_17.jpg | An Errant Knight | CC BY-SA 4.0 | No. 119's Russian iron jacket colour, brass steam dome on its maroon base, red sand dome |
| `photo-119-tender.jpg` | Union Pacific No 119 tender replica.jpg | https://commons.wikimedia.org/wiki/File:Union_Pacific_No_119_tender_replica.jpg | National Park Service | Public domain | No. 119's tender: red with gold lining, the coping's UNION PACIFIC R.R., the side medallion, the rear number |
| `photo-119-head-on.jpg` | Union Pacific No. 119 01.jpg | https://commons.wikimedia.org/wiki/File:Union_Pacific_No._119_01.jpg | Farragutful | CC BY-SA 4.0 | No. 119 head-on: the cowcatcher's vee and beam width, smokebox and stack widths, headlamp, flag staffs |

## Published figures

- **Dimensions** - the replicas: 4-4-0, 60 in drivers, about 40 t engine; both met at Promontory Summit on 10 May 1869.
- **Running numbers** - 60 (Jupiter) and 119.

## Measurements

A pinhole camera was fitted to each of `photo-jupiter-replica.jpg`, `photo-jupiter-front34.jpg`, `photo-jupiter-side34.jpg` and
`photo-119-replica.jpg` from the wheel centres, tyre edges and rails (60 in drivers and 30 in truck wheels, 4 ft 8 1/2 in gauge; the
fits agree with the picked points to a few pixels), and the other points read on known planes (the cab side, the
centre line, the smokebox front). Metres, x from the front coupler face, heights from the rail. Small details are judged by eye.

- **Both** - truck axles 2.0 and 3.9, drivers 6.6 and 8.75; cylinder 2.42 - 3.5, axis 0.88, r 0.28; pilot beam 1.15 - 1.68, top 1.12, 2.5 wide, the
  cowcatcher's foot bar level at 0.09 - 0.2 from its corners (x 1.2) to the prow (x 0 - 0.06); running board 1.8; cab side 8.3 - 9.95, 2.4 wide,
  its roof 8.1 - 10.6.
- **Jupiter** - smokebox 2.32 - 3.5, r 0.64, centre 1.97, barrel r 0.59; funnel at 3.08, neck r 0.31, cone to r 0.76 at 4.08, rim
  to 4.6; lamp box 1.63 - 2.12, 2.82 - 3.55, 0.74 wide, its shelf from 1.45; bell 4.0; sand dome 5.7, to 3.42; steam dome 7.66, r 0.37, to
  3.5, whistle 3.9; cab window 2.28 - 2.94, eave 3.03, roof 3.25; 14 spokes.
- **No. 119** - smokebox 1.66 - 3.34, r 0.66, centre 1.98, barrel r 0.62 rising to 0.72; stack at 2.8, r 0.225, cap to 4.56 (the photographs give 4.4 - 4.7); lamp box 1.75 - 2.33,
  2.8 - 3.56; bell 3.95; sand dome 5.45 - 5.6, to 3.6; steam dome 7.5, r 0.4, to 3.7, whistle 4.25; arched lights from 2.27; roof 3.4; 12 spokes.
- **Tender** - deck 0.95 - 1.14, 2.65 wide; tank to 1.93 - 1.95, 2.34 wide; coping to 2.3, leaning out. The photographs give a body only 4.3 - 5 m
  long against the 6.3 m drawn: the model keeps its earlier length, since its coupling points are fixed.
