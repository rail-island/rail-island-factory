// The CD Cargo 744.1 (generator/cdCargo744.ts): its hand-written prism rings wind outward,
// so the game, which culls back faces, shows the frame's sides and the cab roof's edges
// (regression: the frame's rings were wound clockwise and the game showed a hole between
// the hoods and the bogies; docs/models/cd-cargo-744.md).

import { describe, expect, it } from "vitest";
import { cdCargo744, upward } from "../generator/cdCargo744";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { Ring } from "../generator/meshBuilder";

type V = [number, number, number];

function faces(glb: Uint8Array): Array<{ n: V; c: V }> {
  const { json, bin } = parseGlb(glb);
  return collectTriangles(json, bin).map((t) => {
    const [a, b, c] = t.p;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    return { n, c: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3] };
  });
}

describe("CD Cargo 744.1", () => {
  const all = faces(cdCargo744().toGlb("proc-vehicle-cd-cargo-744"));

  it("winds a hand-written ring counter-clockwise seen from above, whichever way it came", () => {
    const cw: Ring = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    const ccw: Ring = [[1, -1], [-1, -1], [-1, 1], [1, 1]];
    expect(upward(cw)).toEqual([...cw].reverse());
    expect(upward(ccw)).toBe(ccw);
  });

  it("shows the frame's sides from outside, from the deck down to the frame's foot, the whole length", () => {
    // the frame's side walls at |z| = 1.50 between 0.75 and 1.6 m, stepping up over the bogies
    const walls = all.filter((f) => Math.abs(Math.abs(f.c[2]) - 1.5) < 0.004 && f.c[1] > 0.75 && f.c[1] < 1.6 && Math.abs(f.n[2]) > Math.hypot(f.n[0], f.n[1]));
    expect(walls.length).toBeGreaterThan(8);
    for (const f of walls) expect(Math.sign(f.n[2]), `wall at ${f.c.map((v) => v.toFixed(2))}`).toBe(Math.sign(f.c[2]));
    // they cover the frame's length on both sides, apart from the ladders' recesses
    for (const s of [-1, 1]) {
      const xs = walls.filter((f) => Math.sign(f.c[2]) === s).map((f) => f.c[0]);
      expect(Math.min(...xs)).toBeLessThan(-6.5);
      expect(Math.max(...xs)).toBeGreaterThan(6.5);
    }
  });

  it("closes the frame underneath and shows the cab roof's edges from outside", () => {
    expect(all.some((f) => Math.abs(f.c[1] - 1.0) < 0.002 && f.n[1] < 0 && Math.abs(f.c[0]) < 2.3)).toBe(true);
    const eaves = all.filter((f) => Math.abs(Math.abs(f.c[2]) - 1.11) < 0.004 && f.c[1] > 3.77 && f.c[1] < 3.95 && Math.abs(f.n[2]) > Math.hypot(f.n[0], f.n[1]));
    expect(eaves.length).toBeGreaterThan(1);
    for (const f of eaves) expect(Math.sign(f.n[2])).toBe(Math.sign(f.c[2]));
  });
});
