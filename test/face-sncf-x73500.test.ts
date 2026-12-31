// What makes the SNCF X 73500 recognisable (docs/models/france-trains.md, assets/sncf-x73500/SOURCES.md):
// the wide lamp panel joined under the windscreen, the blue band curving back over the cab without a
// stripe at the joint, the dark glazing running on in one band, the long fairing over each bogie.
import { beforeAll, describe, expect, it } from "vitest";
import { sncfX73500, sncfX73500Lod, X73500_PARAMS } from "../generator/frX73500.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { toGlb } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "^cab-face/fittings/nose";
const TIP = 27.9 / 2;

describe.each(["ter", "alsace"])("SNCF X 73500 %s", (livery) => {
  let all: LeafNode[];
  const box = (re: RegExp, mat?: string) => {
    const g = all.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { all = leaves(sncfX73500({ livery }).sourceTree("x", "x").root); });

  it("joins a wide lamp panel to the windscreen by the grey strip alone", () => {
    const panel = box(new RegExp(NOSE), "lampPanel"), strip = box(new RegExp(NOSE), "strip"), glass = box(new RegExp(`${NOSE}/windscreen`), "screenGlass");
    expect(panel.max[2]! - panel.min[2]!).toBeGreaterThan(1.7);
    expect(panel.max[1]! - panel.min[1]!).toBeGreaterThan(0.35);
    expect(strip.min[1]).toBeCloseTo(panel.max[1]!, 2);
    expect(glass.min[1]).toBeCloseTo(strip.max[1]!, 2);
    // it widens downwards with the front
    expect(panel.max[2]).toBeGreaterThan(glass.max[2]!);
  });

  it("rakes the windscreen back into the dome", () => {
    const glass = box(new RegExp(`${NOSE}/windscreen`), "screenGlass");
    expect(glass.max[0]! - glass.min[0]!).toBeGreaterThan(1.2);
    expect(glass.max[1]! - glass.min[1]!).toBeGreaterThan(1.1);
  });

  it("curves the blue band back over the cab, with silver and no blue under it at the joint", () => {
    const skin = all.filter((n) => new RegExp(`${NOSE}/front-skin`).test(n.id) && n.material === "blue");
    const joint = TIP - 3.5;
    const low = Math.min(...skin.filter((n) => n.min![0]! < joint + 0.3).map((n) => n.max![1]!));
    expect(low).toBeGreaterThan(3.3);
    expect(Math.min(...skin.map((n) => n.min![1]!))).toBeLessThan(1.4);
    expect(all.some((n) => /^(right|left)-fittings/.test(n.id) && n.material === "blue" && n.min![1]! < 3.4)).toBe(false);
  });

  it("runs the dark glazing on from the cab's side to the second window and from door to door", () => {
    const panel = box(new RegExp(`${NOSE}/right-side/flank`), "panel");
    const bands = all.filter((n) => /^right-fittings\/glazing-bands/.test(n.id)).map((n) => [n.min![0]!, n.max![0]!]);
    expect(Math.max(...bands.map((b) => b[1]!))).toBeCloseTo(panel.min[0]!, 1);
    expect(bands.some((b) => b[1]! - b[0]! > 7)).toBe(true);
  });

  it("covers each bogie with a long fairing and leaves the wheels under it", () => {
    for (const side of ["right", "left"]) {
      const f = all.filter((n) => new RegExp(`^${side}-fittings/bogie-fairings`).test(n.id) && n.material === "fairing" && n.min![0]! > 0);
      const [x0, x1] = [Math.min(...f.map((n) => n.min![0]!)), Math.max(...f.map((n) => n.max![0]!))];
      expect(x1 - x0).toBeGreaterThan(3);
      expect(Math.min(...f.map((n) => n.min![1]!))).toBeGreaterThan(0.6);
    }
  });

  it("keeps within the triangle budgets and has no coplanar overlaps", () => {
    const m = sncfX73500({ livery }), far = sncfX73500Lod({ livery });
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(far.exteriorTriangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(toGlb("x73500", m))).toEqual([]);
    expect(findCoplanarOverlaps(toGlb("x73500-lod", far))).toEqual([]);
  });
});

describe("SNCF X 73500", () => {
  it("offers its two liveries", () => {
    expect(X73500_PARAMS.map((p) => p.name)).toEqual(["livery"]);
  });
  it("marks every pane, and nothing else, as glass", () => {
    const palette = sncfX73500({ livery: "ter" }).materials() as Record<string, { glass?: boolean }>;
    for (const k of ["glass", "cabGlass", "screenGlass", "domeGlass", "display", "lampPanel"]) expect(palette[k]?.glass, k).toBe(true);
    for (const k of ["panel", "bandDark", "maskBlack", "paneEdge"]) expect(palette[k]?.glass, k).toBeUndefined();
  });
});
