// The curved ends of a bus (generator/busFace.ts, docs/models/bus-faces.md): the face
// meets the shell without a hole, by height too; the bus keeps its length; a face over a
// door, a side window or a wheel arch is refused; rounded side windows; no lit displays
// on a bus that has none.

import { describe, expect, it } from "vitest";
import { worldBus, worldBusLod, type WorldBusSpec } from "../generator/worldBusKit";
import { highFloor, leylandNationalSpec } from "../generator/worldBuses";
import type { BusFace } from "../generator/busFace";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen, type Tri, type V3 } from "./collision";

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
