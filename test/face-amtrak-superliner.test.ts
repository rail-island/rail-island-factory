// The Amtrak Superliner's sides, ends and trucks (generator/usSuperliner.ts and its modules): what
// names the type, measured from the photographs in assets/amtrak-superliner. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { amtrakSuperliner, amtrakSuperlinerLod } from "../generator/usSuperliner";
import { SL_END, SL_TRUCK, SUPERLINER_LENGTH, slSide, slUpperWindows, type SuperlinerUnit } from "../generator/usSuperlinerShell";
import { readTriangles } from "../generator/renderGlbThumb";
import { insideSeen } from "./collision";
import { findCoplanarOverlaps } from "../generator/coplanar";

const UNITS: readonly SuperlinerUnit[] = ["coach", "sleeper"];
const GLB = new Map(UNITS.map((unit) => [unit, amtrakSuperliner({ unit }).toGlb("s")]));
const TRIS = new Map(UNITS.map((unit) => [unit, readTriangles(GLB.get(unit)!)]));

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(unit: SuperlinerUnit, k: 0 | 2, e: number, a: number, y: number): { mat: string; at: number } {
  const o = k === 0 ? 2 : 0;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of TRIS.get(unit)!) {
    const D = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / D;
    const v = ((q[o] - p[o]) * (y - p[1]) - (a - p[o]) * (q[1] - p[1])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}

describe("the Amtrak Superliner's sides", () => {
  it("stripes both sides: a red line low, the blue band and two red lines over it", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      for (const [y, mat] of [[1.206, "slRed"], [2.67, "slBlue"], [2.98, "slSilver"]] as const) expect(look(unit, 2, s, 3.4, y).mat, `${unit} ${s} ${y}`).toBe(mat);
      const over = Array.from({ length: 60 }, (_, i) => look(unit, 2, s, 3.4, 2.79 + i * 0.0025).mat).filter((m, i, a) => m !== a[i - 1]);
      expect(over.filter((m) => m === "slRed")).toHaveLength(2);
    }
  });

  it("has eleven paired windows upstairs and one window more downstairs in the sleeper", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      for (const [a, b] of slUpperWindows()) { expect(look(unit, 2, s, a + 0.4, 3.8).mat).toBe("glass"); expect(look(unit, 2, s, (a + b) / 2, 3.8).mat).toBe("slLine"); }
      expect(look(unit, 2, s, 5.7, 1.55).mat).toBe(unit === "sleeper" ? "glass" : "slSilver");
      for (const u of [-5.6, -4.4, -2.3]) expect(look(unit, 2, s, u, 1.55).mat).toBe("glass");
    }
  });

  it("puts the big grille at the right hand of whoever looks at either side, the narrow louvre at the left", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      const near = (at: number, y: number) => Array.from({ length: 24 }, (_, i) => look(unit, 2, s, at, y + i * 0.01).mat);
      expect(near(s * 10.6, 1.6)).toContain("slDark");
      expect(near(s * -10.6, 1.6)).not.toContain("slDark");
      expect(Array.from({ length: 30 }, (_, i) => look(unit, 2, s, s * (-12 + i * 0.0077), 1.35).mat)).toContain("slDark");
      expect(slSide(unit, s).grille[0] * s).toBeGreaterThan(-12);
    }
  });

  it("drops the floor between the trucks and folds the side in below the red line", () => {
    for (const s of [1, -1]) {
      expect(look("coach", 2, s, 0.3, 0.452).mat).toBe("slSilver");
      expect(look("coach", 2, s, 0.3, 0.452).at).toBeLessThan(look("coach", 2, s, 0.3, 1.9).at - 0.01);
      // over the trucks the side ends at 1.10 m
      expect(look("coach", 2, s, SL_TRUCK + 1.6, 1.13).mat).toBe("slSilver");
      expect(look("coach", 2, s, SL_TRUCK + 1.9, 0.9).mat).not.toBe("slSilver");
    }
  });

  it("carries the travel mark and the name beside the door, 0.9 m wide", () => {
    for (const unit of UNITS) for (const s of [1, -1]) {
      const x = TRIS.get(unit)!.filter((t) => t.material === "slInk" && t.p.every((p) => p[2]! * s > 1.45 && p[1]! > 1.3 && p[1]! < 1.9 && p[0]! > (s > 0 ? 2.8 : -0.2) && p[0]! < (s > 0 ? 5.2 : 1.05))).flatMap((t) => t.p.map((p) => p[0]!));
      expect(Math.max(...x) - Math.min(...x)).toBeCloseTo(0.9, 1);
    }
  });
});

describe("the Amtrak Superliner's ends", () => {
  it("stand the diaphragm with its framed door and window at the upper deck, past the wall", () => {
    for (const e of [1, -1]) {
      expect(look("coach", 0, e, e * -0.02, 4.15).mat).toBe("glass");
      expect(look("coach", 0, e, e * 0.1, 3.3).mat).toBe("slCurtain");
      for (const v of [0.452, -0.452]) expect(look("coach", 0, e, e * v, 3.2).mat).toBe("slBright");
      expect(look("coach", 0, e, 0.1, 3.3).at - SL_END).toBeGreaterThan(0.3);
    }
  });

  it("carry red markers, orange boxes, sockets, posts and two buffer beams", () => {
    for (const e of [1, -1]) for (const k of [1, -1]) {
      expect(look("coach", 0, e, k * 1.04, 3.4).mat).toBe("slMarker");
      expect(look("coach", 0, e, k * 0.72, 1.93).mat).toBe("slOrange");
      expect(look("coach", 0, e, k * 1.28, 1.6).mat).toBe("slDark");
      expect(look("coach", 0, e, k * 0.6, 2.0).at - SL_END).toBeGreaterThan(0.15);
      for (const y of [1.18, 0.85]) expect(look("coach", 0, e, k * 1.2, y).mat).toBe("slGrime");
    }
  });
});

describe("the Amtrak Superliner's trucks", () => {
  it("dip the equaliser beam between the axles and cover the wheels with the frame", () => {
    for (const s of [1, -1]) for (const e of [1, -1]) {
      expect(look("coach", 2, s, e * SL_TRUCK + 0.2, 0.2).mat).toBe("slBeam");
      for (const k of [1, -1]) expect(["slBeam", "slTruck"]).toContain(look("coach", 2, s, e * SL_TRUCK + k * 1.3, 0.83).mat);
    }
  });
});

describe("the Amtrak Superliner's meshes", () => {
  it.each(UNITS)("%s keeps its budgets and its length and lies flat on nothing", (unit) => {
    expect(amtrakSuperliner({ unit }).exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    const low = amtrakSuperlinerLod({ unit });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(unit)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("s"))).toEqual([]);
    const x = TRIS.get(unit)!.flatMap((t) => t.p.map((p) => p[0]!));
    expect(x.reduce((a, b) => Math.max(a, b)) - x.reduce((a, b) => Math.min(a, b))).toBeCloseTo(SUPERLINER_LENGTH, 2);
  });

  it("shows no inside from any eye-level view", () => {
    const tris = TRIS.get("coach")!.map((t) => t.p);
    for (const dir of [[0.02, -0.05, 1], [0.02, -0.05, -1], [1, -0.05, 0.02], [-1, -0.05, 0.02], [0.7, -0.05, 0.7], [-0.7, -0.05, 0.7]] as const) expect(insideSeen(tris, [...dir], 0.05).filter((p) => p[1]! > 1.3).length, dir.join(",")).toBeLessThanOrEqual(1);
  });
});
