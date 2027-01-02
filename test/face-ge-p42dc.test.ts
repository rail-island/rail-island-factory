// The GE P42DC's face, sides and paint (generator/usP42dc.ts and its modules): what names the
// type, measured from the photographs in assets/ge-p42dc. See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { geP42dc, geP42dcLod } from "../generator/usP42dc";
import { P42_LENGTH, P42_TIP, P42_W } from "../generator/usP42dcShell";
import { readTriangles } from "../generator/renderGlbThumb";
import { insideSeen } from "./collision";
import { expectEmittersOnMouths } from "./emitterCheck";
import { findCoplanarOverlaps } from "../generator/coplanar";

const LIVERIES = ["phaseV", "phaseIII", "via"];
const GLB = new Map(LIVERIES.map((livery) => [livery, geP42dc({ livery }).toGlb("p42")]));
const TRIS = new Map(LIVERIES.map((livery) => [livery, readTriangles(GLB.get(livery)!)]));

/** The first surface a ray along axis `k` toward the centre meets, coming from the side `e`, at the other two coordinates. */
function look(livery: string, k: 0 | 2, e: number, a: number, y: number): { mat: string; at: number } {
  const o = k === 0 ? 2 : 0;
  let best = -Infinity, mat = "";
  for (const { p: [p, q, r], material } of TRIS.get(livery)!) {
    const D = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(D) < 1e-12) continue;
    const u = ((a - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / D;
    const v = ((q[o] - p[o]) * (y - p[1]) - (a - p[o]) * (q[1] - p[1])) / D;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const at = e * (p[k] + u * (q[k] - p[k]) + v * (r[k] - p[k]));
    if (at > best) [best, mat] = [at, material];
  }
  return { mat, at: best };
}
/** The face at (z, y): the paint and the depth behind the nose tip. */
const front = (livery: string, z: number, y: number) => { const h = look(livery, 0, 1, z, y); return { mat: h.mat, d: P42_TIP - h.at }; };
/** The side s at d behind the tip and height y. */
const flank = (livery: string, s: number, d: number, y: number) => look(livery, 2, s, P42_TIP - d, y);
/** The box of one material's triangles that `keep` passes: [min, max] of x, y, z. */
function box(livery: string, mat: string, keep: (p: readonly number[]) => boolean): Array<[number, number]> {
  const pts = TRIS.get(livery)!.filter((t) => t.material === mat && t.p.every(keep)).flatMap((t) => t.p);
  return [0, 1, 2].map((k): [number, number] => [Math.min(...pts.map((p) => p[k]!)), Math.max(...pts.map((p) => p[k]!))]);
}

describe("the GE P42DC's exhaust", () => {
  it("lets its smoke out of the slot's mouth on the roof", () => {
    for (const livery of LIVERIES) {
      const m = geP42dc({ livery });
      expect(m.emitters().length).toBe(1);
      expectEmittersOnMouths(m.emitters(), TRIS.get(livery)!.flatMap((t) => t.p.flatMap((p) => [...p])), livery);
    }
  });
});

describe("the GE P42DC's face", () => {
  it("is a vee of flat plate: upright below, bent back at the headlights, raked with the windscreen", () => {
    for (const s of [1, -1]) {
      expect(front("phaseV", s * 1.1, 1.9).d - front("phaseV", s * 0.1, 1.9).d).toBeCloseTo(0.348, 2);
      expect(front("phaseV", s * 0.3, 1.9).d).toBeCloseTo(front("phaseV", s * 0.3, 1.6).d, 2);
      // 0.72 m back for each metre up
      expect(front("phaseV", s * 0.15, 4.1).d - front("phaseV", s * 0.15, 3.35).d).toBeCloseTo(0.54, 1);
      for (const [z, y] of [[0.3, 3.6], [0.7, 3.75]] as const) expect(front("phaseV", s * z, y).mat).toBe("cabGlass");
      expect(front("phaseV", s * 1.03, 2.4).mat).toBe("amBlue");
    }
    expect(front("phaseV", 0, 3.6).mat).toBe("amBlue");
  });

  it("sets its headlights and ditch lights back in their pockets", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) {
      expect(front(livery, s * 0.148, 2.43).mat).toBe("lampHead");
      expect(front(livery, s * 0.77, 2.41).mat).toBe("lampRed");
      expect(front(livery, s * 0.835, 2.016).mat).toBe("ditch");
      // the lens stands behind the plate round it
      expect(front(livery, s * 0.835, 2.016).d).toBeGreaterThan(front(livery, s * 0.64, 2.016).d);
    }
  });

  it("joins the plough to the body by the deep skirt ahead of the front truck", () => {
    for (const [livery, mat] of [["phaseV", "skirtGrey"], ["phaseIII", "black"], ["via", "tealDark"]] as const) for (const s of [1, -1])
      for (const [d, y] of [[0.7, 1.0], [1.3, 0.7]] as const) expect(flank(livery, s, d, y).mat, `${livery} ${d} ${y}`).toBe(mat);
  });
});

