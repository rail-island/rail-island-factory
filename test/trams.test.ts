import { proceduralId } from "../generator/modelId.ts";
// The trams and the metro car transferred from vlakosimdb (generator/trams.ts,
// generator/metro.ts, generator/tramKit.ts): every parameter combination in the
// rail envelope, the published dimensions the drawings are mapped onto, one
// raised pantograph per tram, the articulated trams' sections and joints, and
// the native landmarks. See docs/models/trams.md.

import { describe, expect, it } from "vitest";
import { paramCombinations, resolveParams } from "../generator/design.ts";
import { ALL_VEHICLES, DESIGNS } from "../generator/generate.ts";
import { GT4_BOGIES, GT4_MAP, KT4_BOGIES, KT4_MAP, KT8_BOGIES, KT8_MAP, T3_MAP, T6_MAP, TRAM_CATALOG, TRAM_DESIGNS, TRAM_WIRE } from "../generator/trams.ts";
import { METRO_CATALOG, METRO_DESIGNS, METRO_MAP, METRO_PIVOTS } from "../generator/metro.ts";
import { TRAM_TRANSFERS, tramComparison, worstTramPixels } from "../generator/tramComparison.ts";
import { meanAbsoluteError } from "../generator/csdCoachComparison.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { glbStats } from "../generator/glbStats.ts";
import { parseGlb } from "../generator/glbParse.ts";
import { poseGlb } from "../generator/glbPose.ts";
import { DOOR_POCKET_IN, DOOR_SAMPLES } from "../generator/doors.ts";
import { Tram } from "../generator/tramKit.ts";
import { tramTriangleBudget } from "../generator/worldTramKit.ts";
import { collectTriangles, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type TreeNode } from "../generator/sourceTree.ts";
import type { ParamValues } from "../generator/design.ts";
import { sample } from "./catalogCache";

const DESIGNS_HERE = [...TRAM_DESIGNS, ...METRO_DESIGNS];
const COMBOS = DESIGNS_HERE.flatMap((d) => sample(paramCombinations(d.params)).map((p) => ({ d, p, label: `${d.id} ${JSON.stringify(p)}` })));

const walk = (n: TreeNode): TreeNode[] => (isLeaf(n) ? [n] : [n, ...n.children.flatMap(walk)]);
type Box = { min: number[]; max: number[] };
/** The union extent of the tree nodes whose ids match `test`. */
function extent(id: string, test: (nodeId: string) => boolean, params?: ParamValues): Box {
  const tree = DESIGNS.get(proceduralId(id))!.build(params).sourceTree(id, id);
  const nodes = walk(tree.root).filter((n) => test(n.id) && n.min && n.max);
  if (!nodes.length) throw new Error(`${id}: nothing matches`);
  return {
    min: [0, 1, 2].map((k) => Math.min(...nodes.map((n) => n.min![k]!))),
    max: [0, 1, 2].map((k) => Math.max(...nodes.map((n) => n.max![k]!))),
  };
}
const centreX = (b: Box) => (b.min[0]! + b.max[0]!) / 2;

