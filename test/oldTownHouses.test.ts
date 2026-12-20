// The old-town houses (generator/oldTownHouses.ts, docs/models/old-town-houses.md): nine
// houses of a historic town square, their gables, arcades and party walls, their
// city use and the old_town block they fill.
import { describe, expect, it } from "vitest";
import { proceduralId } from "../generator/modelId.ts";
import {
  ARCADE, BAY, DEPTH, GF, OLD_TOWN_HOUSES, OLDTOWN_CATALOG, OLDTOWN_CORNER_CATALOG, OLDTOWN_GRAND_CATALOG, ST, hiddenRise, profilePlate, type Pt,
} from "../generator/oldTownHouses.ts";
import { coverageCombinations, type ParamValues, type ProceduralDesign } from "../generator/design.ts";
import { BUILDINGS, DESIGNS, designSource } from "../generator/generate.ts";
import { measuredExtent, metaEntry } from "../generator/catalog.ts";
import { cityShapes, cityUseOf, heightMetres } from "../generator/cityVariants.ts";
import { glbStats } from "../generator/glbStats.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { MeshBuilder } from "../generator/meshBuilder.ts";
import { TYPE_META } from "../generator/sets/blockType.ts";
import { sample } from "./catalogCache.ts";
import catalogModels from "../generator/catalogModels.json";

const byId = (id: string): ProceduralDesign => OLD_TOWN_HOUSES.find((d) => d.id === proceduralId(`oldtown-${id}`))!;

function shape(d: ProceduralDesign, values: ParamValues): string {
  const { json, bin } = parseGlb(d.build(values).toGlb(d.id));
  const out: Record<string, number[]> = {};
  for (const t of collectTriangles(json, bin)) (out[t.material] ??= []).push(...t.p.flat());
  return JSON.stringify(out);
}

const stats = (d: ProceduralDesign, values: ParamValues) => glbStats(d.build(values).toGlb(d.id));

