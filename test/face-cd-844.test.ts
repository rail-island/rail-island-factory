// What makes the CD 844 RegioShark recognisable (docs/models/cd-844.md, assets/cd-844/SOURCES.md): the
// egg-round navy hood over the lamps, the swept almond lamps under its edge, the low cab side window
// with its curved foot, the bumpers of one skin with the cheeks, and the sides' windows and lettering.
import { beforeAll, describe, expect, it } from "vitest";
import { CD844, CD844_NUMBER, cd844, cd844Lod } from "../generator/cd844.ts";
import { CAB_WINDOW, CENTRE, EDGE, hood, LAMP, NUMBER } from "../generator/cd844Nose.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** The coupling plane; the nose's d 0 lies half a metre behind it. */
const FRONT = 21.865 / 2;

describe("CD 844 RegioShark", () => {
  let end: LeafNode[], train: LeafNode[];
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    end = leaves(cd844({ unit: "endCar" }).sourceTree("x", "x").root);
    train = leaves(cd844({ unit: "train" }).sourceTree("x", "x").root);
  });

  it("rounds the hood in one curve from the lip over the lamps to the roof", () => {
    // up the centre line every part leans further back than the one below it, without a kink
    let last = 90;
    for (let t = 1.5; t < 8.9; t += 0.5) {
      const a = hood(t, 1), b = hood(t + 0.5, 1), slope = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      expect(slope, `at ${t}`).toBeLessThan(last + 3);
      expect(last - slope, `at ${t}`).toBeLessThan(last === 90 ? 45 : 22);
      last = slope;
    }
    // seen from above the lip is broad and round: hardly set back at 0.4 m from the middle, no wedge
    expect(EDGE.find((p) => p[3] === 0.4)![1] - EDGE[0]![1]).toBeLessThan(0.06);
    expect(CENTRE[CENTRE.length - 1]![1]).toBeGreaterThan(3.5);
    // the hood overhangs the lamps: its lip is the nose's foremost skin
    const navy = box(new RegExp(`^${NOSE}/skin/navy`), end);
    const white = box(new RegExp(`^${NOSE}/skin/white`), end);
    expect(navy.max[0]).toBeGreaterThan(white.max[0]!);
  });

  it("sweeps the lamps' glass up and round under the hood's edge", () => {
    const g = box(new RegExp(`^${NOSE}/skin/lampGlass`, "i"), end);
    expect(g.max[1]! - g.min[1]!).toBeGreaterThan(0.4);
    expect(g.max[0]! - g.min[0]!).toBeGreaterThan(0.35);
    // the outer end stands higher than the inner one
    const at = (z: (v: number) => boolean) => { const p = LAMP.filter((q) => z(q[0])); return p.reduce((s, q) => s + q[1], 0) / p.length; };
    expect(at((z) => z > 1.0)).toBeGreaterThan(at((z) => z < 0.6) + 0.12);
    for (const lens of ["lampHead", "lampSmall", "lampTail"]) expect(of(new RegExp(`^${NOSE}/skin/${lens}`, "i"), end).length, lens).toBeGreaterThan(0);
  });

  it("keeps the cab side window under the roof, its foot a curve", () => {
    const g = box(new RegExp(`^${NOSE}/skin/cabGlass`, "i"), end);
    expect(g.max[1]).toBeLessThan(CD844.S - 0.2);
    expect(g.min[1]).toBeLessThan(2.1);
    expect(g.max[0]! - g.min[0]!).toBeLessThan(1.3);
    const low = CAB_WINDOW.reduce((a, b) => (b[1] < a[1] ? b : a));
    // the lowest point lies between the ends, nearer the front
    expect(low[0]).toBeGreaterThan(1.4);
    expect(low[0]).toBeLessThan(1.8);
  });

  it("draws the bumpers in the cheeks' own skin beside an open recess with the red coupler cover", () => {
    // no white box stands out as a part of its own: only the ribs and the recess's walls
    expect(of(new RegExp(`^${NOSE}/(?!skin|bumper-slats|recess)`), end, "white")).toEqual([]);
    const cover = box(new RegExp(`^${NOSE}/coupler/`), end, "couplerRed");
    expect(cover.max[0]).toBeCloseTo(FRONT, 2);
    expect(of(new RegExp(`^${NOSE}/bumper-slats/`), end, "rib").length).toBeGreaterThan(0);
  });

  it("carries the photographed number, both names and the first-class line at one end only", () => {
    expect(CD844_NUMBER).toBe("844 003-4");
    expect(NUMBER).toBe(CD844_NUMBER);
    expect(of(/company/, end, "navy").length).toBeGreaterThanOrEqual(2);
    expect(of(/name/, end, "nameBlue").length).toBeGreaterThanOrEqual(2);
    const first = of(/first-class/, train, "yellow");
    expect(first.length).toBeGreaterThan(0);
    for (const n of first) expect(n.min![0]).toBeGreaterThan(0);
  });

  it("gives each side four high windows, three low ones, two over the joint and one double door", () => {
    expect(CD844.layout!.end.rows!.map((r) => r!.length)).toEqual([3, 4, 2]);
    expect(CD844.layout!.end.doors).toHaveLength(1);
    expect(CD844.windows[0]![0]).toBeLessThan(CD844.windows[1]![0]! - 0.4);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(CD844.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$|^screen$|^display$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "train" }] as ParamValues[]) {
      const m = cd844(v), n = v.unit === "train" ? 2 : 1, far = cd844Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 300);
    }
  });
});
