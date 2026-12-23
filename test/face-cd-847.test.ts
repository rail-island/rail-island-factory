// What makes the CD 847 RegioFox recognisable (docs/models/cd-847.md, assets/cd-847/SOURCES.md): the tall
// round nose, the swept lamp glasses under the hood, the white side over the front bogie, the toilet side's
// windows, the roof's separate equipment and the bogies where the photographs show them.
import { beforeAll, describe, expect, it } from "vitest";
import { CD847, CD847_NUMBER, cd847, cd847Lod } from "../generator/cd847.ts";
import { DOOR, HIGH, JOINT, LOW, PIVOT, REAR } from "../generator/cd847Car.ts";
import { CENTRE, CREST, EDGE, hood, MASK_EDGE } from "../generator/cd847Nose.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
const FRONT = JOINT / 2;

describe("CD 847 RegioFox", () => {
  let end: LeafNode[], train: LeafNode[];
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    end = leaves(cd847({ unit: "endCar" }).sourceTree("x", "x").root);
    train = leaves(cd847({ unit: "train" }).sourceTree("x", "x").root);
  });

  it("stands tall and rounds over into the roof in one curve", () => {
    // the centre line leans back ever more, without a kink, and is still steep at the windscreen
    const lean = CENTRE.slice(1).map((b, i) => { const a = CENTRE[i]!; return (Math.atan2(b[2] - a[2], b[1] - a[1]) * 180) / Math.PI; });
    for (let i = 1; i < lean.length; i++) { expect(lean[i]!, `at ${i}`).toBeLessThan(lean[i - 1]! + 4); expect(lean[i - 1]! - lean[i]!, `at ${i}`).toBeLessThan(15); }
    const at = CENTRE.find((p) => p[2] >= 3.1)!;
    expect(at[1] - CENTRE[0]![1]).toBeLessThan(1.15);
    expect(CENTRE[CENTRE.length - 1]![2]).toBeGreaterThan(4);
    expect(CREST).toBeGreaterThan(CD847.C + 0.4);
    // the flanks bulge beyond the straight line from the mask to the hood's edge: a round section, no wedge
    for (const t of [4, 6, 8, 10]) { const a = hood(t, 0), b = hood(t, 0.5), c = hood(t, 1); expect(b[2] - (a[2] + c[2]) / 2, `at ${t}`).toBeGreaterThan(0.05); }
    expect(MASK_EDGE).toHaveLength(EDGE.length);
  });

  it("wraps large lamp glasses round the corners under the hood", () => {
    const g = box(new RegExp(`^${NOSE}/skin/lampGlass`, "i"), end);
    expect(g.max[0]! - g.min[0]!).toBeGreaterThan(0.35);
    expect(g.max[1]! - g.min[1]!).toBeGreaterThan(0.25);
    expect(g.max[2]).toBeGreaterThan(1.05);
    for (const lens of ["lampHead", "lampSmall", "lampTail"]) expect(of(new RegExp(`^${NOSE}/skin/${lens}`, "i"), end).length, lens).toBeGreaterThan(0);
  });

  it("keeps the side white round the front bogie, the navy skirt behind it", () => {
    const white = box(new RegExp(`^${NOSE}/skin/white`, "i"), end);
    expect(white.min[1]).toBeLessThan(0.55);
    // no navy on the nose's lower side but the plough under it
    expect(box(new RegExp(`^${NOSE}/skin/navy`, "i"), end).min[1]).toBeGreaterThan(CD847.Y + 0.4);
    expect(box(new RegExp(`^${NOSE}/plough/`), end, "navy").max[1]).toBeLessThan(0.7);
  });

  it("shows the destination on a wide panel with the round lamp over it", () => {
    const panel = box(new RegExp(`^${NOSE}/skin/display`, "i"), end), text = box(new RegExp(`^${NOSE}/display-text/`), end, "displayLit"), lamp = box(new RegExp(`^${NOSE}/roof-lamp/`), end, "lampHead");
    expect(panel.max[2]! - panel.min[2]!).toBeGreaterThan(1.3);
    expect(text.max[2]! - text.min[2]!).toBeGreaterThan(0.9);
    expect(text.min[1]).toBeGreaterThan(panel.min[1]!);
    expect(text.max[1]).toBeLessThan(panel.max[1]! + 0.02);
    expect(lamp.min[1]).toBeGreaterThan(panel.max[1]!);
  });

  it("carries tanks, coolers, an exhaust pipe and round aerials on the roof, each a part of its own", () => {
    for (const part of ["cab-box", "air-tanks", "engine-cooler", "exhaust", "aerials", "saloon-cooler"]) expect(of(new RegExp(`^roof/${part}/`), end).length, part).toBeGreaterThan(0);
    expect(box(/^roof\/exhaust\//, end, "exhaustPipe").max[2]).toBeLessThan(0);
    expect(box(/^roof\//, end).max[1]).toBeLessThan(4.28);
  });

  it("puts the toilet's windows on the first-class car's right side only, a high window at the joint", () => {
    const lead = CD847.layout!.end, other = CD847.rearEnd!.layout;
    expect(lead.rowSides).toEqual([0, 0, 0, -1, 1, 1]);
    expect(lead.rows!.map((r) => r!.length)).toEqual([4, 0, 1, 4, 3, 1]);
    expect(other.rows!.map((r) => r!.length)).toEqual([4, 4, 1, 0, 0, 0]);
    expect(HIGH[3]![1]).toBeLessThan(DOOR[0]);
    expect(LOW[0]![0]).toBeGreaterThan(DOOR[1]);
    expect(REAR[0]![1]).toBeLessThan(JOINT - 0.25);
  });

  it("carries the photographed number, each car's name and the first-class line at one end only", () => {
    expect(CD847_NUMBER).toBe("847 026-2");
    const yellow = of(/first-class/, train, "yellow"), company = of(/company/, train, "navy"), name = of(/\/name/, train, "nameBlue");
    for (const g of [yellow, company, name]) expect(g.length).toBeGreaterThanOrEqual(2);
    for (const n of [...yellow, ...company]) expect(n.min![0]).toBeGreaterThan(0);
    for (const n of name) expect(n.max![0]).toBeLessThan(0);
  });

  it("stands on its motor bogie 17.04 m ahead of the joint and keeps its length over the couplers", () => {
    expect(JOINT - PIVOT).toBeCloseTo(17.04, 1);
    expect(box(new RegExp(`^${NOSE}/coupler/`), end).max[0]).toBeCloseTo(FRONT, 2);
    const all = box(/./, train);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(44.465, 2);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(CD847.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$|^screen|^blind$|^display$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "train" }] as ParamValues[]) {
      const m = cd847(v), n = v.unit === "train" ? 2 : 1, far = cd847Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 300);
    }
  });
});
