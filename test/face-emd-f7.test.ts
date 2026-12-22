// The EMD F7's face, sides and paint (generator/emdF7.ts, emdF7Nose.ts): what names the type,
// measured from the drawings and photographs in assets/emd-f7. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { emdF7, emdF7Lod } from "../generator/emdF7";
import { F7_LAMPS } from "../generator/emdF7Nose";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = (params?: Record<string, string>) => leaves(emdF7(params).sourceTree("f7", "F7").root);
const LIVERIES = ["santaFe", "unionPacific", "southernPacific"];
/** The nose tip: 0.32 m behind the coupler's face. */
const TIP = 15.443 / 2 - 0.32;

/** The first surface a ray from the front meets at (z, y): its material and its depth behind the nose tip. */
function faceOf(livery: string): (z: number, y: number) => { mat: string; d: number } {
  const tris = readTriangles(emdF7({ livery }).toGlb("f7")).filter((t) => t.p.some((p) => p[0] > 4.9));
  return (z, y) => {
    let best = -Infinity, mat = "";
    for (const { p: [a, b, c], material } of tris) {
      const D = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]);
      if (Math.abs(D) < 1e-12) continue;
      const u = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / D;
      const v = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / D;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]);
      if (x > best) [best, mat] = [x, material];
    }
    return { mat, d: TIP - best };
  };
}

describe("the EMD F7's face", () => {
  it("is a short, nearly upright bulldog nose under a raked two-pane windscreen", () => {
    const at = faceOf("unionPacific");
    // the face rises almost plumb, then rounds over: from y 1.5 to 2.75 it leans back less than 0.2 m
    expect(at(0.45, 1.6).d).toBeLessThan(0.1);
    expect(at(0.45, 2.75).d - at(0.45, 1.6).d).toBeLessThan(0.2);
    // round in plan, and the crown carried up to the windscreen's foot 1.6 m behind the tip
    expect(at(1.3, 2.2).d).toBeGreaterThan(0.45);
    expect(at(1.3, 2.2).d).toBeLessThan(1.1);
    expect(at(0.5, 3.45).d).toBeGreaterThan(0.6);
    for (const z of [-0.6, 0.6]) {
      const [low, high] = [at(z, 3.62), at(z, 3.95)];
      expect([low.mat, high.mat]).toEqual(["cabGlass", "cabGlass"]);
      expect(low.d).toBeGreaterThan(1.5);
      expect(high.d - low.d).toBeGreaterThan(0.1);
      expect(high.d).toBeLessThan(2.1);
    }
    // the post between the panes
    expect(at(0, 3.9).mat).toBe("upYellow");
  });

  it("carries two large lamps in the nose, and number boards in housings on its shoulders", () => {
    const at = faceOf("unionPacific");
    expect(F7_LAMPS.r).toBeGreaterThanOrEqual(0.25);
    for (const [z, y] of [[0, F7_LAMPS.upper], [0.075, F7_LAMPS.lower], [-0.075, F7_LAMPS.lower]] as const) expect(at(z, y).mat).toBe("lampHead");
    const all = nodes({ livery: "unionPacific" });
    for (const side of ["right", "left"]) {
      const board = all.filter((n) => n.id.startsWith(`nose/number-boards/${side}/`));
      expect(new Set(board.map((n) => n.material))).toEqual(new Set(["upYellow", "boardBlack", "boardWhite"]));
      const [y0, y1] = [Math.min(...board.map((n) => n.min![1])), Math.max(...board.map((n) => n.max![1]))];
      expect(y0).toBeGreaterThan(2.35);
      expect(y1).toBeLessThan(2.85);
    }
  });

  it("has a curved pilot under the ribbed anticlimber: its toe ahead of the nose, its corners swept back", () => {
    const all = nodes({ livery: "unionPacific" });
    const pilot = all.filter((n) => n.id.startsWith("nose/pilot/"));
    expect(Math.min(...pilot.map((n) => n.min![1]))).toBeCloseTo(0.17, 2);
    expect(TIP - Math.max(...pilot.map((n) => n.max![0]))).toBeCloseTo(-0.24, 1);
    expect(TIP - Math.min(...pilot.map((n) => n.min![0]))).toBeGreaterThan(0.75);
    const climber = all.filter((n) => n.id.startsWith("nose/anticlimber/"));
    expect(Math.max(...climber.map((n) => n.max![1]))).toBeLessThan(1.5);
  });

  it("has the grille along the top of the side over two portholes, four fans and two stacks on the roof", () => {
    const all = nodes();
    const of = (re: RegExp) => all.filter((n) => re.test(n.id));
    expect(Math.min(...of(/right-side\/grilles\//).map((n) => n.min![1]))).toBeGreaterThan(Math.max(...of(/right-side\/portholes\//).map((n) => n.max![1])));
    expect(new Set(of(/roof\/fans\//).map((n) => n.id.split("/")[2])).size).toBe(4);
    const bNodes = nodes({ unit: "bUnit" });
    expect(bNodes.some((n) => /^nose\//.test(n.id))).toBe(false);
    expect(bNodes.filter((n) => /right-side\/portholes\//.test(n.id) && n.material === "glass")).toHaveLength(3);
  });

  it("paints each railroad's nose: the warbonnet's herald and stripe, the winged shield, the Daylight's sweep", () => {
    const sf = faceOf("santaFe");
    const yellow = ["warYellow", "warBlack", "yellowShade", "lampHead", "reflector"];
    // the stripe up the middle, the oval herald and its wings, no red showing through
    for (let z = -0.3; z <= 0.3; z += 0.025) for (const y of [1.6, 2.7, 2.85]) expect(yellow, `stripe ${z.toFixed(3)} ${y}`).toContain(sf(z, y).mat);
    for (let z = -1.3; z <= 1.3; z += 0.025) expect(yellow, `herald ${z.toFixed(3)}`).toContain(sf(z, 1.985).mat);
    for (const z of [-0.6, 0.6]) for (const y of [1.77, 2.2, 2.7]) expect(sf(z, y).mat, `red ${z} ${y}`).toBe("warRed");
    const sp = faceOf("southernPacific");
    expect([sp(0.25, 2.62).mat, sp(0.45, 1.8).mat, sp(0.95, 1.7).mat, sp(0.7, 2.3).mat]).toEqual(["spRed", "spOrange", "spRed", "spOrange"]);
    const up = faceOf("unionPacific");
    expect([up(0.8, 1.6).mat, up(0.7, 2.6).mat]).toEqual(["upYellow", "upYellow"]);
    expect(nodes({ livery: "unionPacific" }).some((n) => n.id.startsWith("nose/paint/winged-shield/"))).toBe(true);
  });

  it("stays in budget without paint on paint, and keeps its nose from afar", () => {
    for (const livery of LIVERIES) for (const unit of ["aUnit", "bUnit"]) {
      const m = emdF7({ livery, unit });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      expect(findCoplanarOverlaps(m.toGlb("f7"))).toEqual([]);
      const low = emdF7Lod({ livery, unit });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(nodes({ livery, unit }).every((n) => n.max)).toBe(true);
      if (unit === "bUnit") continue;
      // the distant nose keeps its upright face: at 2.9 m high it still stands within half a metre of the tip (the kit draws its rounding as one flat face)
      const tris = readTriangles(low.toGlb("low"));
      expect(Math.max(...tris.flatMap((t) => t.p).filter((p) => p[1] > 2.9 && p[1] < 3.2).map((p) => p[0]))).toBeGreaterThan(TIP - 0.55);
    }
  });
});
