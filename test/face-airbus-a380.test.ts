// The Airbus A380's recognisable features (generator/a380.ts, docs/models/aircraft.md).

import { describe, expect, it } from "vitest";
import { airbusA380, airbusA380Lod } from "../generator/aircraft";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import type { MeshBuilder } from "../generator/meshBuilder";

const LIVERIES = ["neutral", "emirates", "singapore", "qantas", "lufthansa", "britishAirways"];
const load = (m: MeshBuilder) => { const { json, bin } = parseGlb(m.toGlb("t")); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
/** Metres behind the nose. */
const d = (z: number): number => 36.3 - z;
const mid = (t: T, k: number): number => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
const all = new Map(LIVERIES.map((l) => [l, load(airbusA380({ livery: l }))]));
const neutral = all.get("neutral")!;
/** Where the white skin's crown stands d metres behind the nose. */
const crown = (dd: number): number => {
  let top = 0;
  for (const t of neutral) if (t.material === "white") for (let i = 0; i < 3; i++) {
    const [p, q] = [t.p[i]!, t.p[(i + 1) % 3]!];
    if (Math.abs(p[0]) > 0.01 || Math.abs(q[0]) > 0.01 || (d(p[2]) - dd) * (d(q[2]) - dd) > 0 || d(p[2]) === d(q[2])) continue;
    top = Math.max(top, p[1] + ((q[1] - p[1]) * (dd - d(p[2]))) / (d(q[2]) - d(p[2])));
  }
  return top;
};

describe("the Airbus A380", () => {
  it("rises in a tall forehead over a blunt nose and a low windscreen", () => {
    expect(crown(1)).toBeGreaterThan(5.8);
    expect(crown(4)).toBeGreaterThan(8.3);
    expect(crown(8)).toBeGreaterThan(9.9);
    const panes = neutral.filter((t) => t.material === "glass" && t.p.every((p) => d(p[2]) < 4.2));
    const y = panes.flatMap((t) => t.p.map((p) => p[1]));
    // between the decks, over three metres below the crown
    expect(Math.min(...y)).toBeGreaterThan(6.4);
    expect(Math.max(...y)).toBeLessThan(7.45);
    expect(panes.some((t) => t.p.every((p) => Math.abs(p[0]) < 0.9))).toBe(true);
    expect(panes.some((t) => t.p.every((p) => d(p[2]) > 3.2))).toBe(true);
  });

  it("has two full rows of windows and doors on both decks", () => {
    const rows = (y0: number, y1: number): Set<number> => new Set(neutral.filter((t) => t.material === "glass" && mid(t, 0) > 2 && d(mid(t, 2)) > 7.8 && t.p.every((p) => p[1] > y0 && p[1] < y1)).map((t) => Math.round(d(mid(t, 2)) / 0.65)));
    expect(rows(5.6, 6.2).size).toBeGreaterThan(50);
    expect(rows(8.5, 9.05).size).toBeGreaterThan(48);
    for (const [dd, y] of [[16.93, 4.83], [33.9, 4.83], [46.43, 4.83], [55.62, 4.83], [21.65, 7.64], [41.73, 7.64], [51.02, 7.64]] as const) {
      const near = neutral.filter((t) => t.material === "seam" && mid(t, 0) > 1 && Math.abs(d(mid(t, 2)) - dd) < 0.7 && mid(t, 1) > y - 0.1 && mid(t, 1) < y + 2.2);
      expect(near.length, `door ${dd}`).toBeGreaterThan(6);
    }
  });

  it("carries a long swept fin", () => {
    const chord = (y: number): [number, number] => {
      const z = neutral.filter((t) => t.material === "navy").flatMap((t) => [0, 1, 2].flatMap((i) => {
        const [p, q] = [t.p[i]!, t.p[(i + 1) % 3]!];
        return (p[1] - y) * (q[1] - y) > 0 || p[1] === q[1] ? [] : [d(p[2] + ((q[2] - p[2]) * (y - p[1])) / (q[1] - p[1]))];
      }));
      return [Math.min(...z), Math.max(...z)];
    };
    const [foot, top] = [chord(11.7), chord(22.5)];
    expect(foot[1] - foot[0]).toBeGreaterThan(11);
    expect(top[0] - foot[0]).toBeGreaterThan(11);
  });

  it("bends its wing up from a deep root and stands on 22 wheels", () => {
    const under = (x: number): number => Math.min(...neutral.filter((t) => t.material === "alloy" && t.p.some((p) => p[0] >= x - 0.01) && t.p.some((p) => p[0] <= x + 0.01)).flatMap((t) => t.p.filter((p) => Math.abs(p[0] - x) < 0.02).map((p) => p[1])));
    expect(under(9.8) - under(4.3)).toBeGreaterThan(1.3);
    expect(under(32) - under(19)).toBeLessThan(1.1);
    const hubs = new Set(neutral.filter((t) => t.material === "hub" && Math.abs(t.n[0][0]) > 0.99 && t.p.every((p) => p[1] < 1.1)).map((t) => t.p[0]!.map((v) => Math.round(v * 10)).join()));
    const wheels = new Set([...hubs].map((k) => { const [x, , z] = k.split(",").map(Number); return `${x},${Math.round(d(z! / 10) / 0.9)}`; }));
    expect(wheels.size).toBe(22);
  });

  it.each(LIVERIES)("keeps %s in the box, the budget and free of fighting faces", (l) => {
    const m = airbusA380({ livery: l });
    const tris = all.get(l)!;
    expect(tris.length).toBeLessThanOrEqual(10_000);
    const axis = (k: number): number[] => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; };
    [[-39.43, 39.43], [0, 23.5], [-38, 36.3]].forEach((want, k) => axis(k).forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 1)));
    expect(findCoplanarOverlaps(m.toGlb("t"))).toEqual([]);
    const far = load(airbusA380Lod({ livery: l }));
    expect(far.length).toBeLessThanOrEqual(200);
  });
});
