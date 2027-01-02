# The catalog, the drafts and the inbox

**Covers** - the three model states and the site's lists: the confirmed **catalog**, the **drafts** kept as works in progress and the **inbox** of untriaged models; what the export does with an unconfirmed model, how a model is triaged and confirmed; a model's web links on its Sources tab.
**Code** - `generator/workshop.ts`, `generator/catalogModels.json`, `generator/draftModels.json`, `generator/linkTable.ts`, `generator/catalog.ts` (`catalogRecord`: `draft`, `inbox`, `links`), `generator/generate.ts` (`buildExport`), `generator/sitePages.ts`, `src/catalogQuery.ts` (`Section`, `sectionRows`, `sectionHeading`), `src/App.tsx`, `src/ModelDetail.tsx`, `test/workshop.test.ts`
**See also** - [catalog-site.md](catalog-site.md), [chains.md](chains.md) (the third tab of the switch), [seo-pages.md](seo-pages.md), [../models/export.md](../models/export.md)

## Three states

| State | Listed in | Site section | Game |
|---|---|---|---|
| **confirmed** | `generator/catalogModels.json` | Catalog | exported |
| **draft** | `generator/draftModels.json` | Drafts | not exported |
| **inbox** | neither list | Inbox | not exported |

A draft and an inbox model are both "not confirmed": they are built, checked and shown
like every model, but the game gets neither. A draft is a model somebody has looked at
and kept as a work in progress; an inbox model has just arrived (merged from a pull
request, say) and nobody has triaged it yet. The workshop of old, one list of every
unconfirmed model, was split in two on 2026-12-20: its 445 models became the drafts
(`draftModels.json` was seeded with them), leaving the inbox empty
(docs/specs/2026-12-20-workshop-inbox-and-drafts.md).

- **A new model starts in the inbox**: nothing to do when adding one, even one built
  in a session with the user. It reaches the game only once confirmed.
- **Drafting** a model is adding its id to `ids` in `draftModels.json` (sorted). Do it
  only when the user says so. A draft id may be removed freely - back to the inbox, or
  with its design: drafts never shipped.
- **Confirming** a model is adding its id to `ids` in `catalogModels.json` (sorted), and
  removing it from `draftModels.json` if it was a draft. Do it only when the user confirms
  the model. A shipped (confirmed) id is never removed: the game's saved maps hold it.
- **The build fails** when an id is on both lists, or when either list names a model that
  does not exist (a deleted design's draft id must go with it).

The history below speaks of drafts in the old sense: models not confirmed.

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
  The inbox of 2026-12-22: the CP 2500 and CP 3400, the Porto Eurotram and the Irisbus
  Crossway LE, and the pages of the four road kinds, the street lamps, the trees in pits
  and the historic, waiting room and pole bus stops.
  The five metro station types' pages (docs/models/metro-stations.md), 2026-12.
  The inbox of 2026-12-27: the Solaris Urbino IV, Skoda 24Tr, TEDOM Kronos 123, SOR CN 8.5 and
  Yutong U10 buses, the NYC J-1 / J-3a Hudson, JNR C57 and LMS Coronation, the DB Silberling,
  the Lisbon Articulado, the GE V8 and the CP 2240; the Tatra T2R went to the drafts (since 2026-12-29 a variant of the Tatra T2).
  The first Taiwanese trains (2026-12-27): the THSR 700T, the TRA EMU3000, TEMU2000 and DT650 and
  the Alishan Shay.
  The second inbox of 2026-12-27: fifteen more Taiwanese vehicles (docs/models/tra-*.md, docs/models/taipei-c301.md) -
  the TRA TEMU1000 Taroko, EMU100, EMU500, EMU800, EMU900, DR1000 and DR2700, the E200, E1000,
  R20, R100 and CT270, the blue and the Chu-Kuang coaches and the Taipei Metro C301 - and the
  Hamburg U-Bahn DT2 (docs/models/hha-dt2.md).
  The inbox of 2026-12-29: the JNR OHaFu 33 (docs/models/jnr-ohafu33.md), the FS E.656 Caimano
  (docs/models/fs-e656.md), the GNR A1 and Raven's LNER A2 (docs/models/uk-trains.md), the Hamburg
  U-Bahn DT1 (docs/models/hha-dt1.md), the AKN VTA (docs/models/akn-vta.md) and the DB 470/870
  (docs/models/db-470.md); and two drafts, the Concorde and the Tatra T2.
  The inbox of 2027-01-02: the Skoda 24Tr Citelis, 25Tr and 30Tr trolleybuses
  (docs/models/world-buses-2.md), the UP FEF-3 (docs/models/us-steam.md), the FS ETR 300
  Settebello (docs/models/fs-etr300.md) and the SNTF FLIRT (docs/models/sntf-flirt.md).
The lists are kept apart from the designs, like `factTable.ts`: a design module is
bundled into each of its models' JS files, so a flag stated there would rewrite them.

## What the export does with an unconfirmed model

A draft and an inbox model are treated alike; only the site section and the badge
differ.

| Output | A draft or an inbox model |
|---|---|
| `skyscrapers.meta.json`, `village.meta.json`, `vehicles.meta.json`, `props.meta.json`, `characters.meta.json` | **left out**: the game imports no draft |
| `catalog.json` | listed, with `draft: true` (an inbox model also `inbox: true`) and `thumbBytes: 0` (its `thumbUrl` names no file); a road or rail vehicle keeps its `thumbSide` frame |
| `thumbs/<id>.png` | **not rendered** - the slow part of the build; the site renders a draft's thumbnail in the browser when it is shown, below. `build-cache/thumbs/` keeps none, so a confirmed model's first build renders it ([../guide/build-cache.md](../guide/build-cache.md)) |
| `js/<id>.js`, `tree/`, `refs/` | written, so the site can show it |
| `text/<code>.json` | its texts stay, so confirming it needs no translation work |
| prerendered pages | its own model page, with `noindex` and no thumbnail image; not on the home or category pages, not in `sitemap.xml` ([seo-pages.md](seo-pages.md)) |

The game's importer reads the meta files, so a draft's JS model in the export folder
is ignored by the game. The site's OpenTTD downloads still work for a
draft: OpenTTD is not the game.

## The site

The listing opens on the **catalog**: only confirmed models, with the app bar reading
"Rail Island Catalog". A **Catalog | Inbox | Drafts | Chains** switch above the search box
(each list tab with its count) moves to the **inbox** (`#section=inbox`, "Rail Island
Inbox", with a note that its new models are not exported to the game) or the **drafts**
(`#section=drafts`, "Rail Island Drafts", with a note that drafts are not exported). Both
lists are `noindex` ([seo-pages.md](seo-pages.md)). An old `#section=workshop` link opens
the drafts, and the address bar is rewritten to `#section=drafts`. The chips, the country
row, the search and the totals all work within the section. The **Chains** tab
(`#section=chains`) draws the supply chain of every list, its unconfirmed designs marked
alike ([chains.md](chains.md)).

A model page belongs to its model's section, whatever the URL says: a draft linked to
directly steps (previous / next) through the drafts, an inbox model through the inbox,
and closing it returns to that list. The page shows an **Inbox** or a **Draft** badge
above its export button.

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
