// What makes the SNCF BB 27000 recognisable, measured on photographs (generator/frBb27000Nose.ts,
// frBb27000Car.ts, assets/sncf-bb27000/SOURCES.md): the bulging green nose stepping out under the raked
// windscreen, the open buffer beam with its steps and hoses, the louvred roof housings, the corrugated sides.
import { beforeAll, describe, expect, it } from "vitest";
import { sncfBb27000, sncfBb27000Lod } from "../generator/frBb27000.ts";
import { paintAt } from "../generator/frBb27000Nose.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("SNCF BB 27000", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const box = (re: RegExp) => {
    const g = nodes.filter((n) => re.test(n.id));
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = sncfBb27000();
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
  });

  it("is 19.52 m over the buffers, centred, 4.31 m high with the pantograph down", () => {
    const all = box(/./);
    expect(all.max[0]! - all.min[0]!).toBeCloseTo(19.52, 3);
    expect(Math.abs(all.max[2]! + all.min[2]!)).toBeLessThan(1e-5);
    expect(Math.abs(box(/^roof-equipment\/pantographs\/front-pantograph\//).max[1]! - 4.31)).toBeLessThan(0.03);
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph\//).max[1]!).toBeGreaterThan(5.5);
  });

  it("bulges the nose 0.28 m out under the cab front, rounded at its corners", () => {
    const nose = box(/^body\/nose\/course-1\/front\//), corner = box(/^body\/nose\/course-9\/front\//), front = box(/^body\/cab-front\/course-1\/front\//);
    expect(nose.max[0]! - front.max[0]!).toBeGreaterThan(0.25);
    expect(nose.max[0]! - corner.min[0]!).toBeGreaterThan(0.45);
    // the windscreen's one pane leans back 0.4 m and more
    const pane = box(/^ends\/front-end\/windscreen\/pane\//);
    expect(pane.max[0]! - pane.min[0]!).toBeGreaterThan(0.4);
    expect(pane.max[2]! - pane.min[2]!).toBeGreaterThan(1.8);
  });

  it("runs a shelf forward from the seam, full round to the corner, before the nose turns down", () => {
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p as unknown as number[][]);
    // the foremost surface met by a line along x at z, y: the front end, +x
    const face = (z: number, y: number): number => {
      let x = -Infinity;
      for (const [a, b, c] of tris) {
        const d = (b![1]! - c![1]!) * (a![2]! - c![2]!) + (c![2]! - b![2]!) * (a![1]! - c![1]!);
        if (Math.abs(d) < 1e-12) continue;
        const u = ((b![1]! - c![1]!) * (z - c![2]!) + (c![2]! - b![2]!) * (y - c![1]!)) / d;
        const v = ((c![1]! - a![1]!) * (z - c![2]!) + (a![2]! - c![2]!) * (y - c![1]!)) / d;
        if (u >= 0 && v >= 0 && u + v <= 1) x = Math.max(x, u * a![0]! + v * b![0]! + (1 - u - v) * c![0]!);
      }
      return x;
    };
    // the shelf's depth from the cab front's foot over the seam to the lip, between lamp and slot, over the headlight, at the corner
    for (const [z, depth] of [[0.16, 0.27], [1.0, 0.22], [1.25, 0.18]] as const)
      for (const s of [1, -1]) expect(face(s * z, 2.22) - face(s * z, 2.52), `z ${s * z}`).toBeGreaterThan(depth);
    // most of it is run before 2.34 m, and the face below the lip stands upright
    expect(face(0.16, 2.34) - face(0.16, 2.52)).toBeGreaterThan(0.2);
    expect(Math.abs(face(0.16, 2.2) - face(0.16, 1.88))).toBeLessThan(0.04);
    // the corner's full round stands far outside the chord from the lamp to the side wall
    expect(face(-1.25, 1.95)).toBeGreaterThan(8.93);
  });

  it("keeps the buffer beam open: steps, hoses, coupling and corner boxes, the low guard clear of them", () => {
    for (const e of ["front", "rear"]) {
      for (const s of ["right", "left"]) for (const part of ["corner-box", "platform", "steps", "buffer", "hoses"]) box(new RegExp(`^ends/${e}-end/buffer-gear/${s}/${part}/`));
      expect(box(new RegExp(`^ends/${e}-end/buffer-gear/rail-guard/`)).max[1]!).toBeLessThan(box(new RegExp(`^ends/${e}-end/buffer-gear/right/buffer/head/`)).min[1]! - 0.05);
      box(new RegExp(`^ends/${e}-end/buffer-gear/coupling/`));
    }
  });

  it("staggers two louvred housings along the roof, each turned into the other", () => {
    const l = box(/^roof-equipment\/left\/louvred-housing\//), r = box(/^roof-equipment\/right\/louvred-housing\//);
    expect(l.max[0]!).toBeCloseTo(-r.min[0]!, 3);
    expect(l.max[0]! - r.max[0]!).toBeGreaterThan(1.5);
    expect(l.max[1]!).toBeGreaterThan(4.05);
  });

  it("turns the livery about the vertical axis: the left side's front cab is green, the right side's rear one", () => {
    expect(paintAt(-1, 8, 2)).toBe("green");
    expect(paintAt(1, -8, 2)).toBe("green");
    expect(paintAt(1, 8, 2)).toBe("body");
    expect(paintAt(-1, 2, 1.2)).toBe("white");
  });

  it("has no flicker and no hole in the body, and a distant model with the nose's ledge", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    // the body up to its roof edge; the thin rods and cables have open ends inside their joints
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! > 1.35 && p[1]! < 3.75 && Math.abs(p[2]!) < 1.432), dir.join()).toEqual([]);
    const far = sncfBb27000Lod();
    expect(far.triangleCount()).toBeLessThanOrEqual(100);
    const low = far.toGlb("low");
    expect(findCoplanarOverlaps(low)).toEqual([]);
    const g = parseGlb(low);
    const at = (y0: number, y1: number) => Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p as unknown as number[][]).filter((p) => p[1]! > y0 && p[1]! < y1).map((p) => p[0]!));
    expect(at(2.1, 2.25) - at(2.45, 2.55)).toBeGreaterThan(0.2);
  });
});
