# ship-feeder-container references

**Covers** - provenance of the `ship-feeder-container` model's references: photographs and published figures.
**Code** - see the design that names `references: "ship-feeder-container"`
**See also** - [docs/models/world-ships.md](../../docs/models/world-ships.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.
The model is the Vega Scorpio (Zhejiang 950 type); BF Fortaleza is a gearless feeder of the same size,
used only for what such feeders share.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-2015-02-07-vega-scorpio-imo-9491599-with-tug-barbados-ii-imo.jpg` | 2015-02-07 VEGA SCORPIO - IMO 9491599, with tug, BARBADOS II - IMO 9229221.jpg | https://commons.wikimedia.org/wiki/File:2015-02-07_VEGA_SCORPIO_-_IMO_9491599,_with_tug,_BARBADOS_II_-_IMO_9229221.jpg | Gordon Leggett | CC BY-SA 4.0 | port side three-quarter: the two crane columns (green pedestals, slewing collars) and positions, the jibs stowed forward on tall rests, bays, green coamings, lashing bridges and cell guides, the poop and house, hull colours, funnel bands |
| `photo-bf-fortaleza-imo-9130432-river-thames-2020.jpg` | BF Fortaleza (IMO 9130432) River Thames 2020.jpg | https://commons.wikimedia.org/wiki/File:BF_Fortaleza_(IMO_9130432)_River_Thames_2020.jpg | Niels Johannes | CC BY-SA 4.0 | a gearless feeder of the same size: house aft standing to the poop's front, the wheelhouse deck to the ship's side, the open cell guides before the house, red boot top |
| `photo-vega-scorpio-2112.jpg` | VEGA SCORPIO 2112.jpg | https://commons.wikimedia.org/wiki/File:VEGA_SCORPIO_2112.jpg | Ein Dahmer | CC BY-SA 4.0 | from astern (13.7 px/m on the 22.6 m transom): the transom's shape and lettering (VEGA SCORPIO, MONROVIA, IMO9491599), the tower (17.5 m wide, off centre), casing and stair trunk, the bridge deck to the ship's side, the funnel (about 2.2 m wide) on the wheelhouse roof, the freefall boat, the provision crane, black hull |

## Published figures

- Vega Scorpio (IMO 9491599), Zhejiang Yangfan Ship Group, Zhoushan, 2010, Zhejiang 950 type (Contships
  Management, 2024; sister Vega Carina on naviecapitani.it): 139.10 m long, 22.60 m beam, 11.80 m depth,
  8.80 m draught (max), 966-997 TEU (220-252 reefer plugs), 11,768 dwt, 9,981 GT, two 45 t cranes, one
  MAN B&W 8L48/60B of 9,600 kW, 18.8 knots.
- Register check: VesselFinder lists IMO 9491599 as a container ship of 139 x 22 m built in 2010, now named
  Medkon Gem; the name, port and number of the model are those on the photographs.
- Vega Carina (sister, IMO 9319595): hatches 6.60 and 12.60 x 15.60 m in hold 1, 12.60 x 18.20 m in holds 2-4.
- Measured with a camera fitted to each Vega Scorpio photograph (the figures are in `generator/feederShip.ts`):
  tower 9.3-14.2 m from the stern under a bridge deck of the whole beam, engine casing aft of it, crane columns
  at 43.4 and 92.8 m on the port side with tops at 34.6 m over the keel, jib heads at 73 and 124 m, poop deck
  at 14.5 m and forecastle deck at 15.0 m.
- Not photographed: the starboard side forward of the house, the house's front, the deck from above.
