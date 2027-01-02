// What makes the OBB 2043 recognisable, measured through the cameras of five photographs
// (generator/atObb2043Body.ts, atObb2043Gear.ts, assets/obb-2043/SOURCES.md): the three top lamps in a low
// arched hood, the Pflatsch's two broad strokes, the sharp edge between face and roof, the hollow
// plough under a beam of its own, the doors and the ten machine-room openings, one corner rail an end.
import { beforeAll, describe, expect, it } from "vitest";
import { obb2043, obb2043Lod, OBB2043_LENGTH } from "../generator/atObb2043.ts";
import { EAVE, EDGE_REACH, FLOOR, pflatsch, ROW } from "../generator/atObb2043Body.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { insideSeen } from "./collision";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front-end", 1], ["rear-end", -1]] as const;
const UNITS = [["bloodOrange", "2043 005-4"], ["trafficRed", "2043 043-5"]] as const;

/** The check digit of an OBB running number: weights 2 and 1 by turns from the left, the digits of the products added up. */
const checkDigit = (digits: string): number => {
  let sum = 0;
  [...digits].forEach((c, i) => { const p = Number(c) * (i % 2 === 0 ? 2 : 1); sum += p > 9 ? p - 9 : p; });
  return (10 - (sum % 10)) % 10;
};

