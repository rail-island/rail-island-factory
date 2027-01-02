// The Eas open wagon and its type Eanos (generator/easWagon.ts, cdCargoEanos.ts, openWagonKit.ts;
// docs/models/wagons.md "The Eas", "The Eanos"): what makes them CD Cargo's wagons and not a red box
// on wheels stays on them, on both sides and both ends, and the largest load keeps to the budget.

import { describe, expect, it } from "vitest";
import { EAS, EAS_NUMBER, easWagon, easWagonLod } from "../generator/easWagon";
import { EANOS, EANOS_NUMBER, cdCargoEanos, cdCargoEanosLod } from "../generator/cdCargoEanos";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { glbStats } from "../generator/glbStats";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LOADS = ["coal", "iron-ore", "grain", "stone", "sand", "wood"];
const BUDGET = 16_000;

const TYPES = [
  { name: "Eas", build: easWagon, lod: easWagonLod, number: EAS_NUMBER, length: 14.04, axles: [-5.4, -3.6, 3.6, 5.4], m: EAS, sheet: { u: -0.55, y: 1.5 } },
  { name: "Eanos", build: cdCargoEanos, lod: cdCargoEanosLod, number: EANOS_NUMBER, length: 15.74, axles: [-6.25, -4.45, 4.45, 6.25], m: EANOS, sheet: { u: 0, y: 2.6 } },
] as const;

describe.each(TYPES)("the $name", (w) => {
  const m = w.build();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("w", "w").root);
  const back = (t: { p: readonly (readonly number[])[] }, axis: 0 | 2, from: number) => {
    const [a, b, c] = t.p as unknown as [V3, V3, V3];
    const n = axis === 2 ? (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) : (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    return n * from < 0;
  };
  /** The first thing a level ray meets from side or end `from`: its material, how far out it lies and whether its back is seen; null where the ray passes. */
  const seen = (axis: 0 | 2, from: number, p: number, y: number): { mat: string; d: number; back: boolean } | null => {
    const o = axis === 0 ? 2 : 0;
    let best: { mat: string; d: number; back: boolean } | null = null;
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[o]! - a[o]!) * (c[1] - a[1]) - (c[o]! - a[o]!) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((p - a[o]!) * (c[1] - a[1]) - (c[o]! - a[o]!) * (y - a[1])) / area;
      const v = ((b[o]! - a[o]!) * (y - a[1]) - (p - a[o]!) * (b[1] - a[1])) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = from * (a[axis]! + u * (b[axis]! - a[axis]!) + v * (c[axis]! - a[axis]!));
      if (!best || d > best.d) best = { mat: t.material, d, back: back(t, axis, from) };
    }
    return best;
  };
  /** Seen from side s at u, along the side from left to right. */
  const at = (s: number, u: number, y: number) => seen(2, s, s * u, y)!;

  it("keeps the published length, pivots and wheelbase and the photographed wagon's valid number", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(w.length, 3);
    expect(s.max[1]).toBeCloseTo(w.m.top, 3);
    expect(s.min[1]).toBeCloseTo(0, 5);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    const axles = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => Math.round(((n.min![0] + n.max![0]) / 2) * 100) / 100).sort((a, b) => a - b);
    expect(axles).toEqual(w.axles);
    expect(uicCheckDigit(w.number)).toBe(Number(w.number.slice(-1)));
  });

  it("has a heavy rim standing out over the stanchions, all round", () => {
    const y = (w.m.rimFoot + w.m.top) / 2;
    expect(w.m.top - w.m.rimFoot).toBeGreaterThan(0.13);
    for (const s of [-1, 1]) {
      for (const u of [-w.m.inner + 0.5, w.sheet.u, w.m.inner - 0.5]) expect(at(s, u, y)).toMatchObject({ mat: "rim", back: false });
      expect(at(s, 1.0, y).d).toBeCloseTo(w.m.rimHw, 3);
      expect(at(s, 1.0, y).d - w.m.postHw).toBeGreaterThan(0.03);
      expect(seen(0, s, 0.2, y)!.mat).toBe("rim");
    }
  });

  it("carries its stanchions at the measured places, standing out from the sheet", () => {
    for (const s of [-1, 1])
      for (const u of w.m.posts) {
        expect(at(s, u, 2.6)).toMatchObject({ mat: "bodyEdge", back: false });
        expect(at(s, u, 2.6).d).toBeGreaterThan(w.m.hw + 0.06);
      }
    for (const s of [-1, 1]) expect(at(s, w.sheet.u, w.sheet.y)).toMatchObject({ mat: "body" });
  });

  it("shows the CD Cargo logo, several panels of lettering and the number on both sides", () => {
    const letters = ts.filter((t) => t.material === "letter");
    for (const s of [-1, 1]) {
      const mine = letters.filter((t) => t.p.every((p) => p[2] * s > 1.3));
      const within = (u0: number, u1: number, y0: number, y1: number) => mine.filter((t) => t.p.every((p) => p[0] * s >= u0 && p[0] * s <= u1 && p[1] >= y0 && p[1] <= y1)).length;
      const u = w.name === "Eas" ? 0.05 : 0.8;
      expect(within(u, u + 1.1, 2.18, 2.45)).toBeGreaterThan(40);
      expect(mine.length).toBeGreaterThan(500);
    }
    for (const side of ["right", "left"]) expect(nodes.some((n) => n.id.includes(`${side}-side/`) && n.id.includes("running-number/"))).toBe(true);
  });

  it("rides dark Y25 bogies whose bowed frame spans the wheels", () => {
    const frame = nodes.filter((n) => /side-frame/.test(n.id));
    const ends = [Math.min(...frame.map((n) => n.min![0])), Math.max(...frame.filter((n) => n.max![0] < 0).map((n) => n.max![0]))];
    expect(ends[1]! - ends[0]!).toBeCloseTo(3.02, 1);
    expect(Math.min(...frame.map((n) => n.min![1]))).toBeLessThan(0.5);
    // no pale springs: every running-gear paint but the worn tread is darker than the body
    for (const name of ["spring", "y25", "y25Edge", "y25Dark"]) {
      const c = ts.find((t) => t.material === name)!.color;
      expect(Math.max(...c)).toBeLessThan(0.08);
    }
  });

  it("is a closed body with a real inside: no face is seen from its back on a side or an end", () => {
    for (const s of [-1, 1]) {
      for (let u = -w.m.inner; u <= w.m.inner; u += 0.11) for (let y = 1.05; y < w.m.top; y += 0.13) expect(at(s, u, y)?.back, `side ${s} at ${u}, ${y}`).toBe(false);
      for (let z = -1.3; z <= 1.3; z += 0.11) for (let y = 1.3; y < w.m.top; y += 0.13) expect(seen(0, s, z, y)?.back, `end ${s} at ${z}, ${y}`).toBe(false);
    }
    // looking down into the empty wagon: its floor
    const floor = ts.filter((t) => t.material === "inside" && t.n[0]![1] > 0.9 && t.p.every((p) => Math.abs(p[1] - w.m.floor) < 1e-3));
    expect(floor.length).toBeGreaterThan(0);
  });

  it("keeps to 16,000 triangles and free of overlapping faces at rest and with every load, near and far", () => {
    for (const load of [false, ...LOADS] as Array<string | false>) {
      expect(collectTriangles(g.json, g.bin, { loads: load }).length, String(load)).toBeLessThanOrEqual(BUDGET);
      expect(findCoplanarOverlaps(glb, undefined, { loads: load }), String(load)).toEqual([]);
    }
    expect(findCoplanarOverlaps(w.lod().toGlb("lod"))).toEqual([]);
    const far = parseGlb(w.lod().toGlb("lod"));
    for (const load of LOADS) expect(findCoplanarOverlaps(w.lod().toGlb("lod"), undefined, { loads: load }), `far, ${load}`).toEqual([]);
    for (const load of LOADS) expect(collectTriangles(far.json, far.bin, { loads: load }).length, `far, ${load}`).toBeLessThanOrEqual(100);
  });
});

