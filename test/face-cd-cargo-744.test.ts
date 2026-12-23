// What names the CD Cargo 744.1 from its photographs (docs/models/cd-cargo-744.md): the bevelled nose behind a dark
// shield, slim lamp units, a dark plough blade with a yellow lip, one glazed band on the cab, guards standing off the
// light blue hoods, the frame stepping up over bogies with tall coils.

import { describe, expect, it } from "vitest";
import { cdCargo744 } from "../generator/cdCargo744";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(cdCargo744().toGlb("t") as never);
const ts: Tri[] = collectTriangles(json, bin);
const of = (mat: string) => ts.filter((t) => t.material === mat);
const points = (list: Tri[]) => list.flatMap((t) => t.p);
const mid = (t: Tri, k: number) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;

describe("the CD Cargo 744.1", () => {
  it("rounds the nose: its corners stand well behind its tip, and it leans back to the top", () => {
    const hood = points(of("lightBlue"));
    for (const e of [-1, 1]) {
      const reach = (keep: (p: readonly number[]) => boolean) => Math.max(...hood.filter((p) => p[0]! * e > 5 && keep(p)).map((p) => p[0]! * e));
      const tip = reach((p) => Math.abs(p[2]!) < 0.1 && p[1]! < 1.7);
      expect(tip - reach((p) => Math.abs(p[2]!) > 0.91 && p[1]! < 1.7)).toBeGreaterThan(0.4);
      expect(tip - reach((p) => p[1]! > 3.24 && p[1]! < 3.26)).toBeGreaterThan(0.3);
    }
  });

  it("paints only the plough's lip yellow, the blade over it dark", () => {
    const low = (mat: string) => points(of(mat).filter((t) => mid(t, 0) > 7.35 && mid(t, 1) < 0.72 && Math.max(...t.p.map((p) => Math.abs(p[2]!))) > 1));
    expect(Math.max(...low("yellow").map((p) => p[1]!))).toBeLessThan(0.45);
    expect(Math.max(...low("frameGrey").map((p) => p[1]!))).toBeGreaterThan(0.68);
  });

  it("glazes the cab's sides in one band and nothing below the waist", () => {
    const panes = of("glass").filter((t) => Math.abs(t.p[0]![0]! - 2.86) < 1 && Math.abs(mid(t, 2)) > 1.05 && Math.max(...t.p.map((p) => p[0]!)) < 3.9 && Math.min(...t.p.map((p) => p[0]!)) > 1.8);
    expect(panes.length).toBeGreaterThan(11);
    expect(Math.min(...points(panes).map((p) => p[1]!))).toBeGreaterThan(2.95);
  });

  it("points the lamp units toward the middle, with a round lamp in each", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const pod = points(of("pod")).filter((p) => p[0]! * e > 7.6 && p[2]! * s > 0.5 && p[1]! > 1.5);
        const height = (a: number, b: number) => { const y = pod.filter((p) => Math.abs(p[2]!) > a && Math.abs(p[2]!) < b).map((p) => p[1]!); return Math.max(...y) - Math.min(...y); };
        expect(height(0.6, 0.75)).toBeLessThan(0.15);
        expect(height(1.1, 1.45)).toBeGreaterThan(0.3);
        expect(points(of("lampHead")).some((p) => p[0]! * e > 7.95 && Math.abs(p[2]! * s - 1.06) < 0.1)).toBe(true);
      }
  });

  it("stands the white-edged guards on the walkway's edge, clear of the hood", () => {
    const white = points(of("white").filter((t) => mid(t, 1) > 1.79 && mid(t, 1) < 2.49 && (mid(t, 0) < 1.5 || mid(t, 0) > 4.3) && Math.abs(mid(t, 0)) < 6));
    expect(white.length).toBeGreaterThan(100);
    expect(Math.min(...white.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.4);
  });

  it("steps the frame up over the bogies and carries the body on tall coils", () => {
    const sill = (x: number) => Math.min(...of("frameGrey").filter((t) => Math.abs(mid(t, 2) - 1.5) < 0.002 && Math.min(...t.p.map((p) => p[0]!)) <= x && Math.max(...t.p.map((p) => p[0]!)) >= x).flatMap((t) => t.p.map((p) => p[1]!)));
    expect(sill(4.2) - sill(0)).toBeGreaterThan(0.25);
    for (const e of [-1, 1]) {
      const coil = points(of("gearLight")).filter((p) => Math.abs(p[0]! - e * 4.25) < 0.17 && Math.abs(p[2]!) > 1 && p[1]! > 0.66).map((p) => p[1]!);
      expect(Math.max(...coil) - Math.min(...coil)).toBeGreaterThan(0.5);
    }
  });
});