describe("the tram and metro designs", () => {
  it("are registered rail vehicles with stable ids and their defaults", () => {
    expect(TRAM_DESIGNS.map((d) => d.id)).toEqual(["proc-vehicle-tatra-t3", "proc-vehicle-tatra-t6", "proc-vehicle-tatra-kt8", "proc-vehicle-tatra-kt4", "proc-vehicle-kvag-gt4"]);
    expect(METRO_DESIGNS.map((d) => d.id)).toEqual(["proc-vehicle-metro-81-71"]);
    for (const d of TRAM_DESIGNS) expect(d.catalog).toBe(TRAM_CATALOG);
    expect(METRO_DESIGNS[0]!.catalog).toBe(METRO_CATALOG);
    for (const d of DESIGNS_HERE) {
      expect(ALL_VEHICLES).toContain(d);
      expect(d.catalog?.category).toBe("Rail vehicles");
      expect(d.references).toBeTruthy();
    }
    const params = (id: string) => resolveParams(DESIGNS.get(proceduralId(id))!.params ?? []);
    expect(params("proc-vehicle-tatra-t3")).toEqual({ variant: "t3", livery: "standard" });
    expect(DESIGNS.get(proceduralId("proc-vehicle-tatra-t3"))!.params![0]!.values.map((v) => v.value)).toEqual(["t3", "t3su", "t3sucs", "t3m", "t3g", "t3m04", "t3rpv", "t3prototype", "variolf"]);
    expect(DESIGNS.get(proceduralId("proc-vehicle-tatra-t3"))!.params![1]!.values.map((v) => v.value)).toEqual(["standard", "prague", "liberec", "brno", "ostrava"]);
    expect(params("proc-vehicle-tatra-kt8")).toEqual({ livery: "redWhite" });
    expect(DESIGNS.get(proceduralId("proc-vehicle-tatra-kt8"))!.params![0]!.values.map((v) => v.value)).toEqual(["redWhite", "red", "modern"]);
    expect(params("proc-vehicle-metro-81-71")).toEqual({ unit: "headCar", livery: "prague" });
    expect(DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.params![0]!.values.map((v) => v.value)).toEqual(["headCar", "middleCar"]);
    expect(DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.params![1]!.values.map((v) => v.value)).toEqual(["prague", "budapest"]);
    expect(DESIGNS.get(proceduralId("proc-vehicle-tatra-t6"))!.params).toBeUndefined();
  });

  it.each(COMBOS.map((c) => [c.label, c] as const))("%s builds on its wheels, inside the rail envelope and budget, without flicker", (_, { d, p }) => {
    const m = d.build(p);
    const glb = m.toGlb(d.id);
    const s = glbStats(glb);
    expect(s.min[1]).toBeCloseTo(0, 5);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    // centred across, but for the single-sided doors standing a few millimetres proud
    expect(Math.abs(s.min[2] + s.max[2])).toBeLessThan(0.03);
    expect(s.max[0] - s.min[0]).toBeGreaterThan(2 * (s.max[2] - s.min[2]));
    expect(s.max[1]).toBeLessThanOrEqual(6.5);
    // a tram's budget: 10,000 for one body and 5,000 more a joint (exterior); the metro car a rail vehicle's 16,000
    if (METRO_DESIGNS.includes(d)) expect(s.triangles).toBeLessThanOrEqual(16_000);
    else expect(m.triangleCount() - m.interiorTriangleCount()).toBeLessThanOrEqual(tramTriangleBudget(m.rig?.sections?.length ?? 1));
    const fixed = walk(m.sourceTree(d.id, d.title).root).filter((n) => isLeaf(n) && n.max && !/(^|\/)roof-equipment\/pantographs(\/|$)/.test(n.id));
    expect(Math.max(...fixed.map((n) => n.max![1]))).toBeLessThanOrEqual(4.7);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});

describe("the published dimensions", () => {
  const body = (id: string, params?: ParamValues) => extent(id, (n) => /^(section\d\/)?body$/.test(n), params);
  const bogies = (id: string, params?: ParamValues) => {
    const tree = DESIGNS.get(proceduralId(id))!.build(params).sourceTree(id, id);
    return walk(tree.root).filter((n) => /running-gear\/bogie(-\d)?$/.test(n.id)).map((n) => centreX(n as Box)).sort((a, b) => b - a);
  };

  it("maps the T3 onto 14.0 m by 2.5 m, 3.05 m high, its bogie pivots 6.4 m apart", () => {
    const b = body("proc-vehicle-tatra-t3");
    expect(b.max[0]! - b.min[0]!).toBeCloseTo(14.0, 1);
    expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.5, 2);
    expect(b.max[1]!).toBeCloseTo(3.05, 2);
    const [f, r] = bogies("proc-vehicle-tatra-t3");
    expect(f! - r!).toBeCloseTo(6.4, 1);
    expect(T3_MAP.kx).toBeCloseTo(14.0 / 14.8, 9);
  });

  it("maps the Vario LF onto its type drawing: 15.1 m by 2.48 m, 3.085 m high, bogie centres 7.5 m apart, 16.2 m over the couplers", () => {
    const p = { variant: "variolf" };
    const b = body("proc-vehicle-tatra-t3", p);
    expect(b.max[0]! - b.min[0]!).toBeCloseTo(15.1, 1);
    expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.48, 2);
    expect(b.max[1]!).toBeCloseTo(3.085, 2);
    const [f, r] = bogies("proc-vehicle-tatra-t3", p);
    expect(f! - r!).toBeCloseTo(7.5, 2);
    // 3.8 m overhang at each end
    expect(b.max[0]! - f!).toBeCloseTo(3.8, 1);
    expect(r! - b.min[0]!).toBeCloseTo(3.8, 1);
    const all = extent("proc-vehicle-tatra-t3", () => true, p);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(16.2, 1);
  });

  it("keeps the T3 variants on one body, the prototype's ends blunter", () => {
    const t3 = body("proc-vehicle-tatra-t3", { variant: "t3" });
    const t3m = body("proc-vehicle-tatra-t3", { variant: "t3m" });
    expect(t3m).toEqual(t3);
    const front = (variant: string) => extent("proc-vehicle-tatra-t3", (n) => n === "body/front-cab", { variant });
    expect(front("t3prototype").max[2]!).toBeGreaterThan(front("t3").max[2]!);
  });

  it("keeps the rebuilt and export T3 variants on the T3 body", () => {
    const t3 = body("proc-vehicle-tatra-t3", { variant: "t3" });
    for (const variant of ["t3su", "t3sucs", "t3g", "t3m04", "t3rpv"]) expect(body("proc-vehicle-tatra-t3", { variant })).toEqual(t3);
  });

  it("maps the T6A5 onto 14.7 m by 2.5 m and 3.165 m", () => {
    const b = body("proc-vehicle-tatra-t6");
    expect(b.max[0]! - b.min[0]!).toBeCloseTo(14.7, 1);
    expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.5, 2);
    expect(b.max[1]!).toBeCloseTo(3.165, 2);
    expect(T6_MAP.ky).toBeCloseTo(3.165 / 3.5, 9);
  });

  it("maps the KT8D5 onto 30.3 m over its three bodies, 2.48 m wide, on four bogies", () => {
    const b = body("proc-vehicle-tatra-kt8");
    expect(b.max[0]! - b.min[0]!).toBeCloseTo(30.3, 1);
    expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.48, 2);
    expect(b.max[1]!).toBeCloseTo(3.145, 2);
    const xs = bogies("proc-vehicle-tatra-kt8");
    expect(xs).toHaveLength(4);
    xs.forEach((x, i) => expect(x).toBeCloseTo((KT8_MAP.c - KT8_BOGIES[i]!) * KT8_MAP.kx, 2));
  });

  it("maps the KT4 onto 18.11 m and 2.2 m, a bogie under each section", () => {
    const b = body("proc-vehicle-tatra-kt4");
    expect(b.max[0]! - b.min[0]!).toBeCloseTo(18.11, 1);
    expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.2, 2);
    const xs = bogies("proc-vehicle-tatra-kt4");
    xs.forEach((x, i) => expect(x).toBeCloseTo((KT4_MAP.c - KT4_BOGIES[i]!) * KT4_MAP.kx, 2));
  });

  it("gives the GT4 18.8 m over the couplings, 2.2 m width and 10.0 m between the bogie pivots", () => {
    const s = glbStats(DESIGNS.get(proceduralId("proc-vehicle-kvag-gt4"))!.build().toGlb("gt4"));
    expect(s.max[0] - s.min[0]).toBeCloseTo(18.8, 1);
    expect(body("proc-vehicle-kvag-gt4").max[2]! * 2).toBeCloseTo(2.2, 2);
    const [f, r] = bogies("proc-vehicle-kvag-gt4");
    expect(f! - r!).toBeCloseTo(10.0, 1);
    expect((GT4_BOGIES[1]! - GT4_BOGIES[0]!) * GT4_MAP.kx).toBeCloseTo(10.0, 1);
  });

  it("gives the 81-71 19.21 m over the couplers, 2.7 m width, 12.6 m between the bogie pivots, for both cars", () => {
    for (const unit of ["headCar", "middleCar"]) {
      const s = glbStats(DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.build({ unit }).toGlb("metro"));
      expect(s.max[0] - s.min[0]).toBeCloseTo(unit === "headCar" ? 19.21 : 19.21 * 19.8 / 20, 1);
      const b = body("proc-vehicle-metro-81-71", { unit });
      expect(b.max[2]! - b.min[2]!).toBeCloseTo(2.7, 2);
      expect(b.max[1]!).toBeCloseTo(3.65, 2);
      const tree = DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.build({ unit }).sourceTree("m", "m");
      const xs = walk(tree.root).filter((n) => /running-gear\/bogie-\d$/.test(n.id)).map((n) => centreX(n as Box));
      expect(Math.abs(xs[0]! - xs[1]!)).toBeCloseTo(METRO_PIVOTS, 2);
    }
  });

  it("slides the 81-71's door leaves into the wall, never out over the side", () => {
    // regression: the leaves stepped out and slid over the body like plug doors
    for (const unit of ["headCar", "middleCar"]) {
      const glb = DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.build({ unit }).toGlb("metro");
      const clip = (parseGlb(glb).json as unknown as { animations: Array<{ name: string }> }).animations.findIndex((a) => a.name === "doors-right");
      expect(clip).toBeGreaterThanOrEqual(0);
      const leafZ = (k: number) => {
        const { json, bin } = parseGlb(poseGlb(glb, k, clip));
        const zs = collectTriangles(json, bin).filter((t) => t.material === "doorRed").flatMap((t) => t.p.map((q) => q[2])).filter((z) => z > 0);
        return Math.max(...zs);
      };
      const shut = leafZ(0);
      for (let k = 1; k <= DOOR_SAMPLES; k++) expect(leafZ(k)).toBeLessThanOrEqual(shut + 1e-6);
      expect(leafZ(DOOR_SAMPLES)).toBeCloseTo(shut - DOOR_POCKET_IN, 3);
    }
  });

  it("rounds a window's corners on the skin, inside its box", () => {
    const t = new Tram({}, METRO_MAP);
    const v = t.vol("saloon", [[-1.5, 0.7], [1.5, 0.7], [1.5, 3.1], [-1.5, 3.1]], { plan: [[0, 1.5], [20, 1.5]] }, 0, 20, [[0, 3.1, "roof"]]);
    const b = { x0: 1, x1: 2, y0: 2, y1: 2.8 };
    t.roundPanel(v, "frame", 1, b, 0.14, 0.012, 0.04);
    const p = t.m.positions();
    const pts = Array.from({ length: p.length / 3 }, (_, i) => [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!]);
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(b.x0 - 1e-9);
      expect(x).toBeLessThanOrEqual(b.x1 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(b.y0 - 1e-9);
      expect(y).toBeLessThanOrEqual(b.y1 + 1e-9);
      // no point stands in a corner the arc cuts away
      const [dx, dy] = [Math.min(x - b.x0, b.x1 - x), Math.min(y - b.y0, b.y1 - y)];
      if (dx < 0.14 && dy < 0.14) expect(Math.hypot(0.14 - dx, 0.14 - dy)).toBeLessThanOrEqual(0.14 + 1e-9);
    }
    // the face 12 mm proud of the skin, the back 40 mm in
    expect(Math.max(...pts.map((q) => q[2]!))).toBeCloseTo(1.5 * METRO_MAP.kz + 0.012, 9);
    expect(Math.min(...pts.map((q) => q[2]!))).toBeCloseTo(1.5 * METRO_MAP.kz - 0.028, 9);
  });

  it("puts every wheel on standard gauge", () => {
    for (const d of DESIGNS_HERE) {
      const tree = d.build().sourceTree(d.id, d.title);
      const wheels = walk(tree.root).filter((n) => /\/wheelset(-2)?$/.test(n.id));
      expect(wheels.length).toBeGreaterThan(0);
      for (const w of wheels) {
        // the tyres stand 0.665..0.8 m either side: 1.435 m gauge with the flanges inside
        expect(w.max![2]).toBeGreaterThanOrEqual(0.8);
        expect(w.max![2]).toBeLessThanOrEqual(1.03);
        expect(w.min![1]).toBeCloseTo(0, 6);
      }
    }
  });
});

