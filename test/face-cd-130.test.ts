// What makes the CD 123 and 130 recognisable (assets/cd-130/PHOTOS.md): the two pairs of lamps in one
// raised moulding with the sockets between them, the framed screens nearly meeting and reaching the
// corners, the headlamp in its hood with the horns beside it, the wide buffers, and what tells the two
// classes apart: windows, roof, plough and pantographs.
import { beforeAll, describe, expect, it } from "vitest";
import { cd130, cd130Lod, BUFFERS, CD130_LIVERIES } from "../generator/cd130.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

for (const livery of Object.keys(CD130_LIVERIES))
  describe(`CD 123 / 130, ${livery}`, () => {
    const is130 = livery === "cd130";
    let glb: Uint8Array;
    let nodes: LeafNode[];
    const of = (re: RegExp) => nodes.filter((n) => re.test(n.id));
    const box = (re: RegExp) => {
      const g = of(re);
      expect(g.length, String(re)).toBeGreaterThan(0);
      return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
    };
    beforeAll(() => {
      const m = cd130({ livery });
      glb = m.toGlb("test");
      nodes = leaves(m.sourceTree("x", "x").root).filter((n) => n.triangles > 0);
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
    });

    it("carries two pairs of lamps in one raised moulding, the sockets between them", () => {
      for (const end of ["front-cab", "rear-cab"]) {
        const pod = box(new RegExp(`^${end}/fittings/moulding/`));
        // it reaches round the corners and stands ahead of the end
        expect(pod.max[2]! - pod.min[2]!).toBeGreaterThan(2.3);
        const e = end === "front-cab" ? 1 : -1;
        expect(e > 0 ? pod.max[0]! : -pod.min[0]!).toBeGreaterThan(15.97 / 2 + 0.03);
        const z = [1, 2, 3, 4].map((i) => box(new RegExp(`^${end}/fittings/lamps/lamp-${i}/`))).map((b) => (b.min[2]! + b.max[2]!) / 2);
        expect(z.map((v) => +v.toFixed(3))).toEqual([0.826, 0.545, -0.545, -0.826]);
        for (const i of [1, 2, 3, 4]) {
          const l = box(new RegExp(`^${end}/fittings/lamps/lamp-${i}/`));
          expect(l.min[1]!).toBeGreaterThan(pod.min[1]!);
          expect(l.max[1]!).toBeLessThan(pod.max[1]!);
        }
        const s = box(new RegExp(`^${end}/fittings/sockets/`));
        expect(s.max[2]!).toBeLessThan(0.43);
        expect(s.min[2]!).toBeGreaterThan(-0.43);
      }
    });

    it("has light-framed screens that nearly meet and reach the corners", () => {
      const glass = of(/^front-cab\/skin\/pane-/);
      const [l, r] = [box(/^front-cab\/skin\/pane-1\//), box(/^front-cab\/skin\/pane-2\//)].sort((a, b) => a.min[2]! - b.min[2]!) as [ReturnType<typeof box>, ReturnType<typeof box>];
      expect(new Set(glass.map((n) => n.material))).toEqual(new Set(["glass"]));
      expect(r.min[2]! - l.max[2]!).toBeLessThan(0.34);
      expect(r.max[2]!).toBeGreaterThan(1.1);
      const frame = nodes.filter((n) => n.id.startsWith("front-cab/skin/") && n.material === "screenFrame");
      expect(Math.max(...frame.map((n) => n.max![2]!))).toBeGreaterThan(1.2);
      expect(Math.min(...frame.map((n) => Math.min(Math.abs(n.min![2]!), Math.abs(n.max![2]!))))).toBeLessThan(0.08);
    });

    it("sets the headlamp in a hood run back into the roof, a horn on each side", () => {
      const hood = box(/^front-cab\/fittings\/headlight\/housing\//), horns = box(/^front-cab\/fittings\/headlight\/horns\//), lens = box(/^front-cab\/fittings\/headlight\/lens\//);
      expect(hood.max[0]! - hood.min[0]!).toBeGreaterThan(1);
      expect(lens.max[1]! - lens.min[1]!).toBeGreaterThan(0.36);
      expect(horns.min[2]!).toBeLessThan(-0.35);
      expect(horns.max[2]!).toBeGreaterThan(0.35);
      expect(horns.max[1]!).toBeLessThan((lens.min[1]! + lens.max[1]!) / 2);
    });

    it("carries wide flat buffer plates, white-edged but on the 123 019", () => {
      for (const end of ["front-end", "rear-end"]) for (const s of ["left", "right"]) {
        const h = box(new RegExp(`^underframe/${end}/buffers/${s}/head/`));
        expect(h.max[2]! - h.min[2]!).toBeCloseTo(0.668, 2);
        expect(h.max[1]! - h.min[1]!).toBeCloseTo(0.356, 2);
      }
      expect(box(/^underframe\/front-end\/buffers\//).max[0]!).toBeCloseTo(BUFFERS, 3);
      expect(of(/buffers\/right\/head\//).some((n) => n.material === "white")).toBe(livery !== "cd123No019");
    });

    it("draws what tells the 130 from the 123", () => {
      // the grille housing on the roof and four windows, or the plank cover, three windows and a hatch
      expect(of(/^roof-equipment\/roof-hump\//).length > 0).toBe(is130);
      expect(of(/^roof-equipment\/resistor-cover\//).length > 0).toBe(!is130);
      expect(of(/right-side\/windows\/hatch\//).length > 0).toBe(!is130);
      for (const s of ["left", "right"]) {
        const h = [1, 2, 3, 4].map((i) => box(new RegExp(`^body/sides/${s}-side/windows/window-${i}/`))).map((b) => +(b.max[1]! - b.min[1]!).toFixed(2));
        const low = is130 ? (s === "left" ? 2 : 0) : 1;
        expect(h.filter((v) => v < 0.6).length, s).toBe(low);
      }
      // a low apron with a gap under the beam, or a plough with wings up to the body
      expect(box(/^underframe\/front-end\/plough\/plate\//).max[1]! > 0.9).toBe(!is130);
    });

    it("has no coplanar overlaps and a distant model within its budget", () => {
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(cd130Lod({ livery }).triangleCount()).toBeLessThanOrEqual(100);
    });
  });
