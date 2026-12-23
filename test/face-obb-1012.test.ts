// What makes the OBB 1012 recognisable (assets/obb-1012/SOURCES.md): a blunt nose
// under a deep dark brow, a low windscreen, the emblem and number on the nose, small
// lamp clusters in the red band, slatted sides and one entrance door a side.
import { beforeAll, describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { obb1012, obb1012Lod } from "../generator/obb1012.ts";
import { LAMPS, PROFILE, SCREEN, SHOULDER } from "../generator/obb1012Body.ts";
import { lerpTable } from "../generator/czElectricKit.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("OBB 1012", () => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = of(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = obb1012();
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
  });

  it("has a blunt nose: upright to over the lamps, less than a metre back at the shoulder", () => {
    for (const y of [1.7, 1.95, 2.17]) expect(lerpTable(PROFILE, y)).toBeLessThan(0.03);
    expect(lerpTable(PROFILE, SCREEN.y[0])).toBeLessThan(0.3);
    expect(lerpTable(PROFILE, SHOULDER)).toBeLessThan(0.9);
  });

  it("has a low windscreen well under the roof, with the dark brow over it", () => {
    for (const end of ["front-cab", "rear-cab"]) {
      const pane = box(new RegExp(`body/${end}/skin/windscreen/`)), brow = box(new RegExp(`body/${end}/skin/brow/`));
      expect(pane.max[1]! - pane.min[1]!).toBeLessThan(0.8);
      expect(pane.max[2]! - pane.min[2]!).toBeLessThan(2.2);
      expect(brow.max[1]! - pane.max[1]!).toBeGreaterThan(0.5);
    }
  });

  it("wears the emblem and the number between the screen and the red band, both ends", () => {
    for (const [end, e] of [["front-cab", 1], ["rear-cab", -1]] as const)
      for (const part of ["emblem", "number"]) {
        const b = box(new RegExp(`body/${end}/fittings/${part}/`));
        expect(b.min[1]).toBeGreaterThan(1.95);
        expect(b.max[1]).toBeLessThan(SCREEN.y[0]);
        // to the reader's right of the middle is -z at the front, +z at the rear
        const z = (b.min[2]! + b.max[2]!) / 2;
        expect(Math.sign(z)).toBe(part === "emblem" ? -e : e);
      }
  });

  it("sets small rectangular lamp clusters in the red band", () => {
    expect(LAMPS.z[1] - LAMPS.z[0]).toBeLessThan(0.65);
    expect(LAMPS.y[1] - LAMPS.y[0]).toBeLessThan(0.2);
    expect(of(/body\/front-cab\/fittings\/lamps\/(left|right)\/headlamp-\d\//).filter((n) => n.material === "lampHead")).toHaveLength(4);
    expect(of(/body\/front-cab\/fittings\/lamps\/(left|right)\/tail-lamp\//)).toHaveLength(2);
  });

  it("has one door a side, at the end on the viewer's left, and the emblem across red slats", () => {
    expect(of(/right-side\/cab-rear\/door\//).length).toBeGreaterThan(0);
    expect(of(/left-side\/cab-front\/door\//).length).toBeGreaterThan(0);
    expect(of(/right-side\/cab-front\/door\/|left-side\/cab-rear\/door\//)).toHaveLength(0);
    const red = box(/right-side\/machine-room\/red-slats\//), white = box(/right-side\/machine-room\/white-slats\//), sign = box(/right-side\/machine-room\/emblem\//);
    expect(white.max[1]).toBeLessThan(red.min[1]!);
    expect(sign.min[1]).toBeGreaterThan(red.min[1]!);
    expect(sign.max[1]).toBeLessThan(red.max[1]!);
  });

  it("has no flicker and no hole in the body, and a distant model with the red sides and the screen", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const { json, bin } = parseGlb(glb);
    const tris = collectTriangles(json, bin).map((t) => t.p);
    // the skirt, the bogies and the body to the roof; over it the kit's insulators are open underneath.
    // A view along the skin sees the backs of painted sheets a few mm off it, not holes: the emblem
    // and number on the nose, the seam along the shoulder.
    const sheet = ([x, y, z]: readonly number[]) => (Math.abs(x!) > 9 && y! > 2.05 && y! < 2.48 && Math.abs(z!) < 0.95) || (y! > SHOULDER && y! < SHOULDER + 0.02);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      expect(insideSeen(tris as never, dir as never, 0.06).filter((p) => p[1]! < 4.3 && !sheet(p)), dir.join()).toEqual([]);
    const lod = obb1012Lod();
    expect(lod.triangleCount()).toBeLessThanOrEqual(100); // the build's own limit (lodBudget)
    const mats = new Set(leaves(lod.sourceTree("x", "x").root).map((n) => n.material));
    for (const m of ["red", "white", "brow", "lodGlass"]) expect(mats.has(m), m).toBe(true);
  });
});
