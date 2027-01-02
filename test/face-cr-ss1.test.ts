// What makes the SS1 (generator/cnSs1*.ts) recognisable, as measured on the photographs in assets/cr-ss1: the
// deep, nearly upright skirt under the face, the vee with the railway's emblem, lamp boxes close to the curved
// face, a centred plate under it, a rim standing out over the windscreens, two sides glazed differently.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DESIGNS } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { buildLodModel } from "../generator/lodModel";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-cr-ss1";
const walk = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(walk));
const mesh = DESIGNS.get(ID)!.build({});
const leaves = walk(mesh.sourceTree(ID, "CR SS1").root).filter((n) => n.min && n.max);
const glb = mesh.toGlb(ID);
const { json, bin } = parseGlb(glb);
const tris = collectTriangles(json, bin);
const bounds = (re: RegExp, material?: string) => {
  const own = leaves.filter((l) => re.test(l.id) && (!material || l.material === material));
  expect(own.length, `${re} ${material ?? ""}`).toBeGreaterThan(0);
  const min = [0, 1, 2].map((k) => Math.min(...own.map((l) => l.min![k]!)));
  const max = [0, 1, 2].map((k) => Math.max(...own.map((l) => l.max![k]!)));
  return { min, max, size: max.map((v, k) => v - min[k]!) };
};
/** The walls' points in the paints of the body. */
const shell = tris.filter((t) => ["ssDark", "ssYellow", "ssLight"].includes(t.material)).flatMap((t) => t.p);

describe("CR SS1", () => {
  it("is 20.368 m over the couplers, inside the 3.1 m gauge and 4.7 m high but for the pantographs", () => {
    const { min, max } = bounds(/./);
    expect(max[0]! - min[0]!).toBeCloseTo(20.368, 2);
    expect(max[2]).toBeLessThanOrEqual(1.55);
    expect(min[2]).toBeGreaterThanOrEqual(-1.55);
    expect(bounds(/\/resistor-hood\//).max[1]).toBeLessThan(4.7);
  });

  it("carries the skirt down to 0.57 m, leaning out to its foot", () => {
    const face = bounds(/body\/front-shell\/face\//);
    expect(face.min[1]).toBeCloseTo(0.573, 2);
    const middle = (y: number): number => Math.max(...shell.filter((p) => Math.abs(p[1]! - y) < 2e-3 && Math.abs(p[2]!) < 1e-3).map((p) => p[0]!));
    expect(middle(0.573)).toBeGreaterThan(middle(1.52) + 0.05);
    expect(middle(1.52)).toBeGreaterThan(middle(3.57) + 0.1);
  });

  it("ends each side wall at the face's corner", () => {
    // the upper walls once ran 0.15 m past it, a loose edge beside the corner windows
    const ends = tris.filter((t) => t.p.every((p) => p[2]! > 1.499 && p[2]! < 1.501 && p[1]! > 2.55) && t.material === "ssLight").flatMap((t) => t.p);
    expect(Math.max(...ends.map((p) => p[0]!))).toBeLessThan(8.98);
  });

  it("stands the rim 0.05 m out over the windscreens and along the cab, dark below", () => {
    const rim = bounds(/body\/front-shell\/cab-roof\/rim\//), under = bounds(/body\/front-shell\/cab-roof\/rim\//, "shade");
    const wall = bounds(/body\/front-shell\/face\/screen-field\//);
    expect(rim.max[2]).toBeCloseTo(1.548, 3);
    expect(under.min[1]).toBeCloseTo(3.57, 3);
    const top = Math.max(...shell.filter((p) => Math.abs(p[1]! - 3.57) < 2e-3).map((p) => p[0]!));
    expect(rim.max[0]! - top).toBeCloseTo(0.048, 2);
    expect(wall.max[1]).toBeCloseTo(3.57, 3);
  });

  it("keeps the lamp boxes within the face, the ring open round the emblem's rail, the plate centred", () => {
    const lamps = bounds(/front-cab\/face\/(left|right)-lamps\//);
    expect(lamps.max[2]).toBeLessThanOrEqual(1.36);
    expect(lamps.max[0]).toBeLessThan(9.8);
    expect(bounds(/front-cab\/face\/right-lamps\/headlamp\//).min[2]).toBeGreaterThan(bounds(/front-cab\/face\/right-lamps\/tail-lamp\//).max[2]!);
    const sign = bounds(/front-cab\/face\/emblem\/sign\//);
    expect(sign.max[1]! - 2.27).toBeGreaterThan(0.2);
    const plate = bounds(/front-cab\/face\/number-plate\//, "ssRed");
    expect(plate.min[2]! + plate.max[2]!).toBeCloseTo(0, 5);
    expect(plate.min[1]).toBeGreaterThan(1.2);
    expect(plate.max[1]).toBeLessThan(1.52);
  });

  it("glazes its two sides differently", () => {
    const panes = (side: string): number => new Set(leaves.flatMap((l) => new RegExp(`machine-room/${side}-side/windows/(pane[^/]*)/`).exec(l.id)?.[1] ?? [])).size;
    expect(panes("left")).toBe(5);
    expect(panes("right")).toBe(5);
    expect(bounds(/machine-room\/left-side\/windows\//).size[0]).toBeLessThan(6);
    expect(bounds(/machine-room\/right-side\/windows\//).size[0]).toBeGreaterThan(13);
  });

  it("raises the rear pantograph only", () => {
    expect(bounds(/roof-equipment\/rear-end\/pantograph\//).max[1]).toBeCloseTo(5.88, 2);
    expect(bounds(/roof-equipment\/front-end\/pantograph\//).max[1]).toBeLessThan(5);
  });

  it("stays within 16,000 triangles, 100 from afar, no face on another", () => {
    expect(mesh.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
    expect(buildLodModel(DESIGNS.get(ID)!).triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
});