describe("the GE P42DC's paint", () => {
  it("drops the anniversary stripes over the nose", () => {
    // level along the side, lower at the corner, lowest on the centre line
    for (const s of [1, -1]) {
      for (const d of [5.6, 9.3]) { expect(flank("phaseIII", s, d, 2.6).mat).toBe("oldRed"); expect(flank("phaseIII", s, d, 2.18).mat).toBe("oldBlue"); }
      expect(front("phaseIII", s * 1.05, 2.25).mat).toBe("oldRed");
      expect(front("phaseIII", s * 0.02, 2.02).mat).toBe("oldRed");
      expect(front("phaseIII", s * 0.02, 1.74).mat).toBe("oldBlue");
      expect(front("phaseIII", s * 0.02, 2.2).mat).toBe("black");
    }
  });

  it("lays a wide, low sail emblem under the larger name on either side", () => {
    for (const s of [1, -1]) {
      const [x, y] = box("phaseV", "letterBlue", (p) => p[2]! * s > 1.5 && p[0]! > P42_TIP - 7.5 && p[0]! < P42_TIP - 4);
      expect(x![1] - x![0]).toBeGreaterThan(2.4);
      expect(y![1] - y![0]).toBeLessThan(1.4);
    }
  });

  it("spells out VIA's sign and Canada at the photographs' sizes", () => {
    for (const s of [1, -1]) {
      const sign = box("via", "yellow", (p) => p[2]! * s > P42_W + 0.003 && p[0]! < P42_TIP - 12.5);
      expect(sign[0]![1] - sign[0]![0]).toBeGreaterThan(1.3);
      expect(sign[1]![1] - sign[1]![0]).toBeGreaterThan(0.5);
      const canada = box("via", "white", (p) => p[2]! * s > 1.5 && p[1]! < 1.45);
      expect(canada[0]![1] - canada[0]![0]).toBeGreaterThan(1.8);
      expect(canada[1]![1] - canada[1]![0]).toBeGreaterThan(0.45);
    }
  });

  it("parts VIA's rear wall level at the crease, not along the plates' edges", () => {
    for (const z of [-1.3, 0.05, 0.3, 1.3]) { expect(look("via", 0, -1, z, 3.38).mat).toBe("teal"); expect(look("via", 0, -1, z, 2.75).mat).toBe("viaGrey"); }
  });

  it("shows no inside through the coupler's notch or the louvres", () => {
    // rays from below and along the sides; the hoses are open tubes under the floor
    const tris = TRIS.get("phaseV")!.map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [-0.6, 0.4, -1], [1, 0.1, 0.05]] as const) expect(insideSeen(tris, [...dir], 0.05).filter((p) => p[1]! > 1.25).length, dir.join(",")).toBeLessThanOrEqual(1);
  });

  it("shows the unit's number in the board", () => {
    for (const [livery, board, figure] of [["phaseV", "boardBlack", "figurePale"], ["phaseIII", "boardBlack", "figurePale"], ["via", "boardWhite", "letterBlack"]] as const) {
      const row = Array.from({ length: 90 }, (_, i) => front(livery, -0.29 + i * 0.0065, 3.2).mat);
      expect(row).toContain(board);
      expect(row).toContain(figure);
    }
  });
});

describe("the GE P42DC's sides", () => {
  it("keeps the drip rail over the cab window and the mirrors standing out from the cab", () => {
    for (const livery of LIVERIES) for (const s of [1, -1]) {
      // the rail stands past the band's surface over the window
      expect(flank(livery, s, 2.2, 3.965).at - flank(livery, s, 2.2, 3.93).at).toBeGreaterThan(0);
      expect(flank(livery, s, 2.0, 3.65).mat).toBe("cabGlass");
      const m = box(livery, "mirrorWhite", (p) => p[2]! * s > 0);
      expect(s > 0 ? m[2]![1] : -m[2]![0]).toBeGreaterThan(1.6);
    }
  });
});

describe("the GE P42DC's meshes", () => {
  it.each(LIVERIES)("%s keeps its budgets and its length and lies flat on nothing", (livery) => {
    expect(geP42dc({ livery }).triangleCount()).toBeLessThanOrEqual(16_000);
    const low = geP42dcLod({ livery });
    expect(low.triangleCount()).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(GLB.get(livery)!)).toEqual([]);
    expect(findCoplanarOverlaps(low.toGlb("p42"))).toEqual([]);
    const pts = TRIS.get(livery)!.flatMap((t) => t.p);
    const span = (k: number): [number, number] => [pts.reduce((a, p) => Math.min(a, p[k]!), Infinity), pts.reduce((a, p) => Math.max(a, p[k]!), -Infinity)];
    expect(span(2)[0] + span(2)[1]).toBeCloseTo(0, 6);
    expect(span(0)[1] - span(0)[0]).toBeCloseTo(P42_LENGTH, 1);
  });
});
