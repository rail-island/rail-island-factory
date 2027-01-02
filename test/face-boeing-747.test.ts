// The Boeing 747-400's recognisable features (generator/boeing747.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { boeing747, boeing747Lod } from "../generator/aircraft";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const LIVERIES = ["neutral", "britishAirways", "lufthansa", "klm"];
const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
/** Metres behind the nose. */
const d = (x: number): number => 35.33 - x;
const mid = (t: T, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const all = new Map(LIVERIES.map((l) => [l, load(boeing747({ livery: l }))]));
const neutral = all.get("neutral")!;
/** Where the white skin's crown stands d metres behind the nose. */
const crown = (dd: number): number => {
  let top = 0;
  for (const t of neutral) if (t.material === "white") for (let i = 0; i < 3; i++) {
    const [p, q] = [t.p[i]!, t.p[(i + 1) % 3]!];
    if (Math.abs(p[2]) > 0.01 || Math.abs(q[2]) > 0.01 || (d(p[0]) - dd) * (d(q[0]) - dd) > 0 || d(p[0]) === d(q[0])) continue;
    top = Math.max(top, p[1] + ((q[1] - p[1]) * (dd - d(p[0]))) / (d(q[0]) - d(p[0])));
  }
  return top;
};
const has = (l: string, mat: string, ok: (d: number, y: number) => boolean): boolean => all.get(l)!.some((t) => t.material === mat && ok(d(mid(t, 0)), mid(t, 1)));

describe("the Boeing 747-400", () => {
  it("rises from a low pointed nose to the stretched upper deck and fairs into the main crown", () => {
    expect(crown(1)).toBeLessThan(6.9);
    expect(crown(3)).toBeCloseTo(7.7, 0);
    for (const dd of [9, 15, 20]) expect(crown(dd)).toBeCloseTo(9.97, 1);
    expect(crown(25)).toBeGreaterThan(9.3);
    for (const dd of [32, 42, 52]) expect(crown(dd)).toBeCloseTo(8.91, 1);
  });

  it("has six cockpit panes high on the upper deck", () => {
    const panes = neutral.filter((t) => t.material === "glass" && t.p.every((p) => d(p[0]) < 6.8 && p[1] > 8));
    const y = panes.flatMap((t) => t.p.map((p) => p[1]));
    expect(Math.min(...y)).toBeGreaterThan(8.6);
    expect(Math.max(...y)).toBeLessThan(9.25);
    for (const side of [1, -1]) {
      expect(panes.some((t) => t.p.every((p) => p[2] * side > 0 && d(p[0]) < 5.45))).toBe(true);
      expect(panes.some((t) => mid(t, 2) * side > 0 && d(mid(t, 0)) > 5.55 && d(mid(t, 0)) < 5.9)).toBe(true);
      expect(panes.some((t) => mid(t, 2) * side > 0 && d(mid(t, 0)) > 6.1)).toBe(true);
    }
  });

  it("has a full row of windows, a short upper one and six doors a side", () => {
    const rows = (y0: number, y1: number): Set<number> => new Set(neutral.filter((t) => t.material === "glass" && mid(t, 2) > 0.5 && t.p.every((p) => p[1] > y0 && p[1] < y1)).map((t) => Math.round(d(mid(t, 0)) / 0.508)));
    expect(rows(5.7, 6.22).size).toBeGreaterThan(70);
    const upper = rows(8.25, 8.72);
    expect(upper.size).toBeGreaterThan(15);
    expect(Math.max(...upper) * 0.508).toBeLessThan(22);
    for (const side of [1, -1]) for (const [dd, y] of [[9.32, 4.78], [18.94, 4.78], [31.25, 4.78], [41.65, 4.78], [56.18, 4.78], [15.33, 7.58]] as const) {
      const near = neutral.filter((t) => t.material === "seam" && mid(t, 2) * side > 0.5 && Math.abs(d(mid(t, 0)) - dd) < 0.7 && mid(t, 1) > y - 0.1 && mid(t, 1) < y + 2.25);
      expect(near.length, `door ${dd}`).toBeGreaterThan(6);
    }
  });

  it("stands on 18 wheels: twin nose wheels, two wing bogies and two body bogies", () => {
    // every hub is a fan about its disc's first corner
    const wheels = new Set(neutral.filter((t) => t.material === "hub" && Math.abs(t.n[0][2]) > 0.99 && t.p.every((p) => p[1] < 1.1)).map((t) => t.p[0]!.map((v) => Math.round(v * 20)).join()));
    expect(wheels.size).toBe(18);
  });

  it("hangs four engines: a bare core behind the CF6's cowl, one long cowl on the RB211", () => {
    const core = neutral.filter((t) => t.material === "core");
    for (const x of [-20.8, -11.85, 11.85, 20.8]) expect(core.some((t) => Math.abs(mid(t, 2) - x) < 1.1), `engine ${x}`).toBe(true);
    expect(has("britishAirways", "core", () => true)).toBe(false);
    const long = (l: string, mat: string): number => Math.max(...all.get(l)!.filter((t) => t.material === mat && Math.abs(Math.abs(mid(t, 2)) - 20.8) < 1.5).flatMap((t) => t.p.map((p) => d(p[0]))));
    expect(long("britishAirways", "baBlue")).toBeGreaterThan(long("klm", "klmGrey") + 0.4);
  });

  it("wears each airline's fields", () => {
    expect(has("britishAirways", "baBlue", (dd, y) => dd < 14 && y < 3.8)).toBe(true);
    expect(has("britishAirways", "baRed", (dd, y) => dd < 20 && y > 8)).toBe(true);
    expect(has("britishAirways", "baRed", (dd) => dd > 66.5)).toBe(true);
    expect(has("lufthansa", "lhBlue", (dd, y) => dd < 52 && y < 4)).toBe(true);
    expect(has("lufthansa", "lhBlue", (dd, y) => dd < 52 && y > 6.5)).toBe(false);
    expect(has("klm", "klmBlue", (dd, y) => dd > 1 && dd < 40 && y < 5.6)).toBe(false);
    expect(has("klm", "white", (_d, y) => y > 12)).toBe(true);
  });

  it.each(LIVERIES)("keeps %s in the box, the budget and free of fighting faces", (l) => {
    const m = boeing747({ livery: l });
    const tris = all.get(l)!;
    expect(tris.length).toBeLessThanOrEqual(10_000);
    const axis = (k: number): number[] => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; };
    [[-35.33, 35.33], [0, 19.41], [-32.22, 32.22]].forEach((want, k) => axis(k).forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 1)));
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    const far = boeing747Lod({ livery: l });
    expect(load(far).length).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(far.toGlb("t"))).toEqual([]);
  });
});
