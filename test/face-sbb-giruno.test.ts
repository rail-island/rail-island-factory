// What makes the SBB's Giruno recognisable (docs/models/switzerland-trains.md, assets/sbb-giruno/SOURCES.md):
// one even slope from the windscreen to a round cover taller than its lamps are wide, slanted lamps beside
// the red bonnet, an even red band past the windscreen, the railway's mark on every car, doors at two
// heights and the cars in their own order.
import { beforeAll, describe, expect, it } from "vitest";
import { girunoCarAt, GIRUNO, sbbGiruno, sbbGirunoLod } from "../generator/sbbGiruno.ts";
import { HEAD, LOW_SILL, SILL } from "../generator/sbbGirunoCar.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { HALF, JOIN, LAMP, MASK, NOSE_BOGIE, nosePoint, RED_LOW, TOP } from "../generator/sbbGirunoNose.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const SKIN = "cab-face/fittings/nose/skin/";
/** The coupling plane ahead of the nose. */
const FRONT = 22.25 / 2;

describe("SBB Giruno", () => {
  let end: LeafNode[], middle: LeafNode[], train: LeafNode[];
  const car = (v: ParamValues) => leaves(sbbGiruno(v).sourceTree("x", "x").root);
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car({ unit: "endCar" }); middle = car({ unit: "middleCar" }); train = car({ unit: "train", cars: "8" }); });

  it("slopes evenly from the windscreen to the cover, without a step or a lip", () => {
    const steep = (d: number) => (Math.atan2(TOP(d + 0.1) - TOP(d), 0.1) * 180) / Math.PI;
    for (let d = 0.6; d < 2.6; d += 0.1) { expect(steep(d)).toBeGreaterThan(29); expect(steep(d)).toBeLessThan(43); }
    for (let d = 0.1; d < 4; d += 0.1) expect(steep(d + 0.1)).toBeLessThan(steep(d) + 1.5);
  });

  it("narrows to a rounded cover taller than half its width, its chin no wider than its cap", () => {
    expect(HALF(0.25)).toBeLessThan(0.75);
    expect(HALF(0.56)).toBeLessThan(0.95);
    for (let d = 0.1; d < 3.6; d += 0.1) expect(HALF(d + 0.1)).toBeGreaterThan(HALF(d));
    for (const d of [0.3, 0.6, 1.2]) expect(nosePoint(3, d)[2]).toBeLessThan(nosePoint(2, d)[2]);
    expect(TOP(0.56) - nosePoint(4, 0.56)[1]).toBeGreaterThan(1.3);
  });

  it("sets compact lamps rising toward the windscreen's corners, not wedges along the side", () => {
    const pod = box(new RegExp(`^${SKIN}lamp-?[pP]od`), end);
    expect(pod.max[0]! - pod.min[0]!).toBeLessThan(0.8);
    expect(pod.max[1]! - pod.min[1]!).toBeGreaterThan(0.45);
    expect(LAMP[1]![1]).toBeGreaterThan(LAMP[LAMP.length - 1]![1] + 0.5);
  });

  it("carries the red past the windscreen in a band of even width", () => {
    const at = (t: readonly (readonly [number, number])[], x: number, i: 0 | 1, j: 0 | 1) => { for (let k = 1; k < t.length; k++) if (x <= t[k]![i]) { const [a, b] = [t[k - 1]!, t[k]!]; return a[j] + ((b[j] - a[j]) * (x - a[i])) / (b[i] - a[i]); } return t[t.length - 1]![j]; };
    const width = (d: number) => {
      const z = at(MASK, d, 1, 0), low = at(RED_LOW, d, 0, 1);
      // along the section from the mask's edge to the red's foot
      let w = 0, p = nosePoint(0, d);
      for (let u = 0.01; u <= 2; u += 0.01) { const q = nosePoint(u, d); if (q[2] > z && q[1] > low) w += Math.hypot(q[1] - p[1], q[2] - p[2]); p = q; }
      return w;
    };
    const all = [2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 4.6].map(width);
    expect(Math.min(...all)).toBeGreaterThan(0.2);
    expect(Math.max(...all)).toBeLessThan(0.55);
    for (let i = 1; i < all.length; i++) expect(Math.abs(all[i]! - all[i - 1]!)).toBeLessThan(0.12);
  });

  it("writes the railway's mark large on both sides of every car", () => {
    for (const from of [end, middle]) {
      const word = box(/company/, from, "letterBlack"), field = box(/company/, from, "red");
      expect(word.max[1]! - word.min[1]!).toBeCloseTo(0.24, 2);
      expect(field.max[1]! - field.min[1]!).toBeCloseTo(0.32, 2);
      expect(word.min[2]).toBeCloseTo(-word.max[2]!, 3);
    }
  });

  it("stands the leading bogie under the cab door, a door behind it at the 76 cm height", () => {
    expect(NOSE_BOGIE).toBeLessThan(JOIN);
    const low = box(/leaf/, train, "red");
    expect(low.min[1]).toBeCloseTo(LOW_SILL, 1);
    expect(box(/leaf/, end, "red").min[1]).toBeCloseTo(SILL, 1);
    expect(HEAD).toBeGreaterThan(3);
  });

  it("orders the cars from the first-class end, the restaurant between the two cars with pantographs", () => {
    expect([1, 2, 3, 4, 5, 6].map((k) => girunoCarAt(8, k).car)).toEqual(["blank", "coach", "twoDoor", "restaurant", "twoDoor", "coach"]);
    expect([1, 2, 3, 4, 5, 6].map((k) => girunoCarAt(8, k).first)).toEqual([true, true, true, false, false, false]);
    for (let n = 3; n <= 8; n++) expect(Array.from({ length: n - 2 }, (_, i) => girunoCarAt(n, i + 1)).filter((c) => c.car === "twoDoor" && c.first)).toHaveLength(1);
    // the yellow bars reach back to the third of the middle cars, no further
    const bar = box(/first-class/, train, "yellow"), half = (2 * 22.25 + 6 * 17.5) / 2;
    expect(bar.max[0]).toBeGreaterThan(half - 22.25);
    expect(bar.min[0]).toBeGreaterThan(half - 22.25 - 3 * 17.5);
    expect(middle.some((n) => n.material === "yellow" && /first-class/.test(n.id))).toBe(false);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(GIRUNO.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    expect(box(/./, end).max[0]).toBeLessThanOrEqual(FRONT);
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, ...[2, 3, 4, 5, 6, 7, 8].map((n) => ({ unit: "train", cars: String(n) }))] as ParamValues[]) {
      const m = sbbGiruno(v), n = v.unit === "train" ? Number(v.cars) : 1, far = sbbGirunoLod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 100 * n);
    }
  });
});