describe("the old-town houses", () => {
  it("are a building category of their own, in the oldtown pools, with references", () => {
    expect(OLD_TOWN_HOUSES.map((d) => d.id)).toEqual(["gothic", "renaissance", "baroque", "attic", "mannerist", "oriel", "mansard", "tower", "palace"].map((k) => `proc-building-oldtown-${k}`));
    expect(OLDTOWN_CATALOG).toMatchObject({ category: "Old town", group: "oldtown", defaultScale: 1 });
    expect(OLDTOWN_GRAND_CATALOG).toMatchObject({ category: "Old town", group: "oldtown_grand", defaultScale: 1 });
    // the tower house and the palace are the rare picks of a square
    expect(OLD_TOWN_HOUSES.filter((d) => d.catalog === OLDTOWN_GRAND_CATALOG).map((d) => d.id)).toEqual(["proc-building-oldtown-tower", "proc-building-oldtown-palace"]);
    // the oriel house is the corner house: its oriel at the right (+X), the side a frontage's start faces
    expect(OLD_TOWN_HOUSES.filter((d) => d.catalog === OLDTOWN_CORNER_CATALOG).map((d) => d.id)).toEqual(["proc-building-oldtown-oriel"]);
    expect(stats(byId("oriel"), {}).max[0]).toBeGreaterThan(-stats(byId("oriel"), {}).min[0] - 0.01);
    for (const d of OLD_TOWN_HOUSES) {
      expect(DESIGNS.get(proceduralId(d.id))).toBe(d);
      expect(BUILDINGS).toContain(d);
      expect(designSource(d.id)).toBe("oldTownHouses.ts");
      expect(d.references).toBe("old-town-houses");
      expect(metaEntry(d, d.catalog!)).toMatchObject({ ...d.catalog, params: d.params });
      // both flanks can stand against a neighbour
      expect(d.params!.filter((p) => p.name.startsWith("party")).map((p) => p.name)).toEqual(["partyLeft", "partyRight"]);
    }
  });

  for (const d of OLD_TOWN_HOUSES) {
    it(`${d.id}: every shape is finite, grounded and within 10,000 triangles, its distant level within 100`, () => {
      for (const values of sample(coverageCombinations(d.params, d.finishParams))) {
        const glb = d.build(values).toGlb(d.id);
        const { json, bin } = parseGlb(glb);
        expect(collectTriangles(json, bin).every((t) => t.p.flat().every(Number.isFinite))).toBe(true);
        const s = glbStats(glb);
        expect(s.min[1], JSON.stringify(values)).toBeCloseTo(0, 5);
        expect(s.triangles, JSON.stringify(values)).toBeLessThanOrEqual(10_000);
        expect(d.buildLod(values).triangleCount(), JSON.stringify(values)).toBeLessThanOrEqual(100);
      }
    });

    it(`${d.id}: every shape value changes the geometry; the colours only recolour`, () => {
      const base = shape(d, {});
      for (const p of d.params!.filter((s) => !d.finishParams!.includes(s.name))) {
        for (const v of p.values) if (v.value !== p.default) expect(shape(d, { [p.name]: v.value }), `${p.name}=${v.value}`).not.toBe(base);
      }
      for (const name of d.finishParams!) {
        const p = d.params!.find((s) => s.name === name)!;
        for (const v of p.values) expect(shape(d, { [name]: v.value })).toBe(base);
      }
    });

    it(`${d.id}: keeps its extent with blank flanks, and a blank flank has no windows`, () => {
      const open = stats(d, {});
      const blank = stats(d, { partyLeft: "yes", partyRight: "yes" });
      expect(blank.min).toEqual(open.min);
      expect(blank.max).toEqual(open.max);
      const glass = (values: ParamValues): number => {
        const { json, bin } = parseGlb(d.build(values).toGlb(d.id));
        return collectTriangles(json, bin).filter((t) => t.material === "glass").length;
      };
      expect(glass({ partyLeft: "yes" })).toBeLessThan(glass({}));
    });
  }

  it("measure their width by bays and their height by storeys", () => {
    const gothic = byId("gothic");
    for (const n of [2, 3]) {
      const s = stats(gothic, { width: String(n), partyLeft: "yes", partyRight: "yes" });
      // the wall is n bays wide; the party slabs reach out to the eaves and side windows
      expect(s.max[0] - s.min[0]).toBeGreaterThanOrEqual(n * BAY);
      expect(s.max[0] - s.min[0]).toBeLessThan(n * BAY + 0.6);
    }
    const attic = byId("attic");
    expect(stats(attic, { storeys: "4" }).max[1] - stats(attic, { storeys: "2" }).max[1]).toBeCloseTo(2 * ST, 3);
    // the oriel and its corbel stand out of the street front, the rest within the depth
    const oriel = stats(byId("oriel"), {});
    expect(oriel.max[2]).toBeGreaterThan(DEPTH / 2 + 1);
    expect(stats(gothic, { ground: "shops" }).max[2]).toBeLessThan(DEPTH / 2 + 0.5);
    // the palace is five to nine bays wide; its balconies stand out of the front
    const palace = byId("palace");
    for (const n of [5, 7, 9]) {
      const s = stats(palace, { width: String(n), partyLeft: "yes", partyRight: "yes" });
      expect(s.max[0] - s.min[0]).toBeGreaterThanOrEqual(n * BAY);
      expect(s.max[0] - s.min[0]).toBeLessThan(n * BAY + 0.6);
      expect(s.max[2]).toBeGreaterThan(DEPTH / 2 + 0.8);
    }
    // the mansard's ridge: the lower and upper slopes over the cornice
    const mansard = byId("mansard");
    expect(stats(mansard, {}).max[1]).toBeGreaterThan(GF + 3 * ST + 4);
    expect(stats(mansard, { form: "pitched" }).max[1]).toBeGreaterThan(stats(mansard, {}).max[1]);
  });

  it("open an arcade under the upper storeys", () => {
    // no triangle of the house stands in the arcade's passage, between its piers
    const d = byId("renaissance");
    const { json, bin } = parseGlb(d.build({ partyLeft: "yes", partyRight: "yes" }).toGlb(d.id));
    const inPassage = collectTriangles(json, bin).filter((t) => t.p.every((p) => p[1] > 0.6 && p[1] < 2.4 && p[2] > DEPTH / 2 - ARCADE + 0.3 && p[2] < DEPTH / 2 - 0.6));
    expect(inPassage).toHaveLength(0);
    expect(GF).toBeGreaterThan(4);
  });

  it("pitch the roof behind a gable so it never shows over the outline", () => {
    const sky: Array<[number, number]> = [[-4, 10], [-4, 11], [-2, 11], [-2, 13], [0, 13], [2, 13], [2, 11], [4, 11], [4, 10]];
    const rise = hiddenRise(sky, 8, 10, 20);
    for (const [x, y] of sky) expect(10 + rise * (1 - Math.abs(x) / 4)).toBeLessThan(y + 1e-9);
    expect(rise).toBeGreaterThan(0);
  });

  it("draw a plate's outline with steps and arches, closed and facing out", () => {
    const m = new MeshBuilder({ wall: { color: "#ffffff" } });
    const pts: Pt[] = [{ x: -1, b: 0, t: 2 }, { x: -0.5, b: 0, t: 2 }, { x: -0.5, b: 1, t: 2 }, { x: 0.5, b: 1, t: 3 }, { x: 0.5, b: 0, t: 3 }, { x: 1, b: 0, t: 3 }];
    profilePlate(m, "wall", pts, 0, 0.5, 0);
    expect(m.triangleCount()).toBeGreaterThan(20);
    const p = m.positions();
    expect(Math.max(...p.filter((_, i) => i % 3 === 1))).toBe(3);
  });

  it("stand in cities by storeys, width and gable, taller by storeys; never vary the ground floor", () => {
    expect(cityShapes(byId("gothic"), "oldtown")).toHaveLength(3 * 2 * 3);
    expect(cityShapes(byId("mannerist"), "oldtown")).toHaveLength(3 * 2 * 3 * 2);
    for (const d of OLD_TOWN_HOUSES) for (const s of cityShapes(d, "oldtown")) expect(s.ground ?? null).toBe(null);
    const metres = (k: string, p: ParamValues): number => heightMetres(measuredExtent(byId(k), p));
    const [low, mid, tall] = [metres("baroque", { storeys: "2" }), metres("mannerist", {}), metres("mannerist", { storeys: "5" })];
    expect(low).toBeLessThan(mid);
    expect(mid).toBeLessThan(tall);
    // within the historic centre's height window
    const [min, max] = TYPE_META.old_town!.layout.height;
    for (const h of [low, mid, tall]) expect(h).toBeGreaterThanOrEqual(min - 2), expect(h).toBeLessThanOrEqual(max + 2);
    expect(cityShapes(byId("mansard"), "oldtown")).toHaveLength(3 * 2 * 2);
    expect(cityShapes(byId("tower"), "oldtown_grand")).toHaveLength(3 * 2 * 3);
    expect(cityShapes(byId("oriel"), "oldtown_corner")).toHaveLength(3 * 2 * 2);
    expect(cityShapes(byId("palace"), "oldtown_grand")).toHaveLength(2 * 3 * 2);
  });

  it("fill the historic-centre block", () => {
    const t = TYPE_META.old_town!;
    expect(t.hosts.map((h) => [h.match, h.weight, h.role ?? "front"])).toEqual([
      [{ use: "house", style: ["historic"] }, 6, "front"],
      [{ tags: ["grand"] }, 1, "front"],
      [{ use: "house", style: ["historic"], corner: true }, 1, "corner"],
    ]);
    expect(t.extraPalettes).toEqual({ vivid: 3 });
    expect(t).toMatchObject({ placement: "perimeter", interior: "courtyard", zone: "historic", minSize: "town" });
    expect(Object.keys(t.layout.spacing)).toEqual(["touching", "tight"]);
    // the houses state what the hosts select: historic burghers, the grand ones tagged, the corner ones suited
    expect(cityUseOf(byId("gothic").id, "oldtown")).toMatchObject({ use: "house", style: "historic", tags: ["burgher"] });
    expect(cityUseOf(byId("tower").id, "oldtown_grand").tags).toContain("grand");
    expect(cityUseOf(byId("oriel").id, "oldtown_corner").corner).toBe(true);
    // the block and its houses are confirmed: a draft preview hides the type from the site's catalog
    for (const id of ["proc-preview-block-old-town", ...OLD_TOWN_HOUSES.map((d) => d.id)]) expect(catalogModels.ids, id).toContain(id);
  });
});
