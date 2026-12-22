// The site's listing logic (src/catalogQuery.ts): search, sort and the URL state.

import { describe, expect, it } from "vitest";
import {
  sectionHeading,
  COLUMNS, DEFAULT_SORT, cellFile, cellText, column, compareRows, effectiveParams, formatBytes, isDefaultParams, nonDefaultParams, parseView,
  NO_CHIPS, chipLabel, chipRows, groupOf, prepareRows, queryRows, serializeView, shownId, viewUrl, linkUrl, chipSlug, chipMatches, viewPath,
  MAX_SHOWN_VARIANTS, offeredValues, representativeVariants, variantCaption, variantCount, variantThumbKey,
  type CatalogRecord,
} from "../src/catalogQuery";

/** The view a site-relative URL shows, as the app reads location.pathname and location.search. */
/** The view of a site-relative URL: its path, its `?` query and its `#` fragment. */
function parseUrl(url: string) {
  const u = new URL(url, "https://factory.railisland.com");
  return parseView(u.search, u.pathname, u.hash);
}

function rec(id: string, title: string, triangles: number, extra: Partial<CatalogRecord> = {}): CatalogRecord {
  return {
    id, title, category: "Commercial", group: "skyscraper_c", js: `${id}.js`, thumb: `${id}.png`,
    defaultScale: 0.5, license: "CC0", author: "Rail Island", source: "Rail Island",
    thumbUrl: `thumbs/${id}.png`, jsUrl: `js/${id}.js`,
    jsBytes: triangles * 2, jsGzipBytes: triangles, thumbBytes: 100,
    triangles, vertices: triangles * 3, primitives: 3, materials: 3, sizeX: 20, sizeY: 80, sizeZ: 20, references: [],
    ...extra,
  };
}

const ROWS = prepareRows([
  rec("proc-building-sky-pagoda", "Pagoda Tower", 912),
  rec("proc-building-sky-art-deco", "Art Deco Tower", 1272),
  rec("proc-building-sky-twin-towers", "Twin Towers", 2930, { license: "CC-BY" }),
]);

describe("queryRows", () => {
  it("sorts by title by default", () => {
    expect(queryRows(ROWS, "", DEFAULT_SORT, "asc").map((r) => r.id)).toEqual(["proc-building-sky-art-deco", "proc-building-sky-pagoda", "proc-building-sky-twin-towers"]);
  });

  it("sorts numbers numerically in both directions", () => {
    expect(queryRows(ROWS, "", "triangles", "desc").map((r) => r.triangles)).toEqual([2930, 1272, 912]);
    expect(queryRows(ROWS, "", "triangles", "asc").map((r) => r.triangles)).toEqual([912, 1272, 2930]);
  });

  it("matches every word of the search, case-insensitively, across fields", () => {
    expect(queryRows(ROWS, "TOWER deco", "title", "asc").map((r) => r.id)).toEqual(["proc-building-sky-art-deco"]);
    expect(queryRows(ROWS, "cc-by", "title", "asc").map((r) => r.id)).toEqual(["proc-building-sky-twin-towers"]);
    expect(queryRows(ROWS, "nothing", "title", "asc")).toEqual([]);
  });

  it("finds a parametric model by the title or token of one of its variants", () => {
    const rows = prepareRows([
      rec("proc-vehicle-cd-749", "CD 749 Bardotka", 9000, {
        category: "Rail vehicles", group: "loco", traction: "diesel",
        params: [{ name: "livery", title: "Livery", default: "cd749", values: [
          { value: "cd749", title: "CD 749" },
          { value: "cd749No264", title: "CD 749 264" },
        ] }],
      }),
      ...ROWS,
    ]);
    expect(queryRows(rows, "749 264", "title", "asc").map((r) => r.id)).toEqual(["proc-vehicle-cd-749"]);
    expect(queryRows(rows, "cd749no264", "title", "asc").map((r) => r.id)).toEqual(["proc-vehicle-cd-749"]);
    expect(queryRows(rows, "diesel", "title", "asc").map((r) => r.id)).toEqual(["proc-vehicle-cd-749"]);
  });

  it("breaks ties on the title, so the order is total", () => {
    const tied = prepareRows([rec("b", "Beta", 5), rec("a", "Alpha", 5)]);
    expect(compareRows(tied[0]!, tied[1]!, column("triangles")!, "desc")).toBeGreaterThan(0);
  });

  it("offers a sort for every column", () => {
    for (const c of COLUMNS) expect(() => queryRows(ROWS, "", c.key, c.dir)).not.toThrow();
  });
});

describe("shownId", () => {
  it("shows a preview's set type id verbatim, else the model id, and never a proc-preview-* id", () => {
    const shed = rec("proc-preview-station-platforms-shared", "Island platforms", 100, { gameId: "platforms_shared" });
    expect(shownId(shed)).toBe("platforms_shared");
    expect(shownId(ROWS[0]!)).toBe(ROWS[0]!.id);
    expect(shownId(rec("proc-preview-texture-brick", "Brick", 12))).toBeNull();
    expect(queryRows(prepareRows([shed]), "platforms_shared", "title", "asc")).toHaveLength(1);
  });
});

describe("cellText", () => {
  it("formats numbers, sizes and units", () => {
    expect(cellText(ROWS[2]!, column("triangles")!)).toBe("2,930");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 kB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.00 MB");
  });
});

