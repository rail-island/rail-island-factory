// The curved ends of a bus (generator/busFace.ts, docs/models/bus-faces.md): the face
// meets the shell without a hole, by height too; the bus keeps its length; a face over a
// door, a side window or a wheel arch is refused; rounded side windows; no lit displays
// on a bus that has none.

import { describe, expect, it } from "vitest";
import { worldBus, worldBusLod, type WorldBusSpec } from "../generator/worldBusKit";
import { highFloor } from "../generator/worldBuses";
import type { BusFace } from "../generator/busFace";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen, type Tri, type V3 } from "./collision";
import { LODEKKA } from "../generator/bristolLodekka";
import { lodekkaSpec } from "../generator/worldBuses2";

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
