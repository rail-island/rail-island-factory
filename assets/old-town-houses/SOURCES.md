# old-town-houses references

**Covers** - provenance of the `old-town-houses` models' references (generator/oldTownHouses.ts): the user's photographs and Wikimedia Commons photographs.
**Code** - see the design that names `references: "old-town-houses"`
**See also** - [docs/models/old-town-houses.md](../../docs/models/old-town-houses.md), [docs/models/world-fleet.md](../../docs/models/world-fleet.md)

## The user's photographs

Supplied by the user in the chat on 2026-12-19 as the inspiration for the historic-centre
block ("I want to be able to build something like this"). The original pages, authors and
licences are unknown (the first is a stock photograph with its watermark); they are kept as
reference only and nothing of them is copied into a model.

| file | origin | author | licence | use |
|---|---|---|---|---|
| `user-colourful-square-gables.png` | user upload (web screenshot of a stock photo, Wroclaw's Rynek) | unknown | unknown, reference only | the row of tall, narrow, strongly coloured houses: stepped, tiered and volute gables, shop fronts, a square paved in front |
| `user-telc-arcaded-houses.png` | user upload (web screenshot, Telc's square) | unknown | unknown, reference only | the arcade under every house, the Renaissance gable with sgraffito, baroque volute and segmental gables, pastel colours |

## Photographs

Downloaded from Wikimedia Commons by `pnpm refs:fetch` as standard thumbnails, at most 1280 px on the long side.

| file | original | URL | author | licence | use |
|---|---|---|---|---|---|
| `photo-wrocaw-rynek-kamienice.jpg` | Wrocław - Rynek - Kamienice.JPG | https://commons.wikimedia.org/wiki/File:Wroc%C5%82aw_-_Rynek_-_Kamienice.JPG | unknown | CC BY-SA 3.0 | Wroclaw Rynek: tall gabled burgher houses, tiered and volute gables (mannerist, baroque) |
| `photo-namesti-zachariase-z-hradce-telc.jpg` | Náměstí Zachariáše z Hradce, Telč.jpg | https://commons.wikimedia.org/wiki/File:N%C3%A1m%C4%9Bst%C3%AD_Zachari%C3%A1%C5%A1e_z_Hradce,_Tel%C4%8D.jpg | xkomczax | CC BY-SA 4.0 | Telc square: arcaded houses with Renaissance and baroque gables |
| `photo-043-palaus-kinsky-i-de-la-campana-de-pedra.jpg` | 043 Palaus Kinský i de la Campana de Pedra.jpg | https://commons.wikimedia.org/wiki/File:043_Palaus_Kinsk%C3%BD_i_de_la_Campana_de_Pedra.jpg | Enfo | CC BY-SA 3.0 | House at the Stone Bell beside the Golz-Kinsky Palace: the gothic tower house (stone cube, pointed windows, corner bell) and the palace |
| `photo-049-palau-golz-kinsky-staromestske-namesti.jpg` | 049 Palau Golz-Kinský, Staroměstské Náměstí.jpg | https://commons.wikimedia.org/wiki/File:049_Palau_Golz-Kinsk%C3%BD,_Starom%C4%9Bstsk%C3%A9_N%C3%A1m%C4%9Bst%C3%AD.jpg | Enfo | CC BY-SA 3.0 | Golz-Kinsky Palace: the baroque town palace (pediment over the middle bays, giant pilasters, portals and balconies, mansard) |
