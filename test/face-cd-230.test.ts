// What makes the CD 230 family recognisable (docs/models/cd-230.md, assets/cd-230/SOURCES.md).

import { describe, expect, it } from "vitest";
import { cd230, cd230Lod, CD230_LIVERIES } from "../generator/cd230";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import { insideSeen } from "./collision";

const ID = "proc-vehicle-cd-230";
const LIVERIES = Object.keys(CD230_LIVERIES) as Array<keyof typeof CD230_LIVERIES>;
const LAMINATE = LIVERIES.filter((k) => CD230_LIVERIES[k].body === "laminate");
const STEEL = LIVERIES.filter((k) => CD230_LIVERIES[k].body === "steel");
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = Object.fromEntries(
  LIVERIES.map((livery) => {
    const m = cd230({ livery });
    const glb = toGlb(ID, m);
    return [livery, { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "CD 230").root) }];
  }),
);
const under = (v: string, id: string) => built[v]!.nodes.filter((n) => n.id === id || n.id.startsWith(`${id}/`));
const range = (ns: LeafNode[], axis: 0 | 1 | 2): [number, number] => [Math.min(...ns.map((n) => n.min![axis]!)), Math.max(...ns.map((n) => n.max![axis]!))];

describe("the CD 230 family", () => {
  it("is the laminatka as 230, 240 and 340 and the steel engine as 242", () => {
    expect(LAMINATE).toEqual(["cd230", "cd240", "cd240No047", "cd340"]);
    expect(STEEL).toEqual(["cd242", "cd242Blue"]);
  });

  // the panes were once small, upright and ended at the front's edge
  it.each(LAMINATE)("%s: one tall pane each side of the pillar wraps round the cab's corner", (v) => {
    for (const end of ["front", "rear"])
      for (const s of ["left", "right"]) {
        const glass = under(v, `${end}-cab/face/windscreen/${s}-pane/glass`);
        const x = range(glass, 0), y = range(glass, 1), z = range(glass, 2);
        expect(x[1] - x[0]).toBeGreaterThan(0.4);
        expect(y[1] - y[0]).toBeGreaterThan(0.85);
        expect(z[1] - z[0]).toBeGreaterThan(1.1);
      }
  });

  it.each(LIVERIES)("%s: the pantographs and the switchgear stand on ribbed insulators, joined by busbars", (v) => {
    for (const end of ["front", "rear"]) {
      const posts = under(v, `roof-equipment/pantographs/${end}-pantograph/insulators`);
      expect(posts.length).toBeGreaterThan(0);
      expect(posts.every((n) => n.material === "insulator")).toBe(true);
      const y = range(posts, 1);
      expect(y[1] - y[0]).toBeGreaterThan(0.2);
      // the base frame rests on them, clear of the roof
      expect(range(under(v, `roof-equipment/pantographs/${end}-pantograph/base`), 1)[0]).toBeGreaterThan(4.1);
    }
    const gear = under(v, "roof-equipment/breaker/posts").filter((n) => n.material === "insulator");
    expect(range(gear, 1)[1]).toBeGreaterThan(4.4);
    expect(gear.length).toBeGreaterThan(12);
    const bars = range(under(v, "roof-equipment/busbars"), 0);
    expect(bars[1] - bars[0]).toBeGreaterThan(6);
    // the upper arms are dark steel, not the yellow the whole frame once was
    const color = built[v]!.m.sourceTree(ID, "x");
    const arm = color.colors[color.materials.indexOf("pantographArm")]!;
    expect(Math.max(...[1, 3, 5].map((i) => parseInt(arm.slice(i, i + 2), 16)))).toBeLessThan(0x60);
  });

  it.each(LIVERIES)("%s: the side louvres are fine ribs over the whole band, under the windows", (v) => {
    const ribs = built[v]!.tris.filter((t) => t.material === "grilleRib" && t.p.every((p) => p[2] > 1));
    const at = [...new Set(ribs.map((t) => Math.round(((Math.min(...t.p.map((p) => p[0])) + Math.max(...t.p.map((p) => p[0]))) / 2) * 1000)))].sort((a, b) => a - b);
    expect(at.length).toBeGreaterThan(190);
    const gaps = at.slice(1).map((x, i) => x - at[i]!);
    expect(Math.max(...gaps)).toBeLessThan(60);
    const band = range(under(v, "sides/right-side/grille"), 1), windows = range(under(v, "sides/right-side/windows"), 1);
    expect(windows[0] - band[1]).toBeGreaterThan(0);
    expect(windows[0] - band[1]).toBeLessThan(0.12);
  });

  it("draws the 242 with its own cab: no lip, portholes or roof box, four round lamps", () => {
    for (const v of STEEL) {
      expect(built[v]!.nodes.some((n) => /lip|porthole|roof-box/.test(n.id))).toBe(false);
      expect(under(v, "front-cab/face/lamps").filter((n) => n.material === "lampHead")).toHaveLength(4);
      expect(under(v, "sides/right-side/windows").filter((n) => n.material === "glass")).toHaveLength(6);
    }
    for (const v of LAMINATE) expect(under(v, "sides/right-side/front-cab/porthole").length).toBeGreaterThan(0);
  });

  // the lamps once stood as cylinders on an almost flat face
  it.each(STEEL)("%s: a raised moulding across the face carries both lamp pairs", (v) => {
    for (const end of ["front", "rear"]) {
      const e = end === "front" ? 1 : -1;
      const pod = under(v, `${end}-cab/face/lamp-moulding`), rims = under(v, `${end}-cab/face/lamps`).filter((n) => n.material === "rim");
      const out = (ns: LeafNode[]) => Math.max(...range(ns, 0).map((x) => x * e));
      const z = range(pod, 2), y = range(pod, 1);
      expect(z[1] - z[0]).toBeGreaterThan(2.4);
      expect(y[1] - y[0]).toBeGreaterThan(0.35);
      expect(y[1] - y[0]).toBeLessThan(0.45);
      // 0.1 m proud of the nose's centre line (7.51 m there)
      expect(out(pod)).toBeGreaterThan(7.61);
      expect(rims).toHaveLength(4);
      for (const r of rims) {
        // only the rim shows: it neither floats off the moulding nor stands out of it as a cylinder
        expect(Math.min(Math.abs(r.min![0]!), Math.abs(r.max![0]!))).toBeLessThan(out(pod));
        expect(out([r]) - out(pod)).toBeLessThan(0.03);
        expect(r.min![1]!).toBeGreaterThan(y[0]);
        expect(r.max![1]!).toBeLessThan(y[1]);
      }
    }
    expect(under(v, "front-cab/face/sockets").length > 0).toBe(v === "cd242");
  });

  it.each(LIVERIES)("%s: the louvres' ribs are only a shade lighter than the gaps", (v) => {
    const t = built[v]!.m.sourceTree(ID, "x");
    const rgb = (mat: string) => [1, 3, 5].map((i) => parseInt(t.colors[t.materials.indexOf(mat)]!.slice(i, i + 2), 16));
    const a = rgb("grille"), b = rgb("grilleRib");
    for (let i = 0; i < 3; i++) expect(Math.abs(a[i]! - b[i]!)).toBeLessThan(20);
  });

  it.each(LIVERIES)("%s: has no overlapping faces and no open backs, within the budgets", (v) => {
    expect(findCoplanarOverlaps(built[v]!.glb)).toEqual([]);
    const seen = [[0, 0.4, 1], [0.6, 0.4, 1], [1, 0.1, 0.05]].flatMap((d) => insideSeen(built[v]!.tris.map((t) => t.p), d as [number, number, number], 0.06));
    expect(seen.length).toBeLessThanOrEqual(6);
    expect(built[v]!.m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(cd230Lod({ livery: v }).triangleCount()).toBeLessThanOrEqual(100);
  });
});
