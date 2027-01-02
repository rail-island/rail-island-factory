# ship-lng-moss references

**Covers** - provenance of the `ship-lng-moss` model's references: photographs and published figures.
**Code** - see the design that names `references: "ship-lng-moss"`
**See also** - [docs/models/world-ships.md](../../docs/models/world-ships.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-2023-05-20-02-lng-tanker-gulf-energy-imo-7390143.jpg` | 2023-05-20 02 LNG tanker, GULF ENERGY - IMO 7390143.jpg | https://commons.wikimedia.org/wiki/File:2023-05-20_02_LNG_tanker,_GULF_ENERGY_-_IMO_7390143.jpg | Gordon Leggett | CC BY-SA 4.0 | the starboard side: lengths and heights of everything over the deck, marks on the hull, colours |
| `photo-methanier-aspher-lngrivers.jpg` | Methanier aspher LNGRIVERS.jpg | https://commons.wikimedia.org/wiki/File:Methanier_aspher_LNGRIVERS.jpg | Pline | CC BY-SA 3.0 | another type of Moss carrier (covers on skirts with an equator walkway), for comparison only |
| `photo-lng-carrier-fuji-lng.jpg` | LNG Carrier Fuji Lng.jpg | https://commons.wikimedia.org/wiki/File:LNG_Carrier_Fuji_Lng.jpg | Ken Hodge | CC BY 2.0 | another type of Moss carrier, for comparison only |
| `photo-gulf-energy-ved-avaldsnes-27-juni-2021.jpg` | Gulf Energy ved Avaldsnes 27. juni 2021.jpg | https://commons.wikimedia.org/wiki/File:Gulf_Energy_ved_Avaldsnes_27._juni_2021.jpg | Christoffer Hjeltnes Støle | CC BY-SA 4.0 | port stern quarter: the transom, the after wall and its ports, the casing and louvres, the funnel, the bridge wings and webs, the port boat, the port manifold |
| `photo-2023-05-20-01-lng-tanker-gulf-energy-imo-7390143.jpg` | 2023-05-20 01 LNG tanker, GULF ENERGY - IMO 7390143.jpg | https://commons.wikimedia.org/wiki/File:2023-05-20_01_LNG_tanker,_GULF_ENERGY_-_IMO_7390143.jpg | Gordon Leggett | CC BY-SA 4.0 | starboard bow three-quarter: the bow, the front of the tower, the covers with their seams and crowns, the rack, the manifold, the foremast; colours |

## Published figures

- Gulf Energy, IMO 7390143, built 1978 by General Dynamics, Quincy, as LNG Gemini: 285.3 m long, 43.9 m beam, 25.0 m depth,
  11.5 m draught, 273.4 m between perpendiculars, 72,622 dwt, 20.5 knots.
  https://aukevisser.nl/supertankers/gas-3/id556.htm (the class), https://www.vesselfinder.com/vessels/details/7390143,
  https://gard.no/vessels/10842
- From Wikipedia "LNG carrier" (approx.): steam turbines of 29,000 kW, 19 knots (35 km/h) for a ship of five tanks, 125,000 m3.
- The model was 290 x 48 m before, taken from the general description of the type; the ship's own figures replaced it.
- Measured by one fit of eight photographs (the three above of Gulf Energy, and five of her and her sisters on
  aukevisser.nl, looked at for measuring only, not stored: their licence is not stated), good to 0.5 - 1 m; the figures stand at
  the head of `generator/lngMoss.ts`.
- Guessed: the hull under the waterline (bulb, skeg, rudder, screw), details of the manifold, the forecastle's gear.
