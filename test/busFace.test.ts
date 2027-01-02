// The curved ends of a bus (generator/busFace.ts, docs/models/bus-faces.md): the face
// meets the shell without a hole, by height too; the bus keeps its length; a face over a
// door, a side window or a wheel arch is refused; rounded side windows; no lit displays
// on a bus that has none.

import { describe, expect, it } from "vitest";
import { worldBus, worldBusLod, type WorldBusSpec } from "../generator/worldBusKit";
import { highFloor, leylandNationalSpec, newRoutemasterSpec, skylinerSpec } from "../generator/worldBuses";
import { rtoSpec } from "../generator/worldBuses3";
import type { BusFace } from "../generator/busFace";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen, type Tri, type V3 } from "./collision";
import { LODEKKA } from "../generator/bristolLodekka";
import { lodekkaSpec } from "../generator/worldBuses2";
import { streetBudgetOf } from "../generator/triangleBudget";

const face = (joinBack?: Array<[number, number]>): BusFace => ({
  bands: [[0.35, 1.3, "body"]], roof: "cream",
  face: {
    dJoin: 0.9, dSide: 0.3, ...(joinBack ? { joinBack } : {}),
    profile: [[0.35, 0.05], [0.8, 0], [1.4, 0.05], [2.4, 0.2], [2.95, 0.7]],
    corner: [[0.35, 0.3], [2.95, 0.3]], cornerDepth: [[0.35, 0.3], [2.95, 0.2]],
    rows: [0.8, 1.3, 1.4, 1.9, 2.4, 2.7], cols: [4, 3, 1, 1], tolerance: 0.03, roofFrom: 1.3,
    panes: [{ lat: [-1.0, 1.0], y: [1.45, 2.3], r: 0.15 }],
  },
});

const spec = (o: Partial<WorldBusSpec> = {}): WorldBusSpec => {
  const s = highFloor({ length: 10, height: 2.95, axles: [{ at: 2.4 }, { at: 7.2, drive: true }], doors: [[4, 5]], livery: { body: "#c42a26", cream: "#efe6c8" }, paint: [[-1, 11, 1.3, 3, "cream"]] });
  return { ...s, windows: [[1.0, 9.0]], detail: true, displays: false, mirrors: "none", faces: { front: face(), rear: face() }, ...o };
};

const trisOf = (s: WorldBusSpec) => {
  const g = parseGlb(worldBus(s).toGlb("test", "vehicle"));
  return collectTriangles(g.json, g.bin);
};

const DIRS: V3[] = [[1, 0.1, 0.05], [-1, 0.1, 0.05], [0.6, 0.4, 1], [-0.6, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.6, 1]];

describe("curved bus ends", () => {
  it.each([["one join", undefined], ["a join by height", [[0.35, 0.4], [2.2, 0.45], [2.95, 0.9]] as Array<[number, number]>]] as const)("close the shell without a hole or a flicker (%s)", (_n, join) => {
    const s = spec({ faces: { front: face(join && [...join]), rear: face(join && [...join]) } });
    const ts = trisOf(s);
    for (const d of DIRS) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(worldBus(s).toGlb("test", "vehicle"))).toEqual([]);
    const xs = ts.filter((t) => t.material === "body").flatMap((t) => t.p.map((p) => p[0]!));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(10, 2);
  });

  it("refuse a face over a door, a side window or a wheel arch", () => {
    expect(() => worldBus(spec({ doors: [[0.5, 1.4]] }))).toThrow(/over a door/);
    expect(() => worldBus(spec({ windows: [[0.5, 9]] }))).toThrow(/side window/);
    expect(() => worldBus(spec({ axles: [{ at: 1.4 }, { at: 7.2, drive: true }] }))).toThrow(/wheel arch/);
  });

  it("round the side windows and leave out the lit displays when asked", () => {
    const glass = (s: WorldBusSpec) => trisOf(s).filter((t) => t.material === "glass").length;
    const s = spec();
    expect(glass({ ...s, pane: { ...s.pane, round: 0.12 } })).toBeGreaterThan(glass(s));
    expect(trisOf(s).some((t) => t.material === "signText")).toBe(false);
    expect(trisOf({ ...s, displays: undefined }).some((t) => t.material === "signText")).toBe(true);
  });

  it("leave the distant model its whole shell", () => {
    const s = spec();
    const bytes = (x: WorldBusSpec) => Buffer.from(worldBusLod(x).toGlb("test"));
    expect(bytes(s).equals(bytes({ ...s, faces: undefined }))).toBe(true);
  });
});

