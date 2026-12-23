# obb-5022 references

**Covers** - provenance of the `obb-5022` model's references: photographs and published figures.
**Code** - see the design that names `references: "obb-5022"`
**See also** - [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-obb-5022-045-in-graz-ostbahnhof-messe.jpg` | ÖBB 5022 045 in Graz Ostbahnhof-Messe.jpg | https://commons.wikimedia.org/wiki/File:%C3%96BB_5022_045_in_Graz_Ostbahnhof-Messe.jpg | Armin Ademovic | CC BY-SA 4.0 | the face head-on (S-Bahn Steiermark advertising paint, not drawn): the OBB letters centred in the lamp panel, the wide coupler recess, the number strip; about 230 px/m up the face |
| `photo-5022007-graz.jpg` | 5022007 graz.jpg | https://commons.wikimedia.org/wiki/File:5022007_graz.jpg | Herbert Ortner, Vienna, Austria | CC BY 3.0 | the delivery paint (5022 007, the running number drawn): the red front, its slanted rear edge, the silver sides, the light cap, the face's lamp panel and number |
| `photo-ubersbach-thermenbahn-bhf-ausfahrt.jpg` | Übersbach Thermenbahn Bhf Ausfahrt.JPG | https://commons.wikimedia.org/wiki/File:%C3%9Cbersbach_Thermenbahn_Bhf_Ausfahrt.JPG | Zeitblick | CC BY-SA 3.0 | near side-on view of a whole unit in the delivery paint: the red front's rear edge (top over the first high-floor window's middle, at the band's foot behind it, at the skirt in the second window), window and door layout as the DB 642, the red OBB letters ahead of the door; scaled on the door at 11.3 m behind the tip |
| `photo-obb-5022-051-in-pachern.jpg` | ÖBB 5022 051 in Pachern.jpg | https://commons.wikimedia.org/wiki/File:%C3%96BB_5022_051_in_Pachern.jpg | Armin Ademovic | CC BY 4.0 | the Cityjet repaint (5022 051): white over the red band the low-floor windows reach into, the black cap, the red line round the mask, the white lamp panel with red OBB letters, dark grey doors; an earlier state than 5022 056 (posts in the low windows' red), so not the one drawn |
| `photo-j35-682-bf-graz-hbf-5022-056.jpg` | J35 682 Bf Graz Hbf, 5022 056.jpg | https://commons.wikimedia.org/wiki/File:J35_682_Bf_Graz_Hbf,_5022_056.jpg | Falk2 | CC BY-SA 4.0 | the Cityjet repaint as drawn (5022 056, the running number on its flank): the red line along the mask and the dome, the panel's lamp boxes and red letters, the black cab window field, the red's rising edge, the coupler, the motor bogie, the exhaust; its camera fitted with the three below |

## Published figures

de.wikipedia "ÖBB 5022": 41,700 mm over the couplers, 2,830 mm wide, B'2'B', 117 seats (10 tip-up),
2 x 315 kW (5022 001 - 020; 021 - 060 2 x 335 kW), 70.3 t, 120 km/h, built 2003 - 2008, in service from 2005,
Cityjet repaint from 2017.

The cameras of the J35 682, Graz, Graz Ostbahnhof and Uebersbach photographs were fitted jointly (most points
within 3 px), which gives the heights and lengths in `generator/atObb5022Nose.ts` and `atObb5022Car.ts`. The
sister class DB 642 (`assets/db-642/`) has other lamps and paint: it was looked at for the shape only, nothing
of its lamps, letters or colours is taken from it.
