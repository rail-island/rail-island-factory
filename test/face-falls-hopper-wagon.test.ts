// The Falls coal hopper (generator/fallsHopper.ts, docs/models/freight-wagons.md): what the photographs
// show and the first model lacked stays on it - the folded hopper with slanted ends, the hinge rail,
// the flaps' seams and fold, the recessed centre post, the open end under the hopper, the ladder,
// the dull red-brown paint and its white markings.

import { describe, expect, it } from "vitest";
import { FALLS, FALLS_LIVERIES, FALLS_NUMBERS, fallsHopperWagon, fallsHopperWagonLod } from "../generator/fallsHopper";
import { collectTriangles, loadCommodities, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { uicCheckDigit } from "../generator/csdCoaches";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen, type V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Falls hopper wagon", () => {
  const m = fallsHopperWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("falls", "falls").root);
  /**
   * The first surface a ray along `axis` meets coming from the side `from`, at (u, y) - u the
   * body's own x for a ray across the wagon, z for one along it - and how far out it lies.
   */
  const seen = (axis: 0 | 2, from: 1 | -1, u: number, y: number): { mat: string; d: number } | null => {
    const k = axis === 2 ? 0 : 2;
    const at = axis === 2 ? u - FALLS.offset : u;
    let best: { mat: string; d: number } | null = null;
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[k] - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const p = ((at - a[k]) * (c[1] - a[1]) - (c[k] - a[k]) * (y - a[1])) / area;
      const q = ((b[k] - a[k]) * (y - a[1]) - (at - a[k]) * (b[1] - a[1])) / area;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const w = a[axis] + p * (b[axis] - a[axis]) + q * (c[axis] - a[axis]);
      const d = from * (axis === 0 ? w + FALLS.offset : w);
      if (!best || d > best.d) best = { mat: t.material, d };
    }
    return best;
  };

  it("folds the hopper in flat sheets with slanted ends over a hinge rail", () => {
    for (const s of [1, -1] as const) {
      const z = (y: number) => seen(2, s, 1.8, y)!.d;
      // one flat sheet above the crease, another leaning back in to the rim
      expect(z(3.4)).toBeCloseTo((z(3.3) + z(3.5)) / 2, 3);
      expect(z(3.2)).toBeCloseTo(1.5, 1);
      expect(z(3.9)).toBeLessThan(1.06);
      expect(z(2.8)).toBeLessThan(1.45);
      expect(seen(2, s, 1.8, 2.7)!.d).toBeCloseTo(1.5, 2);
      // the shadow gap between the rail and the flap
      expect(seen(2, s, 1.8, 2.62)!.d).toBeLessThan(1.4);
    }
    for (const e of [1, -1] as const) {
      expect(seen(0, e, -1.2, 3.5)!.d - seen(0, e, -1.2, 2.9)!.d).toBeCloseTo(0.36, 1);
      expect(seen(0, e, 1.2, 3.55)!.d).toBeGreaterThan(6.05);
    }
  });

  it("shows two flaps a side with a seam and a fold, the centre post recessed between them", () => {
    for (const s of [1, -1] as const) {
      for (const x of [-1.8, 1.8]) {
        expect(seen(2, s, x, 1.75)!.d).toBeCloseTo(1.48, 2);
        expect(seen(2, s, x, 1.0)!.d).toBeLessThan(1.44);
      }
      for (const x of [-3.03, 3.03]) expect(seen(2, s, x, 2.2)!.mat).toBe("seam");
      expect(seen(2, s, 0.05, 2.2)!.d).toBeLessThan(1.45);
      expect(nodes.filter((n) => new RegExp(`${s > 0 ? "right" : "left"}-side-frame/hinge-\\d`).test(n.id)).length).toBeGreaterThanOrEqual(FALLS.hinges.length);
    }
  });

  it("stands open under the hopper at both ends, the ladder and platform at the +x end", () => {
    for (const e of [1, -1] as const) {
      expect(seen(0, e, 1.2, 1.7)!.d, `wall ${e}`).toBeGreaterThan(5.77);
      // no wall inside the opening's feet
      const open = seen(0, e, 0.7, 1.42);
      expect(open === null || open.d < 5.75, `opening ${e}`).toBe(true);
    }
    const ladder = nodes.filter((n) => /front-end\/ladder/.test(n.id));
    expect(Math.max(...ladder.map((n) => n.max![1]!))).toBeGreaterThan(3.8);
    expect(ladder.length).toBeGreaterThan(12);
    expect(nodes.some((n) => /rear-end\/ladder/.test(n.id))).toBe(false);
  });

  it("is a dull red-brown with several blocks of white markings on each side", () => {
    const [r, gr, b] = [1, 3, 5].map((i) => parseInt(FALLS_LIVERIES[0]!.paint.upper!.color.slice(i, i + 2), 16)) as [number, number, number];
    expect(r).toBeGreaterThan(1.6 * gr);
    expect(Math.abs(gr - b)).toBeLessThan(10); // red-brown, not orange-brown
    for (const side of ["left", "right"])
      for (const block of [`cd-${side}-side-lettering/running-number`, `cd-${side}-side-lettering/emblem`, `${side}-side-data/load-table`, `${side}-side-data/tare`, `${side}-side-data/curve-marks`, `${side}-side-data/warning`])
        expect(nodes.some((n) => n.id.includes(block) && n.material === "mark"), block).toBe(true);
  });

  it("gives each livery its own photographed number and emblem", () => {
    expect(FALLS_NUMBERS).toEqual({ cd: "31 54 6687 815-6", sd: "279", viamont: "33 56 6681 271-4" });
    for (const n of [FALLS_NUMBERS.cd!, FALLS_NUMBERS.viamont!]) expect(uicCheckDigit(n)).toBe(Number(n.slice(-1)));
    for (const { value } of FALLS_LIVERIES) {
      const own = leaves(fallsHopperWagon({ livery: value }).sourceTree("f", "f").root).filter((n) => /lettering\/emblem/.test(n.id));
      expect(own.length, value).toBeGreaterThan(2);
      expect(own.every((n) => n.id.includes(`${value}-`)), value).toBe(true);
    }
  });

  it("is closed and free of flicker with every load, and keeps its folds from afar", () => {
    const low = fallsHopperWagonLod().toGlb("test", "vehicle");
    for (const l of [undefined, ...loadCommodities(glb)]) {
      expect(findCoplanarOverlaps(glb, undefined, l ? { loads: l } : undefined), `full ${l}`).toEqual([]);
      expect(findCoplanarOverlaps(low, undefined, l ? { loads: l } : undefined), `distant ${l}`).toEqual([]);
    }
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as V3[]) {
      const body = insideSeen(ts.map((t) => t.p) as [V3, V3, V3][], dir, 0.05).filter((p) => p[1] > 1.0);
      expect(body, dir.join()).toEqual([]);
    }
    const l = parseGlb(low);
    const far = collectTriangles(l.json, l.bin);
    expect(far.length).toBeLessThanOrEqual(100);
    for (const mat of ["upper", "panel", "fold"]) expect(far.some((t) => t.material === mat), mat).toBe(true);
  });
});
