# Chicago 'L' 5000-series source references

**Covers** - provenance of the Chicago 'L' 5000-series model (`proc-vehicle-cta-5000`): photographs, published dimensions and the measurements taken from them.
**Code** - `generator/cta5000.ts`, `cta5000Body.ts`, `cta5000Ends.ts`, `cta5000Under.ts`
**See also** - [the reference](../../docs/models/us-transit.md)

## Photographs

From Wikimedia Commons; the first two at 1920 px scaled to 1600 px, the others fetched with
`pnpm refs:fetch` (at most 1280 px). The model's number, 5636, is the car on the Fullerton photograph.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-cta-5000-red-line.jpg` | CTA Red Line 5000-Series Departing Grand (July 2026).jpg | https://commons.wikimedia.org/wiki/File:CTA_Red_Line_5000-Series_Departing_Grand_(July_2026).jpg | RailTypes | CC BY 4.0 | the cab face head-on (5587): windscreens, end door and its window, LED sign, marker lamps, head and tail lamps, the chains, measured at 211 px/m |
| `photo-cta-5000-green-line.jpg` | CTA Green Line 5000-Series Entering Harlem-Lake (July 2026 View 1).jpg | https://commons.wikimedia.org/wiki/File:CTA_Green_Line_5000-Series_Entering_Harlem-Lake_(July_2026_View_1).jpg | RailTypes | CC BY-SA 4.0 | the cab face three-quarter (5148) and the right side behind it: the lighter bonnet, the narrow dark window and slot behind the cab window, the logo |
| `photo-cta-5000-series-over-e-randolph-st.jpg` | CTA 5000-series over E Randolph St.jpg | https://commons.wikimedia.org/wiki/File:CTA_5000-series_over_E_Randolph_St.jpg | Pokemonprime | CC BY 4.0 | near side-on view of a married pair (the middle car's right side): window and door layout along the car by a projective fit, the plain ends coupled to each other and the cabs coupled face to face |
| `photo-cta-5636-at-fullerton-station-chicago-illinois.jpg` | CTA 5636 at Fullerton Station, Chicago, Illinois.jpg | https://commons.wikimedia.org/wiki/File:CTA_5636_at_Fullerton_Station,_Chicago,_Illinois.jpg | Pokemonprime | CC BY 4.0 | three-quarter view of the cab end and the left side: cab side window and its sash, the wide window behind it, the logo, number and door lamp, door and window positions (projective fit), the front truck's position |
| `photo-cta-5000-series-at-washington-wabash-chicago-illinois.jpg` | CTA 5000-series at Washington Wabash, Chicago, Illinois.jpg | https://commons.wikimedia.org/wiki/File:CTA_5000-series_at_Washington_Wabash,_Chicago,_Illinois.jpg | Pokemonprime | CC BY 4.0 | the plain (#2) end and the side near it: the end door's tall window and the curved grab handles, the narrow corner window, the number and door lamp, the fluted panels and the ribbed roof, the truck with the collector shoe beam |
| `photo-new-5000-series-cta-railcars-at-o-hare.jpg` | New 5000 Series CTA Railcars At O'Hare.jpg | https://commons.wikimedia.org/wiki/File:New_5000_Series_CTA_Railcars_At_O%27Hare.jpg | Zol87 from Chicago, IL USA | CC BY-SA 2.0 | the cab end of 5009 from close by: the bonnet's plan (flat middle, crease, swept panels, rolled corner), the depth of the door's recess, the lamps' bowls, the steel strip at the corner |
| `photo-the-loop-from-above-22389035288.jpg` | The Loop from Above (22389035288).jpg | https://commons.wikimedia.org/wiki/File:The_Loop_from_Above_(22389035288).jpg | Russell Sekeet | CC BY 2.0 | the roof from above: ribs from end bay to end bay, no equipment |
| `photo-cta-pink-line-at-18th-street.jpg` | CTA Pink Line at 18th Street.jpg | https://commons.wikimedia.org/wiki/File:CTA_Pink_Line_at_18th_Street.jpg | Jonathan Lee from Chicago, IL, USA | CC BY 2.0 || the cab face of 5035 nearly head-on (500 px/m): windscreens, lamps, chains, bumper, coupler, pilot and steps |
| `photo-waiting-for-the-loop-track.jpg` | Waiting for the loop track.jpg | https://commons.wikimedia.org/wiki/File:Waiting_for_the_loop_track.jpg | vxla from Chicago, US | CC BY 2.0 || the right side and cab end of 5003 in the sun: the steel's colour against the bonnet, the truck with its shoe beam, the cases under the floor, the sign and number by the doors |

## Published figures

- **Dimensions** - Wikipedia "5000-series (CTA)": 48 ft long, 9 ft 4 in wide, 12 ft high, married pairs,
  2 x 2 doors per car, stainless steel with fibreglass end bonnets, 600 V DC third rail with contact shoes,
  built 2009 - 2015.
- **Running gear** - chicago-l.org roster (https://www.chicago-l.org/trains/roster/5000mkII.html): 8 ft 8 in
  wide at the floor, truck centres 33 ft 8 in, wheelbase 6 ft 6 in, 28 in wheels, 57,000 lb, four 131 hp
  motors a car, 55 mph governed.

## Measurements

- **Section** (half width at a height): 1.317 at 0.83 m, 1.3205 at 1.10, 1.368 at 1.36, 1.402 at 1.68, 1.422 at
  1.95, 1.412 at the gutter (3.13); the cove to 1.345 at 3.30; the roof 1.06 at 3.45, 0.47 at 3.62, 3.658 on top.
- **Face** (Grand 456 px/m, 18th Street 500 px/m; the crease and sweep on 5009): flat to 0.47 m from the middle,
  then swept back 0.22 m a metre; recess 0.69 m wide, 1.10 - 3.12 m high, 0.26 m deep; windscreens 0.48 - 1.17 m
  from the middle, 2.05 - 3.13 m high; LED sign 3.22 - 3.48 m, 0.56 m wide; markers at 3.31 m, 0.55, 0.71, 0.87 and
  1.03 m out; head lamp 0.665 m, tail lamp 0.965 m out at 1.68 m; number 0.125 m high at 1.63 m.
- **Side** (projective fits over the doors' and the car's ends on 5636, 5003 and the Randolph photograph, d from the
  cab end of the 14.13 m body): cab window 0.32 - 0.93; on the left a framed window 1.28 - 2.34, on the right a bare
  one 1.27 - 1.94 and a grille 2.17 - 2.35, the same turned end for end at the plain end; narrow corner window
  0.34 - 0.89 m from that end; doors centred 3.15 m either side of the middle, 1.24 m clear; three 1.07 m windows at
  1.18 m between them. Windows 1.96 - 3.05 m, doors 1.12 - 3.04 m, ribs 1.12 - 1.91 m.
