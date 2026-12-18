# The catalog and the workshop

**Covers** - the two lists of the site: the confirmed **catalog** and the **workshop** of drafts; what a draft is, what the export does with it, how a model is confirmed; a model's web links on its Sources tab.
**Code** - `generator/workshop.ts`, `generator/catalogModels.json`, `generator/linkTable.ts`, `generator/catalog.ts` (`catalogRecord`: `draft`, `links`), `generator/generate.ts` (`buildExport`), `generator/sitePages.ts`, `src/catalogQuery.ts` (`Section`, `sectionRows`, `sectionHeading`), `src/App.tsx`, `src/ModelDetail.tsx`, `test/workshop.test.ts`
**See also** - [catalog-site.md](catalog-site.md), [chains.md](chains.md) (the third tab of the switch), [seo-pages.md](seo-pages.md), [../models/export.md](../models/export.md)

## Drafts

A model is **confirmed** when its id is listed in `generator/catalogModels.json`. Any
other model is a **draft**: it is built, checked and shown like every model, but it
lives in the workshop until somebody confirms it.

- The list was started with every model up to the Siemens Vectron (335 ids). Everything
  added since - the world fleet (aircraft, ships, buses, trucks, trams, cable car
  cabins), the US, Japanese, Chinese and Indian trains and the trains of the eight
  countries - is a draft (711 models when the workshop was introduced).
- Confirmed since: the 19 draft buses of 7,000 triangles and more (2026-11), the 20 Swiss
  trains (2026-11) and the 19 Japanese draft trains - Shinkansen, JR/JNR, private-railway
  units, locomotives and the Blue Train coach (2026-11). The Japanese trams stay drafts.
  The 20 German trains of the detail pass (2026-11): the ICE 3, 4, T and 2, the BR 423, 642
  and 650, the VT 98, the SVT 877, the BR 103, 101, 120 and 218, the E 18, E 94 and V 200,
  the 01, 52 and P 8, and the Intercity coach (docs/models/germany-trains.md).
  The 26 plaza landmarks (2026-11, docs/models/plaza-landmarks.md).
  The 3 British trains of the detail pass (2026-11): the Class 390 Pendolino, the Class 800
  IET and the Eurostar e300 (docs/models/uk-trains.md).
  The 20 Indian trains of the detail pass (2026-11): the Vande Bharat, Namo Bharat, Mumbai
  suburban EMU, MEMU and Delhi Metro RS1, the WDM-2, WDP-4D and WDG-4G, the WAM-4, WAP-4,
  WAP-7 / WAG-9, WAP-5 and WAG-12B, the WP, WG, Fairy Queen and DHR B class, the LHB and
  ICF coaches and the BOXN / BCNA wagon (docs/models/india-trains.md).
  The 20 Chinese trains (2026-11): the Fuxing CR400AF, CR400BF and CR200J, the CRH380A,
  CRH2A, CRH3C, CRH5A and CRH6A, the HXD1, HXD3D, HXN5, SS1, SS8, DF4 and DF11, the QJ,
  JS and SY, the 25-series coach and the C70 / P70 wagon (docs/models/china-trains.md).
  The 20 Dutch trains (2026-11): the Mat '46, Mat '54, Plan V, DE-I, ICM, VIRM, DDZ, SGM,
  SLT, SNG, ICNG, Flirt and Fyra V250, the 1100, 1200, 1300, 1600 / 1700, 2200 and 3700
  and the ICR coach (docs/models/netherlands-trains.md). The Chinese and Dutch trams stay
  drafts, and so do the 20 further Chinese trains (2026-11): the Fuxing CR300AF, CR300BF,
  CR450AF and CR450BF, the CRH380B, CRH380CL and CRH380D, the CRH1A, CRH1E, CRH2E, CRH2G,
  CRH3A, CRH5G and CRH6F, the DJJ1 Blue Arrow and DJJ2 China Star, the HXD2, HXD3C, SS4
  and DF8B (docs/models/china-trains.md).
  The 20 Spanish trains of the detail pass (2026-11): the AVE S-100, S-102, S-103 and S-106,
  the Alvia S-130 and S-120, the Talgo III, the Civia, 446, 440 and 592, Iryo's S-109, the
  354, 252, 269, 277, 319 and 333, and the 141F and 242F (docs/models/spain-trains.md).
  The 20 French trains of the detail pass (2026-11): the TGV M, Z 20500, MI 09, Regio 2N,
  Regiolis, X 3800 and X 73500, the CC 6500, CC 40100, BB 22200, CC 7100, BB 9200,
  BB 27000, BB 67400 and CC 72000, the 241 P and 141 R, and the Corail, Grand Confort and
  Wagons-Lits coaches (docs/models/france-trains.md).
  The three primary industries of the supply chain (2026-11): the farm, the mine and the
  logging camp (docs/models/industry.md, docs/models/traffic.md).
  The Czech, Austrian and remaining Chinese draft trains (2026-12, 55 models): every rail
  vehicle filed under Czechia, Austria or China that was still a draft - locomotives, units,
  coaches, wagons and the Prague metro (docs/models/czech-modern-trains.md,
  docs/models/austria-trains.md, docs/models/china-trains.md). Their trams stay drafts.
  The Irisbus Citelis (12M / 18M) and the MTR Airport Express (2026-12,
  docs/models/mtr-airport-express.md).
  The eight player-requested vehicles of 2026-12: the SOR CN 12 and TEDOM C 12 buses
  (docs/models/world-buses-2.md), the CP 2300/2400 (docs/models/cp-2300.md), the DB E 10 /
  110 (docs/models/mainline-electrics.md), the Hamburg S-Bahn 472/473 and 474/874
  (docs/models/db-472.md, docs/models/db-474.md) and the Hamburg U-Bahn DT3 and DT4
  (docs/models/hha-dt3.md, docs/models/hha-dt4.md).
  The four city wall types' pages (docs/models/city-walls.md) and the four platform types'
  pages (docs/models/platform-types.md), 2026-12.
