// What makes the two 50 ft boxcars recognisable (docs/models/us-freight.md, "Boxcar"): the posts' places,
// the side sill deep between the trucks, the door leaves and their ribs, the pressed ends, the bare metal
// roof, the lettering's sizes and the fittings at both ends.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";
import { boxcar, boxcarLod } from "../generator/usBoxcar";
import { band } from "../generator/usBoxcarPaint";

const LIVERIES = ["boxcarRed", "railbox"] as const;
const read = (m: MeshBuilder) => {
  const { json, bin } = parseGlb(m.toGlb("t"));
  return collectTriangles(json, bin, {});
};
type Tris = ReturnType<typeof read>;
type Hit = { material: string; at: number };

/** What a line along axis `k` meets at the two other coordinates (in axis order), from the positive end inward. */
function along(tris: Tris, k: 0 | 1 | 2, u: number, v: number): Hit[] {
  const a = k === 0 ? 1 : 0, b = k === 2 ? 1 : 2;
  const hits: Hit[] = [];
  for (const t of tris) {
    const [p, q, r] = t.p;
    const den = (q[a] - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (q[b] - p[b]);
    if (Math.abs(den) < 1e-10) continue;
    const s = ((u - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (v - p[b])) / den;
    const w = ((q[a] - p[a]) * (v - p[b]) - (u - p[a]) * (q[b] - p[b])) / den;
    if (s < 0 || w < 0 || s + w > 1) continue;
    hits.push({ material: t.material, at: p[k] + (q[k] - p[k]) * s + (r[k] - p[k]) * w });
  }
  return hits.sort((x, y) => y.at - x.at);
}
/** The middles of the stretches of from .. to where `on` holds. */
function stretches(from: number, to: number, on: (x: number) => boolean): number[] {
  const out: number[] = [];
  let start: number | undefined;
  for (let x = from; x <= to; x += 0.01) {
    const now = on(x);
    if (now && start === undefined) start = x;
    if (!now && start !== undefined) { out.push((start + x - 0.01) / 2); start = undefined; }
  }
  return out;
}

const CAR = {
  boxcarRed: { skin: "bxRed", door: "bxRed", first: 3.47, pitch: 0.734, sill: 0.82, over: 0.875, doorEdge: 2.62, ribs: 18, endRibs: 6 },
  railbox: { skin: "bxYellow", door: "bxDoor", first: 2.68, pitch: 0.87, sill: 0.648, over: 0.855, doorEdge: 1.615, ribs: 17, endRibs: 10 },
} as const;

describe.each(LIVERIES)("the 50 ft boxcar %s", (livery) => {
  const model = boxcar({ livery }), tris = read(model), c = CAR[livery];
  const points = (keep: (p: readonly number[], material: string) => boolean) => tris.flatMap((t) => t.p.filter((p) => keep(p, t.material)));
  /** How far the first face seen from side s stands out at u (from the viewer's left) and height v. */
  const out = (s: number, u: number, v: number) => {
    const h = along(tris, 2, s * u, v);
    return s * (s > 0 ? h[0] : h[h.length - 1])!.at;
  };

  it("keeps to the budget, without coplanar faces", () => {
    expect(model.triangleCount()).toBeLessThanOrEqual(16000);
    expect(findCoplanarOverlaps(model.toGlb("t"))).toEqual([]);
  });

  it("stands six posts at their pitch each side of the door, on both sides", () => {
    for (const s of [1, -1]) for (const k of [1, -1]) {
      const at = stretches(c.first - 0.3, 7.5, (u) => out(s, k * u, 2.78) > 1.515);
      expect(at.length).toBe(6);
      at.forEach((u, i) => expect(u).toBeCloseTo(c.first + i * c.pitch, 1));
    }
  });

  it("carries a side sill deep between the trucks and shallower over them", () => {
    /** The height of the sill's foot at x. */
    const foot = (x: number) => {
      for (let v = 0.5; v < 1.1; v += 0.005) if (along(tris, 2, x, v).some((h) => h.material === c.skin && h.at > 1.43)) return v;
      return 9;
    };
    for (const e of [1, -1]) {
      expect(Math.abs(foot(e * 3.33) - c.sill)).toBeLessThan(0.02);
      expect(Math.abs(foot(e * 6.2) - c.over)).toBeLessThan(0.02);
    }
  });

  it("hangs its door leaves with every pressed rib", () => {
    for (const s of [1, -1]) {
      const u = 0.9;
      // rib crests stand 3 cm off the leaf, which stands 15 cm off the sheets
      expect(stretches(1.14, 4.2, (v) => out(s, u, v) > 1.606).length).toBe(c.ribs);
      // the leaf's edge, in the door's own paint, proud of the door post
      expect(out(s, c.doorEdge - 0.03, 2.3)).toBeGreaterThan(1.58);
      expect(out(s, c.doorEdge + 0.13, 2.3)).toBeLessThan(1.55);
    }
    const leaf = points((p, mat) => mat === c.door && p[1]! > 1.015 && p[1]! < 4.295 && Math.abs(p[2]! - 1.59) < 1e-4);
    expect(Math.max(...leaf.map((p) => p[0]!))).toBeCloseTo(c.doorEdge, 2);
  });

  it("presses its ribs into both ends, the brake wheel on the -x end alone", () => {
    for (const e of [1, -1]) {
      // off the ladder, the tack board and the brake gear
      const proud = stretches(1.1, 4.1, (v) => { const h = along(tris, 0, v, -e * 0.03).filter((q) => q.material === c.skin); return e * (e > 0 ? h[0] : h[h.length - 1])!.at > 7.9; });
      expect(proud.length).toBe(c.endRibs);
    }
    // a wheel's rim round (v 2.05, u -0.72), nothing of it at the other end
    const rim = (e: number) => points((p) => p[0]! * e > 7.96 && p[1]! > 2.2 && p[1]! < 2.4 && Math.abs(p[2]! * -e + 0.72) < 0.15).length;
    expect(rim(-1)).toBeGreaterThan(6);
    expect(rim(1)).toBe(0);
  });

  it("is roofed in bare metal that overhangs the ends and sides", () => {
    for (const z of [-1, -0.3, 0.3, 1]) expect(along(tris, 1, 1.0, z)[0]!.material).toBe("bxRoof");
    const roof = points((_, mat) => mat === "bxRoof");
    expect(Math.max(...roof.map((p) => p[0]!))).toBeGreaterThan(7.9);
    expect(Math.max(...roof.map((p) => p[2]!))).toBeGreaterThan(1.55);
  });

  it("letters both sides alike, in strokes of the photographed size", () => {
    const paint = tris.filter((t) => t.material === (livery === "boxcarRed" ? "bxWhite" : "bxBlack"));
    for (const s of [1, -1]) {
      const ink = (u: number, v: number, mat: string) => along(paint, 2, s * u, v).some((h) => h.material === mat && h.at * s > 1.4);
      const high = (u0: number, u1: number, v0: number, v1: number, mat: string) => {
        let [lo, hi] = [9, 0];
        for (let v = v0; v < v1; v += 0.01) for (let u = u0; u < u1; u += 0.02) if (ink(u, v, mat)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
        return hi - lo;
      };
      if (livery === "boxcarRed") {
        // SOUTHERN: the initial half as high again as the letters after it
        const initial = high(3.55, 4.0, 3.3, 4.1, "bxWhite"), rest = high(5.2, 6.8, 3.3, 4.1, "bxWhite");
        expect(initial).toBeGreaterThan(0.55);
        expect(rest).toBeGreaterThan(0.34);
        expect(initial / rest).toBeGreaterThan(1.35);
      } else {
        // the a of "rail": solid level strokes, its bowl open between them
        expect(high(-6.0, -5.2, 3.5, 4.0, "bxBlack")).toBeGreaterThan(0.2);
        const a = (v: number) => { let n = 0; for (let u = -6.0; u < -5.2; u += 0.01) if (ink(u, v, "bxBlack")) n++; return n * 0.01; };
        const widths = Array.from({ length: 24 }, (_, i) => a(3.64 + i * 0.01));
        expect(Math.max(...widths)).toBeGreaterThan(0.33);
        expect(Math.min(...widths.slice(3, 20))).toBeLessThan(0.3);
      }
    }
  });

  it("keeps the sill, the door and the grey roof in the distant model", () => {
    const m = boxcarLod({ livery }), lod = read(m);
    expect(lod.length).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    expect(along(lod, 1, 1, 0.3)[0]!.material).toBe("bxRoof");
    for (const s of [1, -1]) {
      const h = along(lod, 2, 0.5, 2.5);
      expect((s > 0 ? h[0] : h[h.length - 1])!.material).toBe(c.door);
      expect(along(lod, 2, 3.5, c.sill + 0.05).some((q) => q.material === c.skin)).toBe(true);
    }
  });
});

it("draws a stroke through a repeated point without losing its direction", () => {
  const tris = band([[0, 0], [0, 0], [1, 0], [1, 0], [1, 1]], 0.1);
  expect(tris.length).toBe(12);
  expect(tris.flat().every((v) => Number.isFinite(v))).toBe(true);
});
