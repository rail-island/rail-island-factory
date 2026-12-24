// What tells the JNR C62 from any other 4-6-4 (docs/models/jnr-locos.md): the deflectors whose foot follows the
// running board down to the beam, the big clad cylinders with the full Walschaerts gear behind them, Boxpok drivers
// one can see through, dark tyres with a thin bright edge, no daylight under the boiler, C62 2's swallow and plates.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { jnrC62, jnrC62Lod, jnrSteamSpec } from "../generator/jpLocos";
import { BOARD, C62 } from "../generator/jnrC62Parts";

const load = (unit: string) => {
  const m = jnrC62({ unit });
  const bytes = m.toGlb("t", "vehicle");
  const { json, bin } = parseGlb(bytes);
  return { m, bytes, names: (json.nodes as Array<{ name?: string }>).map((n) => n.name), tris: collectTriangles(json, bin) as Tri[] };
};
const engine = load("locomotive");
const tender = load("tender");
const X = (x: number) => C62.length / 2 - x;
const points = (tris: Tri[], mat: string) => tris.filter((t) => t.material === mat).flatMap((t) => t.p);
const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
/** The running board's height at source x. */
const boardAt = (x: number) => {
  const i = BOARD.findIndex((p, k) => k > 0 && x <= p[0]);
  const [a, b] = [BOARD[i - 1]!, BOARD[i]!];
  return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
};
/** Whether the triangle covers the point (x, y) seen from the side. */
const covers = (t: Tri, x: number, y: number) => {
  const side = (a: readonly number[], b: readonly number[]) => (b[0]! - a[0]!) * (y - a[1]!) - (b[1]! - a[1]!) * (x - a[0]!);
  const [p, q, r] = t.p;
  const s = [side(p, q), side(q, r), side(r, p)];
  return s.every((v) => v > 1e-9) || s.every((v) => v < -1e-9);
};

describe("the JNR C62", () => {
  it("keeps 13.1 m and its 8.375 m tender, centred, within the triangle budgets", () => {
    for (const [u, L] of [[engine, C62.length], [tender, C62.tender]] as const) {
      const all = u.tris.flatMap((t) => t.p);
      expect(max(all.map((p) => p[0]))).toBeCloseTo(L / 2, 2);
      expect(min(all.map((p) => p[0]))).toBeCloseTo(-L / 2, 2);
      expect(max(all.map((p) => p[2]))).toBeCloseTo(-min(all.map((p) => p[2])), 3);
      expect(max(all.map((p) => p[1]))).toBeLessThan(4.05);
    }
    expect(engine.m.triangleCount()).toBeLessThanOrEqual(15000);
    expect(tender.m.triangleCount()).toBeLessThanOrEqual(6000);
    for (const unit of ["locomotive", "tender"]) expect(jnrC62Lod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
  });

  it("slopes the deflectors' foot down with the running board, clear of the cylinder", () => {
    const plate = points(engine.tris, "sheet").filter((p) => Math.abs(p[2]) > C62.deflector - 0.02);
    expect(plate.length).toBeGreaterThan(50);
    for (const p of plate) expect(p[1]).toBeGreaterThan(boardAt(C62.length / 2 - p[0]) - 0.01);
    // the cylinder block is open to view under it
    const over = engine.tris.filter((t) => t.material === "sheet" && t.p.every((p) => p[2] > 1.4));
    expect(over.some((t) => covers(t, X(2.2), 1.6))).toBe(false);
    expect(over.some((t) => covers(t, X(0.9), 2.6))).toBe(true);
    // and the opening behind the swallow is one
    expect(over.some((t) => covers(t, X(2.2), 2.6))).toBe(false);
  });

  it("runs the white edge from the cab over the hump and down the slope to the beam", () => {
    const edge = points(engine.tris, "lining").filter((p) => p[0] > X(C62.cab.x0) - 0.001);
    for (const [x, y] of BOARD) expect(edge.some((p) => Math.abs(p[0] - X(x)) < 0.01 && Math.abs(p[1] - y) < 0.01)).toBe(true);
  });

  it("moves a full Walschaerts gear on every side, with red fluted rods", () => {
    const names = engine.names;
    for (const side of ["left", "right"]) for (const rod of ["main-rod", "coupling-rod", "crosshead", "expansion-link", "combination-lever", "eccentric-rod", "radius-rod", "union-link"]) expect(names).toContain(`${rod}-${side}`);
    const red = points(engine.tris, "rodRed").map((p) => p[0]);
    expect(max(red)).toBeGreaterThan(X(5));
    expect(min(red)).toBeLessThan(X(9));
  });

  it("opens the Boxpok drivers with round holes and leaves only the tyre's edge bright", () => {
    const front = engine.tris.filter((t) => ["wheel", "wheelRim", "shade", "shadeSoft", "hubSteel"].includes(t.material!) && t.p.every((p) => p[2] > 0.75));
    const crank = jnrSteamSpec("proc-vehicle-jnr-c62").gear;
    const y = (crank.wheels[2]!.d / 2) * Math.cos(Math.PI / 32);
    // four of the directions round the last driver at 0.49 m look through it
    let open = 0;
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      if (!front.some((t) => covers(t, X(C62.drivers[2]!) + 0.49 * Math.cos(a) + 1e-4, y + 0.49 * Math.sin(a) + 1e-4))) open++;
    }
    expect(open).toBeGreaterThan(20);
    expect(open).toBeLessThan(50);
    for (const t of engine.tris.filter((q) => q.material === "tyre")) expect(max(t.p.map((p) => Math.abs(p[2])))).toBeGreaterThan(0.81);
  });

  it("leaves no daylight between the boiler and the wheels", () => {
    const solid = engine.tris.filter((t) => t.p.every((p) => p[2] > 0.4) && !["glass"].includes(t.material!));
    for (let x = 3.0; x < 12.8; x += 0.2) for (const y of [1.15, 1.45, 1.8]) expect(solid.some((t) => covers(t, X(x) + 1e-4, y + 1e-4)), `x ${x.toFixed(1)} y ${y}`).toBe(true);
  });

  it("wears C62 2's swallow, forward on both sides, and its number", () => {
    const bird = points(engine.tris, "stainless");
    for (const s of [-1, 1]) {
      const xs = bird.filter((p) => p[2] * s > 0).map((p) => p[0]);
      expect(max(xs) - min(xs)).toBeCloseTo(0.64, 1);
    }
    expect(C62.number).toBe("C62 2");
    expect(points(engine.tris, "plateText").some((p) => p[0] > X(1))).toBe(true);
    expect(points(tender.tris, "plateText").length).toBeGreaterThan(0);
  });

  it("smokes from the chimney's mouth", () => {
    const smoke = engine.m.emitters().filter((e) => e.kind === "smoke");
    expect(smoke.length).toBe(1);
    expect(smoke[0]!.at[0]).toBeCloseTo(X(2.24), 3);
    expect(smoke[0]!.at[1]).toBeCloseTo(3.98, 3);
  });

  it("shows no face lying on another", () => {
    for (const u of [engine, tender]) expect(findCoplanarOverlaps(u.bytes, undefined)).toEqual([]);
  });
});
