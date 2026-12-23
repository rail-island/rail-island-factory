// What makes the DRG E 94 recognisable (docs/models/germany-trains.md, assets/drg-e94/SOURCES.md): the fish-belly girder
// with openings cut through it, tall louvre panels in two rows, deep outside bogie frames that hide the wheels, two hoods.
import { beforeAll, describe, expect, it } from "vitest";
import { BELLY, E94_AXLES, FRONT_LOUVRES, GIRDER, LOUVRES, LOWER_LOUVRES, LOWER_Y, OPENINGS, UPPER_Y, drgE94, drgE94Lod, e94Number } from "../generator/deE94.ts";
import { FRAME_Z, PIVOT, SANDBOXES } from "../generator/deE94Gear.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("DRG E 94", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const some = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = some(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** Whether a triangle of `list` covers (x, y) seen along z. */
  const covers = (list: typeof tris, x: number, y: number): boolean =>
    list.some(({ p }) => {
      const side = [0, 1, 2].map((i) => { const a = p[i]!, b = p[(i + 1) % 3]!; return (b[0]! - a[0]!) * (y - a[1]!) - (b[1]! - a[1]!) * (x - a[0]!); });
      return side.every((v) => v > 1e-9) || side.every((v) => v < -1e-9);
    });
  beforeAll(() => {
    const m = drgE94();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("is 18.60 m over the buffers, on two three-axle bogies 10 m apart", () => {
    const xs = tris.flatMap((t) => t.p.map((q) => q[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(18.6, 2);
    expect(drgE94().triangleCount()).toBeLessThanOrEqual(16_000);
    expect(PIVOT * 2).toBe(10);
    expect(E94_AXLES[0] * 2).toBeCloseTo(13.7, 5);
    for (const end of ["front", "rear"]) {
      expect(new Set(some(new RegExp(`^bogies/${end}-bogie/wheelset`)).map((n) => n.id.split("/")[2])).size).toBe(3);
      expect(box(new RegExp(`^bogies/${end}-bogie/wheelset`)).min[1]!).toBeCloseTo(0, 2);
    }
  });

  it("stands on a fish-belly girder with openings cut right through it", () => {
    expect(BELLY[0]![1]).toBeLessThan(BELLY[BELLY.length - 1]![1] - 0.2);
    const plate = tris.filter((t) => t.material === "girder" && t.p.every((q) => q[1]! > 0.95 && Math.abs(q[2]!) > 1.4));
    for (const s of [1, -1]) {
      const near = plate.filter((t) => t.p.every((q) => q[2]! * s > 0));
      for (const e of [1, -1])
        for (const h of OPENINGS) {
          const mid = (h.x[0]! + h.x[h.x.length - 1]!) / 2 + 0.003, k = h.x.findIndex((x) => x > mid);
          const y = (h.lo[k]! + h.hi[k]! + h.lo[k - 1]! + h.hi[k - 1]!) / 4;
          expect(covers(near, e * mid, y), `open at ${e * mid}`).toBe(false);
        }
      // solid between the openings, and at the ends
      for (const x of [0.5, 2.3, 4]) expect(covers(near, x, 1.42), `solid at ${x}`).toBe(true);
    }
    // daylight: nothing at all stands behind the big middle opening
    expect(covers(tris, 0.2, 1.38)).toBe(false);
    expect(box(/^body\/girder\/right/).max[0]!).toBeCloseTo(GIRDER, 1);
  });

  it("fills the side with tall louvre panels, five over three, alike on both sides", () => {
    expect(LOUVRES.length).toBe(5);
    expect(LOWER_LOUVRES.length).toBe(3);
    for (const y of [UPPER_Y, LOWER_Y]) expect(y[1] - y[0]).toBeGreaterThan(0.7);
    for (const side of ["right", "left"]) {
      for (let i = 1; i <= 5; i++) expect(some(new RegExp(`^body/${side}-side/upper-louvre-${i}/slats`)).length).toBeGreaterThan(0);
      expect(new Set(some(new RegExp(`^body/${side}-side/lower-louvre-`)).map((n) => n.id.split("/")[2])).size).toBe(3);
      // the slats of one panel: eleven or more, each two triangles
      expect(some(new RegExp(`^body/${side}-side/upper-louvre-1/slats`)).reduce((n, l) => n + l.triangles, 0)).toBeGreaterThanOrEqual(22);
    }
  });

  it("hides the wheels behind deep outside frames with sandboxes and axle covers", () => {
    const outer = tris.filter((t) => t.p.every((q) => Math.abs(q[2]! - FRAME_Z) < 0.4 && q[2]! >= FRAME_Z - 0.001 && q[1]! < 1.25));
    for (const e of [1, -1])
      for (const x of E94_AXLES) {
        expect(covers(outer, e * x + 0.01, 0.61)).toBe(true);
        expect(covers(outer, e * x + 0.01, 1.1)).toBe(true);
        // only the foot of the wheel shows
        expect(covers(outer, e * x + 0.01, 0.1)).toBe(false);
      }
    for (const end of ["front", "rear"]) {
      expect(new Set(some(new RegExp(`^bogies/${end}-bogie/sandboxes/`)).map((n) => n.id.split("/")[3])).size).toBe(2 * SANDBOXES.length);
      expect(box(new RegExp(`^bogies/${end}-bogie/sandboxes/`)).max[2]!).toBeGreaterThan(FRAME_Z + 0.25);
    }
  });

  it("carries louvres on the front of end 2 only, the pipe coil there, and the photographed number", () => {
    expect(some(/^body\/front-hood\/front\/front-louvre-/).length).toBeGreaterThan(0);
    expect(some(/^body\/rear-hood\/front\/front-louvre-/).length).toBe(0);
    expect(FRONT_LOUVRES.reduce((a, [p, q]) => a + p + q, 0)).toBeGreaterThan(0.5);
    expect(new Set(some(/cooling-coil/).map((n) => n.id.split("/").slice(0, 3).join("/")))).toEqual(new Set(["body/front-hood/left-under"]));
    expect(e94Number("green")).toBe("E94 192");
  });

  it("raises the rear pantograph only", () => {
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph/).max[1]! - box(/^roof-equipment\/pantographs\/front-pantograph/).max[1]!).toBeGreaterThan(0.8);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const body = (p: readonly number[]) => p[1]! > 1.1 && p[1]! < 4.6;
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).filter(body).length, dir.join()).toBeLessThanOrEqual(2);
  });

  it("keeps the girder, the louvres and the hoods in the distant model", () => {
    const m = drgE94Lod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low")), mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["green", "girder", "farLouvre", "roof", "vent", "lodGlass"]) expect(mats.has(x), x).toBe(true);
  });
});
