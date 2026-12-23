// What makes the Bmo double-deck coach recognisable (docs/models/bmo-double-deck.md, assets/bmo-double-deck/SOURCES.md).

import { describe, expect, it } from "vitest";
import { bmoCoach } from "../generator/bmoCoach";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { bmoCoachLod } from "../generator/lodClassic";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-bmo-double-deck-coach";
const LIVERIES = ["csd", "cdBlue", "cdBlueGrey", "cdRedDoors", "cdNajbrt"] as const;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  LIVERIES.map((livery) => {
    const m = bmoCoach({ livery });
    const glb = toGlb(ID, m);
    return [livery, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "Bmo").root) }];
  }),
);
const under = (l: string, id: string) => built[l]!.nodes.filter((n) => n.id.startsWith(`${id}/`) && n.min);
const lo = (ns: LeafNode[], k: number) => Math.min(...ns.map((n) => n.min![k]!));
const hi = (ns: LeafNode[], k: number) => Math.max(...ns.map((n) => n.max![k]!));

describe("the Bmo double-deck coach", () => {
  // regression: the roof side met the wall in two flat facets each side
  it("curves the roof side up to a narrow top", () => {
    const crown = built.csd!.tris.filter((t) => t.material === "roof").flatMap((t) => t.p).filter((p) => p[2] > 0.01);
    const steps = [...new Set(crown.map((p) => `${p[1].toFixed(2)}:${p[2].toFixed(2)}`))];
    expect(steps.length).toBeGreaterThanOrEqual(8);
    // half width by height, read off the photographed end
    const at = (y: number) => Math.max(...crown.filter((p) => Math.abs(p[1] - y) < 0.02).map((p) => p[2]));
    expect(at(4.17)).toBeLessThan(0.98);
    expect(at(4.43)).toBeLessThan(0.58);
  });

  // regression: the dark blue roof covered the crown alone
  it("brings the Najbrt roof down to the white line on the eave", () => {
    const band = (mat: string) => built.cdNajbrt!.nodes.filter((n) => n.id.startsWith("body/") && n.id.includes("-band") && n.material === mat && n.min);
    expect(lo(band("roofNavy"), 1)).toBeCloseTo(3.33, 1);
    expect(hi(band("skyBlue"), 1)).toBeCloseTo(3.2, 1);
  });

  // regression: the lower blue was cut off half a metre before the door, and violet strips ran along it
  it.each(["cdBlueGrey", "cdRedDoors"] as const)("%s: carries the lower blue to the door, without violet trim", (l) => {
    for (const s of ["right", "left"]) {
      const panel = under(l, `body/${s}-side/end-panels`);
      for (const [k, sign] of [["1", -1], ["2", 1]] as const) {
        const door = under(l, `body/${s}-side/door-${k}/outline`);
        const x = built[l]!.tris.filter((t) => t.material === "blue" && t.p.every((p) => Math.abs(Math.abs(p[2]) - 1.504) < 1e-3 && (s === "right" ? p[2] > 0 : p[2] < 0) && Math.sign(p[0]) === sign)).flatMap((t) => t.p.map((p) => Math.abs(p[0])));
        const edge = sign < 0 ? -lo(door, 0) : hi(door, 0);
        expect(Math.min(...x) - edge, `${s} ${k}`).toBeLessThan(0.04);
      }
      expect(panel.length).toBeGreaterThan(0);
    }
    expect(built[l]!.nodes.some((n) => /violet/i.test(n.material))).toBe(false);
  });

  // regression: the grey-blue liveries' blue was #2050bf; the photographs show a light sky blue
  it("paints the red-door coach light blue", () => {
    const hex = built.cdRedDoors!.m.materials().blue!.color;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
    expect(g).toBeGreaterThan(120);
    expect(b - r).toBeGreaterThan(100);
  });

  // regression: the bogies were bare wheels on a thin bar
  it("gives the bogies deep side beams, coil springs at every axle box and a swing plank", () => {
    const { tris } = built.cdBlue!;
    const outer = tris.filter((t) => t.material === "bogie" && t.p.every((p) => p[2] > 0.9)).flatMap((t) => t.p);
    const mid = outer.filter((p) => Math.abs(p[0] - 9.9) < 0.01).map((p) => p[1]);
    expect(Math.max(...mid)).toBeGreaterThan(0.9); // close under the body's foot at 1.05
    for (const axle of [8.65, 11.15])
      for (const d of [-0.33, 0.33]) expect(tris.some((t) => t.material === "spring" && t.p.every((p) => Math.abs(p[0] - axle - d) < 0.16 && p[2] > 0.85)), `${axle} ${d}`).toBe(true);
    expect(tris.some((t) => t.material === "spring" && t.p.every((p) => Math.abs(p[0] - 9.9 - 0.24) < 0.19 && p[1] < 0.53))).toBe(true);
  });

  it.each(LIVERIES)("%s: looks the same from both sides of the line", (l) => {
    for (const k of ["grille", "label-box", "hatch"]) {
      const [a, b] = [under(l, `body/right-side/${k}`), under(l, `body/left-side/${k}`)];
      expect(lo(a, 0)).toBeCloseTo(-hi(b, 0), 3);
      expect(hi(a, 0)).toBeCloseTo(-lo(b, 0), 3);
    }
    // the frosted toilet window is the outermost on the reader's right
    const frosted = built[l]!.tris.filter((t) => t.material === "frosted").flatMap((t) => t.p);
    expect(frosted.length).toBeGreaterThan(0);
    expect(frosted.every((p) => p[0] * p[2] > 0 && Math.abs(p[0]) > 11.6)).toBe(true);
  });

  it.each(LIVERIES)("%s: a gangway of rubber tubes, one tail lamp a side and square buffers at both ends", (l) => {
    for (const e of ["rear", "front"]) {
      const tubes = under(l, `${e}-end/gangway`).filter((n) => n.material === "rubber");
      expect(hi(tubes, 1) - lo(tubes, 1)).toBeGreaterThan(2);
      expect(under(l, `${e}-end/lamps`).filter((n) => n.material === "lampRed")).toHaveLength(2);
      expect(Object.values(built[l]!.m.lamps()!.materials).map((x) => x.role)).toEqual(["tail"]);
      const plate = under(l, `${e}-end/buffers/buffer-1`).filter((n) => n.material === "bufferPlate");
      expect(hi(plate, 2) - lo(plate, 2)).toBeCloseTo(0.62, 2);
    }
  });

  it.each(LIVERIES)("%s stays within the budget, without overlaps, and within the far one's", (l) => {
    const { m, glb, tris } = built[l]!;
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000);
    expect(bmoCoachLod({ livery: l }).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const xs = tris.flatMap((t) => t.p.map((p) => p[0]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(26.8, 3);
    for (const dir of [[0, 0.4, 1], [0.6, 0.4, -1], [1, 0.1, 0.05]] as Array<[number, number, number]>)
      expect(insideSeen(tris.map((t) => t.p), dir, 0.04).filter((p) => p[1]! > 1.2)).toEqual([]);
  });
});
