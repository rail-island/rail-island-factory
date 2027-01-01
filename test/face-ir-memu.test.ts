// What tells the Indian Railways MEMU from other units (docs/models/india-trains.md, assets/ir-memu/SOURCES.md): the
// steep V falling to a foot just over the buffers, cages standing off both windscreens and wider than them, the framed
// louvred door with deep blades, the doorways set back in a side cut in at its foot, a dull teal-navy.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { MEMU, irMemu } from "../generator/inMemu";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-ir-memu", TIP = 10.45;
type P = readonly [number, number, number];

/** A car's outside, points as [d behind the front's tip (or the +X end), height, side]. */
function car(params: Record<string, string>, x0 = TIP) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior).map((t: Tri) => ({ mat: t.material, p: t.p.map((q): P => [x0 - q[0], q[1], q[2]]) as [P, P, P] }));
  /** What shows at (a, b) from ahead (k 0: a = the viewer's right, b = y) or from the side k (a = d, b = y), and where; `skip` looks past a material. */
  const seen = (k: 0 | 1 | -1, a: number, b: number, skip: readonly string[] = []): { mat: string; at: number } => {
    const i = k === 0 ? 2 : 0, ax = k === 0 ? 0 : 2, sign = k === 1 ? 1 : -1, u0 = k === 0 ? -a : a;
    let best = { mat: "", at: -Infinity };
    for (const { mat, p: [p, q, r] } of tris) {
      if (skip.includes(mat)) continue;
      const det = (q[i]! - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((u0 - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (b - p[1])) / det, v = ((q[i]! - p[i]!) * (b - p[1]) - (u0 - p[i]!) * (q[1] - p[1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = sign * (p[ax]! + u * (q[ax]! - p[ax]!) + v * (r[ax]! - p[ax]!));
      if (at > best.at) best = { mat, at };
    }
    return { mat: best.mat, at: sign * best.at };
  };
  return { tris, seen };
}

const sr = car({ livery: "alt" }), nr = car({ livery: "std" }), fronts = [sr, nr];

describe("the MEMU's front", () => {
  it("carries 13029's red V from the corners down to a foot just over the buffers", () => {
    for (const lat of [-1.25, -0.55]) expect(sr.seen(0, lat, 2.3).mat, `${lat}`).toBe(lat < -1 ? "vee" : "lower");
    for (const lat of [-0.2, 0, 0.15]) expect(sr.seen(0, lat, 1.42).mat, `${lat}`).toBe("vee");
    for (const s of [-1, 1]) expect(sr.seen(0, s * 0.6, 1.42).mat).toBe("lower");
    expect(sr.seen(0, 0, 1.8).mat).toBe("lower");
  });

  it("carries 377's cream down to a point between the rising corners", () => {
    expect(nr.seen(0, 0.05, 1.7).mat).toBe("cream");
    expect(nr.seen(0, 0, 1.5).mat).toBe("lower");
    for (const s of [-1, 1]) expect(nr.seen(0, s * 1.45, 2.6).mat).toBe("lower");
    expect(nr.seen(0, -1.45, 3.0).mat).toBe("cream");
  });

  it("holds a cage off each windscreen, wider than its glass", () => {
    for (const [c, mat] of [[sr, "cagePale"], [nr, "cageBlack"]] as const) {
      const cage = c.tris.filter((t) => t.mat === mat && t.p.every((p) => p[0] < -0.06 && p[1] > 2.35 && p[1] < 3.5)), lats = cage.flatMap((t) => t.p.map((p) => -p[2]));
      expect(cage.length).toBeGreaterThan(100);
      for (const s of [-1, 1]) {
        const on = lats.filter((l) => l * s > 0).map((l) => l * s), glass = c.tris.filter((t) => t.mat === "cabGlass").flatMap((t) => t.p.map((p) => -p[2] * s)).filter((l) => l > 0);
        expect(Math.max(...on)).toBeGreaterThanOrEqual(Math.max(...glass) - 0.01);
        expect(Math.min(...on)).toBeLessThan(Math.min(...glass));
      }
    }
    for (const c of fronts) expect(c.seen(0, 0.6, 2.9, ["cagePale", "cageBlack", "rubber", "black"]).mat).toBe("cabGlass");
  });
});

describe("the MEMU's side", () => {
  it("has a framed louvred door whose blades stand out from a dark well", () => {
    for (const c of fronts) for (const k of [1, -1] as const) {
      const at = [...Array(40)].map((_, i) => c.seen(k, 2.56, 2.0 + i * 0.03));
      expect(at.some((q) => q.mat === "gapDark")).toBe(true);
      const z = at.map((q) => Math.abs(q.at));
      expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(0.035);
      // the frame stands out round it
      expect(Math.abs(c.seen(k, 1.88, 2.4).at)).toBeGreaterThan(1.635);
    }
  });

  it("sets every leaf back in its doorway, over a ladder", () => {
    const mid = car({ unit: "middleCar", livery: "alt" }, 10.65);
    for (const [c, ds] of [[sr, [0.86, 3.855, 8.18, 17.215]], [nr, [0.86, 3.855, 8.18, 17.215]], [mid, [2.11, 10.215, 11.085, 19.19]]] as const) for (const d of ds) for (const k of [1, -1] as const) {
      expect(Math.abs(c.seen(k, d, 1.7).at), `${d}`).toBeLessThan(1.52);
      expect(c.seen(k, d, 0.545).mat, `${d}`).toBe("treadPlate");
    }
  });

  it("is cut in at its foot", () => {
    for (const c of fronts) for (const k of [1, -1] as const) {
      expect(Math.abs(c.seen(k, 6.2, 1.25).at)).toBeGreaterThan(1.58);
      expect(Math.abs(c.seen(k, 6.2, 0.9).at)).toBeLessThan(1.51);
    }
  });

  it("wears a dull teal-navy, not a royal blue", () => {
    const hex = MEMU.liveries.alt!.palette.lower!.color, [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
    expect(b).toBeLessThan(0x70);
    expect(g / b).toBeGreaterThan(0.65);
    expect(r).toBeLessThan(g);
  });
});

describe("the MEMU as a whole", () => {
  it("keeps within a rail car's 16,000 triangles outside", () => {
    for (const unit of ["endCar", "middleCar"]) for (const livery of ["std", "alt"]) expect(readTriangles(irMemu({ unit, livery }).toGlb(ID)).filter((t) => !t.interior).length).toBeLessThanOrEqual(16000);
  });
});
