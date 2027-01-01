// What makes the SNCF CC 40100 recognisable, measured on photographs (generator/frCc40100Front.ts,
// assets/sncf-cc40100/SOURCES.md): the face leaning out to the crease and the bonnet falling back, the wide panes,
// the red field of one width, the fluted panel in its red "D" at both ends, four pantographs, tall coils.
import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { CC40100_LIVERIES, sncfCc40100, sncfCc40100Lod } from "../generator/frCc40100.ts";
import { BELT, BUFFERS, CREASE, FIELD, FOOT, HEAD, TAIL } from "../generator/frCc40100Front.ts";
import { AXLES } from "../generator/frCc40100Gear.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const ENDS = [["front", 1], ["rear", -1]] as const;

describe("SNCF CC 40100", () => {
  let glb: Uint8Array, nodes: LeafNode[], tris: Tri[];
  const of = (re: RegExp, mat?: string): LeafNode[] => nodes.filter((n) => re.test(n.id) && (!mat || n.material === mat));
  const box = (re: RegExp, mat?: string) => {
    const g = of(re, mat);
    expect(g.length, String(re)).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  /** How far the grey and red paint reaches ahead at height y on the middle line of end e. */
  const reach = (e: number, y: number): number => {
    let out = 0;
    for (const t of tris) {
      if (t.material !== "body" && t.material !== "red") continue;
      for (let i = 0; i < 3; i++) {
        const [a, b] = [t.p[i]!, t.p[(i + 1) % 3]!];
        if (Math.abs(a[2]!) > 1e-6 || Math.abs(b[2]!) > 1e-6 || a[1] === b[1] || (a[1]! - y) * (b[1]! - y) > 0) continue;
        out = Math.max(out, e * (a[0]! + ((b[0]! - a[0]!) * (y - a[1]!)) / (b[1]! - a[1]!)));
      }
    }
    return out;
  };
  beforeAll(() => {
    const m = sncfCc40100();
    expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
    glb = m.toGlb("test");
    const { json, bin } = parseGlb(glb);
    tris = collectTriangles(json, bin);
  });

  it("is read from a photograph in the repository", () => {
    for (const l of Object.values(CC40100_LIVERIES)) expect(existsSync(new URL(`../assets/sncf-cc40100/${l.photo}`, import.meta.url)), l.photo).toBe(true);
  });

  it("leans its face out to a crease and its bonnet back to the cab, whose panes lean out over it", () => {
    for (const [, e] of ENDS) {
      const crease = reach(e, CREASE);
      expect(crease - reach(e, FOOT + 0.1)).toBeGreaterThan(0.17);
      expect(crease - reach(e, BELT - 0.03)).toBeGreaterThan(0.15);
      expect(reach(e, 3.38) - reach(e, BELT + 0.1)).toBeGreaterThan(0.1);
    }
  });

  it("fills the cab front with two panes from a narrow pillar to the corners", () => {
    for (const [end] of ENDS) {
      const [a, b] = ["left", "right"].map((s) => box(new RegExp(`^${end}-end/windscreen/${s}-pane/frame/`)));
      expect(b!.min[2]! - a!.max[2]!).toBeLessThan(0.33);
      expect(b!.max[2]!).toBeGreaterThan(1.2);
      expect(b!.max[1]! - b!.min[1]!).toBeGreaterThan(0.56);
    }
  });

  it("paints the red field with its wings, lamps and barrels at both ends alike", () => {
    for (const [end] of ENDS) {
      const field = box(new RegExp(`^${end}-end/emblem/field/`), "red");
      expect(field.max[2]!).toBeCloseTo(FIELD.z, 2);
      expect(field.max[1]!).toBeCloseTo(FIELD.y, 2);
      for (const s of ["left", "right"]) {
        const at = `^${end}-end/lamps/${s}-pair/`, head = box(new RegExp(`${at}headlight/`), "lampHead"), tail = box(new RegExp(`${at}tail-lamp/`), "lampRed");
        expect(Math.abs(head.min[2]! + head.max[2]!) / 2).toBeCloseTo(HEAD.z, 2);
        expect(Math.abs(tail.min[2]! + tail.max[2]!) / 2).toBeCloseTo(TAIL.z, 2);
      }
      box(new RegExp(`^${end}-end/lamps/roof-headlight/`), "lampHead");
    }
  });

  it("wraps the red band round the ribbed stainless panel by both doors", () => {
    for (const s of ["left", "right"]) {
      const band = box(new RegExp(`^body/${s}-side/band/`), "red"), panel = box(new RegExp(`^body/${s}-side/stainless-panel/`), "inox"), ribs = box(new RegExp(`^body/${s}-side/ribs/`), "inoxRib");
      expect(band.max[0]! - panel.max[0]!).toBeGreaterThan(0.3);
      expect(band.max[0]!).toBeCloseTo(-band.min[0]!, 3);
      expect(ribs.max[0]! - ribs.min[0]!).toBeGreaterThan(18.5);
    }
  });

  it("carries four pantographs, only the rear outer one raised", () => {
    const top = (w: string): number => box(new RegExp(`^roof-equipment/pantographs/${w}-pantograph/`)).max[1]!;
    expect(top("rear-outer")).toBeCloseTo(5.88, 2);
    for (const w of ["rear-inner", "front-inner", "front-outer"]) expect(top(w)).toBeLessThan(4.7);
  });

  it("stands every axle box between a tall and a small coil", () => {
    for (const b of ["front", "rear"]) for (const s of ["left", "right"]) for (let i = 1; i <= AXLES.length; i++) {
      const c = box(new RegExp(`^underframe/bogies/${b}-bogie/${s}/axle-${i}/springs/`), "spring");
      expect(c.max[0]! - c.min[0]!).toBeGreaterThan(0.75);
      expect(c.max[1]! - c.min[1]!).toBeGreaterThan(0.38);
    }
  });

  it("is as long as the real one and centred across", () => {
    const all = box(/./);
    expect(all.max[0]!).toBeCloseTo(BUFFERS, 3);
    expect(all.min[0]!).toBeCloseTo(-BUFFERS, 3);
    expect(all.max[2]!).toBeCloseTo(-all.min[2]!, 5);
    expect(all.max[2]!).toBeLessThanOrEqual(1.55);
  });
  it("has no faces lying on one another", () => {
    expect(findCoplanarOverlaps(glb)).toEqual([]);
  });
  it("has a distant model within 100 triangles", () => {
    expect(sncfCc40100Lod().triangleCount()).toBeLessThanOrEqual(100);
  });
});