describe("the New Routemaster's asymmetric glazing", () => {
  const s = newRoutemasterSpec();
  const ts = trisOf(s);
  /** The material first met at (z, y) looking along x at the nose (+1) or the tail (-1). */
  const seen = (end: 1 | -1, z: number, y: number): string => {
    let best = -Infinity, mat = "";
    for (const t of ts) {
      const [a, b, c] = t.p as [V3, V3, V3];
      const area = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const v = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / area;
      const w = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / area;
      if (v < 0 || w < 0 || v + w > 1) continue;
      const x = end * (a[0] + v * (b[0] - a[0]) + w * (c[0] - a[0]));
      if (x > best) [best, mat] = [x, t.material];
    }
    return mat;
  };

  it("falls to the door side (+z) at the front and climbs away from it at the rear", () => {
    expect([seen(1, 0.75, 1.1), seen(1, -0.75, 1.1)]).toEqual(["glass", "body"]);
    expect([seen(1, 0.8, 0.75), seen(1, -0.8, 0.75)]).toEqual(["black", "body"]);
    expect([seen(-1, 0.9, 1.6), seen(-1, -0.9, 1.6)]).toEqual(["glass", "body"]);
    expect([seen(-1, 0.9, 3.0), seen(-1, -0.9, 3.0)]).toEqual(["body", "glass"]);
  });

  it("has the glazed staircase between the decks on the off side alone", () => {
    const between = (sd: number) => ts.filter((t) => t.material === "glass" && t.p.every((p) => p[0]! > 7 && p[0]! < 9.5 && p[1]! > 2.55 && p[1]! < 3.41 && p[2]! * sd > 1)).length;
    expect(between(-1)).toBeGreaterThan(0);
    expect(between(1)).toBe(0);
  });

  it("closes both ends without a hole or a flicker", () => {
    for (const d of DIRS) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.06), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(worldBus(s).toGlb("test", "vehicle"))).toEqual([]);
  });
});

describe("the Neoplan Skyliner", () => {
  const s = skylinerSpec();
  const ts = trisOf(s);
  const nose = Math.max(...ts.filter((t) => t.material === "body").flatMap((t) => t.p.map((p) => p[0]!)));
  /** The outermost triangle seen along axis `k` (0 the ends, 2 the sides) from side `sd` at the other two coordinates: its material and how far out it is. */
  const seen = (k: 0 | 2, sd: 1 | -1, a: number, y: number): { mat: string; at: number } => {
    let best = { mat: "", at: -Infinity };
    const j = 2 - k;
    for (const t of ts) {
      const [p, q, r] = t.p as [V3, V3, V3];
      const det = (q[j]! - p[j]!) * (r[1] - p[1]) - (r[j]! - p[j]!) * (q[1] - p[1]);
      if (Math.abs(det) < 1e-9) continue;
      const v = ((a - p[j]!) * (r[1] - p[1]) - (r[j]! - p[j]!) * (y - p[1])) / det;
      const w = ((q[j]! - p[j]!) * (y - p[1]) - (a - p[j]!) * (q[1] - p[1])) / det;
      if (v < 0 || w < 0 || v + w > 1) continue;
      const at = sd * (p[k]! + v * (q[k]! - p[k]!) + w * (r[k]! - p[k]!));
      if (at > best.at) best = { mat: t.material!, at };
    }
    return best;
  };
  const side = (sd: 1 | -1, u: number, y: number): string => seen(2, sd, nose - u, y).mat;

  it("cuts its black glazing with two body-coloured ribbons climbing forward", () => {
    for (const sd of [1, -1] as const) {
      // the lower ribbon between the door's black field and the glass behind it
      expect([1.8, 2.1, 2.5].map((u) => side(sd, u, 2.0))).toEqual(["glassDark", "body", "glassDark"]);
      expect([2.1, 2.55, 3.1].map((u) => side(sd, u, 1.5))).toEqual(["glassDark", "body", "glassDark"]);
      // the upper one from the belt over the upper deck's front
      expect([1.6, 2.2, 3.4].map((u) => side(sd, u, 3.1))).toEqual(["glassDark", "body", "glassDark"]);
      expect(side(sd, 5, 2.55)).toBe("body");
      // closed panels over the rear axles
      expect(side(sd, 9.6, 1.9)).toBe("body");
    }
    // the lower glass ends further back on the right, over the middle door
    expect([side(1, 8, 1.5), side(-1, 8, 1.5)]).toEqual(["glassDark", "body"]);
  });

  it("leans its dark upper windscreen back over an upright lower one, a band between them", () => {
    expect([0.8, 1.6, 2.47, 3.1].map((y) => seen(0, 1, 0.1, y).mat)).toEqual(["body", "glass", "body", "glassDark"]);
    const back = (y: number): number => nose - seen(0, 1, 0.1, y).at;
    expect(back(2.3)).toBeLessThan(0.15);
    expect(back(3.6) - back(2.6)).toBeGreaterThan(0.45);
    // the bumper's top edge: low in the middle, a wing at each corner
    expect([seen(0, 1, 0, 1.0).mat, seen(0, 1, 0.95, 1.12).mat, seen(0, 1, -0.95, 1.12).mat]).toEqual(["glassDark", "body", "body"]);
  });

  it("has a tapered rear window over five louvres and lamps in the lower corners", () => {
    const tail = (z: number, y: number): string => seen(0, -1, z, y).mat;
    expect([tail(0.9, 3.55), tail(0.9, 3.0), tail(0.3, 3.0)]).toEqual(["glassDark", "body", "glassDark"]);
    let bands = 0;
    for (let y = 1.5, was = ""; y < 2.45; y += 0.02) { const is = tail(0.5, y); if (is === "grille" && was !== "grille") bands++; was = is; }
    expect(bands).toBe(5);
    expect([tail(1.15, 1.3), tail(-1.15, 1.3), side(1, 13.55, 1.3)]).toEqual(["lampRed", "lampRed", "lampRed"]);
  });

  it("stays within the budget, closed and free of flicker", () => {
    const m = worldBus(s);
    expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(streetBudgetOf(m));
    for (const d of DIRS) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(m.toGlb("test", "vehicle"))).toEqual([]);
  });
});

