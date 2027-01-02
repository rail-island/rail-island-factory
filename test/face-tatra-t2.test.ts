// What tells the Tatra T2 and its rebuild, the T2R, from the kit's other trams (docs/models/recognisable-trams.md).

import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { checkSpec, halfWidthAt, tramLength } from "../generator/worldTramKit";
import { tatraT2Spec } from "../generator/worldTramsEurope";
import { streetBudgetOf } from "../generator/triangleBudget";

const ID = "proc-vehicle-tatra-t2";
const T2 = ["prague", "plzen", "brno", "moscow"];
const T2R = ["liberec", "liberec90", "brnoT2r"];
const TIP = 7;

describe.each([...T2, ...T2R])("the Tatra T2, %s", (variant) => {
  const m = DESIGNS.get(ID)!.build({ variant });
  const glb = toGlb(ID, m);
  const { json, bin } = parseGlb(glb as never);
  const ts = collectTriangles(json, bin);
  type P = readonly number[];
  const points = (mat: string, where: (p: P) => boolean = () => true): P[] => ts.filter((t) => t.material === mat).flatMap((t) => t.p as unknown as P[]).filter(where);
  const span = (ps: readonly P[], k: number): number => Math.max(...ps.map((p) => p[k]!)) - Math.min(...ps.map((p) => p[k]!));
  const rebuilt = T2R.includes(variant);

  it("is a sound spec within a single car's budget, without overlaps", () => {
    expect(checkSpec(tatraT2Spec({ variant }))).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });

  it(rebuilt ? "carries two head lamps" : "carries one winged head lamp in the middle", () => {
    const lamps = points("lampHead", (p) => p[0]! > TIP - 0.4 && p[1]! < 1.4 && Math.abs(p[2]!) < 0.75);
    expect(lamps.length).toBeGreaterThan(0);
    if (rebuilt) {
      expect(lamps.every((p) => Math.abs(p[2]!) > 0.35)).toBe(true);
      for (const s of [1, -1]) expect(lamps.some((p) => s * p[2]! > 0.4)).toBe(true);
    } else {
      expect(lamps.every((p) => Math.abs(p[2]!) < 0.2)).toBe(true);
      for (const s of [1, -1]) expect(points("chrome", (p) => p[0]! > 6.5 && s * p[2]! > 0.6 && Math.abs(p[1]! - 1.17) < 0.05).length).toBeGreaterThan(0);
    }
  });

  it("leans the screen back under the brow", () => {
    const x = (mat: string, y0: number, y1: number) => Math.max(...points(mat, (p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 0.5).map((p) => p[0]!));
    expect(x("glass", 1.65, 1.75) - x("glass", 2.28, 2.36)).toBeGreaterThan(0.25);
    expect(x("signBox", 2.4, 2.8)).toBeGreaterThan(x("glass", 2.28, 2.36) + 0.05);
  });

  it("has a slim lamp upright on either corner of the tail, amber over red", () => {
    for (const s of [1, -1]) {
      const on = (p: P): boolean => p[0]! < -6 && s * p[2]! > 0.75 && p[1]! > 0.85 && p[1]! < 1.4;
      const [amber, red] = [points("lampAmber", on), points("lampRed", on)];
      expect(Math.min(...amber.map((p) => p[1]!))).toBeGreaterThan(Math.max(...red.map((p) => p[1]!)));
      const all = [...amber, ...red];
      expect(span(all, 1)).toBeGreaterThan(2.3 * Math.hypot(span(all, 0), span(all, 2)));
      // three lenses: dark red between the two, or a clear one on Liberec's 18
      expect(points(variant === "liberec" ? "lampHead" : "lampDark", on).length).toBeGreaterThan(0);
    }
  });

  it("wears its own front corner and side lamps", () => {
    const front = points("lampAmber", (p) => p[0]! > 6 && p[1]! < 1.6);
    if (!rebuilt) expect(front).toEqual([]);
    else for (const s of [1, -1]) expect(front.some((p) => s * p[2]! > 0.8)).toBe(true);
    const side = (mat: string, s: number) => points(mat, (p) => p[0]! > 4 && p[0]! < 4.6 && p[1]! > 2.05 && p[1]! < 2.4 && s * p[2]! > 1.2);
    const mat = ({ plzen: "lampAmber", liberec: "lampAmber", liberec90: "lampAmber", prague: "lampRed", brno: "lampRed", moscow: "lampRed" } as Record<string, string>)[variant];
    for (const s of [1, -1]) for (const c of ["lampAmber", "lampRed"]) expect(side(c, s).length > 0, `${c} ${s}`).toBe(c === mat);
  });
});

describe("the Tatra T2's layout", () => {
  it("is 14 m long with a wide front door and two narrow ones, on the right only", () => {
    const s = tatraT2Spec();
    expect(tramLength(s)).toBeCloseTo(14, 6);
    expect(s.doubleEnded).toBe(false);
    const w = s.doors.map(([a, b]) => b - a);
    expect(w).toHaveLength(3);
    expect(w[0]!).toBeGreaterThan(1.5 * Math.max(w[1]!, w[2]!));
    expect(s.sideWindows!(1)).toHaveLength(5);
    expect(s.sideWindows!(-1)).toHaveLength(8);
  });

  it("narrows toward both ends", () => {
    const s = tatraT2Spec();
    for (const e of [1, -1]) {
      expect(halfWidthAt(s, e, 1)).toBeLessThan(1.05);
      expect(halfWidthAt(s, e, 4)).toBeCloseTo(s.width / 2, 6);
    }
  });

  it("is a metre-gauge car in Liberec only", () => {
    for (const variant of [...T2, ...T2R]) expect(tatraT2Spec({ variant }).gauge).toBe(variant.startsWith("liberec") ? 1000 : 1435);
  });
});
