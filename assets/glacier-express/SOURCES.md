# Glacier Express coach source references

**Covers** - provenance of the Glacier Express coach model (`proc-vehicle-glacier-express`): photographs of the panorama coaches and the builder's figures.
**Code** - `generator/glacierCoach.ts`
**See also** - [the reference](../../docs/models/switzerland-trains.md)

## Photographs

Downloaded from Wikimedia Commons at 1280 px wide (`pnpm refs:fetch`): the images of the Glacier Express
articles (de, en, fr) and, for the 2026-12-31 redraw, of the category of the Stadler panorama coaches. They
show the cars of 2006 - 2011; the running numbers `Ap 4044` and `Bp 4064` are read from two of them.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-ch-landwasser-2.jpg` | CH Landwasser 2.jpg | https://commons.wikimedia.org/wiki/File:CH_Landwasser_2.jpg | Daniel Schwen | CC BY-SA 2.5 | three coaches from the side: the window band's six panes, the roof panes over them, the red ends, the white flags, the class digit, the door at one end only |
| `photo-glacier-express-in-swiss-alps-bound-for-zermatt.jpg` | Glacier Express in Swiss Alps bound for Zermatt.jpg | https://commons.wikimedia.org/wiki/File:Glacier_Express_in_Swiss_Alps_bound_for_Zermatt.jpg | Tim Adams | CC BY 3.0 | close three-quarter view: the glass running from the sill over the roof's curve, the slanted ends of the red zones and of the roof glass, the white door and its narrow window, the red lower band |
| `photo-glacier-express-disentis-2021d.jpg` | Glacier Express Disentis 2021d.jpg | https://commons.wikimedia.org/wiki/File:Glacier_Express_Disentis_2021d.jpg | Whgler | CC BY-SA 4.0 | the train from the side and above: the glass band nearer the plain end, the roof's white crown strip, the paint layout |
| `photo-1-klasse-glacier-express-panoramia-wagen-2014.jpg` | 1. Klasse Glacier-Express Panoramia-Wagen (2014).jpg | https://commons.wikimedia.org/wiki/File:1._Klasse_Glacier-Express_Panoramia-Wagen_(2014).jpg | JoachimKohler-HB | CC BY-SA 4.0 | the first-class car inside: the side glass and the roof glass as two panes per bay, the rail between them, the pillars, the opaque ceiling strip (about a third of the width) |
| `photo-andermatt-station-2026-3.jpg` | Andermatt station 2026 3.jpg | https://commons.wikimedia.org/wiki/File:Andermatt_station_2026_3.jpg | Smiley.toerist | CC BY-SA 4.0 | a Bp's plain end and right side: paint edges, wheel arch |
| `photo-matterhorn-gotthard-bahn-panoramic-coach-ap-4044-built-by-st.jpg` | Matterhorn Gotthard Bahn panoramic coach Ap 4044, built by Stadler at Andermatt.jpg | https://commons.wikimedia.org/wiki/File:Matterhorn_Gotthard_Bahn_panoramic_coach_Ap_4044,_built_by_Stadler_at_Andermatt.jpg | Markus Giger | CC BY-SA 2.5 ch | Ap 4044 from its left side: the panes and roof glass, the plain end, the number (camera solved) |
| `photo-matterhorn-gotthard-bahn-panoramic-coach-bp-4066-and-4064-bu.jpg` | Matterhorn Gotthard Bahn panoramic coach Bp 4066 and 4064, built by Stadler at Randa VS.jpg | https://commons.wikimedia.org/wiki/File:Matterhorn_Gotthard_Bahn_panoramic_coach_Bp_4066_and_4064,_built_by_Stadler_at_Randa_VS.jpg | Markus Giger | CC BY-SA 2.5 ch | the plain end of Bp 4064 and the door of Bp 4066: paint edges, skirt, number |
| `photo-glacier-express-in-brig-2021d.jpg` | Glacier Express in Brig 2021d.jpg | https://commons.wikimedia.org/wiki/File:Glacier_Express_in_Brig_2021d.jpg | Whgler | CC BY-SA 4.0 | a Bp's door end and left side: the cross, the door, the section (camera solved) |
| `photo-glacier-express-disentis-2021a.jpg` | Glacier Express Disentis 2021a.jpg | https://commons.wikimedia.org/wiki/File:Glacier_Express_Disentis_2021a.jpg | Whgler | CC BY-SA 4.0 | the end wall, gangway, buffer and hoses seen square on |
| `photo-andermatt-station-2026-2.jpg` | Andermatt station 2026 2.jpg | https://commons.wikimedia.org/wiki/File:Andermatt_station_2026_2.jpg | Smiley.toerist | CC BY-SA 4.0 | the plain end and right side of an Ap: toilet window, end fittings (camera solved) |

## Published figures

- **Builder's datasheet** - Stadler, *Glacier Express panorama carriages* (WGEX0123e, 2023),
  https://stadlerrail.com/api/docs/x/a09db4186b/wgex0123e-datasheet.pdf: length over buffers 18,500 mm,
  body 17,700 mm, height 3,695 mm, width 2,680 mm, bogie pivots 12,830 mm, bogie wheelbase 1,800 mm,
  wheels 685 mm, floor 950 mm, entrance 850 mm, 100 km/h. The model's body, crown, width, pivots,
  wheels and entrance follow it (`generator/glacierCoach.ts`), and its side drawings gave the panes, the door and the skirt; not stored here (all rights reserved).
- **Figures** - Wikipedia, [Glacier Express](https://en.wikipedia.org/wiki/Glacier_Express): first year and
  the seating as the design states them (`generator/openttdTable.ts`, [switzerland-trains.md](../../docs/models/switzerland-trains.md)).