describe("what only the Eas or the Eanos has", () => {
  const tris = (b: () => ReturnType<typeof easWagon>) => {
    const g = parseGlb(b().toGlb("t"));
    return collectTriangles(g.json, g.bin);
  };
  it("the Eas: two double doors a side over an ochre sill, yellow lettering, a folding end hung from a bar", () => {
    const ts = tris(easWagon);
    for (const s of [-1, 1])
      for (const [a, b] of EAS.doors) {
        const sill = ts.filter((t) => t.material === "sillOchre" && t.p.every((p) => p[2] * s > 1.3 && p[0] * s >= a - 0.1 && p[0] * s <= b + 0.1));
        expect(sill.length).toBeGreaterThan(0);
      }
    const letter = ts.find((t) => t.material === "letter")!.color;
    expect(letter[0] / letter[2]).toBeGreaterThan(2);
    const ids = leaves(easWagon().sourceTree("e", "e").root).map((n) => n.id);
    for (const e of ["front", "rear"]) for (const part of ["rail-2", "lock-tube", "flap-foot"]) expect(ids.some((i) => i.startsWith(`body/${e}-end-wall/${part}/`)), `${e} ${part}`).toBe(true);
  });
  it("the Eanos: one door a side, white lettering on wine red, orange grab rails at the right-hand corners", () => {
    const ts = tris(cdCargoEanos);
    const letter = ts.find((t) => t.material === "letter")!.color;
    expect(Math.max(...letter) / Math.min(...letter)).toBeLessThan(1.2);
    const body = ts.find((t) => t.material === "body")!.color;
    expect(body[0] / body[1]).toBeGreaterThan(5); // wine red, not the Eas's brown
    for (const s of [-1, 1]) {
      const sill = ts.filter((t) => t.material === "sillGrey" && t.p.every((p) => p[2] * s > 1.3)).flatMap((t) => t.p.map((p) => p[0] * s));
      expect(Math.min(...sill)).toBeGreaterThan(EANOS.door[0]);
      expect(Math.max(...sill)).toBeLessThan(EANOS.door[1]);
      const rail = ts.filter((t) => t.material === "orange" && t.p.every((p) => p[2] * s > 1.4 && p[1] > 1.34)).flatMap((t) => t.p.map((p) => p[0] * s));
      expect(Math.min(...rail)).toBeGreaterThan(7);
      expect(Math.max(...rail)).toBeGreaterThan(EANOS.rim);
    }
  });
});
