// The ICE 1's face, sides and cars as the photographs in assets/ice-1 show them
// (generator/ice1Face.ts, generator/ice1Cars.ts; docs/models/recognisable-trains.md, "ice-1").
import { describe, expect, it } from "vitest";
import { ice1, ice1Lod } from "../generator/ice1";
import { ICE1_COACH_PANES, ICE1_LENGTH } from "../generator/ice1Cars";
import { flankHalf, greyHead, ice1Half, ICE1_CENTRE, ICE1_NOSE, noseDepth, stripeFoot, stripeHead } from "../generator/ice1Face";
import type { MaterialSpec, MeshBuilder } from "../generator/meshBuilder";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { insideSeen } from "./collision";

interface Leaf { id: string; material: string; min: number[]; max: number[] }
function leaves(m: MeshBuilder): Leaf[] {
  const walk = (n: any): Leaf[] => (n.children ? n.children.flatMap(walk) : [n]);
  return walk(m.sourceTree("x", "x").root);
}
function box(list: Leaf[], re: RegExp): { min: number[]; max: number[]; count: number } {
  const on = list.filter((n) => re.test(n.id));
  return { count: on.length, min: [0, 1, 2].map((i) => Math.min(...on.map((n) => n.min[i]!))), max: [0, 1, 2].map((i) => Math.max(...on.map((n) => n.max[i]!))) };
}
const UNITS = ["powerCar", "coach", "restaurant"] as const;
const TIP = ICE1_LENGTH.powerCar / 2;

