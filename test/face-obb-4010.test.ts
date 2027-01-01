// What tells the OBB 4010 "Transalpin" from other units (docs/models/austria-units.md; generator/
// atObb4010Nose.ts, atObb4010Car.ts): the bumper ledge ahead of the cab over a deep plough, the
// delivery state's glazed corners and the rebuild's closed ones, four grilles and a window in their
// places along the grey band, the one side door on the right only, the open resistor hoods.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-obb-4010";
type P = readonly [number, number, number];

/** A car's outside, points as [d behind the buffer faces, height, side]. */
function car(params: Record<string, string>, length = 16.82) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior).map((t: Tri) => ({ mat: t.material, p: t.p.map((q): P => [length / 2 - q[0], q[1], q[2]]) as [P, P, P] }));
  /** What shows at (a, b) from ahead (k 0: a = z, b = y), from the right side (k 2: a = d, b = y) or the left (k -2), and where. */
  const seen = (k: 0 | 2 | -2, a: number, b: number): { mat: string; at: number } => {
    const i = k === 0 ? 2 : 0, ax = k === 0 ? 0 : 2, sign = k === 2 ? 1 : -1;
    let best = { mat: "", at: -Infinity };
    for (const { mat, p: [p, q, r] } of tris) {
      const det = (q[i]! - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (b - p[1])) / det, v = ((q[i]! - p[i]!) * (b - p[1]) - (a - p[i]!) * (q[1] - p[1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = sign * (p[ax]! + u * (q[ax]! - p[ax]!) + v * (r[ax]! - p[ax]!));
      if (at > best.at) best = { mat, at };
    }
    return { mat: best.mat, at: sign * best.at };
  };
  return { tris, seen };
}

const red = car({ livery: "trafficRed" }), blue = car({ livery: "blueIvory" });

describe("the OBB 4010's face", () => {
  it("stands on a ledge ahead of the cab, over a plough between the wheels", () => {
    expect(red.seen(0, 1.1, 1.5).at - red.seen(0, 1.1, 1.14).at).toBeGreaterThan(0.2);
    for (const z of [-0.9, -0.4, 0.4, 0.9]) expect(red.seen(0, z, 0.2).mat, `${z}`).toBe("plough");
  });

  it("has glazed corner windows as delivered, a closed grey field after the rebuild", () => {
    for (const k of [2, -2] as const) {
      expect(blue.seen(k, 0.95, 2.6).mat).toBe("cabGlass");
      expect(red.seen(k, 0.95, 2.6).mat).toBe("umbra");
      expect(red.seen(k, 2.0, 2.7).mat).toBe("glass");
    }
  });

  it("keeps every door joint off the corner window", () => {
    for (const { tris } of [red, blue]) for (const t of tris) if (t.mat === "seam") for (const p of t.p) expect(p[0]).toBeGreaterThan(1.3);
  });
});

describe("the OBB 4010's sides", () => {
  it("carry four grilles and the window where the photographs show them", () => {
    for (const k of [2, -2] as const) {
      for (const d of [3.4, 5.8, 10.6, 13.0]) expect(["grille", "slat"], `${d}`).toContain(red.seen(k, d, 2.5).mat);
      for (const d of [4.6, 9.4, 11.8]) expect(red.seen(k, d, 2.5).mat, `${d}`).toBe("umbra");
      expect(red.seen(k, 8.2, 2.7).mat).toBe("glass");
    }
    for (const d of [5.8, 10.6]) expect(blue.seen(2, d, 2.7).mat).toBe("glass");
    for (const d of [3.4, 8.2, 13.0]) expect(blue.seen(2, d, 2.5).mat).toMatch(/^grille/);
  });

  it("have the rebuilt power car's door and ladder on the right side only", () => {
    expect(red.seen(2, 6.62, 2.0).mat).toBe("handrail");
    expect(red.seen(2, 7.1, 0.735).mat).toBe("tread");
    expect(red.seen(-2, 6.62, 2.0).mat).toBe("umbra");
    expect(Math.abs(red.seen(-2, 7.1, 0.735).at)).toBeLessThan(1.36);
  });

  it("reach down at the trailers' one door a side", () => {
    const mid = car({ unit: "middleCar", livery: "trafficRed" }, 26.4);
    for (const k of [2, -2] as const) { expect(Math.abs(mid.seen(k, 1.2, 0.6).at)).toBeGreaterThan(1.39); expect(Math.abs(mid.seen(k, 2.2, 0.6).at)).toBeLessThan(1.36); }
  });
});

describe("the OBB 4010's roof", () => {
  it("has hoods open to the side, the resistors seen in them", () => {
    for (const { seen } of [red, blue]) for (const d of [3.3, 4.6, 6.2, 7.6]) expect(["resistor", "resistorRack", "insulatorDark", "net"], `${d}`).toContain(seen(2, d, 3.8).mat);
    expect(red.seen(2, 2.45, 3.8).mat).toBe("hood");
  });
});
