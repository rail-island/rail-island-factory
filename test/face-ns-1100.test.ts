// The NS 1100 (nl1100.ts, ns1100Body.ts, ns1100Under.ts) against its photographs (assets/ns-1100).
import { describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate.ts";
import type { MeshBuilder } from "../generator/meshBuilder.ts";
import { collectTriangles, parseGlb, triBounds, type Tri } from "../generator/glbTriangles.ts";

const ID = "proc-vehicle-ns-1100";
const build = (livery: string): MeshBuilder => DESIGNS.get(ID)!.build({ livery });
const soup = (m: MeshBuilder): Tri[] => { const g = parseGlb(m.toGlb(ID)); return collectTriangles(g.json, g.bin); };
const NOSE = build("yellowGrey"), FLAT = build("blue");
const nose = soup(NOSE), flat = soup(FLAT);
/** The bounds of one material's triangles whose corners all pass `on`. */
const bounds = (t: Tri[], mat: string, on: (p: readonly number[]) => boolean = () => true) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  let n = 0;
  for (const { p: c, material } of t) {
    if (material !== mat || !c.every(on)) continue;
    n++;
    for (const p of c) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k]!, p[k]!); hi[k] = Math.max(hi[k]!, p[k]!); }
  }
  return { lo, hi, n };
};

describe("NS 1100", () => {
  it("stands exactly centred across, at its published lengths, in budget", () => {
    for (const [t, m, length] of [[flat, FLAT, 12.984], [nose, NOSE, 14.184]] as const) {
      const { min, max } = triBounds(t);
      expect(Math.abs(max[2] + min[2])).toBeLessThan(1e-5);
      expect(max[0] - min[0]).toBeCloseTo(length, 1);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    }
  });

  it("has the collision nose creased at mid-height: the lower face slopes back to its foot, the bevel leans back over it", () => {
    // the foremost corner of the skin at a height: the crease, the foot, the break's ends and middle
    const skin = nose.filter((t) => t.material === "nosePaint").flatMap((t) => t.p);
    const at = (y: number) => Math.max(...skin.filter((p) => Math.abs(p[1]! - y) < 1e-3).map((p) => p[0]!));
    expect(at(2.18) - at(1.34)).toBeGreaterThan(0.08);
    expect(at(2.18) - at(2.489)).toBeGreaterThan(0.12);
    // the break rises to the middle like a gable
    expect(at(2.585)).toBeGreaterThan(6.2);
  });

  it("carries three lamps in drums standing off the nose, dark-rimmed, and two in drums on the flat front", () => {
    const rims = bounds(nose, "lampRim", (p) => p[0]! > 0);
    expect(rims.hi[0]!).toBeGreaterThan(6.6);
    expect(rims.hi[2]!).toBeCloseTo(0.68 + 0.165 * 1.05, 1);
    const low = bounds(nose, "lampRim", (p) => p[0]! > 0 && p[1]! < 2);
    expect(low.hi[0]! - 6.42).toBeGreaterThan(0.12);
    const lens = bounds(flat, "lampHead", (p) => p[0]! > 0 && p[1]! < 2.5);
    expect(lens.lo[0]!).toBeGreaterThan(5.93 + 0.07);
  });

  it("shows NS's mark as two open arrows at each end of the band, not a closed hexagon", () => {
    const mark = nose.filter((t) => t.material === "logo" && t.p.every((p) => p[2]! > 1.4)).map((t) => t.p);
    // the mark at the front of the right side: the gaps a hexagon would close, beside the two barbs
    const covered = (x: number, y: number): boolean => {
      return mark.some((c) => {
        const s = c.map((a, j) => { const b = c[(j + 1) % 3]!; return (b[0]! - a[0]!) * (y - a[1]!) - (b[1]! - a[1]!) * (x - a[0]!); });
        return s.every((v) => v >= 0) || s.every((v) => v <= 0);
      });
    };
    const k = 0.49 / 256, at = (u: number, v: number) => covered(3.33 + u * k, 2.97 + v * k);
    for (const g of [1, -1]) {
      expect(at(g * -120, g * 109), "the upper shaft").toBe(true);
      expect(at(g * 160, g * 3), "its end behind the point").toBe(true);
      expect(at(g * -230, g * -68), "the barb").toBe(true);
      expect(at(g * 80, g * 109), "open over the step").toBe(false);
    }
  });

  it("has the built front's shield and lining, and the lamps lit at both ends in both liveries", () => {
    expect(bounds(flat, "brass", (p) => p[0]! > 5.8).n).toBeGreaterThan(50);
    expect(bounds(flat, "cream").lo[1]!).toBeLessThan(1.65);
    for (const m of [flat, nose]) for (const e of [1, -1]) for (const mat of ["lampHead", "lampRed"]) expect(bounds(m, mat, (p) => p[0]! * e > 5).n, `${mat} ${e}`).toBeGreaterThan(0);
  });
});
