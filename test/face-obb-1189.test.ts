// What makes the OBB 1189 recognisable, measured on photographs (generator/atObb1189Hood.ts,
// atObb1189Gear.ts, assets/obb-1189/SOURCES.md): narrow flat-topped hoods on wider running boards with a
// stepped hatch box, drum headlamps standing out of the front below its top, one straight coupling rod over a
// jackshaft level with the axles behind a heavy bracket, and the leading axle close ahead of the hood's front.
import { beforeAll, describe, expect, it } from "vitest";
import { DESIGNS } from "../generator/generate.ts";
import { BOARD_W, HOOD_FRONT, HOOD_W, LAMP } from "../generator/atObb1189Hood.ts";
import { BRACKET, DRIVERS, JACK_X, PONY, PONY_R } from "../generator/atObb1189Gear.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const design = DESIGNS.get("proc-vehicle-obb-1189")!;
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of ["green", "brown", "bloodOrange"])
  describe(`OBB 1189, ${livery}`, () => {
    let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
    const box = (re: RegExp) => {
      const g = nodes.filter((n) => re.test(n.id));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = design.build({ livery });
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16_000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("t", "vehicle");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("stands narrow hoods with a stepped flat hatch on wider running boards", () => {
      for (const end of ["front", "rear"]) {
        const shell = box(new RegExp(`${end}-hood/shell/`)), hatch = box(new RegExp(`${end}-hood/hatch-box/`)), board = box(new RegExp(`${end}-hood/running-board/`));
        expect(shell.max[2]! - shell.min[2]!).toBeCloseTo(2 * HOOD_W, 2);
        expect(board.max[2]!).toBeCloseTo(BOARD_W, 3);
        expect(BOARD_W - HOOD_W).toBeGreaterThan(0.2);
        expect(hatch.max[1]! - shell.max[1]!).toBeGreaterThan(0.15);
        expect(hatch.max[2]!).toBeLessThan(HOOD_W - 0.15);
      }
    });

    it("carries drum headlamps standing out of the front, below its top and clear of its corners", () => {
      for (const [end, e] of [["front", 1], ["rear", -1]] as const) {
        const lamps = box(new RegExp(`${end}-hood/front/headlights/`)), shell = box(new RegExp(`${end}-hood/shell/`));
        const out = e > 0 ? lamps.max[0]! : -lamps.min[0]!;
        expect(out - HOOD_FRONT).toBeGreaterThan(0.2);
        expect(lamps.max[1]!).toBeLessThan(shell.max[1]! - 0.3);
        expect(lamps.max[2]!).toBeLessThan(HOOD_W - 0.2);
        expect(LAMP.r * 2).toBeGreaterThan(0.33);
      }
    });

    it("keeps the leading axle under the platform just ahead of the hood's front", () => {
      expect(Math.abs(PONY - HOOD_FRONT)).toBeLessThan(0.2);
      const deck = box(/front-hood\/running-board\//);
      expect(deck.max[0]!).toBeGreaterThan(PONY + PONY_R + 0.3);
    });

    it("hangs the heavy bracket outside the rods over the jackshaft between the first two drivers", () => {
      expect(JACK_X).toBeLessThan(DRIVERS[0]);
      expect(JACK_X).toBeGreaterThan(DRIVERS[1]);
      const rods = nodes.filter((n) => /coupling-rod|bearings/.test(n.id));
      expect(rods.length).toBeGreaterThan(0);
      for (const r of rods) expect(Math.max(Math.abs(r.min![2]!), Math.abs(r.max![2]!))).toBeLessThan(BRACKET.z[0]);
      const b = box(/right-drive\/jackshaft-bracket\//);
      expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.85);
    });

    it("shows all five slats of the box under each side outside the wall and frame", () => {
      const slats = nodes.filter((n) => /grille-box\//.test(n.id) && n.material === "silver" && n.max![0]! - n.min![0]! > 3 && n.max![2]! > 0);
      expect(slats).toHaveLength(5);
      const frame = Math.max(...tris.filter((t) => t.material === "black" && t.p.every((p) => Math.abs(p[0]!) < 3 && p[1]! > 1.45 && p[1]! < 1.7)).flatMap((t) => t.p.map((p) => p[2]!)));
      for (const s of slats) expect(s.max![2]!).toBeGreaterThan(frame + 0.02);
    });

    it("plates the corner windows over on the blood orange engine only", () => {
      expect(nodes.some((n) => /corner-window/.test(n.id))).toBe(livery !== "bloodOrange");
    });

    it("is centred across and free of flicker, near and far", () => {
      const z = tris.flatMap((t) => t.p.map((p) => p[2]!));
      expect(Math.abs(Math.max(...z) + Math.min(...z))).toBeLessThan(1e-5);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const low = design.buildLod({ livery });
      expect(low.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(low.toGlb("t", "vehicle"))).toEqual([]);
    });
  });

describe("the OBB 1189 on a curve", () => {
  it("turns each half's running gear and each leading axle under the fixed body", () => {
    const m = design.build();
    expect(m.rig!.supports).toHaveLength(4);
    const nodes = (parseGlb(m.toGlb("t", "vehicle")).json as { nodes: Array<{ name: string; children?: number[] }> }).nodes;
    const bogies = nodes.filter((n) => /^bogie\d+$/.test(n.name)).map((n) => (n.children ?? []).map((k) => nodes[k]!.name));
    expect(bogies).toHaveLength(4);
    expect(bogies.filter((b) => b.some((n) => n.startsWith("pony-")))).toHaveLength(2);
    const drive = bogies.filter((b) => b.some((n) => n.startsWith("driver-")));
    for (const b of drive) expect(b.filter((n) => /^(driver|jackshaft|rods)-/.test(n))).toHaveLength(6);
  });
});
