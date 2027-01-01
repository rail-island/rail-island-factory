// What tells JR East's E235, and its two subseries from each other (docs/models/jp-emus.md, "The E235";
// generator/jrE235Nose.ts, jrE235Car.ts).

import { describe, expect, it } from "vitest";
import { DESIGNS, designGlb } from "../generator/generate";
import { readTriangles } from "../generator/renderGlbThumb";
import type { Tri } from "../generator/glbTriangles";
import type { MaterialSpec } from "../generator/meshCore";

const ID = "proc-vehicle-jr-e235";
type P = readonly [number, number, number];
const span = (ps: readonly P[], k: 0 | 1 | 2): [number, number] => ps.reduce((r: [number, number], p): [number, number] => [Math.min(r[0], p[k]), Math.max(r[1], p[k])], [Infinity, -Infinity]);
const exterior = (params: Record<string, string>): Tri[] => readTriangles(designGlb(ID, params)).filter((t) => !t.interior);
/** The coupler stands 0.18 m ahead of the face. */
const REACH = 0.18;

/** What each livery's photographed unit has: the halftone's upper colour and its span, the electric coupler. */
const UNITS = [
  { livery: "yamanote", dots: "field", top: 1.935, foot: 1.452, electric: false },
  { livery: "yokosuka", dots: "field", top: 1.83, foot: 1.36, electric: true },
];

for (const unit of UNITS) describe(`the E235's driving end, ${unit.livery}`, () => {
  const tris = exterior({ unit: "endCar", livery: unit.livery });
  const face = span(tris.flatMap((t) => t.p as unknown as P[]), 0)[1] - REACH;
  /** A material's triangles as points [d behind the face, height, side], over the first `to` metres. */
  const points = (mat: string, to = 1.2): P[] => tris.filter((t) => t.material === mat).flatMap((t) => t.p.map((p): P => [face - p[0], p[1], p[2]])).filter((p) => p[0] < to);

  it("sets a flat panel deep in a frame of one width with round corners", () => {
    const pane = points("screenGlass"), frame = points("frame", 0.005);
    expect(span(pane, 0)[1] - span(pane, 0)[0]).toBeLessThan(0.002);
    expect(span(pane, 0)[0]).toBeGreaterThan(0.09);
    // the frame's front runs right round: as wide over the panel as beside it
    const black = points("cabMask", 0.2);
    const side = 1.475 - span(black, 2)[1], head = 3.622 - span(black, 1)[1];
    expect(side).toBeCloseTo(0.085, 2);
    expect(head).toBeCloseTo(0.082, 2);
    expect(span(frame, 1)[1]).toBeGreaterThan(3.55);
    // both of the panel's upper corners are round, and the frame's with them
    expect(span(black.filter((p) => p[1] > 3.535), 2)[1]).toBeLessThan(1.05);
    expect(span(frame.filter((p) => p[1] > 3.56), 2)[1]).toBeLessThan(1.2);
  });

  it("turns the frame's front into the chin on a wide arc, the chin sweeping back to the hem's corner", () => {
    const frame = points("frame", 0.52), front = frame.filter((p) => p[0] < 0.002);
    // measured on set 09 and F-12: the front's outer edge, [half width, y]
    for (const [z, y] of [[1.14, 1.16], [1.21, 1.205], [1.288, 1.278], [1.34, 1.367], [1.373, 1.457]] as const) for (const s of [1, -1]) {
      const r = Math.hypot(z - 0.9, 1.6 - y), a = Math.atan2(z - 0.9, 1.6 - y);
      const near = front.filter((p) => p[1] < 1.6 && Math.abs(Math.atan2(s * p[2] - 0.9, 1.6 - p[1]) - a) < 0.13).map((p) => Math.hypot(s * p[2] - 0.9, 1.6 - p[1]));
      expect(Math.abs(Math.max(...near) - r), `${z} ${y}`).toBeLessThan(0.025);
    }
    // once the chin stood square to the front: its corner at the hem was as far forward as its middle
    const hem = frame.filter((p) => p[1] < 0.95), corner = hem.filter((p) => Math.abs(p[2]) > 1.34), middle = hem.filter((p) => Math.abs(p[2]) < 0.9);
    expect(span(corner, 0)[0]).toBeGreaterThan(0.45);
    expect(span(middle, 0)[0]).toBeGreaterThan(0.1);
    expect(span(middle, 0)[0]).toBeLessThan(0.14);
  });

  it("shows a lit sign between square white lamps, red bars beside it", () => {
    const sign = points("ledWhite", 0.2).filter((p) => p[1] > 3.2), head = points("lampHead", 0.2), tail = points("lampRed", 0.2);
    expect(span(sign, 2)[1] - span(sign, 2)[0]).toBeGreaterThan(0.9);
    expect(sign.length).toBeGreaterThan(300);
    for (const s of [1, -1]) {
      const lamp = head.filter((p) => p[2] * s > 0), bar = tail.filter((p) => p[2] * s > 0);
      const [z0, z1] = span(lamp, 2), [y0, y1] = span(lamp, 1);
      expect(z1 - z0).toBeCloseTo(0.1, 2);
      expect(y1 - y0).toBeCloseTo(0.1, 2);
      expect((z0 + z1) / 2).toBeCloseTo(s * 0.93, 2);
      expect(span(bar, 1)[1] - span(bar, 1)[0]).toBeGreaterThan(1.8 * (span(bar, 2)[1] - span(bar, 2)[0]));
    }
    expect(span(sign, 1)[1]).toBeLessThan(3.47);
  });

  it("grades the halftone: squares growing down to a checker, then shrinking", () => {
    const sizes = new Map<number, number>(), ground = points(unit.dots, 0.2);
    expect(ground.length).toBeGreaterThan(0);
    for (const t of tris) {
      const ps = t.p.map((p): P => [face - p[0], p[1], p[2]]);
      if (ps.some((p) => Math.abs(p[0] - 0.106) > 0.002 || p[1] > unit.top + 0.001 || p[1] < unit.foot - 0.001)) continue;
      const [y0, y1] = span(ps, 1);
      if (y1 - y0 < 0.05) sizes.set(Math.round(((y0 + y1) / 2) * 1000), y1 - y0);
    }
    const rows = [...sizes].sort((a, b) => b[0] - a[0]).map((r) => r[1]);
    expect(rows).toHaveLength(14);
    expect(rows[6]!).toBeGreaterThan(2.5 * rows[0]!);
    expect(rows[7]!).toBeGreaterThan(2.5 * rows[13]!);
  });

  it("hangs its subseries' gear under the chin", () => {
    // only the 1000 subseries has the electric coupler, its plough open in the middle
    const gear = points("case", 0.3).filter((p) => Math.abs(p[2]) < 0.3);
    expect(gear.length > 0).toBe(unit.electric);
    const across = tris.filter((t) => t.material === "skirtG" && Math.min(...t.p.map((p) => p[2])) < 0.01 && Math.max(...t.p.map((p) => p[2])) > -0.01);
    expect(across.length > 0).toBe(!unit.electric);
  });

  it("rounds the side windows' corners and keeps the one behind the first door narrow", () => {
    const glass = points("glass", 8).filter((p) => p[2] > 1.47 && p[0] > 5 && p[0] < 7);
    const [d0, d1] = span(glass, 0), [, y1] = span(glass, 1);
    expect(d1 - d0).toBeLessThan(0.75);
    const top = span(glass.filter((p) => p[1] > y1 - 0.003), 0);
    expect(top[1] - top[0]).toBeLessThan(d1 - d0 - 0.2);
  });
});