describe("the Skoda 706 RTO", () => {
  const bus = (livery: string) => {
    const g = parseGlb(worldBus(rtoSpec({ livery })).toGlb("test", "vehicle"));
    return collectTriangles(g.json, g.bin);
  };
  const ts = bus("cedok");
  const pts = (mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p as unknown as V3[]);

  it("has one door, behind the front axle, on the published wheelbase", () => {
    const s = rtoSpec();
    expect(s.axles[1]!.at - s.axles[0]!.at).toBeCloseTo(5.45, 6);
    expect(s.doors).toHaveLength(1);
    expect(s.doors[0]![0]).toBeGreaterThan(s.axles[0]!.at + s.wheelRadius);
    expect(s.doors[0]![1]).toBeLessThan(4);
  });

  it("wraps two panes round the corners at both ends, either side of a post", () => {
    const xs = ts.flatMap((t) => t.p.map((p) => p[0]!));
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    for (const from of [(x: number) => x1 - x, (x: number) => x - x0]) {
      // the end's glass alone: the side windows start further back or further out
      const g = pts("glass").filter(([x, , z]) => from(x!) < 0.9 && Math.abs(z!) < 1.2);
      expect(Math.min(...g.map(([, , z]) => Math.abs(z!)))).toBeGreaterThan(0.03);
      const mid = Math.min(...g.map(([x]) => from(x!)));
      const corner = Math.min(...g.filter(([, , z]) => Math.abs(z!) > 1.1).map(([x]) => from(x!)));
      expect(corner - mid).toBeGreaterThan(0.2);
    }
  });

  it("carries the wide barred grille between pale cheeks, and no lit display", () => {
    const g = pts("grille").map(([, , z]) => z!);
    expect(Math.max(...g) - Math.min(...g)).toBeGreaterThan(1.1);
    expect(ts.some((t) => t.material === "signText")).toBe(false);
    const lamp = pts("lampHead").map(([, , z]) => Math.abs(z!));
    expect(Math.min(...lamp)).toBeGreaterThan(0.7);
  });

  it("changes nothing but colour with the livery, closed and free of flicker", () => {
    const other = bus("csad");
    expect(other.map((t) => t.p)).toEqual(ts.map((t) => t.p));
    for (const d of DIRS) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
    expect(findCoplanarOverlaps(worldBus(rtoSpec()).toGlb("test", "vehicle"))).toEqual([]);
  });
});

