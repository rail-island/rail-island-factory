// The older Czech electric units: the CD 451 (generator/emu451.ts), the CD 460
// (generator/emu460.ts) and the CD 470 double-deck prototype (generator/emu470.ts).
// See docs/models/czech-emus-classic.md.
import { describe, expect, it } from "vitest";
import { paramCombinations, type ParamValues } from "../generator/design";
import { cd451, CD451_PARAMS, EMU451_DESIGNS, K_X as K_X_451, length451, number451, NUMBERS_451 } from "../generator/emu451";
import { cd460, CD460_PARAMS, CARS_460, EMU460_DESIGNS, length460, number460, raised460 } from "../generator/emu460";
import { cd470, CD470_PARAMS, EMU470_DESIGNS, K_X as K_X_470, length470, NUMBERS_470 } from "../generator/emu470";
import { tractionCheckDigit } from "../generator/emuParts";
import { emuComparison, EMU_TRANSFERS } from "../generator/emuComparison";
import { glbStats } from "../generator/glbStats";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { MeshBuilder } from "../generator/meshBuilder";
import { sample } from "./catalogCache";
import { cd451Lod, cd451Train } from "../generator/emu451";
import { cd460Lod, cd460Train } from "../generator/emu460";
import { lodBudget as trainLodBudget } from "../generator/emuClassicTrain";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { buildLodModel } from "../generator/lodModel";

function leaves(n: TreeNode): LeafNode[] {
  return isLeaf(n) ? [n] : n.children.flatMap(leaves);
}

function built(mesh: MeshBuilder, id: string) {
  return { stats: glbStats(mesh.toGlb(id)), nodes: leaves(mesh.sourceTree(id, id).root) };
}

/** The x centre of every wheelset's axle (its first sweep), ascending. */
function axles(nodes: LeafNode[]): number[] {
  return nodes
    .filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id))
    .map((n) => Math.round(((n.min![0] + n.max![0]) / 2) * 1000) / 1000)
    .sort((a, b) => a - b);
}

const bounds = (nodes: LeafNode[], pattern: RegExp) => {
  const ns = nodes.filter((n) => pattern.test(n.id) && n.tri[1] > 0);
  return { min: [0, 1, 2].map((k) => Math.min(...ns.map((n) => n.min![k]!))), max: [0, 1, 2].map((k) => Math.max(...ns.map((n) => n.max![k]!))), count: ns.length };
};

/** Each pantograph's collector head: its x and its top. */
function heads(nodes: LeafNode[]): Array<{ x: number; top: number }> {
  const names = [...new Set(nodes.filter((n) => n.id.startsWith("roof-equipment/pantographs/")).map((n) => n.id.split("/")[2]!))];
  return names.map((name) => {
    const b = bounds(nodes, new RegExp(`^roof-equipment/pantographs/${name}/head/`));
    return { x: (b.min[0]! + b.max[0]!) / 2, top: b.max[1]! };
  });
}

const DESIGNS = [...EMU451_DESIGNS, ...EMU460_DESIGNS, ...EMU470_DESIGNS];

