// What makes the BOXN and the BCNA recognisable (docs/models/india-trains.md, assets/ir-boxn-wagon/SOURCES.md).

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { toGlb } from "../generator/generate";
import { BCNA, BCNA_DOOR, BOXN, BOXN_SIDE, irBoxnWagon, irBoxnWagonLod } from "../generator/inBoxnWagon";
import { readTriangles } from "../generator/renderGlbThumb";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const ID = "proc-vehicle-ir-boxn-wagon";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const built = (unit: string) => {
  const m = irBoxnWagon({ unit });
  const glb = toGlb(ID, m);
  return { m, glb, tris: readTriangles(glb), nodes: leaves(m.sourceTree(ID, "IR wagon").root).filter((n) => n.min) };
};
const WAGONS = { open: built("open"), covered: built("covered") };
const under = (unit: "open" | "covered", path: string) => {
  const found = WAGONS[unit].nodes.filter((n) => n.id.startsWith(`${path}/`));
  expect(found.length, path).toBeGreaterThan(0);
  return found;
};
const lo = (ns: LeafNode[], k: number) => Math.min(...ns.map((n) => n.min![k]!));
const hi = (ns: LeafNode[], k: number) => Math.max(...ns.map((n) => n.max![k]!));

describe("the IR BOXN and BCNA wagons", () => {
  it.each(["open", "covered"] as const)("%s: centred across, no flicker, within its budgets", (unit) => {
    const { m, glb, tris } = WAGONS[unit];
    const z = tris.flatMap((t) => t.p.map((p) => p[2]));
    expect(Math.abs(Math.max(...z) + Math.min(...z))).toBeLessThan(1e-5);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(15_000);
    expect(irBoxnWagonLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
  });

  // regression: the doors were narrow ladder frames in the middle of a panel
  it("BOXN: every flap door fills its two bays under a heavy hinge beam", () => {
    for (const s of ["right", "left"])
      for (const e of ["front", "rear"]) {
        const door = `body/${s}-side/${e}-door`;
        const [leaf, beam] = [under("open", `${door}/leaf`), under("open", `${door}/hinge-beam`)];
        expect(hi(leaf, 0) - lo(leaf, 0)).toBeGreaterThan(2 * BOXN_SIDE.bay - 0.25);
        expect(hi(beam, 0) - lo(beam, 0)).toBeGreaterThan(2 * BOXN_SIDE.bay - 0.2);
        expect(lo(beam, 1)).toBeGreaterThan(hi(leaf, 1) - 0.01);
        expect(hi(under("open", `${door}/hinges`), 1)).toBeGreaterThan(BOXN_SIDE.beam + 0.1);
      }
  });

  // regression: the doors were flat plates
  it("BCNA: the doors are pressed, framed, locked and hung from a track", () => {
    for (const s of [1, -1])
      for (const e of ["front", "rear"]) {
        const door = `body/${s > 0 ? "right" : "left"}-side/${e}-door`;
        const out = (part: string) => { const n = under("covered", `${door}/${part}`); return s > 0 ? hi(n, 2) : -lo(n, 2); };
        const leaf = under("covered", `${door}/leaf`);
        expect(hi(leaf, 0) - lo(leaf, 0)).toBeCloseTo(BCNA_DOOR.w, 1);
        expect(out("pressing")).toBeGreaterThan(BCNA.half + 0.08);
        expect(out("locks")).toBeGreaterThan(BCNA.half + 0.08);
        const track = under("covered", `${door}/track`);
        expect(lo(track, 1)).toBeGreaterThan(BCNA_DOOR.top);
        expect(hi(track, 0) - lo(track, 0)).toBeGreaterThan(BCNA_DOOR.w + 2);
      }
  });

  // regression: a shallow arc met the side at a sharp projecting eave
  it("BCNA: the roof springs upright from the side", () => {
    const roof = WAGONS.covered.tris.filter((t) => t.material === "wgRoof" && t.p.every((p) => Math.abs(p[0]) <= BCNA.body + 1e-4));
    const at = (y: number) => Math.max(...roof.flatMap((t) => t.p).filter((p) => p[1] >= y).map((p) => p[2]));
    expect(at(BCNA.eave)).toBeCloseTo(BCNA.half, 1);
    expect(at(BCNA.eave + 0.15)).toBeGreaterThan(BCNA.half * 0.9);
    expect(Math.max(...roof.flatMap((t) => t.p).map((p) => p[1]))).toBeGreaterThan(BCNA.eave + 0.95);
  });

  // regression: small striped squares stood on the ends only
  it("BCNA: striped panels on both sides and both ends of every corner, lettering in the middle bays", () => {
    const red = WAGONS.covered.tris.filter((t) => t.material === "wgRed").map((t) => [0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3));
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        expect(red.some((p) => e * p[0]! > BCNA.body - 0.5 && e * p[0]! < BCNA.body - 0.02 && s * p[2]! > BCNA.half)).toBe(true);
        expect(red.some((p) => e * p[0]! > BCNA.body && s * p[2]! > BCNA.half - 0.65)).toBe(true);
      }
    const ink = WAGONS.covered.tris.filter((t) => t.material === "wgInk" && t.p.every((p) => Math.abs(p[0]) < 1.9));
    for (const s of [-1, 1]) expect(ink.filter((t) => s * t.p[0]![2]! > 0).length).toBeGreaterThan(150);
  });

  it("the sizes stay the published ones", () => {
    for (const [unit, w] of [["open", BOXN], ["covered", BCNA]] as const) {
      const x = WAGONS[unit].tris.flatMap((t) => t.p.map((p) => p[0]));
      expect(Math.max(...x) - Math.min(...x)).toBeCloseTo(w.length, 0);
    }
  });
});
