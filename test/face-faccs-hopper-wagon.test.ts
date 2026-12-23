// The Faccs ballast hopper (generator/faccsHopper.ts, docs/models/freight-wagons.md): what the photographs
// show and the first model lacked stays on it - the end plates with their cut-outs, the open lower bays,
// the long operating shaft, the tube railings and levers, one paint over body and frame.

import { describe, expect, it } from "vitest";
import { FACCS, FACCS_LIVERIES, FACCS_NUMBERS, faccsHopperWagon, faccsHopperWagonLod } from "../generator/faccsHopper";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen, type V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Faccs hopper wagon", () => {
  const m = faccsHopperWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("faccs", "faccs").root);
  /** The first surface a ray across the wagon meets from the side `from` at (x, y): its material and |z|. */
  const seen = (from: 1 | -1, x: number, y: number): { mat: string; z: number } | null => {
    let best: { mat: string; z: number } | null = null;
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
      const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = from * (a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
      if (!best || z > best.z) best = { mat: t.material, z };
    }
    return best;
  };
  const box = (part: RegExp) => {
    const n = nodes.filter((k) => part.test(k.id));
    expect(n.length, String(part)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...n.map((k) => k.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...n.map((k) => k.max![i]!))) };
  };

  it("stands the hopper on end plates with a large rounded cut-out, on both sides and both ends", () => {
    for (const s of [1, -1] as const)
      for (const e of [1, -1]) {
        for (const [x, y] of [[3.6, 1.4], [3.4, 2.4], [2.2, 1.35], [2.45, 2.3]]) expect(seen(s, e * x!, y!)!.z, `plate ${s} ${e} ${x}`).toBeCloseTo(1.25, 1);
        const hole = seen(s, e * 3.0, 2.0);
        expect(hole === null || hole.z < 1.0, `cut-out ${s} ${e}`).toBe(true);
      }
    expect(nodes.filter((n) => /cut-out-rim/.test(n.id)).length).toBeGreaterThanOrEqual(4);
  });

  it("leaves the discharge bays open between the posts, the shaft running across them", () => {
    for (const s of [1, -1] as const) {
      for (const x of [-1.2, -0.7, 0.7, 1.2]) for (const y of [1.3, 1.95, 2.25]) expect(seen(s, x, y)?.z ?? -9, `bay ${s} ${x} ${y}`).toBeLessThan(1.2);
      for (const x of [-1.85, -0.18, 0.18, 1.85]) expect(seen(s, x, 1.5)!.z, `post ${s} ${x}`).toBeGreaterThan(1.2);
      for (const x of [-1.2, 0, 1.2, 3.0]) expect(seen(s, x, FACCS.shaft.y)!.z, `shaft ${s} ${x}`).toBeGreaterThan(1.4);
    }
    const shaft = box(/right-side\/shaft/);
    expect(shaft.max[0]! - shaft.min[0]!).toBeGreaterThan(5.8);
  });

  it("paints hopper, frame, plates and platforms one red-brown, the CD emblem and white number on it", () => {
    const paint = FACCS_LIVERIES[0]!.paint;
    expect(paint.frame!.color).toBe(paint.upper!.color);
    const [r, gr, b] = [1, 3, 5].map((i) => parseInt(paint.upper!.color.slice(i, i + 2), 16)) as [number, number, number];
    expect(r).toBeGreaterThan(1.6 * gr);
    expect(Math.abs(gr - b)).toBeLessThan(10); // red-brown, not orange-brown
    expect(nodes.filter((n) => /cd-(left|right)-side-lettering\/emblem/.test(n.id)).length).toBeGreaterThanOrEqual(2);
    for (const side of ["left", "right"]) {
      const n = box(new RegExp(`cd-${side}-side-lettering/running-number`));
      expect(n.max[1]! - n.min[1]!).toBeGreaterThan(0.45);
    }
  });

  it("carries tube railings, a ladder to the rim, two levers a side at the +x end and the compressor at the other", () => {
    for (const e of ["front", "rear"]) {
      const rail = box(new RegExp(`${e}-end/railings`));
      expect(rail.max[1]).toBeGreaterThan(2.15);
      expect(box(new RegExp(`${e}-end/ladder`)).max[1]).toBeGreaterThan(3.95);
    }
    // the railing is open: a ray between its bars passes
    for (const x of [5.4, -5.4]) expect(seen(1, x, 1.9), `railing ${x}`).toBeNull();
    const stand = box(/discharge-gear\/(left|right)-side\/lever-stand/);
    expect(stand.min[0]).toBeGreaterThan(3.9);
    expect(stand.max[1]).toBeCloseTo(3.12, 2);
    expect(box(/^(faccs\/)?compressor/).max[0]).toBeLessThan(-2.8);
  });

  it("shows both liveries' photographed numbers, Viamont's board only on its own", () => {
    expect(FACCS_NUMBERS).toEqual({ cd: "31 54 6990 999-0", viamont: "83 54 6992 107-5" });
    for (const n of Object.values(FACCS_NUMBERS)) expect(uicCheckDigit(n)).toBe(Number(n.slice(-1)));
    const v = leaves(faccsHopperWagon({ livery: "viamont" }).sourceTree("v", "v").root);
    expect(v.filter((n) => /lettering\/board/.test(n.id) && n.material === "board")).toHaveLength(2);
    expect(nodes.some((n) => n.material === "board")).toBe(false);
  });

  it("is closed, free of flicker and keeps the plates from afar", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) {
      const body = insideSeen(ts.map((t) => t.p) as [V3, V3, V3][], dir, 0.05).filter((p) => p[1] > 1.1);
      expect(body, dir.join()).toEqual([]);
    }
    const low = faccsHopperWagonLod().toGlb("test", "vehicle");
    const l = parseGlb(low);
    const t = collectTriangles(l.json, l.bin);
    expect(t.some((k) => k.material === "upper" && k.p.every((p) => Math.abs(Math.abs(p[2]) - 1.25) < 0.02 && p[1] < 2.7))).toBe(true);
  });
});
