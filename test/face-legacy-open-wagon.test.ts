// The Vte open wagon (generator/vteWagon.ts; docs/models/remaining-models.md): what makes it the
// Czechoslovak two-axle wagon and not a red box stays on it, on both sides and both ends, and every
// load lies inside its walls.

import { describe, expect, it } from "vitest";
import { VTE, VTE_NUMBER, vteWagon, vteWagonLod } from "../generator/vteWagon";
import * as extras from "../generator/wagonExtras";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { glbStats } from "../generator/glbStats";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LOADS = ["coal", "iron-ore", "grain", "stone", "sand"];
const BUDGET = 16_000;

describe("the Vte open wagon", () => {
  const m = vteWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("w", "w").root);
  /** The first thing a ray along `axis` meets coming from side `from` at (p, q) on the other two axes: material, distance out, whether its back is seen. */
  const seen = (axis: 0 | 1 | 2, from: number, p: number, q: number, list = ts): { mat: string; d: number; back: boolean } | null => {
    const [i, j] = axis === 0 ? [2, 1] : axis === 2 ? [0, 1] : [0, 2];
    let best: { mat: string; d: number; back: boolean } | null = null;
    for (const t of list) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[i!]! - a[i!]!) * (c[j!]! - a[j!]!) - (c[i!]! - a[i!]!) * (b[j!]! - a[j!]!);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((p - a[i!]!) * (c[j!]! - a[j!]!) - (c[i!]! - a[i!]!) * (q - a[j!]!)) / area;
      const v = ((b[i!]! - a[i!]!) * (q - a[j!]!) - (p - a[i!]!) * (b[j!]! - a[j!]!)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = from * (a[axis]! + u * (b[axis]! - a[axis]!) + v * (c[axis]! - a[axis]!));
      // the area's sign is the face's normal along the axis: (x, y) for z, (x, z) and (z, y) turned round
      if (!best || d > best.d) best = { mat: t.material, d, back: area * from * (axis === 2 ? 1 : -1) < 0 };
    }
    return best;
  };
  /** Seen from side s at u, along the side from left to right. */
  const at = (s: number, u: number, y: number) => seen(2, s, s * u, y)!;

  it("keeps the length, wheelbase, height and valid number painted on the photographed wagon", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(10, 3);
    expect(s.max[0] + s.min[0]).toBeCloseTo(0, 3);
    expect(s.max[1]).toBeCloseTo(VTE.top, 1);
    expect(s.min[1]).toBeCloseTo(0, 6);
    expect(s.max[2] + s.min[2]).toBeCloseTo(0, 3);
    expect(s.max[2] - s.min[2]).toBeLessThan(3.1);
    const treads = ts.filter((t) => t.p.some((p) => p[1] < 1e-4)).flatMap((t) => t.p.filter((p) => p[1] < 1e-4).map((p) => p[0]));
    expect(Math.max(...treads) - Math.min(...treads)).toBeCloseTo(6, 0);
    expect(VTE.axle * 2).toBe(6);
    expect(VTE.inner * 2).toBeCloseTo(8.76, 6);
    expect(uicCheckDigit(VTE_NUMBER)).toBe(Number(VTE_NUMBER.slice(-1)));
  });

  it("is still built by the module it came from", () => {
    expect(extras.vteWagon).toBe(vteWagon);
    expect(extras.vteWagonLod).toBe(vteWagonLod);
  });

  it("has a rim over the sides but none over the door, and posts between three plain bays", () => {
    const y = (VTE.rimFoot + VTE.top) / 2;
    for (const s of [-1, 1]) {
      for (const u of [-3.8, -1.5, 1.5, 3.8]) {
        expect(at(s, u, y)).toMatchObject({ mat: "rim", back: false });
        expect(at(s, u, y).d - at(s, u, 2.45).d).toBeGreaterThan(0.06); // it overhangs the sheet
      }
      expect(at(s, 0.5, y).mat).toBe("bodyEdge");
      for (const u of VTE.posts) expect(at(s, u, 2.0).d - at(s, u + 0.4, 2.0).d).toBeGreaterThan(0.06);
    }
    for (const e of [-1, 1]) {
      expect(seen(0, e, 0.1, y)).toMatchObject({ mat: "rim", back: false });
      expect(seen(0, e, 0.1, y)!.d - seen(0, e, 0.1, 1.5)!.d).toBeGreaterThan(0.06);
    }
  });

  it("has a pressed double door with its lock, and tipping ends with four ribs, hinges and a lock shaft", () => {
    for (const s of [-1, 1]) {
      // each leaf: sunk panels above and below the bar
      for (const [u, y] of [[-0.3, 1.5], [0.3, 1.5], [-0.25, 2.5], [0.25, 2.5]] as const) {
        expect(at(s, u, y).mat).toBe("body");
        expect(at(s, 0.03, 2.6).d - at(s, u, y).d).toBeGreaterThan(0.02);
      }
    }
    const ids = nodes.map((n) => n.id);
    for (const s of ["right", "left"]) for (const p of ["leaves", "lock-bar", "grip-plates", "lock", "hinges"]) expect(ids.some((i) => i.includes(`${s}-side/door/${p}/`)), `${s} ${p}`).toBe(true);
    for (const e of ["front", "rear"]) for (const p of ["hinges", "lock-shaft", "grab-rails-and-step", "lamp-brackets"]) expect(ids.some((i) => i.includes(`${e}-end-wall/${p}/`)), `${e} ${p}`).toBe(true);
    for (const e of [-1, 1]) for (const z of [-1.2, -0.42, 0.42, 1.2]) expect(seen(0, e, z, 1.9)!.d - seen(0, e, z + (z < 0 ? 0.2 : -0.2), 1.9)!.d).toBeGreaterThan(0.06);
  });

  it("carries its lettering, the black card field and the change-over plates on both sides", () => {
    for (const s of [-1, 1]) {
      expect(ts.filter((t) => t.material === "letter" && t.p.every((p) => p[2] * s > 1.3)).length).toBeGreaterThan(400);
      expect(at(s, -4.0, 1.6).mat).toBe("cardField");
      for (const mat of ["yellow", "redPaint"]) expect(ts.some((t) => t.material === mat && t.p.every((p) => p[2] * s > 1.2 && p[1] < 0.9))).toBe(true);
    }
  });

  it("is closed: no face is seen from its back on a side, an end or from above", () => {
    for (const s of [-1, 1]) {
      for (let u = -4.37; u <= 4.37; u += 0.127) for (let y = 0.94; y < 2.64; y += 0.103) expect(at(s, u, y)?.back, `side ${s} at ${u}, ${y}`).toBe(false);
      for (let z = -1.31; z <= 1.31; z += 0.127) for (let y = 1.29; y < 2.64; y += 0.103) expect(seen(0, s, z, y)?.back, `end ${s} at ${z}, ${y}`).toBe(false);
    }
    for (let x = -4.37; x <= 4.37; x += 0.127) for (let z = -1.41; z <= 1.41; z += 0.103) expect(seen(1, 1, x, z)?.back, `above ${x}, ${z}`).toBe(false);
    expect(seen(1, 1, 0.1, 0)).toMatchObject({ mat: "plank" });
    expect(seen(1, 1, 0.1, 0)!.d).toBeCloseTo(VTE.floor, 3);
  });

  it("keeps every load inside its walls, the budget and free of overlapping faces, near and far", () => {
    const low = vteWagonLod().toGlb("lod");
    const far = parseGlb(low);
    for (const load of LOADS) {
      const all = collectTriangles(g.json, g.bin, { loads: load });
      const heap = all.filter((t) => t.material.startsWith("load") || !ts.some((o) => o.material === t.material));
      expect(heap.length, load).toBeGreaterThan(100);
      for (const t of heap) for (const p of t.p) {
        expect(Math.abs(p[0]), load).toBeLessThan(VTE.inner - 0.005);
        expect(Math.abs(p[2]), load).toBeLessThan(VTE.hwIn - 0.005);
        expect(p[1], load).toBeGreaterThanOrEqual(VTE.floor - 1e-6);
        if (Math.abs(p[0]) > VTE.inner - 0.05 || Math.abs(p[2]) > VTE.hwIn - 0.05) expect(p[1], load).toBeLessThan(VTE.rimFoot + 0.03);
      }
      expect(all.length, load).toBeLessThanOrEqual(BUDGET);
      expect(findCoplanarOverlaps(glb, undefined, { loads: load }), load).toEqual([]);
      expect(findCoplanarOverlaps(low, undefined, { loads: load }), `far, ${load}`).toEqual([]);
      expect(collectTriangles(far.json, far.bin, { loads: load }).length, `far, ${load}`).toBeLessThanOrEqual(100);
    }
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(low)).toEqual([]);
  });
});
