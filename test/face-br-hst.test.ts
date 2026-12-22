// The InterCity 125 (generator/brHst.ts): what makes the Class 43 and the Mark 3
// coach themselves on the photographs in assets/br-hst - the short steep wedge with
// one framed windscreen, the blue (not yellow) round it, the lamp band, the tall
// radiator, the guard's door, the coach's window rhythm. See docs/models/uk-trains.md.
import { beforeAll, describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate";
import { HST } from "../generator/ukUnits";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";

const ID = "proc-vehicle-br-hst";
type P3 = readonly number[];
interface T { material: string; p: readonly P3[] }
const tris = (v: Record<string, string>): T[] => {
  const { json, bin } = parseGlb(DESIGNS.get(ID)!.build(v).toGlb(ID));
  return collectTriangles(json, bin) as unknown as T[];
};
const tip = HST.endLength / 2;
const mid = (t: T, k: number) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3;
/** Metres behind the nose's tip. */
const d = (t: T) => tip - mid(t, 0);
const area = (t: T) => {
  const [a, b, c] = t.p as [P3, P3, P3];
  const u = [0, 1, 2].map((i) => b[i]! - a[i]!) as [number, number, number], w = [0, 1, 2].map((i) => c[i]! - a[i]!) as [number, number, number];
  return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
};
/** The nearest point to the tip of the skin at height y on the centre line. */
const faceAt = (list: T[], y: number): number => {
  let best = -Infinity;
  for (const t of list) for (let i = 0; i < 3; i++) {
    const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
    if ((a[1]! - y) * (b[1]! - y) > 0 || Math.abs(a[1]! - b[1]!) < 1e-9) continue;
    const k = (y - a[1]!) / (b[1]! - a[1]!);
    if (Math.abs(a[2]! + (b[2]! - a[2]!) * k) < 0.4) best = Math.max(best, a[0]! + (b[0]! - a[0]!) * k);
  }
  return tip - best;
};

let blue: T[], dark: T[];
beforeAll(() => { blue = tris({ livery: "blueGrey" }); dark = tris({ livery: "swallow" }); });

describe("the InterCity 125's power car", () => {
  it("has a short steep wedge: the windscreen's head 1.5 m behind a tip at lamp height, the chin sloping back under it", () => {
    for (const list of [blue, dark]) {
      expect(faceAt(list, 1.5)).toBeLessThan(0.1);
      const head = faceAt(list, 3.1);
      expect(head).toBeGreaterThan(1.2);
      expect(head).toBeLessThan(1.6);
      // no flat bonnet: the face rises about as far as it runs back
      expect(faceAt(list, 2.45) - faceAt(list, 1.7)).toBeLessThan(0.85);
      expect(faceAt(list, 0.6)).toBeGreaterThan(0.7);
    }
  });

  it("looks out through one undivided pane across the front, in a dark frame", () => {
    for (const list of [blue, dark]) {
      const front = list.filter((t) => t.material === "cabGlass" && Math.abs(mid(t, 2)) < 0.9);
      const zs = front.flatMap((t) => t.p.map((p) => p[2]!)), ys = front.flatMap((t) => t.p.map((p) => p[1]!));
      expect(Math.max(...zs)).toBeGreaterThan(0.75);
      expect(Math.min(...zs)).toBeLessThan(-0.75);
      expect(Math.min(...ys)).toBeGreaterThan(2.4);
      expect(Math.max(...ys)).toBeLessThan(3.15);
      // glass on the centre line: no pillar
      expect(front.some((t) => t.p.some((p) => p[2]! < -0.05) && t.p.some((p) => p[2]! >= 0)) || front.some((t) => t.p.some((p) => Math.abs(p[2]!) < 1e-6))).toBe(true);
      expect(list.some((t) => t.material === "rubber" && d(t) < 1.6 && mid(t, 1) > 2.4 && Math.abs(mid(t, 2)) < 0.9)).toBe(true);
    }
  });

  it("carries blue round the windscreen and cab, yellow under the waist and on the dome alone", () => {
    const cab = blue.filter((t) => d(t) < 3.1 && area(t) > 1e-5);
    const yellow = cab.filter((t) => t.material === "yellow"), dome = cab.filter((t) => t.material === "dome"), around = cab.filter((t) => t.material === "blue");
    expect(Math.max(...yellow.flatMap((t) => t.p.map((p) => p[1]!)))).toBeLessThan(2.06);
    expect(Math.min(...dome.flatMap((t) => t.p.map((p) => p[1]!)))).toBeGreaterThan(3.2);
    for (const sd of [1, -1]) expect(around.some((t) => sd * mid(t, 2) > 1.2 && mid(t, 1) > 2.2)).toBe(true);
    // the side's yellow ends on a slanted edge ahead of the radiator
    const low = blue.filter((t) => t.material === "yellow" && Math.abs(mid(t, 2)) > 1.2).flatMap((t) => t.p.map((p) => tip - p[0]!));
    expect(Math.max(...low)).toBeGreaterThan(10.2);
    expect(Math.max(...low)).toBeLessThan(10.6);
  });

  it("wears the InterCity livery with the yellow on the nose's front alone and the red stripe round it", () => {
    const yellow = dark.filter((t) => t.material === "yellow");
    expect(yellow.length).toBeGreaterThan(20);
    for (const t of yellow) for (const p of t.p) { expect(tip - p[0]!).toBeLessThan(1.7); expect(p[1]!).toBeLessThan(1.9); }
    expect(dark.some((t) => t.material === "red" && Math.abs(mid(t, 2)) < 0.4 && d(t) < 0.5)).toBe(true);
    expect(dark.some((t) => t.material === "red" && d(t) > 14)).toBe(true);
  });

  it("sets two lamps a side in a black band across the nose, the horn grille between them", () => {
    for (const list of [blue, dark]) {
      for (const sd of [1, -1]) for (const m of ["lampHead", "lampDim"]) {
        const lamp = list.filter((t) => t.material === m && sd * mid(t, 2) > 0);
        expect(lamp.length, m).toBeGreaterThan(0);
        for (const t of lamp) { expect(d(t)).toBeLessThan(0.7); expect(mid(t, 1)).toBeGreaterThan(1.55); expect(mid(t, 1)).toBeLessThan(1.87); }
      }
      expect(list.some((t) => t.material === "grille" && d(t) < 0.4 && Math.abs(mid(t, 2)) < 0.42)).toBe(true);
    }
  });

  it("shows the tall louvred radiator toward its rear and the guard's door behind it, on both sides", () => {
    for (const [list, blade] of [[blue, "blueBlade"], [dark, "darkBlade"]] as const) for (const sd of [1, -1]) {
      const g = list.filter((t) => t.material === blade && sd * mid(t, 2) > 1);
      const ys = g.flatMap((t) => t.p.map((p) => p[1]!)), ds = g.flatMap((t) => t.p.map((p) => tip - p[0]!));
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1.4);
      expect(Math.min(...ds)).toBeGreaterThan(10);
      expect(Math.max(...ds)).toBeLessThan(13);
      // the guard's window, and no passenger window
      const panes = list.filter((t) => t.material === "glass" && sd * mid(t, 2) > 1).map(d);
      expect(Math.min(...panes)).toBeGreaterThan(14.8);
      expect(Math.max(...panes)).toBeLessThan(16.1);
    }
  });
});

