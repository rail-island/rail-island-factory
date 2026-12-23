// What makes the LEO Express 480 recognisable (docs/models/leo-express-480.md, assets/leo-express-480/SOURCES.md):
// the windscreen running together downward between wide golden corners, the equipment behind fairings that follow
// the roof, the large name between the cab and the door, and each car's own windows, doors and pantograph.
import { beforeAll, describe, expect, it } from "vitest";
import { leoExpress480, leoExpress480Lod } from "../generator/leoExpress480.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const build = (v: ParamValues): LeafNode[] => leaves(leoExpress480(v).sourceTree("x", "x").root);
const NOSE = "cab-face/fittings/nose";

describe("LEO Express 480", () => {
  let gold: LeafNode[], orange: LeafNode[], train: LeafNode[];
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { gold = build({}); orange = build({ livery: "orange" }); train = build({ unit: "train", cars: "5" }); });

  it("narrows the windscreen strongly toward its foot between frame corners that widen upward", () => {
    const { json, bin } = parseGlb(leoExpress480({}).toGlb("t"));
    const pts = collectTriangles(json, bin).filter((t) => /screenGlass/.test(String(t.material))).flatMap((t) => t.p);
    expect(pts.length).toBeGreaterThan(0);
    const y0 = Math.min(...pts.map((p) => p[1]!)), y1 = Math.max(...pts.map((p) => p[1]!));
    const wide = (a: number, b: number) => Math.max(...pts.filter((p) => p[1]! >= a && p[1]! <= b).map((p) => Math.abs(p[2]!)));
    expect(wide(y0, y0 + 0.1)).toBeLessThan(0.72 * wide(y0 + 0.6 * (y1 - y0), y1));
    const frame = box(new RegExp(`^${NOSE}/frame`), gold, "frame");
    expect(frame.max[2]).toBeGreaterThan(1.25);
    expect(frame.max[1]! - frame.min[1]!).toBeGreaterThan(1.5);
  });

  it("hides the roof equipment behind the fairings", () => {
    const equipment = box(/^roof\/roof-equipment/, gold), fairing = box(/^roof\/fairing-/, gold);
    expect(equipment.max[2]).toBeLessThan(0.9);
    expect(equipment.max[1]! - fairing.max[1]!).toBeLessThan(0.2);
    expect(fairing.max[2]).toBeGreaterThan(1.3);
  });

  it("writes the name large on both sides, clear of the windows", () => {
    for (const s of ["left", "right"]) {
      const n = box(new RegExp(`^side-paint/${s}/operator-name`), gold, "white");
      expect(n.max[0]! - n.min[0]!).toBeGreaterThan(3.5);
      expect(n.max[1]! - n.min[1]!).toBeGreaterThan(0.5);
      expect(n.max[1]).toBeLessThan(box(new RegExp(`^body/${s}-side/windows-2`), gold).min[1]!);
      const now = box(new RegExp(`^side-paint/${s}/operator-name`), orange, "white");
      expect(now.max[1]! - now.min[1]!).toBeGreaterThan(1.4);
    }
    // the present brand on the right side runs on over the cab, on the left it ends at the window
    expect(box(/^side-paint\/right\/operator-name/, orange).max[0]).toBeGreaterThan(10.5);
    expect(box(/^side-paint\/left\/operator-name/, orange, "white").min[0]).toBeGreaterThan(5);
  });

  it("gives each car of the unit its own windows and doors", () => {
    const count = (k: number, what: RegExp) => new Set(train.filter((n) => n.id.includes(`car-${k}/`) && what.test(n.id)).map((n) => n.id.match(/(windows-\d+\/window-\d+|doors\/door-\d+)/)![0])).size;
    expect([1, 2, 3, 4, 5].map((k) => count(k, /right-side\/windows-\d+\/window-\d+/))).toEqual([6, 6, 8, 6, 7]);
    expect([1, 2, 3, 4, 5].map((k) => count(k, /right-side\/doors\/door-\d+/))).toEqual([1, 1, 0, 1, 1]);
  });

  it("stands a pantograph over each end car's inner end, the leading one raised", () => {
    const head = (k: number) => box(new RegExp(`car-${k}/.*pantograph/head`), train);
    expect(train.filter((n) => /car-[234]\/.*pantograph\/head/.test(n.id))).toHaveLength(0);
    expect(head(1).max[1]! - head(5).max[1]!).toBeGreaterThan(1);
    for (const k of [1, 5]) { const x = Math.abs((head(k).min[0]! + head(k).max[0]!) / 2); expect(x).toBeGreaterThan(29.1); expect(x).toBeLessThan(33); }
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{}, { livery: "orange" }, { unit: "middleCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "5" }] as ParamValues[]) {
      const m = leoExpress480(v), n = v.unit === "train" ? Number(v.cars) : 1, far = leoExpress480Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
