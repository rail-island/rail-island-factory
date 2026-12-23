# ship-elbe-paddle references

**Covers** - provenance of the `ship-elbe-paddle` model's references: photographs and published figures.
**Code** - see the design that names `references: "ship-elbe-paddle"`
**See also** - [docs/models/world-ships.md](../../docs/models/world-ships.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-dresden-1926.jpg` | Dresden (1926).jpg | https://commons.wikimedia.org/wiki/File:Dresden_(1926).jpg | Sebastian Weigelt (Ambross07) | CC BY-SA 3.0 | side from the port quarter: windows, paddle box, apron, saloons, funnel, awning, glazed after screen |
| `photo-schiff-dresden-in-pillnitz-2010-09-15.jpg` | Schiff Dresden in Pillnitz 2010-09-15.jpg | https://commons.wikimedia.org/wiki/File:Schiff_Dresden_in_Pillnitz_2010-09-15.jpg | Reneman | CC BY-SA 3.0 | port bow quarter: window row, open wheel under the box, apron, wheelhouse, awning |
| `photo-pd-dresden-am-1-4-2012.jpg` | PD DRESDEN am 1.4.2012.jpg | https://commons.wikimedia.org/wiki/File:PD_DRESDEN_am_1.4.2012.jpg | Babbedeckel-Tommy | CC BY-SA 3.0 | close view from ahead: funnel bands, funnel mast, wheelhouse, round lights, chest and railings on the box |
| `photo-ship-dresden-labe-2012-1.jpg` | Ship Dresden Labe 2012 1.jpg | https://commons.wikimedia.org/wiki/File:Ship_Dresden_Labe_2012_1.jpg | Karelj | CC BY-SA 3.0 | port bow, funnel lowered: bow boards, strakes, anchor, seven-sided saloon front, wheelhouse, wheel bay and guard |
| `photo-dresden-eni-05801680-p-konigstein-24-05-2016.jpg` | Dresden ENI 05801680 P Königstein 24-05-2016.jpg | https://commons.wikimedia.org/wiki/File:Dresden_ENI_05801680_P_K%C3%B6nigstein_24-05-2016.jpg | Wolfgang Fricke | CC BY 3.0 | port side slightly from ahead: whole side, seats, windows, sponson |
| `photo-schiff-dresden-bild-003.jpg` | Schiff Dresden - Bild 003.jpg | https://commons.wikimedia.org/wiki/File:Schiff_Dresden_-_Bild_003.jpg | Lupus in Saxonia | CC BY-SA 4.0 | starboard quarter: stern, anchors, after canopy, screen, stairs, boat in its davits, deck behind the box |
| `photo-20230406-dresden-ship-1926-011.jpg` | 20230406.Dresden (ship, 1926).-011.jpg | https://commons.wikimedia.org/wiki/File:20230406.Dresden_(ship,_1926).-011.jpg | Bybbisch94, Christian Gebhardt | CC BY-SA 4.0 | starboard side from above: green deck paint, roofs and their seams, awning, wheelhouse, benches, foredeck |
| `photo-dd-flottenparade-2024-pd-dresden.jpg` | Dd-flottenparade 2024 pd dresden.jpg | https://commons.wikimedia.org/wiki/File:Dd-flottenparade_2024_pd_dresden.jpg | Einspender | CC BY-SA 4.0 | starboard bow quarter: window row, box and fan (check) |

## Published figures

- From Wikipedia "Sächsische Dampfschiffahrt" and the photographs: an Elbe paddle steamer of the Saxon fleet, built 1926 (approx.): 68.7 m long, 12.9 m over the paddle boxes (6.6 m hull), 0.9 m draught, 600 passengers, 300 kW, 20 km/h.
- From German Wikipedia "Dresden (Schiff, 1926)": 68.70 m long, 6.90 m beam (12.90 m over the paddle boxes), 2.23 m depth, 1.13 m draught (0.80 m light), 300 PS compound engine, two side wheels of 3.20 m diameter with nine feathering floats, 628 passengers. The model takes 6.9 m beam, 1.0 m draught, 12.9 m over the paddle boxes, and the main deck at 2.6 m as measured.
- Measured with one camera fitted to each of six photographs over 50 common points (length 68.7 m, 6.9 m and 12.9 m wide, waterline at 1.0 m; residuals 1-4 px): shaft 38.1 m from the stern (0.555 L), paddle box 33.4 - 45.2 m, main deck 1.6 m, sun deck 3.9 m, awning ridge 6.25 m and funnel top 10.55 m above the water. The figures are listed at the top of `generator/elbePaddle.ts`. An earlier reading took `photo-dresden-1926.jpg` for a square side view; it is taken about 45 degrees from astern.
- `photo-schiff-dresden-bild-003.jpg` and `photo-20230406-dresden-ship-1926-011.jpg` show other funnel lettering than the 2010 and 2012 photographs, whose rings the model takes; the rowing boat hangs on the starboard side only.
