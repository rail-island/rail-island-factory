// The EMD F40PH's face, sides and paint (generator/usF40ph.ts, usF40phNose.ts): what names the
// type, measured from the photographs in assets/emd-f40ph. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { emdF40ph, emdF40phLod } from "../generator/usF40ph";
import { F40_TIP } from "../generator/usF40phNose";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const LIVERIES = ["phaseIII", "phaseII"];
const GLB = new Map(LIVERIES.map((livery) => [livery, emdF40ph({ livery }).toGlb("f40")]));
const TRIS = new Map(LIVERIES.map((livery) => [livery, readTriangles(GLB.get(livery)!)]));
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const nodes = (livery: string) => leaves(emdF40ph({ livery }).sourceTree("f40", "F40PH").root);

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(livery: string, k: 0 | 2, e: number, a: number, y: number): { mat: string; at: number } {
  const o = k === 0 ? 2 : 0;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of TRIS.get(livery)!) {
    const D = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / D;
    const v = ((q[o] - p[o]) * (y - p[1]) - (a - p[o]) * (q[1] - p[1])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}
/** The face at (z, y): the paint and the depth behind the nose tip. */
const front = (livery: string, z: number, y: number) => { const h = look(livery, 0, 1, z, y); return { mat: h.mat, d: F40_TIP - h.at }; };
/** The side s at d behind the tip and height y. */
const flank = (livery: string, s: number, d: number, y: number) => look(livery, 2, s, F40_TIP - d, y).mat;

describe("the EMD F40PH's face", () => {
  it("has two tall panes in a tall, nearly upright cab front that is a vee in plan", () => {
    for (const s of [1, -1]) {
      for (const [z, y] of [[0.16, 3.55], [0.25, 3.83], [1.05, 3.45], [1.3, 3.6]] as const) expect(front("phaseIII", s * z, y).mat, `${s * z}, ${y}`).toBe("cabGlass");
      // 0.2 m back for each metre up, 0.32 m for each metre out
      expect(front("phaseIII", s * 0.35, 4.0).d - front("phaseIII", s * 0.35, 3.5).d).toBeLessThan(0.16);
      expect(front("phaseIII", s * 1.2, 3.6).d - front("phaseIII", s * 0.2, 3.6).d).toBeCloseTo(0.32, 1);
    }
    // the post between them, and half a metre of black front over them for the number boards
    expect(front("phaseIII", 0, 3.7).mat).toBe("faceBlack");
    expect(front("phaseIII", 0.6, 4.42).mat).toBe("faceBlack");
    // the cab stands over a metre behind the nose
    expect(front("phaseIII", 0.2, 3.7).d).toBeGreaterThan(1.2);
    expect(front("phaseIII", 0.2, 2.5).d).toBeLessThan(0.35);
  });

  it("shows the unit's number in both number boards and the lamps where the photographs have them", () => {
    for (const [livery, board, figure] of [["phaseIII", "boardGrey", "figureGrey"], ["phaseII", "boardWhite", "letterBlack"]] as const) {
      for (const s of [1, -1]) {
        expect(front(livery, s * 0.26, 4.21).mat).toBe(board);
        const row = Array.from({ length: 80 }, (_, i) => front(livery, s * (0.3 + i * 0.0065), 4.21).mat);
        expect(row).toContain(figure);
      }
      for (const y of [2.684, 2.904]) expect(front(livery, 0, y).mat).toBe("lampHead");
      expect(front(livery, 0, 4.25).mat).toBe("beacon");
    }
    for (const s of [1, -1]) {
      expect(front("phaseIII", s * 1.29, 1.925).mat).toBe("ditch");
      expect(front("phaseII", s * 1.29, 1.925).mat).toBe("silver");
      expect(front("phaseIII", s * 1.1, 4.13).mat).toBe("lampRed");
    }
  });

  it("carries the large wordmark across the nose's right half over the stripes", () => {
    const marks = TRIS.get("phaseIII")!.filter((t) => t.material === "letterBlack" && t.p.every((p) => p[0] > 7.3));
    const z = marks.flatMap((t) => t.p.map((p) => p[2])), y = marks.flatMap((t) => t.p.map((p) => p[1]));
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(1.2);
    expect(Math.min(...z)).toBeGreaterThan(0.15);
    expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(0.27);
  });
});

describe("the EMD F40PH's sides", () => {
  it("has a door of the body's paint with a pane in its upper part and steps under it", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) {
      expect(flank(livery, s, 3.56, 3.55)).toBe("cabGlass");
      expect(flank(livery, s, 3.56, 2.88)).toBe("silver");
      expect(flank(livery, s, 3.56, 3.17)).toBe("faceBlack");
      expect(flank(livery, s, 2.3, 3.5)).toBe("cabGlass");
    }
    expect(nodes("phaseIII").filter((n) => n.id.includes("door-steps")).length).toBeGreaterThan(0);
  });

  it("wears each scheme's stripes round nose and side alike", () => {
    for (const [y, mat] of [[2.0, "silver"], [2.25, "amBlue"], [2.45, "amWhite"], [2.65, "amRed"], [2.86, "silver"]] as const) {
      expect(front("phaseIII", -0.7, y).mat).toBe(mat);
      expect(flank("phaseIII", 1, 11.8, y)).toBe(mat);
    }
    for (const [y, mat] of [[1.995, "amWhite"], [2.2, "deepBlue"], [2.39, "amWhite"], [2.6, "amRed"], [2.755, "amWhite"]] as const) {
      expect(front("phaseII", -0.7, y).mat).toBe(mat);
      expect(flank("phaseII", -1, 11.8, y)).toBe(mat);
    }
  });

  it("has four roof fans, the radiators' three banks and an open platform behind the flat rear wall", () => {
    const all = nodes("phaseIII");
    expect(new Set(all.map((n) => /roof\/fans\/fan(-\d+)?/.exec(n.id)?.[0]).filter(Boolean)).size).toBe(4);
    for (const s of [1, -1]) for (const d of [12.0, 13.5, 15.0]) expect(flank("phaseIII", s, d, 3.85)).toMatch(/mesh/);
    // the tread stands behind the wall, under the open sky
    const tread = TRIS.get("phaseIII")!.filter((t) => t.material === "tread").flatMap((t) => t.p.map((p) => p[0]));
    expect(Math.min(...tread)).toBeLessThan(-8.3);
  });
});

describe("the EMD F40PH's meshes", () => {
  it.each(LIVERIES)("%s keeps its budgets and lies flat on nothing", (livery) => {
    expect(emdF40ph({ livery }).triangleCount()).toBeLessThanOrEqual(15_500);
    const low = emdF40phLod({ livery });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(livery)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("f40"))).toEqual([]);
    const z = TRIS.get(livery)!.flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.max(...z) + Math.min(...z)).toBeCloseTo(0, 6);
  });
});