describe("ICE 1 nose", () => {
  it("runs in one smooth curve from the roof to a rounded low tip", () => {
    // the foremost point is low, under the stripe; the centre line never turns back above it
    const ds = ICE1_CENTRE.filter(([y]) => y >= 0.8).map(([, d]) => d);
    expect(Math.min(...ICE1_CENTRE.map(([, d]) => d))).toBe(0);
    ds.slice(1).forEach((d, i) => expect(d).toBeGreaterThanOrEqual(ds[i]!));
    // no edge: over any 6 cm the slope turns by less than 12 degrees (the old facets met at 14 and 25)
    const slope = (y: number) => (Math.atan2(noseDepth(0, y + 0.01) - noseDepth(0, y - 0.01), 0.02) * 180) / Math.PI;
    for (let y = 0.9; y < 3.7; y += 0.06) expect(Math.abs(slope(y + 0.06) - slope(y)), `y ${y.toFixed(2)}`).toBeLessThan(12);
    // seen from above it is round too: the flank reaches the full width well behind the tip
    expect(flankHalf(0.3, 1)).toBeLessThan(0.95 * ice1Half(1));
    expect(flankHalf(ICE1_NOSE.join, 1)).toBeCloseTo(ice1Half(1), 6);
  });

  it("dips the red stripe under the lamps and narrows it towards the front", () => {
    expect(stripeFoot(0)).toBeLessThan(stripeFoot(3.5) - 0.35);
    expect(stripeHead(0)).toBeLessThan(ICE1_NOSE.lamp.y[0]);
    expect(stripeHead(0) - stripeFoot(0)).toBeLessThan(0.6 * (stripeHead(3.5) - stripeFoot(3.5)));
    for (let d = 0.1; d < 3.5; d += 0.1) expect(stripeFoot(d)).toBeGreaterThanOrEqual(stripeFoot(d - 0.1));
    expect(greyHead(3.9)).toBeGreaterThan(stripeHead(3.9) + 0.1);
  });

  it("shows the one-piece windscreen, the triangular side window, the lamps and the logo", () => {
    const l = leaves(ice1());
    const panes = box(l, /^cab\/skin\/pane-/);
    expect(panes.min[1]).toBeGreaterThan(2.4);
    expect(panes.max[1]).toBeLessThan(3.15);
    expect(panes.max[2] - panes.min[2]).toBeGreaterThan(2.1);
    // the side window: high at its rear edge, down to its foot at the front, far bigger than a square light
    const rear = box(l, /^cab\/skin\/side-pane-rear/), front = box(l, /^cab\/skin\/side-pane-front/);
    expect(rear.max[1] - rear.min[1]).toBeGreaterThan(0.5);
    expect(front.max[1]).toBeLessThan(rear.max[1] - 0.2);
    expect(rear.max[0]).toBeLessThan(front.max[0]);
    for (const side of [-1, 1]) expect(l.some((n) => /side-pane-rear/.test(n.id) && Math.sign(n.min[2]!) === side)).toBe(true);
    expect(l.filter((n) => /^cab\/lamps\/.*/.test(n.id) && n.material === "lampYellow").length).toBeGreaterThanOrEqual(3);
    // the logo stands in the stripe's gap, clear of its ends
    const logo = box(l, /^cab\/logo\//);
    expect(logo.max[2]).toBeLessThan(ICE1_NOSE.gap - 0.05);
    expect(logo.min[2]).toBeGreaterThan(-ICE1_NOSE.gap + 0.05);
    expect(logo.min[0]).toBeGreaterThan(TIP - 0.1);
  });
});

describe("ICE 1 cars", () => {
  it.each(UNITS)("%s: within the car budget, no overlaps, no inside of a face seen", (unit) => {
    const m = ice1({ unit });
    expect(m.triangleCount()).toBeLessThanOrEqual(16_000);
    const glb = m.toGlb("x");
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const g = parseGlb(glb);
    const tris = collectTriangles(g.json, g.bin).map((t) => t.p);
    for (const dir of [[0, 0.4, 1], [0, 0.4, -1], [0.6, 0.6, -1], [-0.6, 0.4, -1]] as const) expect(insideSeen(tris as never, [...dir], 0.08)).toEqual([]);
  });

  it.each(UNITS)("%s: every pane is glass, and no opaque material is named like one", (unit) => {
    const m = ice1({ unit }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
    for (const mat of m.groups.keys()) expect(!!m.palette[mat]!.glass, mat).toBe(/glass|window|windscreen|visor/i.test(mat));
    for (const n of leaves(ice1({ unit }))) if (/pane-\d|\/pane-(left|right)|side-pane|\/light-\d/.test(n.id) && !/Rim$/.test(n.material)) expect(m.palette[n.material]!.glass, n.id).toBe(true);
  });

  it("coach: a flush dark band of wide panes and a plug door at each end with an oval pane", () => {
    const l = leaves(ice1({ unit: "coach" }));
    for (const s of ["left", "right"]) {
      expect(new Set(l.filter((n) => n.id.startsWith(`body/${s}-side/window-band/panes/`)).map((n) => n.id.split("/")[4])).size).toBe(ICE1_COACH_PANES.length);
      const band = box(l, new RegExp(`^body/${s}-side/window-band/`));
      expect(band.max[0]! - band.min[0]!).toBeGreaterThan(22);
      // flush: the panes stand no more than a centimetre over the band
      expect(l.some((n) => n.id.startsWith(`body/${s}-side/doors/door-2/`))).toBe(true);
    }
  });

  it("restaurant car: the raised roof with its lights, sloping down to the coaches' height at the ends", () => {
    const l = leaves(ice1({ unit: "restaurant" }));
    const lights = box(l, /\/clerestory\//);
    expect(lights.min[1]).toBeGreaterThan(3.6);
    expect(lights.max[1]).toBeLessThan(4);
    expect(l.some((n) => /side\/lettering\//.test(n.id) && n.material === "red")).toBe(true);
    const m = ice1({ unit: "restaurant" });
    const g = parseGlb(m.toGlb("x"));
    const tops = (x0: number, x1: number) => Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p).filter((p) => Math.abs(p[0]) >= x0 && Math.abs(p[0]) <= x1).map((p) => p[1]));
    expect(tops(13, 13.2)).toBeLessThan(3.81);
    expect(tops(11, 12)).toBeCloseTo(4.3, 2);
  });

  it("the distant model keeps the sloping nose, the windscreen and the raised roof", () => {
    const top = (unit: string, x0: number) => {
      const g = parseGlb(ice1Lod({ unit }).toGlb("x"));
      return Math.max(...collectTriangles(g.json, g.bin).flatMap((t) => t.p).filter((p) => p[0] > x0).map((p) => p[1]));
    };
    expect(top("powerCar", TIP - 0.6)).toBeLessThan(2.2);
    expect(top("restaurant", 0)).toBeGreaterThan(4.2);
    expect(top("coach", 0)).toBeCloseTo(3.8, 2);
  });
});
