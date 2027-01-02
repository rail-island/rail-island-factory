// The ten-axle low loader Uaai (generator/uaaiLowLoader.ts; docs/models/remaining-models.md): what makes
// it that wagon stays on it - the painted measures, the curved goosenecks over the bogies, the five-axle
// plate-frame bogies with their springs, the booths, the lettering - and the largest load keeps to the budget.

import { describe, expect, it } from "vitest";
import { UAAI, UAAI_NUMBER, heavyWagon, heavyWagonLod } from "../generator/uaaiLowLoader";
import * as wagonExtras from "../generator/wagonExtras";
import { LOD_GLASS } from "../generator/lodKit";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { glbStats } from "../generator/glbStats";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const LOADS = ["goods", "steel", "wood", "lumber", "cement"];
const BUDGET = 16_000;

describe("the Uaai low loader", () => {
  const m = heavyWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("w", "w").root);
  const cell = (v: number) => Math.floor(v / 0.2);
  /** The triangles a ray along each axis may meet, by the cell of its place along the wagon (across it, for a ray from an end). */
  const near = ([2, 0, 0] as const).map((k) => {
    const cells = new Map<number, typeof ts>();
    for (const t of ts) {
      const v = t.p.map((p) => p[k]);
      for (let c = cell(Math.min(...v)); c <= cell(Math.max(...v)); c++) {
        if (!cells.has(c)) cells.set(c, []);
        cells.get(c)!.push(t);
      }
    }
    return cells;
  }) as [Map<number, typeof ts>, Map<number, typeof ts>, Map<number, typeof ts>];
  /** The first thing a ray along `axis` from side `from` meets at (p, q) of the other two axes; null where it passes. */
  const seen = (axis: 0 | 1 | 2, from: number, p: number, q: number): { mat: string; d: number; back: boolean } | null => {
    const [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
    let best: { mat: string; d: number; back: boolean } | null = null;
    for (const t of near[axis].get(cell(axis === 2 ? p : q)) ?? []) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[i]! - a[i]!) * (c[j]! - a[j]!) - (c[i]! - a[i]!) * (b[j]! - a[j]!);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((p - a[i]!) * (c[j]! - a[j]!) - (c[i]! - a[i]!) * (q - a[j]!)) / area;
      const v = ((b[i]! - a[i]!) * (q - a[j]!) - (p - a[i]!) * (b[j]! - a[j]!)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const d = from * (a[axis]! + u * (b[axis]! - a[axis]!) + v * (c[axis]! - a[axis]!));
      if (!best || d > best.d) best = { mat: t.material, d, back: area * from < 0 };
    }
    return best;
  };
  /** Seen from side s at u, along the side from left to right. */
  const at = (s: number, u: number, y: number) => seen(2, s, s * u, y);
  /** Seen from above. */
  const top = (x: number, z: number) => seen(1, 1, z, x);

  it("keeps the painted length, pivots and wheelbase, the gauge and the photographed wagon's valid number", () => {
    const s = glbStats(glb);
    expect(s.max[0] - s.min[0]).toBeCloseTo(26.68, 3);
    expect(s.min[1]).toBeCloseTo(0, 5);
    expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(3.1);
    expect(UAAI.pivot * 2).toBeCloseTo(17.91, 5);
    const axles = nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id)).map((n) => Math.round(((n.min![0] + n.max![0]) / 2) * 1000) / 1000).sort((a, b) => a - b);
    expect(axles).toEqual([-11.955, -10.455, -8.955, -7.455, -5.955, 5.955, 7.455, 8.955, 10.455, 11.955]);
    expect(uicCheckDigit(UAAI_NUMBER)).toBe(Number(UAAI_NUMBER.slice(-1)));
    expect(wagonExtras.heavyWagon).toBe(heavyWagon);
    expect(wagonExtras.heavyWagonLod).toBe(heavyWagonLod);
  });

  it("rides two five-axle bogies turning about their middle axles", () => {
    expect(m.rig?.supports?.map((s) => [s.x, s.axles]).sort((a, b) => a[0]! - b[0]!)).toEqual([[-UAAI.pivot, 5], [UAAI.pivot, 5]]);
  });

  it("clears the girder when a bogie turns for the painted 80 m curve", () => {
    // the gooseneck comes down inboard of the bogie: its frame's inner corner swings toward it
    const yaw = Math.asin(UAAI.pivot / 80);
    const corner = -3.76 * Math.cos(yaw) - 1.275 * Math.sin(yaw);
    // the lowest 0.6 m to 0.9 m of the bogie's end stands across the neck's foot curve there
    for (const y of [0.62, 0.9]) {
      const neck = ts.filter((t) => t.material === "body" && t.p.some((p) => p[0] > 4) && t.p.every((p) => p[0] > 3.9 && p[0] < 5.6) && Math.min(...t.p.map((p) => p[1])) <= y && Math.max(...t.p.map((p) => p[1])) >= y);
      let reach = 0;
      for (const t of neck) for (let k = 0; k < 3; k++) {
        const [a, b] = [t.p[k]!, t.p[(k + 1) % 3]!];
        if ((a[1] - y) * (b[1] - y) < 0) reach = Math.max(reach, a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      expect(reach).toBeGreaterThan(4.5);
      expect(UAAI.pivot + corner, `at ${y} m`).toBeGreaterThan(reach);
    }
  });

  it("hangs a level well deck 0.9 m over the rail between two goosenecks that curve down to it", () => {
    for (const x of [-3, -1, 1, 3]) expect(top(x, 0.5)).toMatchObject({ mat: "deck", back: false });
    for (const x of [-3.9, 0.04, 3.9]) expect(top(x, 1.2)!.d).toBeCloseTo(UAAI.deck, 1);
    expect(top(2, 0)!.d).toBeCloseTo(UAAI.deck, 3);
    for (const e of [-1, 1]) {
      // the slope rises all the way, steepest in its middle, to the girder's top over the bogie
      const h = [4.1, 4.4, 4.7, 5.0, 5.3, 6.0].map((x) => top(e * x, 0.4)!.d);
      for (let k = 1; k < h.length; k++) expect(h[k]!).toBeGreaterThan(h[k - 1]!);
      expect(h[2]! - h[1]!).toBeGreaterThan(h[1]! - h[0]!);
      expect(h[2]! - h[1]!).toBeGreaterThan(h[4]! - h[3]!);
      expect(h[5]!).toBeCloseTo(UAAI.top, 2);
    }
    // the girder stands on the bogie: a slide on the turntable's ring, no gap
    const slides = nodes.filter((n) => /end-box\/sweep/.test(n.id)).map((n) => n.min![1]);
    const ring = nodes.filter((n) => /\/turntable\//.test(n.id) && n.max![2] > 1.1).map((n) => n.max![1]);
    expect(Math.min(...slides)).toBeLessThanOrEqual(Math.max(...ring) + 1e-4);
  });

  it("carries eight stakes, in sockets on the girder", () => {
    for (const s of [-1, 1]) for (const e of [-1, 1]) for (const x of UAAI.stakes) {
      expect(at(s, e * x, 2.4)!.d).toBeCloseTo(1.34, 2);
      expect(at(s, e * x, 1.65)!.d).toBeCloseTo(1.362, 3);
      expect(at(s, e * (x + 0.3), 2.4)?.mat).not.toBe("frame");
    }
  });

  it("has a booth on each bogie, with a window in each of its doors, and round buffers in casings", () => {
    const pane = ts.filter((t) => t.material === "pane");
    for (const e of [-1, 1]) for (const s of [-1, 1]) {
      expect(pane.some((t) => t.p.every((p) => p[0] * e > UAAI.booth[0] && p[2] * s > UAAI.boothHw))).toBe(true);
      const buffer = seen(0, e, 1.05, s * 0.875)!;
      expect(buffer).toMatchObject({ mat: "bufferHead", back: false });
      expect(buffer.d).toBeCloseTo(UAAI.head, 3);
      // round: its corner is open
      expect(seen(0, e, 1.05 + 0.2, s * (0.875 + 0.2))?.mat).not.toBe("bufferHead");
    }
  });

  it("letters both sides with the number, the load table and the notices", () => {
    for (const side of ["right", "left"])
      for (const part of ["running-number", "load-table", "weights", "notices", "loading-diagrams"]) expect(nodes.some((n) => n.id.includes(`${side}-lettering/${part}`)), `${side} ${part}`).toBe(true);
    for (const s of [-1, 1]) expect(ts.filter((t) => t.material === "letter" && t.p.every((p) => p[2] * s > 1.2)).length).toBeGreaterThan(300);
  });

  it("is closed: no face is seen from its back on a side, an end or from above", () => {
    const bad: string[] = [];
    for (const s of [-1, 1]) {
      for (let u = -13.2; u <= 13.2; u += 0.173) for (let y = 0.05; y < 3.5; y += 0.117) if (at(s, u, y)?.back) bad.push(`side ${s} at ${u.toFixed(2)}, ${y.toFixed(2)}`);
      for (let z = -1.3; z <= 1.3; z += 0.073) for (let y = 0.05; y < 3.5; y += 0.071) if (seen(0, s, y, z)?.back) bad.push(`end ${s} at ${z.toFixed(2)}, ${y.toFixed(2)}`);
      for (let x = -13.2; x <= 13.2; x += 0.173) for (let z = -1.4; z <= 1.4; z += 0.117) if (seen(1, s, z, x)?.back) bad.push(`${s > 0 ? "above" : "below"} at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });

  it("keeps to 16,000 triangles and free of overlapping faces at rest and with every load, near and far", () => {
    const low = heavyWagonLod().toGlb("lod");
    const far = parseGlb(low);
    for (const load of [false, ...LOADS] as Array<string | false>) {
      expect(collectTriangles(g.json, g.bin, { loads: load }).length, String(load)).toBeLessThanOrEqual(BUDGET);
      expect(findCoplanarOverlaps(glb, undefined, { loads: load }), String(load)).toEqual([]);
      expect(collectTriangles(far.json, far.bin, { loads: load }).length, `far, ${load}`).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low, undefined, { loads: load }), `far, ${load}`).toEqual([]);
    }
    expect(collectTriangles(far.json, far.bin).some((t) => t.material === LOD_GLASS)).toBe(true);
  });

  it("stands every load on the deck, inside the gauge", () => {
    for (const load of LOADS) {
      const own = collectTriangles(g.json, g.bin, { loads: load }).filter((t) => t.load).flatMap((t) => t.p);
      const lo = (k: 0 | 1 | 2) => Math.min(...own.map((p) => p[k])), hi = (k: 0 | 1 | 2) => Math.max(...own.map((p) => p[k]));
      expect(lo(1), load).toBeGreaterThan(UAAI.deck - 0.001);
      expect(lo(1), load).toBeLessThan(UAAI.deck + 0.02);
      expect(hi(1), load).toBeLessThanOrEqual(4.7);
      expect(Math.max(hi(0), -lo(0)), load).toBeLessThanOrEqual(UAAI.well);
      expect(Math.max(hi(2), -lo(2)), load).toBeLessThanOrEqual(1.45);
    }
  });
});