describe("the filter chips", () => {
  const MIXED = prepareRows([
    ...ROWS,
    rec("proc-vehicle-american-truck", "American Truck", 9000, { category: "Road vehicles", group: "truck" }),
    rec("proc-vehicle-cd-150", "CD 150", 8000, { category: "Rail vehicles", group: "loco", traction: "electric" }),
    rec("proc-vehicle-cd-163", "CD 163", 8100, { category: "Rail vehicles", group: "loco", traction: "electric" }),
    rec("veh-bmo", "Bmo", 7000, { category: "Rail vehicles", group: "coach" }),
    rec("sky-village", "Village Tower", 500, { category: "Village", group: "village" }),
    rec("sky-village-red", "Red Village House", 400, { category: "Village", group: "village_red" }),
  ]);
  const ids = (path: Partial<typeof NO_CHIPS>) => queryRows(MIXED, "", "title", "asc", { ...NO_CHIPS, ...path }).map((r) => r.id);

  it("files vehicles under their fleet and everything else under Buildings", () => {
    expect(MIXED.map(groupOf)).toEqual(["building", "building", "building", "moto", "train", "train", "train", "building", "building"]);
  });

  it("files a cable car cabin under Cable cars, not Buildings (its category is the singular 'Cable car')", () => {
    expect(groupOf(rec("proc-vehicle-gondola-cabin", "Small Gondola", 900, { category: "Cable car", group: "cabin" }))).toBe("cablecar");
    expect(groupOf(rec("proc-vehicle-cabin-classic", "Classic Cabin", 900, { category: "Cable car", group: "cablecar" }))).toBe("cablecar");
  });

  it("splits Aircraft by what drives them: Helicopter, Jet, Propeller, Airship", () => {
    const air = prepareRows([
      rec("proc-vehicle-bell-206", "Bell 206", 900, { category: "Aircraft", group: "aircraft", airframe: "helicopter" }),
      rec("proc-vehicle-boeing-737", "Boeing 737", 900, { category: "Aircraft", group: "aircraft", airframe: "jet" }),
      rec("proc-vehicle-small-airplane", "Small Airplane", 900, { category: "Aircraft", group: "aircraft", airframe: "propeller" }),
      rec("proc-vehicle-zeppelin-nt", "Zeppelin NT", 900, { category: "Aircraft", group: "aircraft", airframe: "airship" }),
    ]);
    expect(chipRows(air, { ...NO_CHIPS, group: "aircraft" }).l2).toEqual(["airship", "helicopter", "jet", "propeller"]);
    expect(queryRows(air, "", "title", "asc", { ...NO_CHIPS, group: "aircraft", l2: "helicopter" }).map((r) => r.id)).toEqual(["proc-vehicle-bell-206"]);
    expect(["helicopter", "jet", "propeller", "airship"].map(chipLabel)).toEqual(["Helicopter", "Jet", "Propeller", "Airship"]);
  });

  it("files a tram under Trams, though its category is Rail vehicles", () => {
    expect(groupOf(rec("proc-vehicle-tatra-t3", "Tatra T3", 9000, { category: "Rail vehicles", group: "tram" }))).toBe("tram");
  });

  it("offers only the fleets that have models, in the Creator's order, and no lower row without a pick", () => {
    expect(chipRows(MIXED, NO_CHIPS)).toEqual({ groups: ["train", "moto", "building"], l2: [], l3: [] });
  });

  it("splits a fleet by its group and a building by category, with no city-pool row", () => {
    expect(chipRows(MIXED, { ...NO_CHIPS, group: "train" })).toEqual({ groups: ["train", "moto", "building"], l2: ["coach", "loco"], l3: [] });
    expect(chipRows(MIXED, { ...NO_CHIPS, group: "building" }).l2).toEqual(["Commercial", "Village"]);
    // two city pools under Village are still no third row
    expect(chipRows(MIXED, { group: "building", l2: "Village", l3: null }).l3).toEqual([]);
    // a fleet of one type has no second row
    expect(chipRows(MIXED, { ...NO_CHIPS, group: "moto" }).l2).toEqual([]);
  });

  it("splits locomotives and units by traction, and keeps units apart from locomotives", () => {
    const fleet = prepareRows([
      rec("loco-e", "CD 150", 1, { category: "Rail vehicles", group: "loco", traction: "electric" }),
      rec("loco-d", "CD 750", 1, { category: "Rail vehicles", group: "loco", traction: "diesel" }),
      rec("loco-s", "CSD 433.0", 1, { category: "Rail vehicles", group: "loco", traction: "steam" }),
      rec("unit-e", "CD 471 CityElefant", 1, { category: "Rail vehicles", group: "unit", traction: "electric" }),
      rec("unit-d", "CD 810", 1, { category: "Rail vehicles", group: "unit", traction: "diesel" }),
      rec("coach", "Bmo", 1, { category: "Rail vehicles", group: "coach" }),
    ]);
    expect(chipRows(fleet, { ...NO_CHIPS, group: "train" }).l2).toEqual(["coach", "loco", "unit"]);
    expect(chipRows(fleet, { group: "train", l2: "loco", l3: null }).l3).toEqual(["diesel", "electric", "steam"]);
    expect(chipRows(fleet, { group: "train", l2: "unit", l3: null }).l3).toEqual(["diesel", "electric"]);
    expect(chipRows(fleet, { group: "train", l2: "coach", l3: null }).l3).toEqual([]);
    const pick = (l2: string, l3: string) => queryRows(fleet, "", "title", "asc", { group: "train", l2, l3 }).map((r) => r.id);
    expect(pick("loco", "steam")).toEqual(["loco-s"]);
    expect(pick("unit", "electric")).toEqual(["unit-e"]);
    expect(chipLabel("unit")).toBe("Unit");
  });

  it("files animal-drawn vehicles under an Animal chip in Trains and Road vehicles, and splits trams by traction", () => {
    const fleet = prepareRows([
      rec("loco-d", "CD 750", 1, { category: "Rail vehicles", group: "loco", traction: "diesel" }),
      rec("coach", "Bmo", 1, { category: "Rail vehicles", group: "coach" }),
      rec("horse-coach", "Budweis-Linz Coach", 1, { category: "Rail vehicles", group: "coach", traction: "animal" }),
      rec("horse-wagon", "Mine Tub", 1, { category: "Rail vehicles", group: "wagon", traction: "animal" }),
      rec("bus", "Citaro", 1, { category: "Road vehicles", group: "bus" }),
      rec("truck", "Mixer", 1, { category: "Road vehicles", group: "truck" }),
      rec("omnibus", "Knifeboard Omnibus", 1, { category: "Road vehicles", group: "bus", traction: "animal" }),
      rec("tram-e", "Tatra T3", 1, { category: "Rail vehicles", group: "tram", traction: "electric" }),
      rec("tram-c", "San Francisco cable car", 1, { category: "Rail vehicles", group: "tram", traction: "cable" }),
      rec("tram-a", "Closed Horsecar", 1, { category: "Rail vehicles", group: "tram", traction: "animal" }),
    ]);
    expect(chipRows(fleet, { ...NO_CHIPS, group: "train" }).l2).toEqual(["animal", "coach", "loco"]);
    expect(chipRows(fleet, { ...NO_CHIPS, group: "moto" }).l2).toEqual(["animal", "bus", "truck"]);
    expect(chipRows(fleet, { ...NO_CHIPS, group: "tram" }).l2).toEqual(["animal", "cable", "electric"]);
    // an Animal pick has no traction row of its own
    expect(chipRows(fleet, { group: "train", l2: "animal", l3: null }).l3).toEqual([]);
    const pick = (group: string, l2: string) => queryRows(fleet, "", "title", "asc", { group, l2, l3: null }).map((r) => r.id);
    expect(pick("train", "animal")).toEqual(["horse-coach", "horse-wagon"]);
    expect(pick("train", "coach")).toEqual(["coach"]);
    expect(pick("moto", "animal")).toEqual(["omnibus"]);
    expect(pick("moto", "bus")).toEqual(["bus"]);
    expect(pick("tram", "animal")).toEqual(["tram-a"]);
    expect(pick("tram", "electric")).toEqual(["tram-e"]);
    expect(["animal", "cable"].map(chipLabel)).toEqual(["Animal", "Cable"]);
  });

  it("filters the listing by the picked chips", () => {
    expect(ids({ group: "train" })).toEqual(["veh-bmo", "proc-vehicle-cd-150", "proc-vehicle-cd-163"]);
    expect(ids({ group: "train", l2: "loco" })).toEqual(["proc-vehicle-cd-150", "proc-vehicle-cd-163"]);
    expect(ids({ group: "building", l2: "Village" })).toEqual(["sky-village-red", "sky-village"]);
    expect(ids({ group: "ship" })).toEqual([]);
  });

  it("keeps a picked chip that matches nothing, so it can be switched off", () => {
    expect(chipRows(MIXED, { ...NO_CHIPS, group: "ship" }).groups).toContain("ship");
    expect(chipRows(MIXED, { group: "train", l2: "dmu", l3: null }).l2).toContain("dmu");
  });

  it("labels a value the Creator names, and any other as itself", () => {
    expect(chipLabel("loco")).toBe("Locomotive");
    expect(chipLabel("skyscraper_c")).toBe("skyscraper_c");
  });

  it("round-trips the chips in the URL path, a lower one only under the one above", () => {
    const v = { ...parseView(""), group: "train", l2: "loco", l3: null };
    expect(viewUrl(v)).toBe("/category/train/loco/");
    expect(parseUrl(viewUrl(v))).toEqual(v);
    expect(parseUrl("/category/train/loco/electric/")).toMatchObject({ group: "train", l2: "loco", l3: "electric" });
    expect(parseUrl("/category/bogus/loco/")).toMatchObject(NO_CHIPS);
    // the Creator's (and the old site's) query form is still read
    expect(parseView("?cat=train&sub=loco")).toEqual(v);
    expect(parseView("?cat=bogus&sub=loco")).toMatchObject({ group: null, l2: null, l3: null });
    expect(parseView("?sub=loco&sub2=x")).toMatchObject(NO_CHIPS);
  });

  it("names a chip value by its slug, and matches a raw value to its slug", () => {
    expect(chipSlug("busStop")).toBe("bus-stop");
    expect(chipSlug("Panel houses")).toBe("panel-houses");
    expect(chipSlug("skyscraper_c")).toBe("skyscraper-c");
    for (const v of ["busStop", "Panel houses", "loco", "skyscraper_c"]) expect(chipSlug(chipSlug(v))).toBe(chipSlug(v));
    expect(chipMatches("busStop", "bus-stop")).toBe(true);
    expect(chipMatches("busStop", "busStop")).toBe(true);
    expect(chipMatches("busStop", null)).toBe(false);
    // a raw value from an old ?sub= link is held as its slug
    expect(parseView("?cat=structure&sub=busStop")).toMatchObject({ group: "structure", l2: "bus-stop" });
    expect(viewUrl({ ...parseView(""), group: "structure", l2: "busStop", l3: null })).toBe("/category/structure/bus-stop/");
  });

  it("filters and offers a chip picked by its slug", () => {
    const rows = prepareRows([rec("a", "A", 1), rec("b", "B", 1, { group: "skyscraper_r" })]);
    const path = { group: "building", l2: "commercial", l3: null };
    expect(queryRows(rows, "", DEFAULT_SORT, "asc", path).map((r) => r.id)).toEqual(["a", "b"]);
    // the building's second row is its category ("Commercial"), picked as "commercial"
    expect(chipRows(rows, path).l2).toEqual(["Commercial"]);
  });
});