- **A new model starts as a draft**: nothing to do when adding one. It reaches the
  game only once confirmed.
- **Confirming** a model is adding its id to `ids` in `catalogModels.json` (sorted). Do it
  only when the user confirms the model. A shipped (confirmed) id is never removed: the
  game's saved maps hold it.

The list is kept apart from the designs, like `factTable.ts`: a design module is
bundled into each of its models' JS files, so a flag stated there would rewrite them.
The build fails when the list names a model that does not exist.

## What the export does with a draft

| Output | A draft |
|---|---|
| `skyscrapers.meta.json`, `village.meta.json`, `vehicles.meta.json`, `props.meta.json`, `characters.meta.json` | **left out**: the game imports no draft |
| `catalog.json` | listed, with `draft: true` and `thumbBytes: 0` (its `thumbUrl` names no file); a road or rail vehicle keeps its `thumbSide` frame |
| `thumbs/<id>.png` | **not rendered** - the slow part of the build; the site renders a draft's thumbnail in the browser when it is shown, below. `build-cache/thumbs/` keeps none, so a confirmed model's first build renders it ([../guide/build-cache.md](../guide/build-cache.md)) |
| `js/<id>.js`, `tree/`, `refs/` | written, so the site can show it |
| `text/<code>.json` | its texts stay, so confirming it needs no translation work |
| prerendered pages | its own model page, with `noindex` and no thumbnail image; not on the home or category pages, not in `sitemap.xml` ([seo-pages.md](seo-pages.md)) |

The game's importer reads the meta files, so a draft's JS model in the export folder
is ignored by the game. The site's OpenTTD downloads still work for a
draft: OpenTTD is not the game.

## The site

The listing opens on the **catalog**: only confirmed models, with the app bar reading
"Rail Island Catalog". A **Catalog | Workshop** switch above the search box (each with
its count) moves to the **workshop**, `#section=workshop` in the URL (its list `noindex`, [seo-pages.md](seo-pages.md)), which lists only
the drafts and reads "Rail Island Workshop", with a note that drafts are not exported
to the game. The chips, the country row, the search and the totals all work within the
section. A third tab, **Chains** (`#section=chains`), draws the supply chain of both
lists, its draft designs marked ([chains.md](chains.md)).

A model page belongs to its model's section, whatever the URL says: a draft linked to
directly steps (previous / next) through the workshop, and closing it returns to the
workshop. A draft's page shows a **Workshop draft** badge above its export button.

**Thumbnails on the fly.** A draft has no thumbnail file, so wherever the site shows
one (the table's and cards' thumbnail, the model page's Specs tab) it renders the
default variant from the JS model in the browser (`VariantThumb`, `variantThumbs.ts`),
as `pnpm dev` does for every model: only once the box scrolls into view, and cached in
the browser keyed on the model's JS hash. A thumbnail whose record is replaced with
the same key (a `pnpm dev` measurement) keeps its image; only a new key (another
variant, a rebuilt model) shows the placeholder again and renders.

## Web links

Besides its source images (`assets/<name>/`, the record's `references`), a model may
name the **web pages** it was built from: an article, a manufacturer's page, a drawing,
a database entry. They are stated in `generator/linkTable.ts`, keyed by model id:

```ts
export const MODEL_LINKS = {
  "proc-vehicle-vectron": [{ title: "Wikipedia: Siemens Vectron", url: "https://en.wikipedia.org/wiki/Siemens_Vectron" }],
};
```

The record carries them as `links` (absent when none), for the site only: no game meta
file carries them. The model page's **Sources** tab (formerly Images) lists the links -
title and host, opening in a new tab - above the images; the tab appears when the model
has either. The build fails on a link of a model that does not exist, a link without a
title, a URL that is not `https`, or the same URL twice on one model.

A link stated here is also worth naming in the model's `assets/<name>/SOURCES.md`, the
record of what the model was built from (AGENTS.md).