describe("the Mark 3 coach", () => {
  it("has eight wide windows between a narrow one at each end, and a slam door with its own window at each corner", () => {
    for (const livery of ["blueGrey", "swallow"]) {
      const side = tris({ unit: "middleCar", livery }).filter((t) => t.material === "glass" && mid(t, 2) > 1.2);
      const spans: Array<[number, number]> = side.map((t): [number, number] => [Math.min(...t.p.map((p) => p[0]!)), Math.max(...t.p.map((p) => p[0]!))]).sort((a, b) => a[0] - b[0]);
      const panes: Array<[number, number]> = [];
      for (const [a, b] of spans) { const last = panes[panes.length - 1]; if (last && a < last[1] + 0.02) last[1] = Math.max(last[1], b); else panes.push([a, b]); }
      const w = panes.map(([a, b]) => b - a);
      expect(w).toHaveLength(12);
      for (const x of w.slice(2, 10)) expect(x).toBeGreaterThan(1.5);
      for (const x of [...w.slice(0, 2), ...w.slice(10)]) expect(x).toBeLessThan(0.7);
    }
  });
});

describe("the InterCity 125 in every livery and unit", () => {
  it("has real glass in every pane, no opaque material named after it, and no coplanar overlap", () => {
    for (const livery of ["swallow", "blueGrey"]) for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ livery, unit }), glb = m.toGlb(ID);
      const { groups, palette } = m as unknown as { groups: Map<string, unknown>; palette: Record<string, { glass?: boolean }> };
      const drawn = [...groups.keys()];
      expect(drawn).toContain("glass");
      if (unit === "endCar") expect(drawn).toContain("cabGlass");
      for (const mat of drawn) expect(palette[mat]!.glass === true, `${mat} ${livery} ${unit}`).toBe(/glass|window|windscreen|visor/i.test(mat));
      expect(findCoplanarOverlaps(glb)).toEqual([]);
    }
  });
});
