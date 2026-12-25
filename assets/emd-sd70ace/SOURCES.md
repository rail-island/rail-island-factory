# EMD SD70ACe source references

**Covers** - provenance of the EMD SD70ACe model (`proc-vehicle-emd-sd70ace`): photographs, published dimensions and running numbers.
**Code** - `generator/sd70ace.ts`, `generator/sd70aceParts.ts`, `generator/usDiesels.ts`
**See also** - [the US diesels' reference](../../docs/models/us-diesels.md)

## Photographs

Downloaded from Wikimedia Commons at 1920 px and scaled to 1600 px on the long side.
Rows without a `use` column: UP 8357 (head-on: the cab front, the brow with number boards and headlights, the winged shield), BNSF 9124 and BNSF 9328 in Chicago (head-on: BNSF across the nose, the nose headlights, the deck-level swoosh across the front).

| file | original | URL | author | licence |
|---|---|---|---|---|
| `photo-sd70ace-up-8357.jpg` | UP 8357-EMD SD70ACe (47388094421).jpg | https://commons.wikimedia.org/wiki/File:UP_8357-EMD_SD70ACe_(47388094421).jpg | Jim  Hamilton | CC BY 2.0 |
| `photo-sd70ace-bnsf-9124.jpg` | BNSF 9124-EMD SD70ACe (32508450217).jpg | https://commons.wikimedia.org/wiki/File:BNSF_9124-EMD_SD70ACe_(32508450217).jpg | Jim  Hamilton | CC BY 2.0 |
| `photo-sd70ace-bnsf-chicago.jpg` | BNSF SD70ACe locomotives leading train in Chicago August 2025.jpg | https://commons.wikimedia.org/wiki/File:BNSF_SD70ACe_locomotives_leading_train_in_Chicago_August_2025.jpg | G Pei | Public domain |
| `photo-up-8505.jpg` | UP 8505.jpg | https://commons.wikimedia.org/wiki/File:UP_8505.jpg | Cr4410 | CC BY-SA 4.0 | front-right three-quarter of the right side: nose length against the cab (about 0.45), the sash windows behind the windscreen, the UP paint (red pinstripe at the window sill, grey above, 0.7 m red numbers) and the wings |
| `photo-norfolk-southern-railway-1143-diesel-locomotive-sd70ace-hors.jpg` | Norfolk Southern Railway - 1143 diesel locomotive (SD70ACe) (Horseshoe Curve, Pennsylvania, USA) (26990805131).jpg | https://commons.wikimedia.org/wiki/File:Norfolk_Southern_Railway_-_1143_diesel_locomotive_(SD70ACe)_(Horseshoe_Curve,_Pennsylvania,_USA)_(26990805131).jpg | James St. John | CC BY 2.0 | left side, nearly square on: a projective fit over the six axles (residual 3 px with the published 47 ft 10 in) placed the cab's rear (6.6 m), the filter cabinet and the dynamic brake (2.85 / 1.0 m), the engine hood (1.0 / -2.66 m), the flare (-2.66 / -8.3 m), the fuel tank; heights by ratio (cab 4.75, brake 4.85, hood about 4.2 m); the small pane behind the sash group on this side, NS paint |
| `photo-bnsf-9211-lincoln-ne-10-19-2014.jpg` | BNSF 9211 Lincoln, NE 10-19-2014.jpg | https://commons.wikimedia.org/wiki/File:BNSF_9211_Lincoln,_NE_10-19-2014.jpg | Augy8400 | CC BY-SA 4.0 | right side of the cab end: cab and nose heights by ratio, the window group, the BNSF Heritage III bands and the swoosh down behind the cab |
| `photo-ns-1193-leads-eb-l570-manifest-aplington-ia-5-29-21-cropped.jpg` | NS 1193 Leads EB L570 Manifest Aplington, IA 5-29-21 (cropped).jpg | https://commons.wikimedia.org/wiki/File:NS_1193_Leads_EB_L570_Manifest_Aplington,_IA_5-29-21_(cropped).jpg | Tyler Silvest | CC BY 2.0 | front-right three-quarter: the nose's stripes front and side, the grey brow, headlights between the boards, yellow end rails |
| `photo-kcs-4175-emd-sd70ace-40185747363.jpg` | KCS 4175-EMD SD70ACe (40185747363).jpg | https://commons.wikimedia.org/wiki/File:KCS_4175-EMD_SD70ACe_(40185747363).jpg | Jim Hamilton | CC BY 2.0 | a sister livery (KCS), used for shape only: head-on proportions of the cab front, windscreens (3.9 - 4.5 m), nose bevel (3.4 - 3.8 m), ditch lights (2.15 m, about 0.85 m off centre), deck (about 1.75 m) |
| `photo-3-3-rear-dpu-on-a-sb-10-300ft-manifest-olathe-ks-7-30-17-362.jpg` | 3 3 Rear DPU on a SB 10,300ft Manifest Olathe, KS 7-30-17 (36258788501).jpg | https://commons.wikimedia.org/wiki/File:3_3_Rear_DPU_on_a_SB_10,300ft_Manifest_Olathe,_KS_7-30-17_(36258788501).jpg | Tyler Silvest from Olathe, Kansas | CC BY 2.0 | UP 8755, left side: the cabinets behind the cab, the flag, BUILDING AMERICA and the shield, UP paint |
| `photo-dpu-s-on-a-sb-coal-drag-lenexa-ks-2-11-17-32848159575.jpg` | DPU's on a SB Coal Drag Lenexa, KS 2-11-17 (32848159575).jpg | https://commons.wikimedia.org/wiki/File:DPU%27s_on_a_SB_Coal_Drag_Lenexa,_KS_2-11-17_(32848159575).jpg | Tyler Silvest from Olathe, Kansas | CC BY 2.0 | BNSF 9279, left side: number, cabinets, bands |
| `photo-ns-1069-virginian-april-2019.jpg` | NS 1069 (Virginian) - April 2019.jpg | https://commons.wikimedia.org/wiki/File:NS_1069_(Virginian)_-_April_2019.jpg | Tyler Silvest | CC BY 2.0 | NS 1069 in the Virginian heritage paint, shape only: the right side nearly square on |

## Published figures

- **Dimensions** - The Diesel Shop data sheet "EMD SD70ACe" and Progress Rail's SD70ACe/LCi sheet: 74 ft 3 in (22.63 m), 15 ft 11 in, cab 10 ft 3 in wide, truck centres 47 ft 10 in, truck wheelbase 13 ft 7 in, 42 in wheels, 408,000 lb, 4,300 hp, 70 mph.
- **Running numbers** - photographed units: UP 8505, NS 1193, BNSF 9211.
- **Measures** - the cameras of BNSF 9328 and 9211, UP 8505 and 8755, NS 1193, 1143 and 1069 were solved together on
  the published length, truck centres, wheelbase, wheels and width (1.3 to 4 px, 2 to 6 cm on the body near the camera);
  positions behind the engine hood are weaker (about 0.2 m).
- **Paint** - UP from 8505 and 8755 (the flag, shield and BUILDING AMERICA), NS from 1193 (nose) and 1143 (hood, tail),
  BNSF Heritage III from 9328 (nose) and 9211 (side). No photograph shows a tail in UP or BNSF paint from behind, nor any
  tail's face below the rails.