describe("the Leyland National", () => {
  const s = leylandNationalSpec();
  const ts = trisOf(s);
  const spans = (mat: string, keep: (p: V3) => boolean) => {
    const pts = ts.filter((t) => t.material === mat && t.p.every((p) => keep(p as V3))).flatMap((t) => t.p as V3[]);
    return [0, 1, 2].map((k) => [Math.min(...pts.map((p) => p[k]!)), Math.max(...pts.map((p) => p[k]!))] as const);
  };

  it("has one deep windscreen across the front, under a dome with three dark panes", () => {
    const [, y, z] = spans("glass", ([x, , w]) => x > 10.82 && Math.abs(w) < 1.2);
    expect(y![1] - y![0]).toBeGreaterThan(1.0);
    expect(z![1] - z![0]).toBeGreaterThan(2.2);
    const dome = (z0: number, z1: number) => ts.some((t) => t.material === "black" && t.p.every((p) => p[0]! > 10.7 && p[1]! > 2.65 && p[2]! > z0 && p[2]! < z1));
    for (const [a, b] of [[-1.25, -0.66], [-0.61, 0.61], [0.66, 1.25]] as const) expect(dome(a, b), `${a}`).toBe(true);
    expect(ts.some((t) => t.material === "black" && t.p.some((p) => p[0]! > 10.7 && p[1]! > 2.7 && Math.abs(Math.abs(p[2]!) - 0.64) < 0.03))).toBe(false);
  });

  it("carries the heating pod at the tail alone, red like the roof, wide and almost level, sloping down forwards", () => {
    const [x, y, z] = spans("body", ([, h]) => h > 3.051);
    expect(x![0]).toBeLessThan(0.45);
    expect(x![1]).toBeLessThan(2.5);
    expect(y![1]).toBeCloseTo(3.25, 2);
    // the top's edges far out and hardly lower than its middle
    expect(spans("body", ([, h]) => h > 3.2)[2]).toEqual([expect.closeTo(-0.97, 2), expect.closeTo(0.97, 2)]);
    expect(z![1]).toBeGreaterThan(0.9);
    expect(spans("white", () => true)[1]![1]).toBeLessThan(1.5);
  });

  it("stacks amber, white and red at the rear corners, the mesh on the driver's side, one door on the other", () => {
    const at = (mat: string, side: number) => spans(mat, ([x, , z]) => x < 0.4 && side * z > 0.8)[1]!;
    for (const side of [-1, 1]) {
      expect(at("lampAmber", side)[0]).toBeGreaterThan(at("lens", side)[1]);
      expect(at("lens", side)[0]).toBeGreaterThan(at("lampRed", side)[1]);
    }
    expect(spans("mesh", () => true)[2]![1]).toBeLessThan(-0.2);
    expect(s.doors).toHaveLength(1);
  });
});

// The Bristol Lodekka (generator/bristolLodekka.ts): its own half cab, bonnet and tail
describe("the Bristol Lodekka", () => {
  const s = lodekkaSpec();
  const L = s.length;
  const ts = trisOf(s);
  const within = (t: { p: number[][] }, x: [number, number], y: [number, number], z: [number, number]) =>
    t.p.every((p) => p[0]! >= x[0] && p[0]! <= x[1] && p[1]! >= y[0] && p[1]! <= y[1] && p[2]! >= z[0] && p[2]! <= z[1]);

  it("has a half cab on the left and an open recess back to the bulkhead on the right, the deck over both", () => {
    const cabFront: [number, number] = [L - 0.6, L];
    expect(ts.some((t) => t.material === "glass" && within(t, cabFront, [1.4, 2.15], [-1.2, -0.05]))).toBe(true);
    // nothing but the mirror stands in the recess
    const recess = ts.filter((t) => !["frame", "glass", "frameSilver"].includes(t.material) && within(t, [L - LODEKKA.bulkhead + 0.05, L], [1.63, LODEKKA.from - 0.02], [0.05, 1.3]));
    expect(recess).toEqual([]);
    const cream = ts.filter((t) => t.material === "cream").flatMap((t) => t.p.map((p) => p[0]!));
    expect(Math.max(...cream)).toBeCloseTo(L - LODEKKA.deck, 1);
    expect(ts.some((t) => t.material === "grille" && t.p.every((p) => p[0]! > L - 0.05))).toBe(true);
  });

  it("cuts the platform through the side and round the tail's right corner only", () => {
    const skin = (z: [number, number]) => ts.filter((t) => t.material === "body" && within(t, [-0.05, 1.3], [0.4, 1.95], z));
    expect(skin([1.0, 1.3])).toEqual([]);
    expect(ts.some((t) => t.material === "body" && t.p.every((p) => p[0]! < 1.3 && p[2]! < -1.0) && Math.min(...t.p.map((p) => p[1]!)) < 1)).toBe(true);
    const tread = ts.filter((t) => t.material === "tread").flatMap((t) => t.p);
    expect(Math.max(...tread.map((p) => p[2]!))).toBeGreaterThan(s.width / 2 - 0.02);
    expect(ts.some((t) => t.material === "frameSilver" && within(t, [0.05, 0.9], [0.4, 1.4], [-0.4, 0.55]))).toBe(true);
  });

  it("is closed and free of flicker, near and far", () => {
    for (const d of DIRS) expect(insideSeen(ts.map((t) => t.p as Tri), d, 0.05), d.join()).toEqual([]);
    for (const m of [worldBus(s), worldBusLod(s)]) expect(findCoplanarOverlaps(m.toGlb("test", "vehicle"))).toEqual([]);
  });
});
