// What makes the CP 2300 recognisable (generator/cp2300Face.ts, cp2300Car.ts): the leaning hood in its raised
// frame, the cab door behind it, two-leaf doors with a window in each leaf. See docs/models/cp-2300.md.
import { describe, expect, it } from "vitest";
import { CP2300, CP2300_DESIGNS } from "../generator/cp2300";
import { CP2300_FACE, CP2300_SEAM } from "../generator/cp2300Face";
import { CP2300_CREW, CP2300_DOOR, CP2300_MOTOR, CP2300_TRAILER } from "../generator/cp2300Car";
import { edgeAt } from "../generator/seriesCab";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const triangles = (params: Record<string, string>): Tri[] => {
  const g = parseGlb(CP2300_DESIGNS[0]!.build(params).toGlb("t"));
  return collectTriangles(g.json, g.bin);
};

describe("the CP 2300's face and sides", () => {
  it("leans the hood back over an upright lamp panel, its seam parallel to the windscreen", () => {
    const d = (y: number) => edgeAt(CP2300_FACE.profile, y);
    expect(d(1.85) - d(1.35)).toBeLessThan(0.05);
    const screen = (d(3.5) - d(2.43)) / (3.5 - 2.43), seam = (edgeAt(CP2300_SEAM, 3.5) - edgeAt(CP2300_SEAM, 1.4)) / 2.1;
    expect(screen).toBeGreaterThan(0.4);
    expect(Math.abs(screen - seam)).toBeLessThan(0.08);
  });

  it("stands the red frame proud of the windscreen and the panel it holds", () => {
    // the foremost point near a place on the front (the right half), by paint
    const front = (tris: Tri[], mat: string, y: number, z0: number, z1: number) =>
      Math.max(...tris.filter((t) => t.material === mat).flatMap((t) => t.p).filter((p) => p[0] > 9 && Math.abs(p[1] - y) < 0.12 && p[2] > z0 && p[2] < z1).map((p) => p[0] + 0.48 * (p[1] - y)));
    const tris = triangles({});
    expect(front(tris, "red", 3.55, 1.2, 1.4)).toBeGreaterThan(front(tris, "cabMask", 3.55, 0.9, 1.22) + 0.04);
  });

  it("puts the cab door right behind the hood, then one window, then the first door", () => {
    expect(CP2300_CREW[0] - edgeAt(CP2300_SEAM, 3.2)).toBeLessThan(0.45);
    const first = Math.min(...CP2300_MOTOR.doors.map(([a]) => a));
    expect(CP2300_MOTOR.windows.filter(([a]) => a < first)).toHaveLength(1);
  });

  it("gives every door two leaves with an inset window each, three windows between doors", () => {
    for (const l of [CP2300_MOTOR, CP2300_TRAILER]) {
      expect(l.doors).toHaveLength(6);
      for (const [a, e] of l.doors) expect(e - a).toBeCloseTo(CP2300_DOOR.w / 2, 6);
      const mids = [0, 2, 4].map((i) => l.doors[i]![1]);
      for (const k of [0, 1]) expect(l.windows.filter(([a]) => a > mids[k]! && a < mids[k + 1]!)).toHaveLength(3);
    }
    // a leaf's window lies inside its leaf, one to a leaf
    expect(CP2300.doorGlassPair).toBeUndefined();
    expect(CP2300.doorGlassW!).toBeLessThan(CP2300_DOOR.w / 2 - 0.1);
  });
});
