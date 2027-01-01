// What tells the OBB class 4020 from other units (docs/models/austria-units.md; generator/atObb4020Nose.ts,
// atObb4020Car.ts): the lower edge stepping down round every door, the doors reaching down with it, the
// front leaning over an upright lamp band with its widening facet and sunken windscreen, the open sloping
// cages on the motor car's roof, and a red scheme whose whole front is darker than its sides.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-obb-4020";
type P = readonly [number, number, number];

/** A unit's outside, points as [d behind the leading face's tip, height, side]. */
function unit(params: Record<string, string>, length = 23.3, reach = 0.4) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior).map((t: Tri) => ({ mat: t.material, color: t.color, p: t.p.map((q): P => [length / 2 - reach - q[0], q[1], q[2]]) as [P, P, P] }));
  /** What shows at (a, b): from ahead (a = z, b = y; k 0), from the right side (a = d, b = y; k 2), from the left (k -2), and where. */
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

/** The skin of the side: at the sides' plane, not the running gear further in. */
const onSide = (z: number): boolean => Number.isFinite(z) && Math.abs(z) > 1.42;

describe("the OBB 4020's sides", () => {
  const motor = unit({ livery: "original" });

  it("step down round both doors and stand high over the bogies", () => {
    for (const door of [6.226, 15.28]) for (const d of [door - 0.1, door + 0.4, door + 1.3, door + 1.8]) expect(onSide(motor.seen(2, d, 0.62).at), `${d}`).toBe(true);
    for (const d of [2.2, 4.4, 5.6, 8.7, 11, 14.6, 17.7, 19.3, 21.5]) {
      expect(onSide(motor.seen(2, d, 0.62).at), `${d}`).toBe(false);
      expect(onSide(motor.seen(2, d, 0.84).at), `${d}`).toBe(true);
    }
  });

  it("carry the motor car's crew door with its rails over a ladder", () => {
    expect(motor.seen(2, 3.17, 2.5).mat).toBe("glass");
    expect(motor.seen(2, 2.85, 2.0).mat).toBe("handrail");
    expect(motor.seen(2, 3.3, 0.61).mat).toBe("tread");
  });

  it("step down on the intermediate trailer too", () => {
    const mid = unit({ unit: "middleCar", livery: "trafficRed" }, 22.8, 0.25);
    for (const d of [5.55, 6.3, 7.4, 14.9, 15.8, 16.7]) expect(onSide(mid.seen(2, d, 0.62).at), `${d}`).toBe(true);
    for (const d of [2, 4.9, 11, 17.4]) expect(onSide(mid.seen(2, d, 0.62).at), `${d}`).toBe(false);
  });
});

describe("the OBB 4020's face", () => {
  const red = unit({ livery: "trafficRed" });

  it("leans back over an upright lamp band to a sharp edge with the roof", () => {
    const at = (z: number, y: number) => red.seen(0, z, y).at;
    expect(Math.abs(at(0.6, 1.4) - at(0.6, 1.7))).toBeLessThan(0.02);
    expect(at(0.4, 3.42) - at(0.4, 1.95)).toBeGreaterThan(0.38);
    expect(at(0.7, 1.1) - at(0.7, 1.4)).toBeGreaterThan(0.2);
  });

  it("sinks the windscreen deeper toward the head of its frame", () => {
    const skin = (y: number) => red.seen(0, 1.24 - (y - 2.08) * 0.13, y).at, pane = (y: number) => red.seen(0, 0.85, y).at;
    expect(red.seen(0, 0.8, 2.5).mat).toBe("cabGlass");
    expect(pane(2.9) - skin(2.9)).toBeGreaterThan(0.03);
    expect(pane(2.9) - skin(2.9)).toBeGreaterThan(pane(2.2) - skin(2.2));
  });

  it("is dark all round the windscreen in the red scheme, over the red lamp band", () => {
    const light = (mat: string) => { const c = red.tris.find((t) => t.mat === mat)!.color; return c[0] + c[1] + c[2]; };
    for (const [z, y] of [[0, 2.0], [1.25, 2.4], [-1.25, 2.4], [0.5, 3.4]] as const) expect(red.seen(0, z, y).mat, `${z}, ${y}`).toBe("front");
    expect(red.seen(0, 0.5, 1.6).mat).toBe("red");
    for (const mat of ["front", "facet", "frame", "frontSkirt"]) expect(light(mat), mat).toBeLessThan(light("grey") / 4);
  });

  it("leans the red ends' edges the same way from either side", () => {
    for (const [side, y, d, mat] of [[2, 3.2, 4.0, "red"], [2, 3.2, 4.7, "grey"], [2, 1.0, 5.3, "red"], [-2, 3.2, 5.5, "red"], [-2, 1.0, 4.3, "red"], [-2, 1.0, 5.2, "grey"]] as const) expect(red.seen(side, d, y).mat, `${side} ${d} ${y}`).toBe(mat);
  });
});

describe("the OBB 4020's motor car roof", () => {
  const { tris } = unit({});

  it("has open cages with sloping sides, not a box", () => {
    const mesh = tris.filter((t) => t.mat === "mesh" || t.mat === "cageFrame").flatMap((t) => t.p), z = (lo: number, hi: number) => Math.max(...mesh.filter((p) => p[1] > lo && p[1] < hi).map((p) => Math.abs(p[2])));
    expect(z(3.5, 3.6) - z(3.98, 4.08)).toBeGreaterThan(0.18);
    expect(Math.max(...mesh.map((p) => p[1]))).toBeLessThan(4.2);
    // dark coils stand inside, reached past the bars
    expect(tris.some((t) => t.mat === "resistor" && t.p.every((p) => p[0] > 1.7 && p[0] < 5.5 && Math.abs(p[2]) < 0.95))).toBe(true);
  });
});
