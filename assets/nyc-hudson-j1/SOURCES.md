# NYC J-1 Hudson source references

**Covers** - provenance of the NYC J-1 Hudson model (`proc-vehicle-nyc-hudson-j1`): photographs, published dimensions, measurements and running numbers.
**Code** - `generator/nycHudsonJ1.ts`, `generator/nycPtTender.ts` (registered in `generator/usSteam.ts`)
**See also** - [the reference](../../docs/models/us-steam.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-train-s-usa-new-york-central-class-j-1d-hudson-4-6-4-loco-no.jpg` | TRAIN S USA - NEW YORK CENTRAL CLASS J-1d HUDSON 4-6-4 LOCO No 5350 IN 1946 - BUILT 1930.jpg | https://commons.wikimedia.org/wiki/File:TRAIN_S_USA_-_NEW_YORK_CENTRAL_CLASS_J-1d_HUDSON_4-6-4_LOCO_No_5350_IN_1946_-_BUILT_1930.jpg | ausdew | Public domain | 5350 (J-1d) in colour: the graphite smokebox on a near-black engine, the door, the pilot, the deck shields |
| `photo-new-york-central-steam-locomotive-1954-chesterton-indiana.jpg` | New York Central Steam Locomotive, 1954 - Chesterton, Indiana.jpg | https://commons.wikimedia.org/wiki/File:New_York_Central_Steam_Locomotive,_1954_-_Chesterton,_Indiana.jpg | Steve Shook | CC BY 2.0 | 5296 (J-1d) after the war, the camera solved from its axles: the long sand dome, stepped running board, reservoir, pump shields, cylinder block, lettering |
| `photo-20th-century-limited-pulled-by-commodore-vanderbilt-1935.jpg` | 20th Century Limited pulled by Commodore Vanderbilt 1935.JPG | https://commons.wikimedia.org/wiki/File:20th_Century_Limited_pulled_by_Commodore_Vanderbilt_1935.JPG | International News Photos | Public domain | 5344: the only photograph of the casing: the front, headlight, herald, apron, skirt and its arch |
| `photo-nyc-5211.jpg` | NYC 5211.jpg | https://commons.wikimedia.org/wiki/File:NYC_5211.jpg | Altona | CC0 | cab, trailing truck frame, pipes under the firebox |
| `photo-new-york-central-4-6-4-hudson-locomotive-5249-cj-allen-steel.jpg` | New York Central 4-6-4 Hudson locomotive, 5249 (CJ Allen, Steel Highway, 1928).jpg | https://commons.wikimedia.org/wiki/File:New_York_Central_4-6-4_Hudson_locomotive,_5249_(CJ_Allen,_Steel_Highway,_1928).jpg | Andy Dingley (scanner) | Public domain | the side elevation every length is read from: 5249 (J-1b) as delivered, white lining and tyres, the tender |
| `photo-20th-century-limited-locomotive-5271.jpg` | 20th Century Limited Locomotive 5271.jpg | https://commons.wikimedia.org/wiki/File:20th_Century_Limited_Locomotive_5271.jpg | Les Meloures at lb.wikipedia | CC BY-SA 3.0 | head-on front: the door and its dogs, number board, marker lamps, beam, slatted pilot |
| `photo-new-york-central-207153774.jpg` | New York Central (207153774).jpg | https://commons.wikimedia.org/wiki/File:New_York_Central_(207153774).jpg | Don O'Brien from Piketon, Ohio, United States | CC BY 2.0 | 5332 (J-1e) from the right: the postwar engine's right side |
| `photo-nyc-steam-locomotive.jpg` | NYC Steam Locomotive.jpg | https://commons.wikimedia.org/wiki/File:NYC_Steam_Locomotive.jpg | Don O'Brien | CC BY 2.0 | a postwar Hudson from the right: reservoir and running board |
| `photo-train-s-usa-new-york-central-system-class-s-1b-niagara-north.jpg` | TRAIN S USA NEW YORK CENTRAL SYSTEM CLASS S-1b NIAGARA 'NORTHERN TYPE' 4-8-4 LOCO No 6008 - BUILT BY ALCO - CIRCA MID 1940's.jpg | https://commons.wikimedia.org/wiki/File:TRAIN_S_USA_NEW_YORK_CENTRAL_SYSTEM_CLASS_S-1b_NIAGARA_%27NORTHERN_TYPE%27_4-8-4_LOCO_No_6008_-_BUILT_BY_ALCO_-_CIRCA_MID_1940%27s.jpg | ausdew | Public domain | Niagara 6008 side-on: the PT tender every length of `nycPtTender.ts` is read from |

## Published figures

- **Dimensions** - Wikipedia "New York Central Hudson": 4-6-4, 36 in lead wheels, 79 in drivers, 36 and 51 in trailing
  wheels, 15 ft 1 in high; its figures are the J-3a's. The 40 ft 4 in engine wheelbase and the 14 ft over the drivers
  are taken as the J-3a's (`assets/nyc-hudson/SOURCES.md`); the side photograph fits them.
- **Weight and power** - 156 t and 2,910 kW (3,900 hp at the cylinders) for the engine and 118 t for the tender are
  recalled round figures, not read on a source here.
- **Running numbers** - 5249 and 5296 are the photographed engines; 5344 is Commodore Vanderbilt (Wikipedia: the last J-1e,
  streamlined by Carl Kantola in December 1934).

- **PT tender** - 46 tons of coal, 18,000 US gal, 420,000 lb (190.5 t) loaded: Wikipedia "New York Central Niagara" and
  "Know Thy Niagaras" as quoted in search results; the Niagara's 97 ft 2.5 in over all axles, the photograph's scale, likewise.
- **5272 (J-1c)** - a PT-3 tender from October 1946 to October 1949, then a PT-4: caption of
  https://www.flickr.com/photos/rgvrrm/3207412074 (all rights reserved, not stored; the picture itself could not be opened here).

## Measurements

A projective map along the train was fitted to 5249's axles on the side photograph: it meets the drivers' spacing and
the engine wheelbase within 0.01 m. Source x from the coupler face, y from the rail, in metres:

- **Axles** - lead 2.21 / 4.37, drivers 5.95 / 8.08 / 10.22, trailing 12.47 / 14.5; the tender's 1.12 / 2.45 / 3.78 / 7.8 / 9.09 / 10.38.
- **Boiler** - axis 3.08, radius 1.07 at the smokebox (front at 1.63) and 1.12 behind; stack 3.05, top 4.55; sand dome 5.87, steam dome 8.55; the wider jacket 13.42 - 14.9.
- **Board, cylinders** - running board y 2.65 from 2.4 to the cab; cylinder block 2.88 - 3.85, y 0.6 - 1.98.
- **Cab, tender** - cab 14.9 - 16.92, y 2.0 - 4.31; tank 0.62 - 11.5, y 1.24 - 3.18, the bunker to 3.94.
- **5296** - long dome 5.55 - 8.02; upper board y 3.02 from 6.72 to 12.8 over the reservoir 7.9 - 11.05. The camera
  solved for this photograph leaves up to 9 px at the axles, so these are known to about 0.15 m.
- **5344** - scaled by eye on one small photograph: heights of the front to about 0.15 m, places along the skirt to about 0.5 m.
- **PT tender** - on 6008, 36.25 px/m: axles 1.99 / 4.04, then five 1.325 apart from 5.58 to 10.88; tank 0.62 - 12.79; sides
  upright from 2.35 to 3.42, bunker edge 4.14, cap 4.46 from 9.2 rounding down to the water deck (3.5) at 11.48; lettering
  0.23 high, centred on 7.16. Known to about 0.05 m along the side.
- **5272** - no photograph of it was seen: the engine is 5296's with another number; the tender's width and rear are guessed.
- **5344 unstreamlined** - proportions by eye on the 1953 and 1950 photographs below, the drivers' spacing as scale: the board
  steps up at 8.2 and the reservoir lies 8.5 - 11.75, both to about 0.3 m; the stack a straight drum 0.67 across. The number of
  holes in the discs (8) is estimated; the rest of the body is 5296's.
- **Commodore's name** - on 195191, side-on, 17.2 px/m: 5.1 m long, centred 6.9 m from the front, 0.17 m high.
- **J-3a** - 5405's side elevation (750 px wide, looked at only), a projective map fitted to its axles with 7 ft between the
  drivers and 40 ft 4 in over the engine: axles 2.21 / 4.57, 6.28 / 8.41 / 10.55, 12.64 / 14.5. On the centre line, drawn in
  by about 6 % for its distance: small stack 2.55, stack 3.05, sand dome 5.16 - 7.04, steam dome 8.1 - 9.35, turret 10.3;
  reservoir 8.4 - 11.2, board 2.69 (drawn at the J-1's 2.65). Known to about 0.1 m along, 0.05 m up.
- **5444** - by eye on one three-quarter view: the raised board from 8.3, the reservoir 8.6 - 11.4 and the heater's pump, to
  about 0.3 m. The heater's box is drawn from 5439. The number of openings in the drivers (12) is an estimate.
- **J-3a's first tender** - the axles of the streamlined J-3a's (`assets/nyc-hudson/SOURCES.md`); the tank is the PT tender's
  upright to its foot, after 5424's three-quarter view; its rear is guessed.
- **Guessed** - the Commodore's cab, roof behind the stack and tender were drawn plain before the archive's pictures below were
  found, and are not remeasured on them; they show no number on its cab side, which the model keeps.

## Seen, not stored

Copyright New York Central System Historical Society, looked at for shapes only, at https://nycshs.omeka.net/items/show/<number>:

- **179211** - 5344 at Garrison, 7 April 1950, "after shroud removal": the front, the number board, the PT tender.
- **159206** - 5344 at Buffalo, 18 June 1953: disc drivers with round holes, stack, dome, stepped board, reservoir, the PT tender.
- **164952** - 5344 unstreamlined from the right, undated. **188353** - as built, 5 May 1934, on spoked drivers.
- **195191**, **118740** - the Commodore side-on and from the rear: its name on the skirt.

- **204635**, **160173**, **205753** - J-3a 5405 as new from the front left, 5444 and 5405 after the war.

Likewise only looked at, Richard Leonard's collection, https://railarchive.net/nyccollection/<page>.htm: **nyc5405** (builder's side
elevation), **nyc5424_wk** (5424 with its first tender), **nyc5439** (1954: heater, raised board, PT tender). Its captions give the
J-3a's 360,000 lb, 22.5 x 29 in cylinders and the later changes.

History of 5344 (disc drivers from 1935, second casing 1939, casing off 1945, retired 1953): https://railarchive.net/nyccollection/nyc5344.htm
and nyc5344_js.htm there.
