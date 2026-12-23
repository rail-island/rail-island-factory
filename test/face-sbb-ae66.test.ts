// What makes the SBB Ae 6/6 recognisable (docs/models/recognisable-locos.md, assets/sbb-ae66/SOURCES.md): its round face with
// corner panes, the cantonal engine's chrome and arms, louvres and windows in turn, two three-axle bogies, lozenge pantographs.
import { beforeAll, describe, expect, it } from "vitest";
import { AXLES, BAND, CORNER_PANE, LOUVRES, PIVOT, WINDOWS, ae66Number, sbbAe66, sbbAe66Lod } from "../generator/sbbAe66.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";
import { insideSeen } from "./collision.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe.each(["green", "red"])("SBB Ae 6/6, %s", (livery) => {
  let glb: Uint8Array;
  let nodes: LeafNode[];
  let tris: Array<{ p: number[][]; material: string }>;
  const some = (re: RegExp) => nodes.filter((n) => re.test(n.id));
  const box = (re: RegExp) => {
    const g = some(re);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    const m = sbbAe66({ livery });
    glb = m.toGlb("test");
    nodes = leaves(m.sourceTree("x", "x").root);
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin) as never;
  });

  it("is 18.40 m over the buffers, on two three-axle bogies", () => {
    const m = sbbAe66({ livery }), xs = tris.flatMap((t) => t.p.map((q) => q[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(18.4, 2);
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(AXLES.length).toBe(3);
    for (const [name, e] of [["front", 1], ["rear", -1]] as const) {
      const sets = new Set(some(new RegExp(`^bogies/${name}-bogie/wheelset`)).map((n) => n.id.split("/")[2]));
      expect(sets.size).toBe(3);
      const b = box(new RegExp(`^bogies/${name}-bogie/wheelset`));
      expect((b.min[0]! + b.max[0]!) / 2).toBeCloseTo(e * PIVOT, 1);
      expect(b.min[1]!).toBeCloseTo(0, 2);
    }
  });

  it("has a curved pane in each corner of the face beside the windscreens", () => {
    for (const end of ["front", "rear"])
      for (const s of ["left", "right"]) {
        const w = box(new RegExp(`^body/${end}-end/skin/windscreen-${s}`)), c = box(new RegExp(`^body/${end}-end/skin/corner-pane-${s}`));
        const reach = (b: typeof w) => Math.max(Math.abs(b.min[2]!), Math.abs(b.max[2]!)), inner = (b: typeof w) => Math.min(Math.abs(b.min[2]!), Math.abs(b.max[2]!));
        expect(inner(c)).toBeGreaterThan(reach(w));
        expect(reach(c)).toBeGreaterThan(CORNER_PANE.lat[1] - 0.05);
        // it turns the corner: deeper along the car than wide
        expect(c.max[0]! - c.min[0]!).toBeGreaterThan(0.15);
      }
  });

  it("alternates four louvres and four windows, mirrored about the arms, on both sides", () => {
    const row = [...LOUVRES.map((r) => ({ r, k: "l" })), ...WINDOWS.map((r) => ({ r, k: "w" }))].sort((a, b) => a.r[0] - b.r[0]);
    expect(row.map((x) => x.k).join("")).toBe("lwlwwlwl");
    row.forEach(({ r }, i) => expect(r[0]).toBeCloseTo(-row[7 - i]!.r[1], 3));
    for (const side of ["right", "left"]) for (const k of ["window", "louvre"]) for (let i = 1; i <= 4; i++) expect(some(new RegExp(`^body/${side}-side/machine-room/${k}-${i}`)).length).toBeGreaterThan(0);
  });

  it("wears the chrome and the arms of its photographed unit", () => {
    const chrome = livery === "green";
    expect(ae66Number(livery)).toBe(chrome ? "11411" : "11470");
    expect(some(/\/whiskers/).length > 0).toBe(chrome);
    const onBand = tris.filter((t) => t.material === "trim" && t.p.every((q) => q[1]! >= BAND[0] - 0.001 && q[1]! <= BAND[1] + 0.001 && Math.abs(q[2]!) > 1.47));
    expect(onBand.length > 0).toBe(chrome);
    for (const side of ["right", "left"]) {
      expect(some(new RegExp(`^body/${side}-side/arms/field`)).length > 0).toBe(chrome);
      expect(some(new RegExp(`^body/${side}-side/arms/arms-trace`)).length > 0).toBe(!chrome);
    }
  });

  it("shines white or red through one lens at both ends", () => {
    const m = sbbAe66({ livery });
    expect(m.lamps()?.materials.lampTail?.role).toBe("tail");
    expect(m.materials().lampTail!.color).toBe(m.materials().lampHead!.color);
    for (const end of ["front", "rear"]) expect(some(new RegExp(`^body/${end}-end/fittings/lamps/(left|right)/tail-lamp`)).length).toBe(2);
  });

  it("raises the rear pantograph only", () => {
    expect(box(/^roof-equipment\/pantographs\/rear-pantograph/).max[1]! - box(/^roof-equipment\/pantographs\/front-pantograph/).max[1]!).toBeGreaterThan(0.8);
  });

  it("has no flicker and no hole in the body", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const body = (p: readonly number[]) => p[1]! > 1.1 && p[1]! < 3.7;
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.4, 1], [-0.6, 0.6, 1], [1, 0.1, 0.05], [-1, 0.1, 0.05]] as const)
      // at most stray samples at a rod's edge, never a gap
      expect(insideSeen(tris.map((t) => t.p) as never, dir as never, 0.06).filter(body).length, dir.join()).toBeLessThanOrEqual(6);
  });

  it("keeps the livery in the distant model", () => {
    const m = sbbAe66Lod({ livery });
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    const low = parseGlb(m.toGlb("low")), mats = new Set(collectTriangles(low.json, low.bin).map((t) => t.material));
    for (const x of ["paint", "roof", "lodGlass", livery === "green" ? "trim" : "line"]) expect(mats.has(x), x).toBe(true);
  });
});