for (const [livery, number] of UNITS)
  describe(`OBB 2043, ${livery}`, () => {
    let nodes: LeafNode[], tris: Tri[], glb: Uint8Array;
    const box = (re: RegExp, mat?: string) => {
      const g = nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    const mid = (b: { min: number[]; max: number[] }, i: number): number => (b.min[i]! + b.max[i]!) / 2;
    beforeAll(() => {
      const m = obb2043({ livery });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      glb = m.toGlb("test");
      const { json, bin } = parseGlb(glb);
      tris = collectTriangles(json, bin);
    });

    it("is 15.76 m long, centred, without faces in one plane", () => {
      const all = box(/./);
      expect(all.max[0]! - all.min[0]!).toBeCloseTo(OBB2043_LENGTH, 4);
      expect(all.max[2]! + all.min[2]!).toBeCloseTo(0, 5);
      // rails, grille and tread plate inside the gauge
      expect(all.max[2]! - all.min[2]!).toBeLessThanOrEqual(3.1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      const lod = obb2043Lod({ livery });
      expect(lod.triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(lod.toGlb("lod"))).toEqual([]);
    });

    it("carries a running number with its right check digit", () => {
      const d = number.replace(/\D/g, "");
      expect(checkDigit(d.slice(0, 7))).toBe(Number(d[7]));
      for (const [end] of ENDS) expect(box(new RegExp(`^${end}/number/`)).max[1]!).toBeLessThan(1.95);
    });

    it("sets three symmetrical lamps in a low arched hood at both ends", () => {
      for (const [end, e] of ENDS) {
        const right = box(new RegExp(`^${end}/lamp-hood/right-lamp/`), "lampDark"), left = box(new RegExp(`^${end}/lamp-hood/left-lamp/`), "lampDark"), top = box(new RegExp(`^${end}/lamp-hood/headlight/`), "lampHead");
        expect(mid(right, 2) + mid(left, 2)).toBeCloseTo(0, 3);
        expect(mid(right, 1)).toBeCloseTo(mid(left, 1), 3);
        expect(mid(top, 2)).toBeCloseTo(0, 3);
        expect(mid(top, 1)).toBeGreaterThan(mid(right, 1));
        // the hood fits the lamps closely and is no higher than the roof behind it
        const face = nodes.filter((n) => n.id.startsWith(`${end}/lamp-hood/`) && !/headlight|lamp\/|aerial/.test(n.id.slice(`${end}/lamp-hood/`.length)));
        expect(Math.max(...face.map((n) => n.max![1]!))).toBeLessThan(4.06);
        expect(Math.max(...face.map((n) => n.max![2]!)) - Math.max(mid(right, 2), mid(left, 2))).toBeLessThan(0.14);
        expect(e * mid(top, 0)).toBeGreaterThan(7.1);
      }
    });

    it("breaks from the face into the roof at a sharp edge, its sheet's rim standing out a little", () => {
      const on = (mat: RegExp, y0: number, y1: number): number => Math.max(...tris.filter((t) => mat.test(t.material)).flatMap((t) => t.p).filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 1e-4).map((p) => p[0]!));
      const face = on(/^(body|cap)$/, EAVE - 0.001, EAVE + 0.001), rim = on(/^roof$/, EAVE - 0.013, EAVE + 0.013);
      expect(rim - face).toBeGreaterThan(EDGE_REACH - 0.002);
      expect(rim - face).toBeLessThan(0.03);
      // its darker underside
      expect(tris.filter((t) => t.material === "soffit").length).toBeGreaterThan(20);
      // upright below, leaning back 0.15 m above, then a slope of the roof twice as flat
      const low = on(/^(body|light|ivory)$/, 2.71, 2.73), high = on(/^roof$/, 3.91, 3.93);
      expect(low - face).toBeCloseTo(0.146, 2);
      expect((face - high) / 0.24).toBeGreaterThan(2 * ((low - face) / (EAVE - 2.72)));
    });

    it("has a hollow plough of its own below the beam, clear of it and leaning forward", () => {
      for (const [end, e] of ENDS) {
        const beam = box(new RegExp(`^${end}/headstock/beam/`)), blade = box(new RegExp(`^${end}/plough/blade/`));
        expect(blade.max[1]!).toBeLessThan(beam.min[1]! + 0.005);
        expect(blade.min[1]!).toBeLessThan(0.2);
        const out = (b: { min: number[]; max: number[] }): number => (e > 0 ? b.max[0]! : -b.min[0]!);
        expect(out(blade) - out(beam)).toBeGreaterThan(0.1);
        expect(box(new RegExp(`^${end}/plough/rail-guards/`)).min[1]!).toBeLessThan(0.1);
      }
    });

    it("shows no slit at either end: the tread plate, the beam under it, the plough's head", () => {
      const all = tris.map((t) => t.p);
      for (const [, e] of ENDS) {
        // from ahead, level and a little from above and below (a slit of 2 mm shows from above only);
        // up to the tread plate: over it the side panes and lettering, single faces a few mm off the
        // skin, show their backs to a ray this flat along the side
        for (const fall of [0.04, -0.04, -0.1, -0.16]) expect(insideSeen(all, [-e, fall, 0.03 * e], 0.01).filter((p) => e * p[0] > 6.5 && p[1] < FLOOR + 0.01), `end ${e}, ${fall}`).toEqual([]);
      }
    });

    it("has one upright corner rail an end, at the reader's right", () => {
      for (const [end, e] of ENDS) {
        const rail = box(new RegExp(`^${end}/corner-rail/`));
        expect(e * mid(rail, 2)).toBeLessThan(-1.2);
        expect(rail.max[1]! - rail.min[1]!).toBeGreaterThan(0.9);
      }
    });

    it("spaces ten openings evenly about the middle, the radiator grille at the \"2\" end on both sides", () => {
      for (const side of ["right-side", "left-side"]) {
        const at = Array.from({ length: 10 }, (_, i) => mid(box(new RegExp(`^body/${side}/machine-room/opening-${i + 1}/rubber/`)), 0));
        for (let i = 1; i < 10; i++) expect(at[i]! - at[i - 1]!).toBeCloseTo(ROW.pitch, 3);
        expect(at[0]! + at[9]!).toBeCloseTo(0, 1);
        expect(mid(box(new RegExp(`^body/${side}/radiator-grille/`)), 0)).toBeCloseTo(-4.4, 1);
        // the emblem stands clear of the grille, towards the reader's right-hand end
        const s = side === "right-side" ? 1 : -1, mark = box(new RegExp(`^body/${side}/emblem/`));
        expect(s * mid(mark, 0)).toBeGreaterThan(4.5);
        for (const e of [1, 2]) expect(Math.abs(mid(box(new RegExp(`^body/${side}/cab-${e}/window/`)), 0))).toBeCloseTo(6.61, 1);
      }
      const grille = box(/^body\/left-side\/radiator-grille\//), mark = box(/^body\/left-side\/emblem\//);
      expect(mark.max[0]!).toBeLessThan(grille.min[0]!);
    });

    it("stands the exhaust off the centre line behind the \"2\" end's cab", () => {
      const stack = box(/^body\/roof-gear\/exhaust\//);
      expect(mid(stack, 0)).toBeCloseTo(-6.09, 1);
      expect(mid(stack, 2)).toBeCloseTo(-0.13, 2);
      expect(stack.max[1]!).toBeCloseTo(4.5, 2);
      expect(box(/^body\/skin\//).min[1]!).toBeCloseTo(FLOOR, 4);
    });
  });

describe("the OBB's Pflatsch", () => {
  const shape = pflatsch(0, 0, 1, 1, false);
  it("is one broad slanted stroke and the same stroke turned round", () => {
    const pts = shape.flat().map(([u, v]) => `${u.toFixed(3)},${v.toFixed(3)}`.replaceAll("-0.000", "0.000"));
    const turned = shape.flat().map(([u, v]) => `${(-u).toFixed(3)},${(-v).toFixed(3)}`.replaceAll("-0.000", "0.000"));
    expect(new Set(turned)).toEqual(new Set(pts));
    // broad: the strokes fill more than a third of the box, and curve (five pieces each)
    const area = shape.reduce((sum, q) => sum + Math.abs(q.reduce((a, p, i) => a + p[0] * q[(i + 1) % q.length]![1] - q[(i + 1) % q.length]![0] * p[1], 0)) / 2, 0);
    expect(area).toBeGreaterThan(0.38);
    expect(shape.length).toBe(10);
  });
  it("reads the same way round on both sides", () => {
    const tip = (back: boolean): number => pflatsch(0, 0, 1, 1, back).flat().reduce((a, p) => (p[1] > 0.49 && Math.abs(p[0]) > Math.abs(a) ? p[0] : a), 0);
    expect(tip(false)).toBeCloseTo(0.5);
    expect(tip(true)).toBeCloseTo(-0.5);
  });
});
