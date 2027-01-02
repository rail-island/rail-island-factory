import { describe, it, expect } from "vitest";
import { CD_CARGO_HABBILLNS, HABBILLNS_BOGIE, HABBILLNS_POSTS, cdCargoHabbillns, cdCargoHabbillnsLod } from "../generator/cdCargoHabbillns";
import type { MeshBuilder } from "../generator/meshBuilder";

// What tells the Habbillns(s) from any other covered wagon, as the photographs in
// assets/cd-cargo-habbillns/ show it (docs/models/cd-cargo-habbillns.md).

type Tri = [number[], number[], number[]];

const groupsOf = (m: MeshBuilder) => (m as unknown as { groups: Map<string, { pos: number[] }> }).groups;
/** The triangles of one material. */
function trisOf(m: MeshBuilder, mat: string): Tri[] {
  const pos = groupsOf(m).get(mat)?.pos ?? [];
  const out: Tri[] = [];
  for (let i = 0; i + 8 < pos.length; i += 9) out.push([pos.slice(i, i + 3), pos.slice(i + 3, i + 6), pos.slice(i + 6, i + 9)]);
  return out;
}
const corners = (m: MeshBuilder, ...mats: string[]) => mats.flatMap((k) => trisOf(m, k).flat());
/** How far anything stands out at (x, y) on side s: the outermost |z| over that point of the side view. */
function reach(m: MeshBuilder, s: number, x: number, y: number): { z: number; mat: string } {
  let best = { z: 0, mat: "" };
  for (const mat of groupsOf(m).keys())
    for (const [a, b, c] of trisOf(m, mat)) {
      const d = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!);
      if (Math.abs(d) < 1e-9) continue;
      const v = ((x - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (y - a[1]!)) / d;
      const w = ((b[0]! - a[0]!) * (y - a[1]!) - (x - a[0]!) * (b[1]! - a[1]!)) / d;
      if (v < 0 || w < 0 || v + w > 1) continue;
      const z = s * (a[2]! + v * (b[2]! - a[2]!) + w * (c[2]! - a[2]!));
      if (z > best.z) best = { z, mat };
    }
  return best;
}

