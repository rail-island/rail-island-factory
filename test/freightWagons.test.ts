import { proceduralId } from "../generator/modelId.ts";
import fs from "node:fs";
import { describe, it, expect } from "vitest";
import { FREIGHT_WAGONS, HABIS_PARAMS, SQNS_PINS } from "../generator/freightWagons";
import { FACCS_LIVERIES, FACCS_PARAMS, FALLS_LIVERIES, FALLS_PARAMS } from "../generator/hopperWagons";
import { FREIGHT_NUMBERS, clipSolidFaces } from "../generator/freightWagonParts";
import { FREIGHT_TRANSFERS } from "../generator/freightTransfers";
import { ALL_TRANSFERS, transferBuild } from "../generator/coachTransfers";
import { WAGON_CATALOG } from "../generator/wagons";
import { ALL_VEHICLES, designSource } from "../generator/generate";
import { coverageCombinations, paramCombinations } from "../generator/design";
import { uicCheckDigit } from "../generator/csdCoaches";
import { canStroke } from "../generator/strokeFont";
import { coachComparison, readLandmarks } from "../generator/csdCoachComparison";
import { glbStats } from "../generator/glbStats";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { sample } from "./catalogCache";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const design = (id: string) => FREIGHT_WAGONS.find((d) => d.id === id)!;
const tree = (id: string, params?: Record<string, string>) => leaves(design(id).build(params).sourceTree(id, id).root);
const values = (specs: readonly { values: Array<{ value: string }> }[]) => specs[0]!.values.map((v) => v.value);

// Length over the buffer heads and the axle centres (Factory x) of each design: the XML
// bumpers and the wheel contact points of its geometry (see each SOURCES.md).
const MECHANICS: Record<string, { length: number; axles: number[] }> = {
  "proc-vehicle-sqns-container-wagon": { length: 19.8, axles: [-8.05, -6.25, 6.25, 8.05] },
  // the photographed bogies carry "2.00 m" in paint: their wheelbase, not the XML's 1.9 m (assets/wagon-pao/SOURCES.md)
  "proc-vehicle-pao-flat-wagon": { length: 15.3, axles: [-6.05, -4.05, 4.05, 6.05] },
  "proc-vehicle-habis-sliding-wall-wagon": { length: 23.2, axles: [-9.65, -7.85, 7.95, 9.75] },
  // not the XML's 16.8 m and 1.8 m wheelbase: 16.52 m, 10.50 m between the pivots and 2.00 m are painted
  // on the photographed wagon (assets/wagon-hadgs/SOURCES.md)
  "proc-vehicle-hadgs-hopper-wagon": { length: 16.52, axles: [-6.25, -4.25, 4.25, 6.25] },
  // not the XML's 12.8 m and 2.0 m wheelbase: 12.54 m and 7.50 m between the pivots are painted on the
  // photographed wagon, which runs on Y25 bogies of 1.80 m (assets/wagon-faccs/SOURCES.md)
  "proc-vehicle-faccs-hopper-wagon": { length: 12.54, axles: [-4.65, -2.85, 2.85, 4.65] },
  "proc-vehicle-falls-hopper-wagon": { length: 13.5, axles: [-5.3, -3.3, 2.8, 4.8] },
  "proc-vehicle-wap-hopper-wagon": { length: 13.5, axles: [-4.2, -2.2, 2.9, 4.9] },
};

