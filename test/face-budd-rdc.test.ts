// What makes the Budd RDC itself (generator/usBuddRdc.ts, usBuddRdcEnd.ts; docs/models/us-transit.md): the
// recessed end door between swept panels, the corrugations in relief, the radiator housing, and the RDC-1's
// and RDC-2's own doors and windows, as Reading 9163, Lehigh Valley 40 and Boston and Maine 6211 show them.
import { describe, expect, it } from "vitest";
import { readTriangles } from "../generator/renderGlbThumb";
import { buddRdc, buddRdcLod, HOUSING, RDC_BAGGAGE, RDC_DOOR, RDC_LENGTH, RIBS } from "../generator/usBuddRdc";

const tris = { rdc1: readTriangles(buddRdc({ variant: "rdc1" }).toGlb("rdc1")), rdc2: readTriangles(buddRdc({ variant: "rdc2" }).toGlb("rdc2")) };
type Tris = (typeof tris)["rdc1"];
const TYPES = ["rdc1", "rdc2"] as const;
const points = (ts: Tris, mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
/** The panes of `mat` on side s as spans of x, merged where they touch. */
function panes(ts: Tris, mat: string, s: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const t of ts.filter((q) => q.material === mat && q.p.every((p) => s * p[2] > 1.4))) {
    const [a, b] = [Math.min(...t.p.map((p) => p[0])), Math.max(...t.p.map((p) => p[0]))];
    const hit = out.find((q) => a < q[1] + 0.02 && b > q[0] - 0.02);
    if (hit) { hit[0] = Math.min(hit[0], a); hit[1] = Math.max(hit[1], b); } else out.push([a, b]);
  }
  return out.sort((p, q) => p[0] - q[0]);
}
const wide = (q: [number, number]) => q[1] - q[0];

describe("the Budd RDC", () => {
  it.each(TYPES)("%s: the end door stands deep behind the panels, which sweep back to the corners", (type) => {
    for (const e of [1, -1]) {
      const glass = points(tris[type], "cabGlass").filter((p) => e * p[0] > 0);
      const at = (lo: number, hi: number) => glass.filter((p) => Math.abs(p[2]) > lo && Math.abs(p[2]) < hi).map((p) => e * p[0]);
      const door = Math.max(...at(-1, 0.4)), inner = Math.max(...at(0.55, 0.8)), outer = Math.max(...at(1.1, 1.4));
      expect(inner - door).toBeGreaterThan(0.2);
      expect(inner - outer).toBeGreaterThan(0.04);
    }
  });

  it.each(TYPES)("%s: twin headlights over the door, a small clear class lamp, lit red at the tail, over each window at both ends", (type) => {
    for (const e of [1, -1]) {
      const head = points(tris[type], "lampHead").filter((p) => e * p[0] > 0), lens = points(tris[type], "rdcLens").filter((p) => e * p[0] > 0);
      expect(Math.min(...head.map((p) => p[1]))).toBeGreaterThan(3.2);
      expect(head.some((p) => p[2] < -0.05) && head.some((p) => p[2] > 0.05)).toBe(true);
      const windows = points(tris[type], "cabGlass").filter((p) => Math.abs(p[2]) > 0.5);
      expect(Math.min(...lens.map((p) => p[1]))).toBeGreaterThan(Math.max(...windows.map((p) => p[1])));
      expect(lens.some((p) => p[2] < -0.8) && lens.some((p) => p[2] > 0.8)).toBe(true);
    }
  });

  it.each(TYPES)("%s: the class lamps' lenses are 0.12 m across and not red, and carry the tail role", (type) => {
    const m = buddRdc({ variant: type });
    expect(m.lamps()!.materials.rdcLens!.role).toBe("tail");
    expect(points(tris[type], "lampRed")).toEqual([]);
    const ys = points(tris[type], "rdcLens").map((p) => p[1]);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(0.12, 1);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.13);
  });

  it("gives the RDC-1 eleven windows a side, a toilet window on the left of each end and no baggage door", () => {
    for (const s of [1, -1]) {
      const all = panes(tris.rdc1, "glass", s);
      expect(all.filter((q) => wide(q) > 1.3)).toHaveLength(11);
      // the rest are the two corner doors' windows
      const doors = all.filter((q) => wide(q) < 1);
      expect(doors).toHaveLength(2);
      for (const q of doors) expect(RDC_LENGTH / 2 - Math.abs(q[0] + q[1]) / 2).toBeCloseTo((RDC_DOOR[0] + RDC_DOOR[1]) / 2, 1);
      const toilet = panes(tris.rdc1, "rdcFrost", s);
      expect(toilet).toHaveLength(1);
      // left, looking out of the end: -Z at the +X end
      expect(Math.sign(toilet[0]![0])).toBe(-s);
    }
  });

  it("gives the RDC-2 a baggage door each side of its front end, a blank room and eight windows", () => {
    for (const s of [1, -1]) {
      const all = panes(tris.rdc2, "glass", s), door = RDC_LENGTH / 2 - (RDC_BAGGAGE[0] + RDC_BAGGAGE[1]) / 2;
      expect(all.filter((q) => wide(q) > 1.3)).toHaveLength(8);
      expect(all.some((q) => Math.abs((q[0] + q[1]) / 2 - door) < 0.05)).toBe(true);
      expect(all.filter((q) => q[1] > 5.6 && q[0] < door - 0.7)).toEqual([]);
    }
  });

  it.each(TYPES)("%s: nine ribs stand out of the side under the windows", (type) => {
    for (const s of [1, -1]) {
      const crest = points(tris[type], "rdcRib").filter((p) => p[1] < 2.1 && s * p[2] > 1.53).map((p) => Math.round((p[1] - RIBS.y) / RIBS.pitch - 0.43));
      expect(new Set(crest).size).toBe(9);
    }
  });

  it.each(TYPES)("%s: the radiator housing rises over the middle, also in the distance", (type) => {
    const mid = Math.abs(RDC_LENGTH / 2 - (HOUSING.p[0] + HOUSING.p[1]) / 2);
    for (const pts of [points(tris[type], "rdcDome"), points(readTriangles(buddRdcLod({ variant: type }).toGlb("lod")), "rdcDome")]) {
      const top = pts.filter((p) => p[1] > 4.4);
      expect(Math.abs(Math.min(...top.map((p) => p[0])) + Math.max(...top.map((p) => p[0]))) / 2).toBeCloseTo(mid, 1);
      expect(top.every((p) => Math.abs(p[0]) < 3.9)).toBe(true);
    }
    expect(points(tris[type], "rdcMesh").some((p) => p[1] > 4.2)).toBe(true);
  });

  it("letters each car after its photograph: Reading in ink, the Boston and Maine's blue mark on both ends", () => {
    expect(points(tris.rdc1, "rdcBlue")).toEqual([]);
    for (const e of [1, -1]) for (const z of [1, -1]) expect(points(tris.rdc2, "rdcBlue").some((p) => e * p[0] > 12 && z * p[2] > 0.5)).toBe(true);
    // the railroad's name on both letterboards
    for (const type of TYPES) for (const s of [1, -1]) expect(points(tris[type], "rdcInk").some((p) => s * p[2] > 1.49 && p[1] > 3.05 && Math.abs(p[0]) < 5)).toBe(true);
  });
});