describe("the URL state", () => {
  it("carries the Chains tab and its picked node, the node only on that tab", () => {
    expect(parseView("?section=chains&chain=process-steel")).toMatchObject({ section: "chains", chain: "process-steel" });
    expect(viewUrl(parseView("?section=chains&chain=process-steel"))).toBe("/#section=chains&chain=process-steel");
    expect(viewUrl(parseView("?section=chains"))).toBe("/#section=chains");
    expect(parseView("?chain=steel").chain).toBeNull();
    expect(parseView("?section=chains&chain=%3Cb%3E").chain).toBeNull();
    // a model opened from the tab keeps it, so closing returns to the node
    expect(viewUrl({ ...parseView("?section=chains&chain=steel"), model: "proc-vehicle-x" })).toBe("/model/proc-vehicle-x/#section=chains&chain=steel");
    expect(sectionHeading("chains")).toBe("Rail Island Supply Chains");
  });

  it("round-trips, leaving defaults out", () => {
    expect(viewUrl(parseView(""))).toBe("/");
    const v = { q: "tower", layout: "table" as const, ...NO_CHIPS, sort: "triangles", dir: "asc" as const, model: "proc-building-sky-pagoda", tab: "specs" as const, node: null, stage: "3d" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null };
    expect(viewUrl(v)).toBe("/model/proc-building-sky-pagoda/#q=tower&sort=triangles&dir=asc");
    expect(parseUrl(viewUrl(v))).toEqual(v);
  });

  it("puts an open model in the path and keeps the list's chips in the query", () => {
    const v = { ...parseView(""), group: "train", l2: "loco", l3: "electric", model: "proc-vehicle-cd-163" };
    expect(viewPath(v)).toBe("/model/proc-vehicle-cd-163/");
    expect(viewUrl(v)).toBe("/model/proc-vehicle-cd-163/#cat=train&sub=loco&sub2=electric");
    expect(parseUrl(viewUrl(v))).toEqual(v);
  });

  // Regression: the address bar carried the list state in the query (`/model/x/?openttd=1`,
  // `/category/tram/?section=workshop`), so links copied from it put hundreds of query
  // duplicates of the canonical pages into Google's index (docs/site/seo-pages.md).
  it("writes the list state after the #, never in the query", () => {
    const v = { ...parseView("?q=re&sort=triangles&view=thumbs&section=drafts&openttd=1&stage=openttd&tab=references"), group: "train", l2: "loco", l3: null, country: "switzerland", model: "proc-vehicle-rhb-ge66", params: { livery: "red" }, load: "coal" };
    const url = viewUrl(v);
    const u = new URL(url, "https://factory.railisland.com");
    expect([...u.searchParams.keys()].sort()).toEqual(["load", "p.livery"]);
    expect(u.hash).toContain("openttd=1");
    expect(u.hash).toContain("section=drafts");
    expect(parseUrl(url)).toEqual(v);
    expect(viewUrl(parseView("?openttd=1", "/model/proc-vehicle-db-111/"))).toBe("/model/proc-vehicle-db-111/#openttd=1");
    expect(viewUrl(parseView("?section=inbox", "/category/tram/"))).toBe("/category/tram/#section=inbox");
  });

  it("reads the state from the fragment, which wins over an older link's query", () => {
    expect(parseView("", "/category/train/", "#country=germany&sort=year").country).toBe("germany");
    expect(parseView("?country=poland", "/category/train/", "#country=germany").country).toBe("germany");
    expect(parseView("?country=poland", "/category/train/", "").country).toBe("poland");
    expect(parseView("", "/model/proc-vehicle-cd-163/", "#stage=openttd").stage).toBe("openttd");
  });

  // Regression: the list's model links carried the chips (`?cat=&sub=&sub2=&country=`),
  // so Google indexed those query URLs instead of the canonical `/model/<id>/`.
  it("links to the canonical page, leaving the list state to the click", () => {
    const list = { ...parseView("?q=re&sort=triangles&view=thumbs&section=workshop"), group: "train", l2: "loco", l3: "electric", country: "switzerland" };
    const model = { ...list, model: "proc-vehicle-rhb-ge66" };
    expect(viewUrl(model)).toContain("#");
    expect(linkUrl(model)).toBe("/model/proc-vehicle-rhb-ge66/");
    expect(linkUrl(list)).toBe("/category/train/loco/electric/");
    expect(linkUrl({ ...parseView(""), country: "switzerland" })).toBe("/country/switzerland/");
    expect(linkUrl({ ...parseView(""), maker: "slm", openttd: true })).toBe("/maker/slm/");
    expect(linkUrl(parseView("?q=tower&section=workshop"))).toBe("/");
    // a variant thumbnail still names its variant
    expect(linkUrl({ ...model, params: { livery: "red", cab: "a" } })).toBe("/model/proc-vehicle-rhb-ge66/?p.cab=a&p.livery=red");
  });

  it("reads the old all-query form, which the app rewrites to the path form", () => {
    const old = parseView("?model=proc-vehicle-cd-150&tab=references&cat=train");
    expect(old).toMatchObject({ model: "proc-vehicle-cd-150", tab: "references", group: "train" });
    expect(viewUrl(old)).toBe("/model/proc-vehicle-cd-150/#cat=train&tab=references");
  });

  it("treats any other path as the list", () => {
    expect(parseUrl("/nowhere/")).toEqual(parseView(""));
    expect(parseUrl("/model/")).toEqual(parseView(""));
    expect(parseUrl("/model/a/b/")).toEqual(parseView(""));
    expect(parseUrl("/model/%E0%A4%A/")).toEqual(parseView(""));
  });

  it("carries the source tab and the selected node of an open model", () => {
    const v = { q: "", layout: "table" as const, ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc" as const, model: "proc-building-sky-art-deco", tab: "source" as const, node: "tier-3/piers", stage: "3d" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null };
    expect(viewUrl(v)).toBe("/model/proc-building-sky-art-deco/#tab=source&node=tier-3%2Fpiers");
    expect(parseUrl(viewUrl(v))).toEqual(v);
    // the root scope's id is the empty string, and still a selection
    expect(parseView("?model=proc-building-sky-pagoda&tab=source&node=").node).toBe("");
    expect(parseUrl(viewUrl({ ...v, node: "" })).node).toBe("");
  });

  it("carries the history tab of an open model", () => {
    const v = parseView("?model=proc-vehicle-cd-150&tab=history");
    expect(v.tab).toBe("history");
    expect(viewUrl(v)).toBe("/model/proc-vehicle-cd-150/#tab=history");
  });

  it("carries the references tab of an open model, without a node", () => {
    const v = { q: "", layout: "table" as const, ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc" as const, model: "proc-vehicle-cd-150", tab: "references" as const, node: null, stage: "3d" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null };
    expect(viewUrl(v)).toBe("/model/proc-vehicle-cd-150/#tab=references");
    expect(parseUrl(viewUrl(v))).toEqual(v);
    expect(parseView("?model=proc-vehicle-cd-150&tab=references&node=crown")).toMatchObject({ tab: "references", node: null });
    expect(viewUrl({ ...v, node: "crown" })).toBe("/model/proc-vehicle-cd-150/#tab=references");
  });
  it("drops a tab or node that has no model or no source tab to belong to", () => {
    expect(parseView("?tab=source&node=crown")).toMatchObject({ model: null, tab: "specs", node: null, stage: "3d" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null });
    expect(parseView("?model=proc-building-sky-pagoda&node=crown")).toMatchObject({ tab: "specs", node: null });
    expect(parseView("?model=proc-building-sky-pagoda&tab=bogus")).toMatchObject({ tab: "specs", node: null });
    expect(serializeView({ q: "", layout: "table", ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc", model: "proc-building-sky-pagoda", tab: "specs", node: "crown", stage: "3d", params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null })).toBe("");
  });

  it("carries a parametric model's chosen values, only with an open model", () => {
    const v = { q: "", layout: "table" as const, ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc" as const, model: "proc-vehicle-csd-classic-green-coach", tab: "specs" as const, node: null, stage: "3d" as const, params: { variant: "classB" }, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null };
    expect(viewUrl(v)).toBe("/model/proc-vehicle-csd-classic-green-coach/?p.variant=classB");
    expect(parseUrl(viewUrl(v))).toEqual(v);
    expect(parseView("?p.variant=classB").params).toEqual({});
    expect(viewUrl({ ...v, model: null })).toBe("/");
  });

  it("carries the OpenTTD stage of an open model, so a link opens that view", () => {
    const v = { q: "", layout: "table" as const, ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc" as const, model: "proc-vehicle-cd-163", tab: "specs" as const, node: null, stage: "openttd" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null };
    expect(viewUrl(v)).toBe("/model/proc-vehicle-cd-163/#stage=openttd");
    expect(parseUrl(viewUrl(v))).toEqual(v);
    expect(viewUrl({ ...v, stage: "3d" })).toBe("/model/proc-vehicle-cd-163/");
    expect(parseView("?stage=openttd").stage).toBe("3d");
    expect(parseView("?model=proc-vehicle-cd-163&stage=bogus").stage).toBe("3d");
    expect(viewUrl({ ...v, model: null })).toBe("/");
  });

  it("gives a column its own starting direction and ignores an unknown sort", () => {
    expect(parseView("?sort=triangles").dir).toBe("desc");
    expect(parseView("?sort=bogus&dir=sideways")).toEqual({ q: "", layout: "table", ...NO_CHIPS, sort: DEFAULT_SORT, dir: "asc", model: null, tab: "specs", node: null, stage: "3d" as const, params: {}, country: null, maker: null, openttd: false, section: "catalog" as const, chain: null });
  });
});

describe("parameters", () => {
  const coach = rec("veh-coach", "Coach", 100, {
    params: [{ name: "variant", title: "Variant", default: "classA", values: [{ value: "classA", title: "A" }, { value: "classB", title: "B" }] }],
  });
  it("resolve chosen values against the record's enums, falling back to the defaults", () => {
    expect(effectiveParams(coach, {})).toEqual({ variant: "classA" });
    expect(effectiveParams(coach, { variant: "classB" })).toEqual({ variant: "classB" });
    expect(effectiveParams(coach, { variant: "classZ", colour: "red" })).toEqual({ variant: "classA" });
    expect(effectiveParams(rec("sky-x", "X", 1), { variant: "classB" })).toEqual({});
  });
  it("tell the default build (the GLB) from a variant, and keep only non-defaults", () => {
    expect(isDefaultParams(coach, {})).toBe(true);
    expect(isDefaultParams(coach, { variant: "classA" })).toBe(true);
    expect(isDefaultParams(coach, { variant: "classB" })).toBe(false);
    expect(isDefaultParams(coach, { variant: "bogus" })).toBe(true);
    expect(nonDefaultParams(coach, { variant: "classA" })).toEqual({});
    expect(nonDefaultParams(coach, { variant: "classB" })).toEqual({ variant: "classB" });
  });
});

describe("the layout switch", () => {
  it("keeps the thumbnail layout in the URL, the table being the default", () => {
    expect(parseView("").layout).toBe("table");
    expect(parseView("?view=thumbs").layout).toBe("thumbs");
    expect(parseView("?view=bogus").layout).toBe("table");
    const v = { ...parseView(""), layout: "thumbs" as const, q: "tower" };
    expect(serializeView(v)).toBe("?q=tower&view=thumbs");
    expect(parseView(serializeView(v))).toEqual(v);
  });
});

describe("variants", () => {
  const livery = { name: "livery", title: "Livery", default: "red", values: ["red", "blue", "green"].map((v) => ({ value: v, title: v.toUpperCase() })) };
  const loco = rec("veh-loco", "Loco", 100, {
    params: [livery, { name: "cab", title: "Cab", default: "one", values: [{ value: "one", title: "One cab" }, { value: "two", title: "Two cabs" }] }],
  });
  // a TGV-like set: `cars` applies only to the `set` unit
  const tgv = rec("veh-tgv", "TGV", 100, {
    params: [
      { name: "unit", title: "Unit", default: "power", values: [{ value: "power", title: "Power car" }, { value: "set", title: "Set" }] },
      { name: "cars", title: "Cars", default: "1", when: { name: "unit", values: ["set"] }, values: ["1", "2", "3"].map((v) => ({ value: v, title: `${v} cars` })) },
    ],
  });

  it("counts every combination, a conditional parameter only where it applies", () => {
    expect(variantCount(rec("sky-x", "X", 1))).toBe(1);
    expect(variantCount(loco)).toBe(6);
    expect(variantCount(tgv)).toBe(4);
    const big = rec("big", "Big", 1, {
      params: ["a", "b", "c", "d", "e", "f"].map((n) => ({ name: n, title: n, default: "0", values: Array.from({ length: 10 }, (_, i) => ({ value: String(i), title: String(i) })) })),
    });
    expect(variantCount(big)).toBe(1_000_000);
  });

  it("picks the defaults first, then each parameter's values in turns, then combinations, at most ten", () => {
    expect(representativeVariants(rec("sky-x", "X", 1))).toEqual([{}]);
    // one parameter at a time, then the combinations left, spread over all of them
    expect(representativeVariants(loco)).toEqual([{}, { livery: "blue" }, { cab: "two" }, { livery: "green" }, { livery: "blue", cab: "two" }, { livery: "green", cab: "two" }]);
    expect(representativeVariants(loco, 4)).toHaveLength(4);
    expect(representativeVariants(tgv)).toEqual([{}, { unit: "set" }, { unit: "set", cars: "2" }, { unit: "set", cars: "3" }]);
    const many = rec("many", "Many", 1, {
      params: [{ name: "livery", title: "Livery", default: "v0", values: Array.from({ length: 30 }, (_, i) => ({ value: `v${i}`, title: `V${i}` })) }],
    });
    const shown = representativeVariants(many);
    expect(shown).toHaveLength(MAX_SHOWN_VARIANTS);
    expect(new Set(shown.map((p) => JSON.stringify(p))).size).toBe(MAX_SHOWN_VARIANTS);
  });

  // the MTR-like case: the gold livery only on the car, not the van
  const mtr = rec("veh-mtr", "MTR", 100, {
    params: [
      { name: "unit", title: "Unit", default: "car", values: [{ value: "car", title: "Car" }, { value: "van", title: "Van" }] },
      { name: "livery", title: "Livery", default: "red", values: [{ value: "red", title: "Red" }, { value: "gold", title: "Gold", when: { name: "unit", values: ["car"] } }] },
    ],
  });

  it("offers a conditional value only where the values before it allow it, in the picker, the count and the thumbnails", () => {
    expect(offeredValues(mtr.params![1]!, { unit: "van" }).map((v) => v.value)).toEqual(["red"]);
    expect(offeredValues(mtr.params![1]!, { unit: "car" }).map((v) => v.value)).toEqual(["red", "gold"]);
    // a link to a combination that never ran falls back to the default
    expect(effectiveParams(mtr, { unit: "van", livery: "gold" })).toEqual({ unit: "van", livery: "red" });
    expect(effectiveParams(mtr, { livery: "gold" })).toEqual({ unit: "car", livery: "gold" });
    expect(variantCount(mtr)).toBe(3);
    expect(representativeVariants(mtr)).toEqual([{}, { unit: "van" }, { livery: "gold" }]);
  });

  it("captions a variant by its non-default values", () => {
    expect(variantCaption(loco, {})).toBe("Default");
    expect(variantCaption(loco, { livery: "blue", cab: "two" })).toBe("BLUE / Two cabs");
  });

  // Regression: the export panel showed the default's build thumbnail for every
  // listed variant. Its thumbnail is now looked up by the variant's own key.
  it("keys a variant thumbnail by the variant, the defaults and unknown values collapsing", () => {
    expect(variantThumbKey(loco, { livery: "blue" })).not.toBe(variantThumbKey(loco, {}));
    expect(variantThumbKey(loco, { livery: "red" })).toBe(variantThumbKey(loco, {}));
    expect(variantThumbKey(loco, { livery: "bogus", colour: "x" })).toBe(variantThumbKey(loco, {}));
    expect(variantThumbKey(loco, { livery: "blue", cab: "two" })).toBe(variantThumbKey(loco, { cab: "two", livery: "blue" }));
  });

  it("changes a thumbnail's key when the model's build changes", () => {
    expect(variantThumbKey({ ...loco, jsHash: "aaaa" }, {})).not.toBe(variantThumbKey({ ...loco, jsHash: "bbbb" }, {}));
  });
});

describe("downloads", () => {
  it("makes the JS size a link to its file, and no other column; there is no GLB", () => {
    const r = ROWS[0]!;
    expect(column("glbBytes")).toBeUndefined();
    expect(cellFile(r, column("jsBytes")!)).toEqual({ href: "/js/proc-building-sky-pagoda.js", name: "proc-building-sky-pagoda.js" });
    for (const c of COLUMNS.filter((c) => c.key !== "jsBytes")) expect(cellFile(r, c)).toBeNull();
  });

  it("lists the JS size and the gzip sizes as sortable columns", () => {
    expect(column("jsBytes")!.table).toBe(true);
    const sorted = queryRows(ROWS, "", "jsGzipBytes", "desc").map((r) => r.id);
    expect(sorted).toEqual(["proc-building-sky-twin-towers", "proc-building-sky-art-deco", "proc-building-sky-pagoda"]);
  });
});

describe("token price column", () => {
  it("shows the rail-token price, sorts by it and leaves an unpriced model last", () => {
    const rows = prepareRows([
      rec("proc-vehicle-a", "A", 1, { tokenPrice: 150 }),
      rec("proc-vehicle-b", "B", 1, { tokenPrice: 2500 }),
      rec("proc-building-c", "C", 1),
    ]);
    const col = column("tokenPrice")!;
    expect(col.table).toBe(true);
    expect(col.unit).toBe("RT");
    expect(cellText(rows[1]!, col)).toBe("2,500");
    expect(cellText(rows[2]!, col)).toBe("-");
    expect(queryRows(rows, "", "tokenPrice", "desc").map((r) => r.id)).toEqual(["proc-vehicle-b", "proc-vehicle-a", "proc-building-c"]);
    expect(queryRows(rows, "", "tokenPrice", "asc").map((r) => r.id)).toEqual(["proc-vehicle-a", "proc-vehicle-b", "proc-building-c"]);
  });
});

describe("previewKey", () => {
  it("tells full, low, coarse and Max detail apart", async () => {
    const { previewKey } = await import("../src/catalogQuery");
    const keys = [previewKey("proc-tree-oak", {}), previewKey("proc-tree-oak", {}, true), previewKey("proc-tree-oak", {}, "coarse"), previewKey("proc-tree-oak", {}, "max")];
    expect(new Set(keys).size).toBe(4);
    expect(previewKey("proc-tree-oak", {}, false)).toBe(keys[0]);
  });
});

describe("the Structures, Rails and roads, City blocks, Props and Textures chips", () => {
  it("file the props and the site previews under first-row chips of their own", async () => {
    const { groupOf, GROUPS } = await import("../src/catalogQuery");
    expect(groupOf({ category: "Props", group: "props" } as never)).toBe("prop");
    expect(groupOf({ category: "Structures", group: "bridge" } as never)).toBe("structure");
    expect(groupOf({ category: "Rails and roads", group: "roadType" } as never)).toBe("way");
    expect(groupOf({ category: "City blocks", group: "commercial" } as never)).toBe("block");
    expect(groupOf({ category: "Textures", group: "texture" } as never)).toBe("texture");
    expect(GROUPS.map((g) => g.id)).toEqual(expect.arrayContaining(["structure", "way", "block", "prop", "texture", "animal"]));
    expect(groupOf({ category: "Animals", group: "animal" } as never)).toBe("animal");
  });

  it("splits Structures by set and Rails and roads by kind on the second row, with names", async () => {
    const { chipLabel, level2Of } = await import("../src/catalogQuery");
    expect(level2Of({ category: "Structures", group: "dam" } as never)).toBe("dam");
    expect(level2Of({ category: "Rails and roads", group: "railType" } as never)).toBe("railType");
    expect(level2Of({ category: "Textures", group: "texture" } as never)).toBe("other");
    expect(chipLabel("dam")).toBe("Dams");
    expect(chipLabel("roadStation")).toBe("Bus and truck stations");
    expect(chipLabel("railType")).toBe("Rail types");
  });
});

describe("the Trees chip", () => {
  it("files the tree species under a first-row chip of their own", async () => {
    const { groupOf } = await import("../src/catalogQuery");
    expect(groupOf({ category: "Trees", group: "tree" } as never)).toBe("tree");
  });
});


describe("detail selection", () => {
  it("offers Max detail only where supported and falls back to full when stepping away", async () => {
    const { previewLod } = await import("../src/catalogQuery");
    expect(previewLod({ maxDetail: true }, "max")).toBe("max");
    expect(previewLod({}, "max")).toBe(false);
    expect(previewLod({ coarse: true }, "coarse")).toBe("coarse");
    expect(previewLod({}, "coarse")).toBe(true);
  });
});


describe("retired oak seeds", () => {
  it("keeps old seed URLs on their original numbered shapes", async () => {
    const { OAK_PARAMS } = await import("../generator/oak");
    const { effectiveParams } = await import("../src/catalogQuery");
    const record = { params: OAK_PARAMS } as import("../generator/catalog").CatalogRecord;
    expect(effectiveParams(record, { seed: "7" }).seed).toBe("1");
    expect(effectiveParams(record, { seed: "19" }).seed).toBe("2");
  });
});

describe("the country row", () => {
  const train = (id: string, country?: string, group = "loco") =>
    rec(id, id, 100, { category: "Rail vehicles", group, traction: "electric", ...(country ? { country } : {}) });
  const rows = prepareRows([
    train("proc-vehicle-a", "Germany"), train("proc-vehicle-b", "United Kingdom"), train("proc-vehicle-c", "Germany", "coach"),
    train("proc-vehicle-d"), rec("proc-building-x", "X", 10),
  ]);

  it("offers the countries on the chip path, sorted by name, and none for a single country", async () => {
    const { countryChips } = await import("../src/catalogQuery");
    expect(countryChips(rows, NO_CHIPS, null)).toEqual(["Germany", "United Kingdom"]);
    expect(countryChips(rows, { group: "train", l2: "coach", l3: null }, null)).toEqual([]);
    // a picked country stays offered, even where nothing matches it
    expect(countryChips(rows, { group: "train", l2: "coach", l3: null }, "france")).toEqual(["france", "Germany"]);
  });

  it("filters by the slug beside the chips, and round-trips the URL", () => {
    expect(queryRows(rows, "", "title", "asc", { ...NO_CHIPS, country: "united-kingdom" }).map((r) => r.id)).toEqual(["proc-vehicle-b"]);
    expect(queryRows(rows, "", "title", "asc", { group: "train", l2: "loco", l3: null, country: "germany" }).map((r) => r.id)).toEqual(["proc-vehicle-a"]);
    const v = parseUrl("/category/train/?country=united-kingdom");
    expect(v.country).toBe("united-kingdom");
    expect(v.group).toBe("train");
    expect(viewUrl(v)).toBe("/category/train/#country=united-kingdom");
    expect(parseUrl("/?country=").country).toBeNull();
  });

  it("gives a country of its own a page: /country/<slug>/, and an old ?country= link moves there", () => {
    const v = parseUrl("/country/united-kingdom/");
    expect(v).toMatchObject({ country: "united-kingdom", group: null, model: null });
    expect(viewUrl(v)).toBe("/country/united-kingdom/");
    expect(viewUrl(parseUrl("/?country=germany"))).toBe("/country/germany/");
    // a model opened from it keeps the list's filter in the query
    expect(viewUrl({ ...v, model: "proc-vehicle-b" })).toBe("/model/proc-vehicle-b/#country=united-kingdom");
  });

  it("finds a model by its country in the search", () => {
    expect(queryRows(rows, "kingdom", "title", "asc").map((r) => r.id)).toEqual(["proc-vehicle-b"]);
  });
});

describe("the maker and OpenTTD pages", () => {
  const rows = prepareRows([
    rec("proc-vehicle-a", "A", 100, { category: "Rail vehicles", group: "loco", traction: "electric", maker: "Skoda" }),
    rec("proc-vehicle-b", "B", 100, { category: "Road vehicles", group: "bus", maker: "Karosa" }),
    rec("proc-building-x", "X", 10, { maker: "Skoda" }),
  ]);

  it("filters a maker's models and the vehicles OpenTTD can hold", () => {
    expect(queryRows(rows, "", "title", "asc", { ...NO_CHIPS, maker: "skoda" }).map((r) => r.id)).toEqual(["proc-vehicle-a", "proc-building-x"]);
    expect(queryRows(rows, "", "title", "asc", { ...NO_CHIPS, openttd: true }).map((r) => r.id)).toEqual(["proc-vehicle-a", "proc-vehicle-b"]);
    expect(queryRows(rows, "karosa", "title", "asc").map((r) => r.id)).toEqual(["proc-vehicle-b"]);
  });

  it("round-trips their paths", () => {
    expect(parseUrl("/maker/skoda/")).toMatchObject({ maker: "skoda", openttd: false });
    expect(viewUrl(parseUrl("/maker/skoda/"))).toBe("/maker/skoda/");
    expect(parseUrl("/openttd/")).toMatchObject({ openttd: true, maker: null });
    expect(viewUrl(parseUrl("/openttd/"))).toBe("/openttd/");
    // a chip picked on the OpenTTD page is a category page that keeps the filter
    expect(viewUrl({ ...parseUrl("/openttd/"), group: "train" })).toBe("/category/train/#openttd=1");
    expect(viewUrl(parseUrl("/category/train/?openttd=1&maker=skoda"))).toBe("/category/train/#maker=skoda&openttd=1");
  });

});
