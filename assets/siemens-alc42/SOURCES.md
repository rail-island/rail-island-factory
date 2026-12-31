# Siemens ALC-42 Charger source references

**Covers** - provenance of the Siemens ALC-42 Charger model (`proc-vehicle-siemens-alc42`): photographs, published dimensions and running numbers.
**Code** - `generator/usAlc42.ts`, `generator/usAlc42Nose.ts`, `generator/usAlc42Under.ts`
**See also** - [the US carbodies' reference](../../docs/models/us-carbodies.md)

## Photographs

Downloaded from Wikimedia Commons at 1920 px and scaled to 1600 px on the long side.
Later ones at 1280 px. Phase VII is drawn as Amtrak 363, the Midwest scheme as IDTX 4610; the others give the shape.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-alc42-chicago.jpg` | Amtrak ALC-42 with cracked windshield in Chicago.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_ALC-42_with_cracked_windshield_in_Chicago.jpg | GR_Pei | Public domain | Phase VII face from above: windscreen, mask, ditch light housings, pillars, pilot |
| `photo-alc42-union-station.jpg` | Siemens ALC-42 Union Station.jpg | https://commons.wikimedia.org/wiki/File:Siemens_ALC-42_Union_Station.jpg | Sea Cow | CC BY-SA 4.0 | the left side and the roof from above (304, Phase VI, 59 px/m): every grille, door, window and roof item; the paint is not used |
| `photo-alc42-309-phase-vii.jpg` | ALC-42 309, the first Phase VII unit for Amtrak, followed by ALC-42 308, the last Phse VI unit for Amtrak.jpg | https://commons.wikimedia.org/wiki/File:ALC-42_309,_the_first_Phase_VII_unit_for_Amtrak,_followed_by_ALC-42_308,_the_last_Phse_VI_unit_for_Amtrak.jpg | Piero Maddaleni | CC BY-SA 4.0 | Phase VII swoosh to the roof edge ahead of the X intake; the left side's layout |
| `photo-amtrak-missouri-river-runner-in-kcmo-6-30-18-cropped.jpg` | Amtrak Missouri River Runner in KCMO 6-30-18 (cropped).jpg | https://commons.wikimedia.org/wiki/File:Amtrak_Missouri_River_Runner_in_KCMO_6-30-18_(cropped).jpg | Tyler Silvest | CC BY 2.0 | Amtrak Midwest SC-44 scheme: side paint, nose colours |
| `photo-amtrak-363.jpg` | Amtrak 363.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_363.jpg | Trimetwes fan1003 | CC BY-SA 4.0 | Phase VII: nose, cab and side paint |
| `photo-amtrak-315-at-new-orleans-december-2024.jpg` | Amtrak 315 at New Orleans, December 2024.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_315_at_New_Orleans,_December_2024.jpg | Tony Bark | CC0 | Phase VII: front three-quarter, face mask and lamps |
| `photo-idtx4603.jpg` | IDTX4603.jpg | https://commons.wikimedia.org/wiki/File:IDTX4603.jpg | HistorySports | CC BY 4.0 | SC-44 from the front left: the lower face, round lamps, display, sockets, plough, the left side's screens, dots and lettering |
| `photo-coast-starlight-refueling-at-portland-june-2023.jpg` | Coast Starlight refueling at Portland, June 2023.jpg | https://commons.wikimedia.org/wiki/File:Coast_Starlight_refueling_at_Portland,_June_2023.jpg | Ron Reiring from Inland Empire of Southern California, USA | CC BY 2.0 | Phase VII 314 from the front right: the vee, lamp housings, lower corners, coupler and plough, the front truck |
| `photo-amtrak-cascades-1401-siemens-charger-engine-at-king-street-s.jpg` | Amtrak Cascades 1401 - Siemens Charger engine at King Street Station, Seattle, WA - 04.jpg | https://commons.wikimedia.org/wiki/File:Amtrak_Cascades_1401_-_Siemens_Charger_engine_at_King_Street_Station,_Seattle,_WA_-_04.jpg | SounderBruce | CC BY-SA 4.0 | an SC-44's roof from above: wells, horns, exhaust, radiator mesh, hatches; the paint is not used |
| `photo-pacific-surfliner-truck-sc-44.jpg` | Pacific Surfliner Truck-SC-44.jpg | https://commons.wikimedia.org/wiki/File:Pacific_Surfliner_Truck-SC-44.jpg | WriterArtistCoder | CC BY-SA 4.0 | the truck square on, 300 px/m: springs, axle boxes, dampers, frame, brake disc |
| `photo-siemens-alc-42.jpg` | Siemens ALC-42.jpg | https://commons.wikimedia.org/wiki/File:Siemens_ALC-42.jpg | MrKRHimself | CC BY 4.0 | Phase VII 374 from above: the cab roof, the open well with the air conditioner, horns and covers |
| `photo-siemens-alc-42-closeup.jpg` | Siemens ALC-42 closeup.jpg | https://commons.wikimedia.org/wiki/File:Siemens_ALC-42_closeup.jpg | MrKRHimself | CC BY 4.0 | 374's face from far off: the outline of mask, pillars, windscreen, lamp housings, travel mark and sockets |
| `photo-idtx-4614.jpg` | IDTX 4614.jpg | https://commons.wikimedia.org/wiki/File:IDTX_4614.jpg | Cr4410 | CC BY-SA 4.0 | Midwest from above on the right: the white bands beside the mask, the roof, the rear dots |

## Published figures

- **Dimensions** - Wikipedia "Siemens Charger": 71.5 ft (21.79 m), 10 ft wide, 14.4 ft high, truck centres 40.8 ft, 9.8 ft truck wheelbase, 46 - 49 in wheels, 260,000 lb, 4,200 hp (ALC-42), 125 mph; first revenue service 8 February 2022 (the SC-44 in 2017).
- **Running numbers** - Phase VII as 363 (photographed), Midwest as 4610 (photographed).
- **Measured** - the cameras of 304, 314, 315, 363, 374, 4603 and 4610 were solved together with the truck centres (12.44 m) as the scale, most points within 5 px; the cab's surface and every place along the sides and the roof were read through them and stand as tables in the code. d is metres behind the nose tip: cab window 1.42 - 1.86, door 2.23 - 2.92, the cab's joint 3.42, radiator intake 13.45 - 15.75, rear wall 21.19; crease 3.96 m, roof 4.39 m.
- **Not seen** - no free photograph shows the rear wall: its door, lamps, sockets and rails are assumed.
- **Paint** - Amtrak's name and travel mark are drawn as plain strokes and bands; the makers' and states' small marks are left out.