describe("the E235's cars", () => {
  it("rounds the air conditioner's fan housing off toward the cab", () => {
    for (const unit of ["endCar", "middleCar"]) {
      const dome = exterior({ unit }).filter((t) => t.material === "hoodDome").flatMap((t) => t.p as unknown as P[]);
      const [x0, x1] = span(dome, 0), at = (x: number): number => Math.max(...dome.filter((p) => Math.abs(p[0] - x) < 0.01).map((p) => p[1]));
      // high where it meets the casing, down on the roof at its tip
      expect(Math.max(at(x0), at(x1)) - Math.min(at(x0), at(x1)), unit).toBeGreaterThan(0.3);
      expect(span(dome, 1)[1], unit).toBeGreaterThan(3.95);
    }
  });

  it("marks every pane as glass and names no opaque paint after one", () => {
    for (const livery of ["yamanote", "yokosuka"]) for (const unit of ["endCar", "middleCar"]) {
      const model = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, MaterialSpec> };
      for (const mat of model.groups.keys()) if (/glass|windscreen|window|visor|screen/i.test(mat) && !mat.startsWith("interior")) expect(model.palette[mat]!.glass, `${unit} ${mat}`).toBe(true);
      expect(model.groups.has("glass"), `${unit} glass`).toBe(true);
    }
  });

  it("puts both faces on the train, each livery with its own", () => {
    for (const unit of UNITS) {
      const tris = exterior({ unit: "train", cars: "4", livery: unit.livery });
      const x = tris.filter((t) => t.material === "screenGlass").flatMap((t) => t.p as unknown as P[]);
      expect(span(x, 0)[1] - span(x, 0)[0]).toBeGreaterThan(79);
      expect(tris.some((t) => t.material === "cream")).toBe(unit.electric);
    }
  });
});