describe("the T3 variants and liveries", () => {
  const T3 = "proc-vehicle-tatra-t3";
  const glb = (p: ParamValues) => Buffer.from(DESIGNS.get(proceduralId(T3))!.build(p).toGlb(T3)).toString("base64");
  const ids = (p: ParamValues) => walk(DESIGNS.get(proceduralId(T3))!.build(p).sourceTree(T3, T3).root).map((n) => n.id);
  const T3_ROUTE_PLATE = ["t3", "t3su", "t3sucs", "t3m", "t3g"];

  it("paints the shipped T3 and T3M in Prague's livery as their standard paint", () => {
    expect(glb({ variant: "t3", livery: "prague" })).toBe(glb({ variant: "t3" }));
    expect(glb({ variant: "t3m", livery: "prague" })).toBe(glb({ variant: "t3m" }));
  });

  // Regression: the headlights and the route-number plate sat half inside the sloped
  // bow, so the game showed half a lamp and half a number. Seen straight from ahead,
  // every point of each lens is the first thing a ray meets, and the plate's number or the
  // display's text shows. The plate is painted board, no lamp.
  it.each(["t3", "t3su", "t3sucs", "t3m", "t3g", "t3m04", "t3rpv", "t3prototype", "variolf"])("shows the whole of %s's headlights and route number", (variant) => {
    const m = DESIGNS.get(proceduralId(T3))!.build({ variant });
    const { json, bin } = parseGlb(m.toGlb(T3));
    const tris = collectTriangles(json, bin);
    const midX = m.lamps()!.midX;
    // the nearest triangle a ray along -x from far ahead meets at (y, z)
    const firstHit = (y: number, z: number): string | undefined => {
      let best = -Infinity;
      let hit: string | undefined;
      for (const t of tris) {
        const [a, b, c] = t.p;
        // the triangle's projection on the y-z plane, barycentric
        const d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
        if (Math.abs(d) < 1e-12) continue;
        const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / d;
        const w = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / d;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const x = a[0] + u * (b[0] - a[0]) + w * (c[0] - a[0]);
        if (x > best) [best, hit] = [x, t.material];
      }
      return hit;
    };
    const front = tris.filter((t) => t.material === "lampHead" && t.p.every((q) => q[0] > midX));
    const [board, ink] = T3_ROUTE_PLATE.includes(variant) ? (variant === "t3g" ? ["brWhite", "marking"] : ["routeBlue", "white"]) : ["display", variant === "t3prototype" ? "white" : "ledYellow"];
    const seen = new Set<string | undefined>();
    for (let y = 2.68; y < 2.94; y += 0.01) for (let z = -0.24; z <= 0.24; z += 0.01) seen.add(firstHit(y, z));
    expect(seen).toContain(board);
    expect(seen).toContain(ink);
    const groups = new Map<string, Tri[]>();
    for (const t of front) {
      const cz = (t.p[0][2] + t.p[1][2] + t.p[2][2]) / 3;
      const key = Math.abs(cz) < 0.35 ? "middle" : cz < 0 ? "left" : "right";
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }
    expect([...groups.keys()].sort()).toEqual(["left", "right"]);
    for (const [key, g] of groups) {
      const ps = g.flatMap((t) => t.p);
      const [y0, y1] = [Math.min(...ps.map((q) => q[1])), Math.max(...ps.map((q) => q[1]))];
      const [z0, z1] = [Math.min(...ps.map((q) => q[2])), Math.max(...ps.map((q) => q[2]))];
      const [cy, cz, hy, hz] = [(y0 + y1) / 2, (z0 + z1) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
      // the centre and points 60 % of the way to the rim, above, below and to each side
      for (const [dy, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const)
        expect(firstHit(cy + dy * hy, cz + dz * hz), `${key} at ${dy},${dz}`).toBe("lampHead");
    }
  });

  it("gives every variant its own paint in each operator's livery", () => {
    for (const variant of ["t3", "t3su", "t3sucs", "t3g", "t3m04", "t3rpv", "variolf"]) {
      const all = ["prague", "liberec", "brno", "ostrava"].map((livery) => glb({ variant, livery }));
      expect(new Set(all).size).toBe(4);
    }
  });

  it("gives the two-door T3SU no middle door and the others three", () => {
    const doors = (variant: string) => ids({ variant }).filter((n) => /^right-side\/doors\/door-\d+$/.test(n)).length;
    expect(doors("t3su")).toBe(2);
    for (const variant of ["t3", "t3sucs", "t3g", "t3m04", "t3rpv", "variolf"]) expect(doors(variant)).toBe(3);
  });

  it("sets the Vario LF's middle door at the low floor, lower than its end doors", () => {
    const door = (i: number) => extent(T3, (n) => n === `right-side/doors/door-${i}`, { variant: "variolf" });
    const [front, middle, rear] = [door(1), door(2), door(3)];
    expect(middle.min[1]!).toBeLessThan(front.min[1]! - 0.03);
    expect(middle.min[1]!).toBeLessThan(rear.min[1]! - 0.03);
    // the middle door stands between the bogies, on the low floor's underside (0.215 m)
    const body = extent(T3, (n) => n === "body/saloon", { variant: "variolf" });
    expect(body.min[1]!).toBeCloseTo(0.215, 2);
  });

  it("carries the rebuilds' roof equipment: the T3G's thyristor boxes, the T3M.04's and T3R.PV's container ahead of a single arm", () => {
    expect(ids({ variant: "t3g" })).toEqual(expect.arrayContaining(["roof-equipment/thyristor-container", "roof-equipment/control-box"]));
    for (const variant of ["t3m04", "t3rpv"]) {
      expect(ids({ variant })).toContain("roof-equipment/equipment-container");
      const container = extent(T3, (n) => n === "roof-equipment/equipment-container", { variant });
      const pantograph = extent(T3, (n) => n === "roof-equipment/pantographs/pantograph", { variant });
      expect(container.min[0]!).toBeGreaterThan(pantograph.max[0]!);
      // a single arm stands to one side of its collector; a diamond is symmetric about it
      const collector = extent(T3, (n) => n === "roof-equipment/pantographs/pantograph/collector", { variant });
      expect(Math.abs(centreX(pantograph) - centreX(collector))).toBeGreaterThan(0.3);
    }
    for (const variant of ["t3", "t3su", "t3sucs"]) expect(ids({ variant }).some((n) => /container/.test(n))).toBe(false);
  });
});

describe("the pantographs", () => {
  /** Each pantograph scope's collector height. */
  const collectors = (id: string, params?: ParamValues) => {
    const tree = DESIGNS.get(proceduralId(id))!.build(params).sourceTree(id, id);
    return walk(tree.root)
      .filter((n) => /roof-equipment\/pantographs\/[^/]+$/.test(n.id))
      .map((n) => ({ id: n.id, head: extent(id, (x) => x === n.id + "/collector", params).max[1]! }));
  };

  it.each(TRAM_DESIGNS.flatMap((d) => sample(paramCombinations(d.params)).map((p) => [`${d.id} ${JSON.stringify(p)}`, d.id, p] as const)))(
    "%s raises exactly one collector to the wire", (_, id, p) => {
      const heads = collectors(id, p);
      const raised = heads.filter((h) => h.head > 5);
      expect(raised).toHaveLength(1);
      expect(Math.abs(raised[0]!.head - TRAM_WIRE)).toBeLessThan(0.02);
      // a second collector (the KT8D5's rear one) is folded down on its roof, as low
      // as its fixed frames allow (tramKit diamondFolded), and well below the raised one
      for (const h of heads.filter((x) => x.head <= 5)) {
        expect(h.head).toBeLessThan(4.2);
        expect(raised[0]!.head - h.head).toBeGreaterThan(1.2);
      }
      expect(heads.length).toBe(id === "proc-vehicle-tatra-kt8" ? 2 : 1);
    },
  );

  it("leaves the metro car without one: it runs on a third rail", () => {
    const tree = DESIGNS.get(proceduralId("proc-vehicle-metro-81-71"))!.build().sourceTree("m", "m");
    expect(walk(tree.root).some((n) => n.id.includes("pantograph"))).toBe(false);
    expect(walk(tree.root).filter((n) => n.id.endsWith("current-collectors"))).toHaveLength(2);
  });
});

describe("the direction indicators", () => {
  // Amber indicators where the real trams carry them (docs/models/trams.md): the game
  // splits the indicator lenses per triangle, front from rear at the lamps' midX and
  // left (z < 0) from right (z > 0), so each lens sits clearly on its own side and end.
  it.each(TRAM_DESIGNS.flatMap((d) => sample(paramCombinations(d.params)).map((p) => [`${d.id} ${JSON.stringify(p)}`, d, p] as const)))(
    "%s blinks on both sides at both ends", (_, d, p) => {
      const m = d.build(p);
      const lamps = m.lamps()!;
      expect(lamps.materials.lampAmber?.role).toBe("indicator");
      const { json, bin } = parseGlb(m.toGlb(d.id));
      expect((json.scenes![0] as { extras?: { lamps?: unknown } }).extras?.lamps).toEqual(lamps);
      const lens = collectTriangles(json, bin).filter((f) => f.material === "lampAmber");
      const quadrants = new Map<string, number>();
      for (const f of lens) {
        const cx = (f.p[0][0] + f.p[1][0] + f.p[2][0]) / 3;
        const cz = (f.p[0][2] + f.p[1][2] + f.p[2][2]) / 3;
        // no lens near or across the centre line, none near the middle of the length
        for (const v of f.p) {
          expect(Math.sign(v[2])).toBe(Math.sign(cz));
          expect(Math.abs(v[2])).toBeGreaterThan(0.5);
        }
        expect(Math.abs(cx - lamps.midX)).toBeGreaterThan(2);
        const key = `${cx >= lamps.midX ? "front" : "rear"} ${cz < 0 ? "left" : "right"}`;
        quadrants.set(key, (quadrants.get(key) ?? 0) + 1);
      }
      expect([...quadrants.keys()].sort()).toEqual(["front left", "front right", "rear left", "rear right"]);
      // mirror images: as many lens triangles on each side of each end
      expect(quadrants.get("front left")).toBe(quadrants.get("front right"));
      expect(quadrants.get("rear left")).toBe(quadrants.get("rear right"));
    },
  );

  it("puts them where the photographs show them", () => {
    const scopes = (id: string) => walk(DESIGNS.get(proceduralId(id))!.build().sourceTree(id, id).root).filter((n) => isLeaf(n) && /indicator/.test(n.id)).map((n) => n.id);
    // cab-corner clusters only on the rigid T3 and T6A5 and on the KT4
    for (const id of ["proc-vehicle-tatra-t3", "proc-vehicle-tatra-t6", "proc-vehicle-tatra-kt4"]) {
      const ids = scopes(id);
      expect(ids.length).toBeGreaterThan(0);
      expect(ids.every((n) => /(front|rear)-end\/indicators/.test(n))).toBe(true);
    }
    // the KT8D5: the corner clusters at both cabs and a side repeater on each outer section
    const kt8 = scopes("proc-vehicle-tatra-kt8");
    expect(kt8.some((n) => /^section0\/front-end\/indicators/.test(n))).toBe(true);
    expect(kt8.some((n) => /^section2\/rear-end\/indicators/.test(n))).toBe(true);
    for (const s of ["section0", "section2"]) for (const side of ["left", "right"]) expect(kt8.some((n) => n.startsWith(`${s}/${side}-side/indicator`))).toBe(true);
    expect(kt8.some((n) => n.startsWith("section1/"))).toBe(false);
    // the GT4: side repeaters only, one a side on each section, none on its ends
    const gt4 = scopes("proc-vehicle-kvag-gt4");
    expect(gt4.length).toBeGreaterThan(0);
    expect(gt4.every((n) => /^section[01]\/(left|right)-side\/indicator/.test(n))).toBe(true);
  });
});

describe("the articulated trams", () => {
  const cases = [
    ["proc-vehicle-tatra-kt8", 3, [[0], [1, 2], [3]]],
    ["proc-vehicle-tatra-kt4", 2, [[0], [1]]],
    ["proc-vehicle-kvag-gt4", 2, [[0], [1]]],
  ] as const;

  it.each(cases)("%s is %i sections and their joints, each bogie riding its own section", (id, n, owners) => {
    const m = DESIGNS.get(proceduralId(id))!.build();
    const rig = m.rig!;
    expect(rig.steer).toBeUndefined();
    expect(rig.sections!.map((s) => s.node)).toEqual(Array.from({ length: n }, (_, i) => `section${i}`));
    expect(rig.joints!.map((j) => j.node)).toEqual(Array.from({ length: n - 1 }, (_, i) => `joint${i}`));
    const { json } = parseGlb(m.toGlb(id));
    const nodes = (json.nodes as Array<{ name: string }>).map((x) => x.name);
    for (const s of rig.sections!) expect(nodes).toContain(s.node);
    const tree = m.sourceTree(id, id);
    const bogieOwners = walk(tree.root).filter((x) => /running-gear\/bogie(-\d)?$/.test(x.id)).map((x) => Number(x.id.match(/^section(\d)/)![1]));
    const expected = owners.flatMap((list, i) => list.map(() => i));
    expect(bogieOwners).toEqual(expected);
    // every hinge sits in the middle of its gap, the joint spanning the gap exactly
    rig.joints!.forEach((j, i) => {
      const pivot = rig.sections![i + 1]!.pivot;
      expect(pivot[0]).toBeCloseTo((j.front + j.rear) / 2, 9);
      expect(j.front).toBeGreaterThan(j.rear);
      const ahead = extent(id, (x) => x === `section${i}/body`);
      const behind = extent(id, (x) => x === `section${i + 1}/body`);
      expect(j.front).toBeCloseTo(ahead.min[0]!, 2);
      expect(j.rear).toBeCloseTo(behind.max[0]!, 2);
    });
  });
});

describe("the native comparison", () => {
  it.each(TRAM_TRANSFERS.map((t) => [t.key] as const))("%s keeps its windows and doors on their native boxes", (key) => {
    const rows = tramComparison(key);
    // the GT4's drawing is a rigid 14 m car; the model is the photographed Stuttgart GT4, whose
    // windows and doors all lie elsewhere (assets/gt4/SOURCES.md), so no row is held to a box
    if (key === "tram_kvag_gt4") {
      expect(rows.length).toBe(13);
      expect(rows.filter((r) => /^(window|door|windscreen)/.test(r.element)).every((r) => /moved deliberately/.test(r.uncertainty))).toBe(true);
      return;
    }
    expect(rows.length).toBeGreaterThanOrEqual(15);
    const exact = rows.filter((r) => /^(window|door|left window|end window|cab door)/.test(r.element) && !/moved deliberately/.test(r.uncertainty));
    expect(exact.length).toBeGreaterThanOrEqual(4);
    for (const r of exact) expect(worstTramPixels(r), `${key} ${r.id}`).toBeLessThanOrEqual(r.tolerancePixels);
  });

  it("holds the recorded mean absolute errors", () => {
    // the 81-71's cab front follows the photographs, not its drawing: three panes in the
    // dark mask, the lamps raised onto its foot, the cab door further forward (assets/metro-81-71/COMPARISON.md)
    // the T3: its nose follows the type drawing's plan (assets/tatra-t3/drawing-t3r-type-plan.png), so the cab is narrower than
    // the end BMP's canvas-wide windscreen and belt, whose widths the drawing does not measure;
    // its rear window curves as the drawing's side view shows, not in the XML's straight rake;
    // and its ends are curved surfaces, so the saloon's belt starts 2 px further in
    // the GT4 is the photographed articulated car, the drawing a rigid one (assets/gt4/SOURCES.md):
    // its figure only records the distance
    // the T6A5 and KT8D5: their raked faces and belts follow the photographs, the windscreen between
    // its corner posts and the face narrower than the end BMP's canvas (docs/models/recognisable-trams.md)
    const limits: Record<string, number> = { tram_ckd_t3: 1.95, tram_ckd_t6: 2.0, tram_ckd_kt8: 1.65, tram_ckd_kt4: 2.65, tram_kvag_gt4: 5.95, "m_mmz_81-71l": 1.75 };
    for (const t of TRAM_TRANSFERS) expect(meanAbsoluteError(tramComparison(t.key)), t.key).toBeLessThanOrEqual(limits[t.key]!);
  });

  it("matches the T3's belt, the KT8D5's middle body and the 81-71's doors to the pixel", () => {
    const row = (key: string, id: string) => tramComparison(key).find((r) => r.id === id)!;
    // the belt's height; its length is the saloon's, between the ends' curved surfaces
    const belt = row("tram_ckd_t3", "belt");
    expect(Math.abs(belt.model[1]! - belt.source[1]!)).toBeLessThan(0.6);
    expect(Math.abs(belt.model[1]! + belt.model[3]! - belt.source[1]! - belt.source[3]!)).toBeLessThan(0.6);
    expect(worstTramPixels(belt)).toBeLessThan(2);
    expect(worstTramPixels(row("tram_ckd_kt8", "bodyB"))).toBeLessThanOrEqual(1);
    // (its cab door stands where the photographs show it: assets/metro-81-71/COMPARISON.md)
    for (const d of ["d1", "d2", "d3", "d4"]) expect(worstTramPixels(row("m_mmz_81-71l", d))).toBeLessThan(0.1);
  });
});