describe("container, flat, sliding-wall and hopper wagons transferred from vlakosimdb", () => {
  it("are registered as rail wagons with stable ids, their references and parameters", () => {
    expect(FREIGHT_WAGONS.map((d) => d.id)).toEqual(Object.keys(MECHANICS));
    for (const d of FREIGHT_WAGONS) {
      expect(ALL_VEHICLES).toContain(d);
      expect(designSource(proceduralId(d.id))).toBe("freightWagons.ts");
      expect(d.catalog).toEqual(WAGON_CATALOG);
      for (const f of ["SOURCES.md", "PHOTOS.md"]) expect(fs.existsSync(new URL(`../assets/${d.references}/${f}`, import.meta.url)), `${d.id} ${f}`).toBe(true);
    }
    expect(values(HABIS_PARAMS)).toEqual(["tw1", "tw2"]);
    expect(values(FACCS_PARAMS)).toEqual(["cd", "viamont"]);
    expect(values(FALLS_PARAMS)).toEqual(["cd", "sd", "viamont"]);
    for (const p of [HABIS_PARAMS, FACCS_PARAMS, FALLS_PARAMS]) expect(p[0]!.name).toBe("livery");
    expect(design("proc-vehicle-hadgs-hopper-wagon").params).toBeUndefined();
    // no cargo parameter: the loads are hidden load parts (docs/models/loads.md)
    for (const id of ["proc-vehicle-sqns-container-wagon", "proc-vehicle-pao-flat-wagon", "proc-vehicle-wap-hopper-wagon"]) expect(design(id).params, id).toBeUndefined();
    const loads = (id: string) => design(id).build().loads()!.map((l) => l.commodities.join("+"));
    expect(loads("proc-vehicle-sqns-container-wagon")).toEqual(["goods+steel+lumber+cement+grain"]);
    expect(loads("proc-vehicle-pao-flat-wagon")).toEqual(["steel", "wood", "goods", "lumber", "cement"]);
    for (const id of ["proc-vehicle-faccs-hopper-wagon", "proc-vehicle-falls-hopper-wagon", "proc-vehicle-wap-hopper-wagon"]) expect(loads(id), id).toEqual(["coal", "iron-ore", "grain", "stone", "sand"]);
    expect(design("proc-vehicle-hadgs-hopper-wagon").build().loads()).toBeNull();
    // the liveries name the vlakosimdb folder each one comes from
    expect(FACCS_LIVERIES.map((l) => l.source)).toEqual(["n_faccs", "viamont_faccs"]);
    expect(FALLS_LIVERIES.map((l) => l.source)).toEqual(["n_falls", "sd_falls", "viamont_falls"]);
  });

  it("measures each design's default and each load against the native BMPs", () => {
    for (const t of FREIGHT_TRANSFERS) expect(ALL_TRANSFERS).toContain(t);
    for (const d of FREIGHT_WAGONS) {
      const defaults = paramCombinations(d.params)[0]!;
      expect(FREIGHT_TRANSFERS.some((t) => t.id === d.id && JSON.stringify(t.params ?? {}) === JSON.stringify(defaults)), d.id).toBe(true);
    }
    // the Sqns is compared empty and with its Maersk box
    expect(FREIGHT_TRANSFERS.filter((t) => t.id === "proc-vehicle-sqns-container-wagon").map((t) => t.load ?? "empty")).toEqual(["empty", "goods"]);
  });

  it.each(FREIGHT_TRANSFERS.map((t) => [t.key] as const))("%s matches the native BMP landmarks within their pixel tolerances", (key) => {
    const rows = coachComparison(key);
    expect(rows.length).toBe(readLandmarks(key).length);
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    for (const r of rows)
      for (let i = 0; i < 4; i++) expect(Math.abs(r.model[i]! - r.source[i]!), `${r.id} (${r.element}) component ${i}`).toBeLessThanOrEqual(r.tolerancePixels);
  });

  it.each(FREIGHT_WAGONS.flatMap((d) => sample(coverageCombinations(d.params, d.finishParams)).map((p) => [d.id, JSON.stringify(p)] as const)))(
    "%s %s builds inside the rail envelope and budget, without flicker",
    (id, params) => {
      const mesh = design(id).build(JSON.parse(params));
      const glb = mesh.toGlb(id, "vehicle");
      const s = glbStats(glb, { loads: true });
      expect(s.min[1]).toBeCloseTo(0, 5);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
      expect(s.min[2]).toBeCloseTo(-s.max[2], 5);
      expect(s.max[1]).toBeLessThanOrEqual(4.7);
      // the Sqns, the Pao, the Habis, the Hadgs, the Faccs, the Falls and the Wap are drawn from photographs (sqnsWagon.ts, paoWagon.ts, habisWagon.ts, hadgsWagon.ts, faccsHopper.ts, fallsHopper.ts, wapHopper.ts), up to a rail vehicle's own cap
      expect(mesh.budgetTriangleCount()).toBeLessThanOrEqual(/sqns|pao|habis|hadgs|faccs|falls|wap/.test(id) ? 16_000 : 8000);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      for (const l of mesh.loads() ?? []) expect(findCoplanarOverlaps(glb, undefined, { loads: l.commodities[0]! }), l.part).toEqual([]);
    },
  );

  it.each(Object.entries(MECHANICS))("%s keeps its length over buffers, its axle positions and 920 mm wheels on the rail", (id, want) => {
    for (const params of sample(paramCombinations(design(id).params))) {
      const mesh = design(id).build(params);
      const s = glbStats(mesh.toGlb(id, "vehicle"));
      expect(s.max[0] - s.min[0]).toBeCloseTo(want.length, 3);
      expect(s.max[0] + s.min[0]).toBeCloseTo(0, 3);
      const nodes = leaves(mesh.sourceTree(id, id).root);
      // each wheelset's first primitive is its axle
      const xs = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => Math.round(((n.min![0] + n.max![0]) / 2) * 100) / 100).sort((a, b) => a - b);
      expect(xs).toEqual(want.axles);
      const treads = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-[2-5]$/.test(n.id) && n.material === "steel" && n.max![1] - n.min![1] > 0.7);
      expect(treads).toHaveLength(8);
      for (const t of treads) {
        expect(t.min![1]).toBeCloseTo(0, 5);
        expect(Math.min(Math.abs(t.min![2]), Math.abs(t.max![2]))).toBeCloseTo(0.665, 4);
      }
    }
  });

  it("carries exactly its own load: nothing at rest, a 40 ft Maersk box on the Sqns's pins, a stack of tubes on the Pao", () => {
    const load = (id: string, commodity: string) => {
      const { json, bin } = parseGlb(design(id).build().toGlb(id));
      expect(collectTriangles(json, bin).some((t) => t.load), id).toBe(false);
      return collectTriangles(json, bin, { loads: commodity }).filter((t) => t.load && (commodity !== "goods" || t.material === "container")).flatMap((t) => t.p);
    };
    // the box's shell, without its frame and castings
    const box = load("proc-vehicle-sqns-container-wagon", "goods");
    const along = box.map((p) => p[0]);
    const up = box.map((p) => p[1]);
    expect(Math.max(...along) - Math.min(...along)).toBeCloseTo(12.192, 3);
    expect(Math.min(...up)).toBeCloseTo(1.303, 3);
    expect(Math.max(...up)).toBeCloseTo(1.3 + 2.591 - 0.003, 2);
    // the pins under the box's corner castings: the box ends over the 3.6 and 16.0 m pins
    expect(Math.min(...along) + 9.9).toBeGreaterThan(SQNS_PINS[1]!);
    expect(Math.max(...along) + 9.9).toBeLessThan(SQNS_PINS[5]! + 0.2);
    // the Pao's steel: nine tubes 0.7 m across, four, three and two high, over the deck from end to end (no longer the XML's thin bundle)
    const tubes = load("proc-vehicle-pao-flat-wagon", "steel");
    const ys = tubes.map((p) => p[1]);
    const xs = tubes.map((p) => p[0]);
    expect(Math.max(...ys)).toBeCloseTo(1.4 + 0.35 + 2 * 0.7 * Math.sqrt(3) / 2 + 0.35, 1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(13);
    expect(Math.max(...tubes.map((p) => Math.abs(p[2])))).toBeLessThanOrEqual(1.4 + 1e-6);
    const steel = design("proc-vehicle-pao-flat-wagon").build().loads()!.find((l) => l.commodities.includes("steel"))!;
    expect(steel.steps).toBe(9);
  });

  it("varies a livery's paint only: each livery builds the same faces in other colours", () => {
    for (const id of ["proc-vehicle-habis-sliding-wall-wagon", "proc-vehicle-faccs-hopper-wagon"]) {
      const [a, b] = paramCombinations(design(id).params).map((p) => design(id).build(p).sourceTree(id, id));
      const shape = (t: typeof a) => leaves(t!.root).filter((n) => !/viamont|cd-(left|right)-side-lettering/.test(n.id)).map((n) => [n.id, n.min, n.max]);
      expect(shape(b)).toEqual(shape(a));
      expect(b!.colors).not.toEqual(a!.colors);
    }
    // the Falls liveries share the body; SD and Viamont add the lower panels
    const falls = paramCombinations(FALLS_PARAMS).map((p) => leaves(design("proc-vehicle-falls-hopper-wagon").build(p).sourceTree("f", "f").root).filter((n) => n.id.startsWith("body/upper/") || n.id.startsWith("body/lower/")));
    expect(falls[1]!.map((n) => [n.id, n.min, n.max])).toEqual(falls[0]!.map((n) => [n.id, n.min, n.max]));
    expect(falls[2]!.map((n) => [n.id, n.min, n.max])).toEqual(falls[0]!.map((n) => [n.id, n.min, n.max]));
  });

  it("carry valid UIC running numbers the stroke font can paint, on both sides", () => {
    for (const [key, { number }] of Object.entries(FREIGHT_NUMBERS)) {
      expect(number, key).toMatch(/^\d{2} \d{2} \d{4} \d{3}-\d$/);
      expect(uicCheckDigit(number), `${key} ${number}`).toBe(Number(number.slice(-1)));
      expect(canStroke(number), key).toBe(true);
    }
    expect(canStroke("MAERSK") && canStroke("TRANSWAGGON") && canStroke("VIAMONT") && canStroke("MAV")).toBe(true);
    for (const t of FREIGHT_TRANSFERS) {
      const nodes = leaves(transferBuild(t).sourceTree(t.id, t.title).root).filter((n) => /running-number|number\//.test(n.id));
      const sides = new Set(nodes.map((n) => Math.sign(n.min![2] + n.max![2])));
      expect(sides, t.key).toEqual(new Set([-1, 1]));
    }
  });

  it("reads MAERSK and TRANSWAGGON from outside on both sides", () => {
    for (const [id, params, prefix] of [
      ["proc-vehicle-habis-sliding-wall-wagon", undefined, (s: string) => `body/${s}-side/name-plate/`],
    ] as const) {
      for (const side of ["right", "left"]) {
        const ink = tree(id, params).filter((n) => n.id.startsWith(prefix(side)) && n.material === "ink");
        expect(ink.length, `${id} ${side}`).toBe(1);
        // the letters lie a few millimetres off their face, on the outside
        const z = ink[0]!.min![2];
        expect(Math.sign(z)).toBe(side === "right" ? 1 : -1);
        expect(ink[0]!.max![2]).toBeCloseTo(z, 6);
      }
    }
    // the Maersk box's lettering, in the Sqns's load part: one plane a side, facing out
    const { json, bin } = parseGlb(design("proc-vehicle-sqns-container-wagon").build().toGlb("sqns"));
    const ink = collectTriangles(json, bin, { loads: "goods" }).filter((t) => t.load && t.material === "ink");
    for (const sd of [1, -1]) {
      const side = ink.filter((t) => Math.sign(t.p[0][2]) === sd);
      expect(side.length).toBeGreaterThan(0);
      const zs = side.flatMap((t) => t.p.map((p) => p[2]));
      expect(Math.max(...zs) - Math.min(...zs)).toBeLessThan(1e-6);
      for (const t of side) expect(Math.sign(t.n[0][2])).toBe(sd);
    }
  });

  it("builds the JT7 clip solid of convex views and refuses a concave one", () => {
    const faces = clipSolidFaces({ section: [[-1, 0], [1, 0], [1, 2], [-1, 2]], elevation: [[0, 0], [4, 0], [4, 2], [0, 2]] });
    expect(faces).toHaveLength(6);
    // an elevation with a chamfered top corner adds one face
    expect(clipSolidFaces({ section: [[-1, 0], [1, 0], [1, 2], [-1, 2]], elevation: [[0, 0], [4, 0], [4, 1.5], [3.5, 2], [0, 2]] })).toHaveLength(7);
    // the Faccs elevation as the XML gives it flares outward: concave
    expect(() => clipSolidFaces({ elevation: [[3.3, 2.1], [2.0, 3.9], [2.1, 4.2], [10.7, 4.2], [10.8, 3.9], [9.5, 2.1], [9.2, 1.2], [3.6, 1.2]] })).toThrow(/not convex/);
  });
});
