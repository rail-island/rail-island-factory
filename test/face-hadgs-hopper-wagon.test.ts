// The Hadgs covered grain hopper (generator/hadgsWagon.ts, docs/models/freight-wagons.md): what the
// photographs show and the first model lacked stays on it - the framed doors with their rails, the
// X-braced hatches, one diagonal at each door edge and outer end, the centre latch, the ladder and
// walkway, the chutes, the CD Cargo mark, the dark panels, the yellow hooks and handwheels.

import { describe, expect, it } from "vitest";
import { hadgsHopperWagon as registered } from "../generator/freightWagons";
import { HADGS, hadgsHopperWagon, hadgsHopperWagonLod } from "../generator/hadgsWagon";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";
import type { V3 } from "./collision";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));

describe("the Hadgs hopper wagon", () => {
  const m = hadgsHopperWagon();
  const glb = m.toGlb("test", "vehicle");
  const g = parseGlb(glb);
  const ts = collectTriangles(g.json, g.bin);
  const nodes = leaves(m.sourceTree("hadgs", "hadgs").root);
  const named = (re: RegExp) => nodes.filter((n) => re.test(n.id));

  /** The first surface met from side s at the reader's (r, y): its material and how far out it lies. */
  const seen = (s: 1 | -1, r: number, y: number): { mat: string; z: number } => {
    const x = s * r;
    let best = { mat: "", z: -Infinity };
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const p = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
      const q = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const z = s * (a[2] + p * (b[2] - a[2]) + q * (c[2] - a[2]));
      if (z > best.z) best = { mat: t.material, z };
    }
    return best;
  };

  it("is the builder the family registers, inside its budgets and without flicker", () => {
    expect(registered).toBe(hadgsHopperWagon);
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    expect(hadgsHopperWagonLod().triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    expect(findCoplanarOverlaps(hadgsHopperWagonLod().toGlb("low", "vehicle"))).toEqual([]);
  });

  it("frames the doors with two stiffeners, standing before the body's sheets under the canopy", () => {
    for (const s of [1, -1] as const)
      for (const e of [1, -1]) {
        expect(seen(s, e * 4.05, 2.4).z).toBeCloseTo(HADGS.door.z, 3);
        for (const x of [3.6, 4.5]) expect(seen(s, e * x, 2.4).z).toBeCloseTo(HADGS.door.z + 0.055, 3);
        // the cross rails stand in the outer and inner thirds only
        for (const x of [3.2, 4.7]) expect(seen(s, e * x, 2.11).mat).toBe("seam");
        expect(seen(s, e * 3.75, 2.11).mat).not.toBe("seam");
        expect(seen(s, e * 3.0, 3.36).mat).toBe("canopy");
        expect(seen(s, e * 2.3, 2.6).z).toBeLessThan(HADGS.skin + 0.01);
      }
  });

  it("has four X-braced hatches a side and one diagonal beside each door and at each outer end", () => {
    for (const side of ["right", "left"]) {
      expect(new Set(named(new RegExp(`^body/${side}-side/hatches/hatch-\\d/x-brace/`)).map((n) => n.id.split("/")[3])).size).toBe(4);
      expect(named(new RegExp(`^body/${side}-side/centre-latch/`)).length).toBeGreaterThan(5);
    }
    for (const s of [1, -1] as const)
      for (const e of [1, -1])
        for (const [x, y] of [[1.8, 1.1], [2.65, 3.29], [5.49, 1.1], [6.36, 3.4]].reduce<number[][]>((out, p, i, all) => (i % 2 ? [...out, [(p[0]! + all[i - 1]![0]!) / 2, (p[1]! + all[i - 1]![1]!) / 2]] : out), [])) {
          // the angle iron stands off the sheets halfway up; a hand's breadth either side there is only the sheet
          expect(seen(s, e * x!, y!).z).toBeGreaterThan(HADGS.skin + 0.015);
          for (const d of [-0.2, 0.2]) expect(seen(s, e * (x! + d), y!).z).toBeLessThan(HADGS.skin + 0.01);
        }
  });

  it("carries the CD Cargo mark, two grain signs and the notice board where the reader sees them on either side", () => {
    for (const s of [1, -1] as const) {
      const side = s > 0 ? "right" : "left";
      const centre = (re: string) => {
        const n = named(new RegExp(`^${side}-side-lettering/${re}`));
        expect(n.length, re).toBeGreaterThan(0);
        return (s * (Math.min(...n.map((k) => k.min![0]!)) + Math.max(...n.map((k) => k.max![0]!)))) / 2;
      };
      expect(centre("operator/")).toBeCloseTo(4.0, 0);
      expect(centre("notice-board/")).toBeCloseTo(-4.03, 1);
      expect(centre("running-number/")).toBeLessThan(-6.5);
      expect(centre("uic/")).toBeGreaterThan(6.5);
      expect(seen(s, -4.24, 1.85).mat).toMatch(/board/);
      for (const r of [-3.0, 3.35]) expect(seen(s, r, 2.75).mat).toBe("boardFaded");
      expect(new Set(named(new RegExp(`^body/${side}-side/(door-\\d/discharge-flaps|solebar/tow-hooks)/`)).filter((n) => n.material === "hook").map((n) => n.id.split("/")[2]))).toEqual(new Set(["door-1", "door-2", "solebar"]));
    }
  });

  it("has the ladder at the +x end only, the walkway on the -z half, three hatches and twelve chutes", () => {
    expect(Math.max(...named(/^front-end\/ladder\//).map((n) => n.max![1]!))).toBeGreaterThan(4.2);
    expect(named(/^rear-end\/ladder\//)).toHaveLength(0);
    const walk = named(/^roof-gear\/walkway\//);
    expect(Math.max(...walk.map((n) => n.max![2]!))).toBeLessThan(0);
    expect(Math.min(...walk.map((n) => n.min![0]!))).toBeCloseTo(-6.38, 1);
    expect(new Set(named(/^roof-gear\/hatch-\d\//).map((n) => n.id.split("/")[1])).size).toBe(3);
    expect(named(/^underframe\/chutes\//).filter((n) => n.material === "flap")).toHaveLength(12);
    // a hand brake wheel on either side, both on the -x half
    for (const s of [1, -1] as const) expect(seen(s, s * -2.16, 0.845).mat).toBe("signalRed");
  });

  it("is a dull red-brown, the roof lighter than the sides", () => {
    const rgb = (name: string) => {
      const c = (g.json.materials as Array<{ name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }>).find((x) => x.name === name)!;
      return c.pbrMetallicRoughness.baseColorFactor.slice(0, 3) as [number, number, number];
    };
    const [r, gr, b] = rgb("body");
    expect(r).toBeGreaterThan(2 * gr);
    expect(Math.abs(gr - b)).toBeLessThan(0.02); // red-brown, not orange-brown
    expect(rgb("roof")[0]).toBeGreaterThan(1.5 * r);
  });
});
