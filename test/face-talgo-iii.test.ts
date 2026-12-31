// What tells the Talgo III from other coaches (docs/models/spain-trains.md; generator/esTalgoIiiTail.ts,
// esTalgoIiiCar.ts): the tail's deep round drum under a full dome, the red door on its centre line with the
// script and a flat-ringed porthole, the pocket and the coupler under it, red doors in the red band, and
// single wheel pairs whose tops the body hides.

import { describe, expect, it } from "vitest";
import { designGlb } from "../generator/generate";
import { talgoIiiLod } from "../generator/esUnits";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";

const ID = "proc-vehicle-talgo-iii";
type P = readonly [number, number, number];

/** A unit's outside, points as [d behind the drum's tip, height, side]. */
function unit(params: Record<string, string>, length: number) {
  const tris = readTriangles(designGlb(ID, params)).filter((t) => !t.interior).map((t: Tri) => ({ mat: t.material, p: t.p.map((q): P => [length / 2 - 0.1 - q[0], q[1], q[2]]) as [P, P, P] }));
  /** What shows at (a, b): from ahead (a = z, b = y; k 0), from the right side (a = d, b = y; k 2). */
  const seen = (k: 0 | 2, a: number, b: number): { mat: string; at: number } => {
    const i = k === 0 ? 2 : 0, sign = k === 0 ? -1 : 1;
    let best = { mat: "", at: -Infinity };
    for (const { mat, p: [p, q, r] } of tris) {
      const det = (q[i]! - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((a - p[i]!) * (r[1] - p[1]) - (r[i]! - p[i]!) * (b - p[1])) / det, v = ((q[i]! - p[i]!) * (b - p[1]) - (a - p[i]!) * (q[1] - p[1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const at = sign * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
      if (at > best.at) best = { mat, at };
    }
    return { mat: best.mat, at: sign * best.at };
  };
  const box = (mat: string, near: (p: P) => boolean) => {
    const ps = tris.filter((t) => t.mat === mat && t.p.every(near)).flatMap((t) => t.p);
    return [0, 1, 2].map((k) => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))] as [number, number]);
  };
  return { tris, seen, box };
}

describe("the Talgo III's tail", () => {
  const { tris, seen, box } = unit({}, 12.79);

  it("is a deep drum: nearly flat over the door, wrapping round to the sides", () => {
    const at = (z: number) => seen(0, z, 1.7).at;
    expect(at(0.6)).toBeLessThan(0.15);
    expect(at(1.0)).toBeGreaterThan(0.15);
    expect(at(1.35)).toBeGreaterThan(0.6);
    expect(at(1.44)).toBeGreaterThan(0.95);
  });

  it("closes under a full dome that keeps rising to the ribbed roof", () => {
    let last = 0;
    for (const y of [2.8, 2.9, 3.0, 3.1, 3.2, 3.3]) { const d = seen(0, 0.15, y).at; expect(d, `${y} m`).toBeGreaterThan(last); last = d; }
    expect(last).toBeGreaterThan(0.9);
    expect(last).toBeLessThan(1.5);
  });

  it("has the door on its centre line, red up through the dark line, with a porthole in a flat bright ring", () => {
    expect(seen(0, 0.25, 1.4).mat).toBe("red");
    for (const z of [-0.27, 0.27]) expect(seen(0, z, 2.26).mat, `z ${z}`).toBe("red");
    expect(seen(0, 0.6, 2.26).mat).toBe("line");
    expect(seen(0, 0, 2.31).mat).toBe("cabGlass");
    expect(seen(0, 0, 2.12).mat).toBe("frameSilver");
    // the ring stands no more than 3 cm off the leaf
    expect(seen(0, 0.29, 2.0).at - seen(0, 0, 2.12).at).toBeLessThan(0.03);
  });

  it("carries the white script on the door and on both sides", () => {
    const door = box("white", (p) => p[0] < 0.1);
    expect(door[2]![1] - door[2]![0]).toBeGreaterThan(0.45);
    expect(door[1]![0]).toBeGreaterThan(1.4);
    expect(door[1]![1]).toBeLessThan(2.05);
    for (const s of [1, -1]) {
      const side = box("white", (p) => s * p[2] > 1.3 && p[0] < 5);
      expect(side[0]![0]).toBeGreaterThan(2.9);
      expect(side[0]![1]).toBeLessThan(4);
    }
  });

  it("has the open pocket under the door and the big coupler under the cut-away apron", () => {
    expect(seen(0, 0.1, 0.93).mat).toMatch(/recess|drawgear/);
    expect(seen(0, 0.1, 0.93).at).toBeGreaterThan(0.08);
    expect(seen(0, 0.4, 0.93).mat).toBe("silver");
    const cup = box("coupling", () => true);
    expect(cup[0]![0]).toBeLessThan(0.02);
    expect(cup[1]![1]).toBeLessThan(0.7);
    // the corners of the drum come down beside it
    expect(seen(0, 1.1, 0.5).mat).toBe("silver");
  });

  it("starts its windows right behind the drum: the high lookout, then two windows, the door and one more", () => {
    expect(seen(2, 1.9, 2.3).mat).toMatch(/glass/i);
    expect(seen(2, 5.4, 1.9).mat).toMatch(/glass/i);
    for (const d of [8.8 - 0.42, 8.8 + 0.42]) expect(seen(2, d, 1.95).mat, `door at ${d}`).toBe("red");
    expect(seen(2, 8.8, 1.8).mat).toMatch(/glass/i);
    expect(seen(2, 10.7, 1.9).mat).toMatch(/glass/i);
  });

  it("hides the wheels behind its low sides but for their feet", () => {
    const treads = tris.filter((t) => t.mat === "tread");
    expect(treads.length).toBeGreaterThan(0);
    for (const d of [3.3]) { expect(seen(2, d, 0.6).mat).not.toMatch(/tread|wheel/); expect(seen(2, d, 0.2).mat).toMatch(/tread|wheel|spring|bogie/); }
  });
});

describe("the Talgo III's coach", () => {
  it("has the louvred hatch at one end and, at the other, a door red in the red band", () => {
    const { seen } = unit({ unit: "middleCar" }, 11.6);
    const at = (d: number, y: number) => seen(2, d + 0.25 - 0.1, y).mat;
    const louvres = [0.8, 0.9, 1.0, 1.1, 1.2, 1.4].map((y) => at(0.8, y));
    expect(louvres.every((m) => m === "recess" || m === "slat"), louvres.join()).toBe(true);
    expect(at(9.62, 1.7)).toBe("red");
    expect(at(10.04, 1.8)).toMatch(/glass/i);
    // four wide windows
    for (const d of [2.4, 4.4, 6.5, 8.2]) expect(at(d, 1.7), `${d}`).toMatch(/glass/i);
  });
});

describe("the Talgo III's distant model", () => {
  it("keeps the red band, the silver sides and the windows on the longest train", () => {
    const m = talgoIiiLod({ unit: "train", cars: "8" });
    expect(m.triangleCount()).toBeLessThanOrEqual(500);
    const tris = readTriangles(m.toGlb("test")), side = tris.filter((t) => t.p.every((p) => p[2] > 1.2));
    const area = (mat: RegExp) => side.filter((t) => mat.test(t.material)).reduce((a, t) => { const [p, q, r] = t.p as [P, P, P]; return a + Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2; }, 0);
    // upright: as wide at the shoulder as at the foot
    expect(Math.max(...tris.filter((t) => t.material === "red").flatMap((t) => t.p.map((p) => p[2])))).toBeGreaterThan(1.35);
    expect(area(/^silver$|^skirtG$/)).toBeGreaterThan(40);
    expect(area(/^red$/)).toBeGreaterThan(40);
    expect(area(/glass/i)).toBeGreaterThan(15);
  });
});