describe("the older Czech electric units", () => {
  it("are three parametric rail designs with their reference folders", () => {
    expect(DESIGNS.map((d) => d.id)).toEqual(["proc-vehicle-cd-451", "proc-vehicle-cd-460", "proc-vehicle-cd-470"]);
    for (const d of DESIGNS) expect(d.catalog).toMatchObject({ category: "Rail vehicles", group: "unit", traction: "electric" });
    expect(DESIGNS.map((d) => d.references)).toEqual(["cd-451", "cd-460", "cd-470"]);
    expect(CD451_PARAMS.map((p) => [p.name, p.default, p.values.map((v) => v.value)])).toEqual([
      ["unit", "motorCar", ["motorCar", "trailer", "train"]],
      ["cars", "4", ["2", "3", "4"]],
      ["livery", "cd", ["cd", "cdBlue"]],
    ]);
    expect(CD460_PARAMS.map((p) => [p.name, p.default, p.values.map((v) => v.value)])).toEqual([
      ["unit", "motorCar", ["motorCar", "trailer", "train"]],
      ["cars", "4", ["2", "3", "4", "5"]],
      ["livery", "cd", ["cd", "cd003", "cd007", "csd", "cdBlue"]],
    ]);
    expect(CD470_PARAMS.map((p) => [p.name, p.default, p.values.map((v) => v.value)])).toEqual([
      ["unit", "motorCar", ["motorCar", "trailer", "train"]],
      ["cars", "4", ["2", "3", "4", "5"]],
    ]);
  });

  for (const d of DESIGNS)
    // a single car (the full trains have tests of their own)
    it.each(sample(paramCombinations(d.params).filter((c) => c.unit !== "train")).map((c) => [JSON.stringify(c), c] as const))(`${d.id} %s stands on the rail, centred, inside the envelope and the budget`, (_, combo: ParamValues) => {
      const { stats: s, nodes } = built(d.build(combo), d.id);
      expect(s.min[1]).toBeCloseTo(0, 5);
      expect(s.min[2]).toBeCloseTo(-s.max[2], 5);
      expect(s.max[0]).toBeCloseTo(-s.min[0], 5);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
      expect(s.max[1]).toBeLessThanOrEqual(6.5);
      expect(s.triangles).toBeLessThanOrEqual(16_000);
      expect(s.triangles).toBeGreaterThan(4_000);
      const fixed = nodes.filter((n) => !n.id.startsWith("roof-equipment/pantographs/") && n.tri[1] > 0);
      expect(Math.max(...fixed.map((n) => n.max![1]))).toBeLessThanOrEqual(4.7);
    });

  it("CD 451: the four-car set is the published 95.29 m over the couplers; low floor, bogies and the roof", () => {
    expect(2 * length451("motorCar") + 2 * length451("trailer")).toBeCloseTo(95.29, 3);
    for (const unit of ["motorCar", "trailer"] as const) {
      const { stats: s, nodes } = built(cd451({ unit }), "proc-vehicle-cd-451");
      expect(s.max[0] - s.min[0]).toBeCloseTo(length451(unit), 3);
      const body = bounds(nodes, /^body\/[a-z-]*band\//);
      expect(body.max[2] - body.min[2]).toBeCloseTo(3.0, 3);
      // as solved from the photographs (assets/cd-451/SOURCES.md), not the XML: one roof height, 3.88 m, and one
      // low body edge, 0.57 m, on both cars; the motor car's chin reaches down to 0.31 m
      expect(body.max[1]).toBeCloseTo(3.88, 3);
      expect(body.min[1]).toBeCloseTo(0.572, 3);
      expect(bounds(nodes, /^body\//).min[1]).toBeCloseTo(unit === "motorCar" ? 0.31 : 0.54, 1);
      const a = axles(nodes);
      expect(a.length).toBe(4);
      const wb = unit === "motorCar" ? 2.5 : 2.4;
      expect(a[1]! - a[0]!).toBeCloseTo(wb, 3);
      expect(a[3]! - a[2]!).toBeCloseTo(wb, 3);
      // the bogie centres lettered on both cars, 18.20 m, at each car's scale (the XML's trailer has 19.7 m)
      const pivots = (a[2]! + a[3]!) / 2 - (a[0]! + a[1]!) / 2;
      expect(pivots).toBeCloseTo(18.2 * (unit === "motorCar" ? K_X_451 : (24.1 * K_X_451) / 22.71), 3);
    }
  });

  it("CD 451: the motor car has one raised diamond pantograph over its inner bogie, the cab and coupler at +X", () => {
    const { stats: s, nodes } = built(cd451(), "proc-vehicle-cd-451");
    const h = heads(nodes);
    expect(h.length).toBe(1);
    expect(h[0]!.top).toBeGreaterThan(5.5);
    expect(h[0]!.x).toBeLessThan(-8);
    expect(bounds(nodes, /^cab\/coupler\//).max[0]).toBeCloseTo(s.max[0], 3);
    // the lamp pods stand forward of the nose's corners
    expect(bounds(nodes, /^cab\/lamp-pods\/right\//).max[0]).toBeGreaterThan(bounds(nodes, /^body\/nose\/light-band\//).max[0] - 0.4);
    expect(heads(built(cd451({ unit: "trailer" }), "t").nodes).length).toBe(0);
  });

  it("CD 460: five 24.5 m cars make the published 122.5 m set; the lamp box stands ahead of the cab's face", () => {
    expect(2 * length460("motorCar") + 3 * length460("trailer")).toBeCloseTo(122.5, 3);
    const { stats: s, nodes } = built(cd460(), "proc-vehicle-cd-460");
    expect(s.max[0] - s.min[0]).toBeCloseTo(24.5, 3);
    const body = bounds(nodes, /^body\/[a-z-]*band\//);
    expect(body.max[1]).toBeCloseTo(4.0, 3);
    // 2.82 m wide, as measured on the photograph of 460 075 (the XML's square 3.0 m is not)
    expect(body.max[2] - body.min[2]).toBeCloseTo(2.82, 3);
    // the lamp box stands ahead of the cab's face (460 071, 460 079); the XML had them reversed
    const cab = bounds(nodes, /^body\/cab\//);
    const lower = bounds(nodes, /^body\/lower-front\//);
    expect(lower.max[0]! - cab.max[0]!).toBeGreaterThan(0.05);
    expect(lower.max[0]! - cab.max[0]!).toBeLessThan(0.25);
    // buffers at the cab, 1.75 m apart
    const right = bounds(nodes, /^cab\/buffers\/buffers\/right\/head\//);
    const left = bounds(nodes, /^cab\/buffers\/buffers\/left\/head\//);
    expect((right.min[2]! + right.max[2]!) / 2 - (left.min[2]! + left.max[2]!) / 2).toBeCloseTo(1.75, 3);
    expect(right.max[0]).toBeCloseTo(s.max[0], 3);
    // the trailer's sill runs straight past its centre door (063 353), without the XML's well
    expect(bounds(built(cd460({ unit: "trailer" }), "t").nodes, /^body\/[a-z-]*band\//).min[1]).toBeCloseTo(0.95, 3);
  });

  it("CD 460: the motor car has two pantographs, exactly one raised: the inner one, or the cab one on 460 007", () => {
    for (const livery of ["cd", "cd003", "cd007", "csd", "cdBlue"] as const) {
      const h = heads(built(cd460({ livery }), "proc-vehicle-cd-460").nodes);
      expect(h.length).toBe(2);
      const up = h.filter((p) => p.top > 5.5);
      expect(up.length).toBe(1);
      expect(h.filter((p) => p.top < 4.8).length).toBe(1);
      expect(Math.sign(up[0]!.x)).toBe(raised460(livery) === "rear" ? -1 : 1);
      expect(heads(built(cd460({ unit: "trailer", livery }), "t").nodes).length).toBe(0);
    }
  });

  it("CD 460: the liveries share one body and repaint it", () => {
    for (const unit of ["motorCar", "trailer"] as const) {
      const body = (livery: string) => bounds(built(cd460({ unit, livery }), "x").nodes, /^body\//);
      for (const livery of ["cd003", "cd007", "csd", "cdBlue"]) {
        expect(body(livery).min).toEqual(body("cd").min);
        expect(body(livery).max).toEqual(body("cd").max);
      }
    }
    const colour = (livery: string) => {
      const tree = cd460({ livery }).sourceTree("x", "x");
      return tree.colors[tree.materials.indexOf("band")];
    };
    expect(colour("cd")).toBe("#2b82d2");
    expect(colour("csd")).toBe("#1c7f63");
    expect(CARS_460.length).toBe(10);
  });

  it("CD blue (Najbrt): the 451 and the 460 repaint the same bodies, lettered after the photographs", () => {
    for (const unit of ["motorCar", "trailer"] as const) {
      const body = (livery: string) => bounds(built(cd451({ unit, livery }), "x").nodes, /^body\//);
      expect(body("cdBlue").min).toEqual(body("cd").min);
      expect(body("cdBlue").max).toEqual(body("cd").max);
    }
    const mats = (mesh: MeshBuilder) => new Set(mesh.sourceTree("x", "x").materials);
    for (const mesh of [cd451({ livery: "cdBlue" }), cd451({ unit: "trailer", livery: "cdBlue" }), cd460({ livery: "cdBlue" }), cd460({ unit: "trailer", livery: "cdBlue" })])
      for (const m of ["navy", "sky", "white"]) expect(mats(mesh).has(m)).toBe(true);
    expect(mats(cd451()).has("navy")).toBe(false);
    // the 460's emblem and "Ceske drahy" near the inner end, read after the emblem on both sides
    const nodes = built(cd460({ livery: "cdBlue" }), "x").nodes;
    for (const side of ["right", "left"]) {
      const emblem = bounds(nodes, new RegExp(`^body/${side}-side/emblem/`));
      const word = bounds(nodes, new RegExp(`^body/${side}-side/wordmark/`));
      expect(word.count).toBeGreaterThan(0);
      expect(emblem.max[0]).toBeLessThan(-6);
      if (side === "right") expect(word.min[0]).toBeGreaterThan(emblem.max[0]);
      else expect(word.max[0]).toBeLessThan(emblem.min[0]);
      expect(word.min[0]).toBeGreaterThan(-12.25);
    }
    for (const livery of ["cd", "cd003", "cd007", "csd"]) expect(built(cd460({ livery }), "x").nodes.some((n) => n.id.includes("/wordmark/"))).toBe(false);
  });

  it("CD 470: 26.4 m cars make the published 132 m set; the double-deck trailer reaches 4.7 m with two rows of windows", () => {
    expect(2 * length470("motorCar") + 3 * length470("trailer")).toBeCloseTo(132, 3);
    for (const unit of ["motorCar", "trailer"] as const) {
      const { stats: s, nodes } = built(cd470({ unit }), "proc-vehicle-cd-470");
      expect(s.max[0] - s.min[0]).toBeCloseTo(26.4, 3);
      const body = bounds(nodes, /^body\/[a-z-]*band\//);
      expect(body.max[1]).toBeCloseTo(unit === "motorCar" ? 4.1 : 4.7, 3);
      expect(body.min[1]).toBeCloseTo(0.3, 3);
      const a = axles(nodes);
      expect(a.length).toBe(4);
      expect(a[1]! - a[0]!).toBeCloseTo(2.4, 3);
      expect((a[2]! + a[3]!) / 2 - (a[0]! + a[1]!) / 2).toBeCloseTo((unit === "motorCar" ? 17.4 : 18.4) * K_X_470, 2);
      // rectangular buffers at both ends of every car
      expect(nodes.filter((n) => /buffers\/(left|right)\/head\//.test(n.id)).length).toBe(4);
    }
    const trailer = built(cd470({ unit: "trailer" }), "t").nodes;
    expect(bounds(trailer, /^body\/right-side\/upper-windows\/window-\d+\/glass/).min[1]).toBeGreaterThan(3.3);
    expect(bounds(trailer, /^body\/right-side\/lower-windows\/window-\d+\/glass/).max[1]).toBeLessThan(2.4);
  });

  it("CD 470: the motor car's rear pantograph is raised, the cab one folded; the inner end rises to the trailer's roof", () => {
    const { nodes } = built(cd470(), "proc-vehicle-cd-470");
    const h = heads(nodes).sort((p, q) => p.x - q.x);
    expect(h.length).toBe(2);
    expect(h[0]!.top).toBeGreaterThan(5.5);
    expect(h[1]!.top).toBeLessThan(4.8);
    const raised = bounds(nodes, /^roof-equipment\/raised-roof\//);
    expect(raised.max[1]).toBeCloseTo(4.7, 3);
    expect(raised.min[0]).toBeLessThan(-10);
  });

  it("carry valid running numbers", () => {
    expect(NUMBERS_451).toEqual({ motorCar: "451 032-7", trailer: "051 032-1" });
    expect(number451("cd", "motorCar")).toBe("451 032-7");
    expect(number451("cdBlue", "motorCar")).toBe("451 056-6");
    expect(number451("cdBlue", "trailer")).toBe(`051 056-${tractionCheckDigit("051056")}`);
    expect(number460("cdBlue", "motorCar")).toBe("460 016-9");
    expect(number460("cd", "motorCar")).toBe("460 071-4");
    expect(number460("cd003", "motorCar")).toBe("460 003-7");
    expect(number460("cd007", "motorCar")).toBe("460 007-8");
    expect(number460("csd", "motorCar")).toBe("460 079-7"); // the photographed set in this paint
    expect(number460("cd", "trailer")).toBe(`063 071-${tractionCheckDigit("063071")}`);
    expect(NUMBERS_470.motorCar).toBe("470 001-9");
  });

  it.each(["cd_451", "cd_460", "cd_470"])("%s: the default car's measured boxes keep their native positions", (key) => {
    expect(EMU_TRANSFERS.some((t) => t.key === key)).toBe(true);
    const rows = emuComparison(key, true);
    expect(rows.length).toBeGreaterThanOrEqual(20);
    // a few landmarks: the doors, a window and the front, each within a pixel of its native box
    // (the CD 470's first door and windscreen follow its photographs instead: assets/cd-470/SOURCES.md; on the 460's
    // door 1 stands 0.45 m further back than in the XML, and its doors end under the eave at 3.09 m where the XML's
    // reach 3.2 m: window 2 stands in for both)
    // the CD 451's sides, roof and screens follow its photographs, whose doors and windows stand up to 0.4 m from the
    // XML's (assets/cd-451/SOURCES.md): a low and a high window, the lamp and the end door stand for the native ones
    const landmarks = key === "cd_451" ? ["S07", "S13", "F03", "R01"] : key === "cd_470" ? ["S09", "S11", "R01"] : [...(key === "cd_460" ? ["S07"] : ["S05", "S11"]), "F01", "R01"];
    for (const id of landmarks.filter((x) => rows.some((r) => r.id === x))) {
      const r = rows.find((x) => x.id === id)!;
      for (let i = 0; i < 4; i++) expect(Math.abs(r.model[i]! - r.source[i]!), `${key} ${id} ${r.element} ${i}`).toBeLessThanOrEqual(r.tolerancePixels);
    }
  });
});

describe("the CD 451 and CD 460 full trains", () => {
  const TRAINS = [
    { id: "proc-vehicle-cd-451", d: EMU451_DESIGNS[0]!, build: cd451, lod: cd451Lod, formation: cd451Train, length: length451, liveries: ["cd", "cdBlue"], weight: { motorCar: 59, trailer: 40 }, power: 660, sizes: [2, 3, 4] },
    { id: "proc-vehicle-cd-460", d: EMU460_DESIGNS[0]!, build: cd460, lod: cd460Lod, formation: cd460Train, length: length460, liveries: ["cd", "cd003", "cd007", "csd", "cdBlue"], weight: { motorCar: 40, trailer: 40 }, power: 1000, sizes: [2, 3, 4, 5] },
  ] as const;

  it("is one unit, its cars joined by gangways: a motor car at each end, trailers between - never two units coupled cab to cab", () => {
    // M a motor car with its cab leading, m one turned (cab at the rear), T a trailer
    const form = (slots: ReturnType<typeof cd451Train>) => slots.map((s) => (s.car === "trailer" ? "T" : s.turned ? "m" : "M")).join("");
    const one = (n: number) => "M" + "T".repeat(n - 2) + "m";
    for (const t of TRAINS) expect(t.sizes.map((n) => form(t.formation(n)))).toEqual(t.sizes.map(one));
    // never longer than the real unit: the 451's four cars, the 460's five
    expect(() => cd451Train(1)).toThrow();
    expect(() => cd451Train(5)).toThrow();
    expect(() => cd460Train(6)).toThrow();
  });

  for (const t of TRAINS)
    for (const n of t.sizes)
      it(`${t.id}: a ${n}-car train is one articulated vehicle, a section per car on its own bogies, centred`, () => {
        const slots = t.formation(n);
        const total = slots.reduce((a, s) => a + t.length(s.car), 0);
        expect(slots[0]!.hi).toBeCloseTo(total / 2, 9);
        expect(slots[n - 1]!.lo).toBeCloseTo(-total / 2, 9);
        slots.slice(1).forEach((s, i) => expect(s.hi).toBeCloseTo(slots[i]!.lo, 9));
        const m = t.build({ unit: "train", cars: String(n) });
        const glb = m.toGlb(t.id);
        const s = glbStats(glb);
        // the cabs' couplers reach the train's coupling planes
        expect(s.min[0]).toBeCloseTo(-total / 2, 2);
        expect(s.max[0]).toBeCloseTo(total / 2, 2);
        expect(s.min[1]).toBeCloseTo(0, 5);
        expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
        expect(s.triangles).toBeLessThanOrEqual(16_000 * n);
        const rig = m.rig!;
        expect(rig.sections).toHaveLength(n);
        expect(rig.joints).toHaveLength(n - 1);
        // each hinge on the coupling plane ahead of its car
        rig.sections!.slice(1).forEach((sec, i) => expect(sec.pivot[0]).toBeCloseTo(slots[i]!.lo, 9));
        for (const j of rig.joints!) expect(j.front).toBeGreaterThan(j.rear);
        expect(rig.supports).toHaveLength(2 * n);
        for (let k = 0; k < n; k++) expect(rig.supports!.filter((sp) => sp.sections.length === 1 && sp.sections[0] === k)).toHaveLength(2);
        if (n <= 3) expect(findCoplanarOverlaps(glb)).toEqual([]);
      });

  for (const t of TRAINS)
    it(`${t.id}: the rear motor car is turned (its cab at -X), a bellows over every joint; same bytes twice`, () => {
      const m = t.build({ unit: "train", cars: "4" });
      const nodes = leaves(m.sourceTree(t.id, t.id).root);
      // the cab windscreen pillars or windscreens of each car, by car
      const cabs = (k: number) => bounds(nodes, new RegExp(`^section${k - 1}/car-${k}/cab/`));
      const slots = t.formation(4);
      for (const [k, s] of slots.entries()) {
        if (s.car !== "motorCar") continue;
        const b = cabs(k + 1);
        const cx = (s.lo + s.hi) / 2;
        expect(b.count).toBeGreaterThan(0);
        expect(s.turned ? b.max[0]! < cx : b.min[0]! > cx, `car ${k + 1}`).toBe(true);
      }
      // only the last car is turned; every joint a gangway's bellows reaching up the body (no low coupler joint between two cabs)
      expect(slots.map((s) => s.turned)).toEqual([false, false, false, true]);
      for (const j of m.rig!.joints!) expect(Math.max(...j.profile.map((p) => p[1]))).toBeGreaterThan(3);
      expect(Buffer.from(m.toGlb("a")).equals(Buffer.from(t.build({ unit: "train", cars: "4" }).toGlb("a")))).toBe(true);
    });

  for (const t of TRAINS)
    it(`${t.id}: the distant model of every train keeps its sections within 100 triangles a car`, () => {
      expect(t.d.lodTriangles).toBe(300);
      for (const n of t.sizes) {
        const low = buildLodModel(t.d, { unit: "train", cars: String(n) });
        expect(low.triangleCount()).toBeGreaterThan(0);
        expect(low.triangleCount()).toBeLessThanOrEqual(trainLodBudget(n));
        expect(trainLodBudget(n)).toBe(Math.min(300, 100 * n));
        expect(low.rig!.sections).toHaveLength(n);
        expect(low.rig!.joints).toHaveLength(n - 1);
      }
      expect(t.lod({ unit: "motorCar" }).triangleCount()).toBeLessThanOrEqual(100);
    });

  for (const t of TRAINS)
    it(`${t.id}: every train length in every livery is a game variant, its cars added up`, () => {
      const variants = t.d.game!.variants!;
      for (const livery of t.liveries)
        for (const n of t.sizes) {
          const params = { ...(n === 4 ? {} : { cars: String(n) }), ...(livery === "cd" ? {} : { livery }), unit: "train" };
          const v = variants.find((x) => JSON.stringify(Object.entries(x.params).sort()) === JSON.stringify(Object.entries(params).sort()));
          expect(v, `${livery} ${n}`).toBeDefined();
          const slots = t.formation(n);
          expect(v!.weight).toBeCloseTo(slots.reduce((a, s) => a + t.weight[s.car], 0), 6);
          expect(v!.power).toBe(slots.filter((s) => s.car === "motorCar").length * t.power);
        }
    });
});
