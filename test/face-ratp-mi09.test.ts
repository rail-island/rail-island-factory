// What makes the MI 09 recognisable (docs/models/france-trains.md, assets/ratp-mi09/SOURCES.md): the
// crease under the windscreen with the bonnet bulging below it, the white cheeks cut away diagonally
// above the open coupler and the ribbed buffer blocks, the deep grey band behind the door leaves with
// their tall glass, and the lowered roofs with the pantograph and the louvred cases.
import { beforeAll, describe, expect, it } from "vitest";
import { MI09, ratpMi09, ratpMi09Lod } from "../generator/frUnits.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { MASK } from "../generator/frMi09Nose.ts";
import { DOOR, DOOR_W, STRIPE } from "../generator/frMi09Car.ts";

type P3 = readonly number[];
interface T { p: readonly P3[]; material: string }
/** The kit's tip, 0.08 m ahead of the bonnet: the coupler reaches 0.2 m ahead of it. */
const TIP = 24.5 / 2 - 0.2;

describe("MI 09", () => {
  let end: T[] = [], mid: T[] = [];
  const read = (p: ParamValues): T[] => { const g = parseGlb(ratpMi09(p).toGlb("t")); return collectTriangles(g.json, g.bin); };
  const pts = (from: T[], mat: string, x0 = -99, x1 = 99): P3[] => {
    const out = from.filter((t) => t.material === mat).flatMap((t) => t.p).filter((p) => p[0]! >= x0 && p[0]! <= x1);
    expect(out.length, mat).toBeGreaterThan(0);
    return out;
  };
  const max = (p: readonly P3[], i: number) => Math.max(...p.map((q) => q[i]!)), min = (p: readonly P3[], i: number) => Math.min(...p.map((q) => q[i]!));
  beforeAll(() => { end = read({ unit: "endCar" }); mid = read({ unit: "middleCar" }); });

  it("folds the face sharply under the windscreen: the bonnet stands ahead of the glass's foot", () => {
    const bonnet = pts(end, "bonnet"), glass = pts(end, "screenGlass");
    expect(max(bonnet, 0)).toBeCloseTo(TIP - 0.08, 2);
    expect(max(bonnet, 1)).toBeLessThan(min(glass, 1));
    // tucked in again toward the coupler
    expect(max(bonnet.filter((p) => p[1]! < 1.5), 0)).toBeLessThan(TIP - 0.11);
    // the ledge between them faces up
    expect(max(pts(end, "ledge"), 1) - min(pts(end, "ledge"), 1)).toBeLessThan(0.04);
    // the screen leans back
    expect(max(glass, 0) - max(glass.filter((p) => p[1]! > 3.5), 0)).toBeGreaterThan(0.3);
  });

  it("draws the white cheeks in to a point at the headlight and cuts them away below it", () => {
    const at = (y: number) => MASK.find((p) => p[0] === y)![2];
    expect(at(1.63)).toBeLessThan(at(3.08) - 0.3);
    expect(at(1.63)).toBeLessThan(at(1.25) - 0.2);
    // no white under the hem ahead of the cab door
    const white = pts(end, "body", TIP - 1.4);
    expect(min(white, 1)).toBeGreaterThan(1.2);
  });

  it("leaves the coupler and the ribbed buffer blocks in the open", () => {
    expect(max(pts(end, "coupler"), 0)).toBeCloseTo(TIP + 0.2, 2);
    const ribs = pts(end, "bufferRib");
    expect(max(ribs, 2)).toBeGreaterThan(1.15);
    expect(min(ribs.map((p) => [0, 0, Math.abs(p[2]!)]), 2)).toBeGreaterThan(0.6);
    // no closed skirt before them
    expect(max(pts(end, "skirtG"), 0)).toBeLessThan(max(ribs, 0) - 0.15);
  });

  it("carries the grey band behind the leaves down to the lower windows' middle", () => {
    const grey = pts(mid, "grey");
    expect(min(grey, 1)).toBeCloseTo(1.79, 2);
    expect(max(grey, 1)).toBeCloseTo(3.03, 2);
    expect(MI09.windows[0]![0]).toBeLessThan(1.79);
    expect(MI09.windows[0]![1]).toBeGreaterThan(1.79);
    // tall, wide glass in each leaf, the jade seen between the pair
    expect(DOOR[3] - DOOR[2]).toBeGreaterThan(1.1);
    expect(MI09.doorGlassW!).toBeGreaterThan(0.65 * (DOOR_W / 2));
    expect(STRIPE / 2).toBeGreaterThan(0.45);
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(MI09.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("is centred, has no flickering surfaces and stays within the budget", () => {
    for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "2" }, { unit: "train", cars: "5" }] as ParamValues[]) {
      const m = ratpMi09(v), n = v.unit === "train" ? Number(v.cars) : 1, far = ratpMi09Lod(v);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
    for (const t of [end, mid]) { const all = t.flatMap((q) => q.p); expect(max(all, 2) + min(all, 2)).toBeCloseTo(0, 5); }
  });
});