for (const livery of ["cdCargo", "cd"]) {
  const m = cdCargoHabbillns({ livery });
  describe(`the Habbillns(s) as photographed: ${livery}`, () => {
    it("has eight pronounced upright posts in each wall, about 1.17 m apart, over recessed planks", () => {
      expect(HABBILLNS_POSTS).toHaveLength(8);
      for (const s of [1, -1])
        for (const k of [1, -1])
          for (const [i, p] of HABBILLNS_POSTS.entries()) {
            if (i > 0) expect(p - HABBILLNS_POSTS[i - 1]!).toBeCloseTo(1.165, 2);
            const post = reach(m, s, s * k * p, 1.55).z;
            const panel = reach(m, s, s * k * (p - 0.3), 1.45).z;
            expect(post - panel, `post ${p}`).toBeGreaterThan(0.03);
          }
    });

    it("carries one strong bright rail under three flat roof slopes, and ribs on the roof", () => {
      for (const u of [-6.7, 3.2, 8.0]) {
        const rail = reach(m, 1, u, 3.16);
        expect(rail.mat).toBe("aluRail");
        expect(rail.z - reach(m, 1, u, 3.05).z).toBeGreaterThan(0.03);
      }
      const z = (y: number) => reach(m, 1, 8.0, y).z;
      expect(z(3.62)).toBeCloseTo(1.245, 2);
      expect(z(3.905)).toBeCloseTo(0.925, 2);
      // flat between the bends, not an arc
      expect(z(3.76)).toBeCloseTo(1.245 - (0.32 * (3.76 - 3.62)) / 0.285, 2);
      expect(reach(m, 1, HABBILLNS_POSTS[5]!, 3.76).z - z(3.76)).toBeGreaterThan(0.03);
    });

    it("has its brown portal exactly in the middle", () => {
      const z = corners(m, "frame").filter((p) => p[1]! > 1.3 && p[1]! < 4 && Math.abs(p[0]!) < 1);
      expect(z.length).toBeGreaterThan(0);
      for (const p of z) expect(Math.abs(p[0]!)).toBeCloseTo(0.12, 5);
      expect(Math.min(...z.map((p) => p[0]!))).toBe(-Math.max(...z.map((p) => p[0]!)));
    });

    it("keeps the brown boards to the first two bays at the left end of each side", () => {
      for (const s of [1, -1]) {
        const b = corners(m, "board").filter((p) => p[1]! > 1.3 && s * p[2]! > 0).map((p) => s * p[0]!);
        expect(Math.min(...b)).toBeCloseTo(-10.8, 2);
        expect(Math.max(...b)).toBeLessThan(-8.5);
        // one light post between them
        expect(reach(m, s, s * -HABBILLNS_POSTS[7]!, 2.9).mat).toBe("aluPost");
      }
      expect(groupsOf(m).get("boardBlue")?.pos.length ?? 0).toBe(livery === "cd" ? 2 * 18 : 0);
    });

    it("paints the CD logo over panels and posts of the other wall, clear of the surface", () => {
      const p = corners(m, "logo").filter((q) => q[2]! > 0);
      const x = p.map((q) => q[0]!), y = p.map((q) => q[1]!);
      expect(Math.min(...x)).toBeGreaterThan(3.2);
      expect(Math.max(...x)).toBeLessThan(5.5);
      expect(Math.max(...y) - Math.min(...y)).toBeCloseTo(1.5, 1);
      for (const q of p) expect(q[2]!).toBeGreaterThan(1.48);
      expect(Math.max(...p.map((q) => q[2]!))).toBeGreaterThan(1.512);
    });

    it("closes each end with a plate, deep posts and a hood standing out over them", () => {
      for (const e of [1, -1]) {
        const out = (y0: number, y1: number) => Math.max(...corners(m, "frame").filter((p) => p[1]! >= y0 && p[1]! <= y1 && Math.abs(p[2]!) < 0.72).map((p) => e * p[0]!));
        expect(out(4.0, 4.3)).toBeCloseTo(11.31, 2);
        expect(out(3.3, 3.4)).toBeCloseTo(11.2, 2);
        expect(Math.max(...corners(m, "endWall").map((p) => e * p[0]!))).toBeCloseTo(11.0, 3);
      }
    });

    it("stands on two Y25 bogies 17.70 m apart with deep frames and eight free coil springs each", () => {
      const s = m.rig!.supports!;
      const xs = s.map((q) => q.x).sort((a, b) => a - b);
      expect(xs).toHaveLength(2);
      expect(xs[1]! - xs[0]!).toBeCloseTo(17.7, 5);
      const edge = corners(m, "bogieEdge").filter((p) => Math.abs(p[0]! - HABBILLNS_BOGIE) < 0.2 && Math.abs(p[2]!) > 0.9);
      expect(Math.max(...edge.map((p) => p[1]!)) - Math.min(...edge.map((p) => p[1]!))).toBeGreaterThan(0.4);
      const coil = corners(m, "coil").filter((p) => p[0]! > 0 && p[2]! > 0);
      const at = new Set(coil.map((p) => [7.565, 8.25, 9.45, 10.135].findIndex((c) => Math.abs(c - p[0]!) < 0.11)));
      expect([...at].sort()).toEqual([0, 1, 2, 3]);
    });

    it("hangs the fishbelly low between the bogies, run out before them", () => {
      const low = corners(m, "frame").filter((p) => p[1]! < 0.5);
      expect(Math.min(...low.map((p) => p[1]!))).toBeCloseTo(0.365, 3);
      expect(Math.max(...low.map((p) => Math.abs(p[0]!)))).toBeCloseTo(5.05, 2);
    });
  });
}

describe("the distant Habbillns", () => {
  it("keeps the boards, the portal, the logo and the fishbelly within 100 triangles", () => {
    const m = cdCargoHabbillnsLod();
    expect(m.triangleCount()).toBeLessThanOrEqual(100);
    for (const k of ["board", "emblem", "frame", "bogie", "alu"]) expect(groupsOf(m).get(k)?.pos.length ?? 0, k).toBeGreaterThan(0);
    expect(CD_CARGO_HABBILLNS.buildLod({ livery: "cd" }).triangleCount()).toBeLessThanOrEqual(100);
  });
});
