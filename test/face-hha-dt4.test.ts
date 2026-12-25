// What makes the HHA DT4 recognisable (docs/models/hha-dt4.md, assets/hha-dt4/SOURCES.md): the raked face with
// its dark glass from corner to corner and the foot stepped down round the lamps, the wide red diagonal from the
// roof band behind the crew door's window to the front's lower corner, the window's white frame, the two units.
import { beforeAll, describe, expect, it } from "vitest";
import { CREW_DOOR, CREW_WINDOW, DT4_BODY, faceD, JOIN, RED_FOOT, REACH, sideW } from "../generator/hhaDt4Nose.ts";
import { DT4 } from "../generator/hhaDt4.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { readTriangles } from "../generator/renderGlbThumb.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-hha-dt4";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the bumper's front on a lone cab body. */
const TIP = DT4.endLength / 2 - REACH;

describe("HHA DT4", () => {
  let old: LeafNode[], late: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { old = car({ unit: "endCar" }); late = car({ unit: "endCar", livery: "dt45" }); });

  it("rakes the face back over a third of a metre from the stripe to the glass's head", () => {
    expect(faceD(0, 3.1) - faceD(0, 1.19)).toBeGreaterThan(0.3);
    // steeper at the panel, leaning more toward the roof
    expect(faceD(0, 3.1) - faceD(0, 2.5)).toBeGreaterThan(2 * (faceD(0, 1.8) - faceD(0, 1.2)));
  });

  it("spans the whole width with dark glass, its foot low round the lamps and stepped up in the middle", () => {
    const pane = box("face", old, "screenGlass"), dark = box("face", old, "blackPanel");
    expect(pane.max[2]!).toBeGreaterThan(1.08);
    // only a thin seal at the glass's edge, no thick border
    expect(dark.max[2]! - pane.max[2]!).toBeLessThan(0.05);
    expect(dark.min[1]!).toBeCloseTo(1.53, 2);
    // the white panel rises between the low ends
    expect(box("nose/face", old, "body").max[1]!).toBeCloseTo(1.64, 2);
    for (const lamp of ["lampHead", "lampRed"]) expect(box("lamps", old, lamp).max[1]!).toBeLessThan(1.8);
    expect(box("lamps", old, "lampRed").max[2]!).toBeGreaterThan(box("lamps", old, "lampHead").max[2]!);
  });

  it("carries the red band in one wide diagonal from the roof to the front's lower corner", () => {
    const red = readTriangles(toGlb(ID, DESIGNS.get(ID)!.build({ unit: "endCar" }))).filter((t) => t.p.every((p) => p[2]! > 0 && Math.abs(p[2]! - sideW(p[1]!)) < 0.002));
    const at = (d: number, y: number) => red.some((t) => {
      const q = t.p.map((p) => [TIP - p[0]! - d, p[1]! - y] as const), c = (i: number, j: number) => q[i]![0] * q[j]![1] - q[j]![0] * q[i]![1];
      const s = [c(0, 1), c(1, 2), c(2, 0)];
      return Math.abs(t.color[0]! - t.color[1]!) > 0.3 && (s.every((v) => v >= 0) || s.every((v) => v <= 0));
    });
    // band, bend behind the window, the diagonal under it down to the corner: about 0.3 m wide
    for (const p of [[2.1, 3.0], [1.62, 2.9], [0.9, 2.15], [0.6, 1.75], [0.35, 1.4], [0.22, 1.25]] as const) expect(at(p[0], p[1]), `red at ${p[0]}, ${p[1]}`).toBe(true);
    // white ahead of it and over the window's front, grey behind it
    for (const p of [[0.4, 2.0], [1.05, 2.95], [1.6, 2.0], [0.9, 1.5]] as const) expect(at(p[0], p[1]), `no red at ${p[0]}, ${p[1]}`).toBe(false);
  });

  it("sets a tall rounded window with a white frame into the crew door, clear of the door's line", () => {
    const frame = box("cab-sides", old, "frameWhite"), glass = box("cab-sides", old, "cabGlass");
    expect(frame.max[1]! - frame.min[1]!).toBeGreaterThan(1.05);
    expect((glass.max[1]! - glass.min[1]!) / (glass.max[0]! - glass.min[0]!)).toBeGreaterThan(1.9);
    expect(frame.max[0]! - glass.max[0]!).toBeGreaterThan(0.02);
    expect(CREW_WINDOW[0]).toBeGreaterThan(CREW_DOOR[0] + 0.05);
    expect(CREW_WINDOW[1]).toBeLessThan(CREW_DOOR[1] - 0.05);
    expect(CREW_WINDOW[3]).toBeLessThan(CREW_DOOR[3] - 0.05);
    expect(CREW_WINDOW[3]).toBeLessThan(RED_FOOT);
    expect(CREW_DOOR[1]).toBeLessThan(JOIN);
  });

  it("keeps units 128-4 and 211-4 apart", () => {
    // the raised red letters and the emblem on the cab's side; the dark grey, the name on the cab's side
    expect(box("lettering", old, "red").min[2]!).toBeCloseTo(-0.69, 2);
    expect(old.some((n) => n.id.includes("emblem"))).toBe(true);
    expect(late.some((n) => n.id.includes("emblem"))).toBe(false);
    expect(late.some((n) => n.id.includes("company"))).toBe(true);
    const grey = (k: string) => parseInt((DT4.liveries[k]!.palette.grey as { color: string }).color.slice(1, 3), 16);
    expect(grey("original") - grey("dt45")).toBeGreaterThan(40);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const livery of ["original", "dt45"]) for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 4]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000 * cars);
      const glb = toGlb(ID, m), z = readTriangles(glb).flatMap((t) => t.p.map((p) => p[2]!));
      expect(findCoplanarOverlaps(glb), `${livery} ${unit}`).toEqual([]);
      expect(z.reduce((a, b) => Math.max(a, b), 0) + z.reduce((a, b) => Math.min(a, b), 0)).toBeCloseTo(0, 3);
    }
    expect(DT4_BODY.W).toBe(1.29);
  });
});
