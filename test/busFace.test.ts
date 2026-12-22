// The curved ends of a bus (generator/busFace.ts, docs/models/bus-faces.md): the face
// meets the shell without a hole, by height too; the bus keeps its length; a face over a
// door, a side window or a wheel arch is refused; rounded side windows; no lit displays
// on a bus that has none.

import { describe, expect, it } from "vitest";
import { worldBus, worldBusLod, type WorldBusSpec } from "../generator/worldBusKit";
import { highFloor } from "../generator/worldBuses";
import { rtoSpec } from "../generator/worldBuses3";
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
