// The Namo Bharat's front as its photographs show it (assets/ncrtc-namo-bharat/SOURCES.md, docs/models/india-trains.md).
import { describe, expect, it } from "vitest";
import { DESIGNS, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { BODY, CHART, FRONT, JOIN } from "../generator/inNamoBharatNose";
import { DOOR_Y, END_DOORS, MID_DOORS } from "../generator/inNamoBharatCar";

const design = DESIGNS.get("proc-vehicle-ncrtc-namo-bharat")!;
const trisOf = (unit: string) => { const g = parseGlb(toGlb(design.id, design.build({ unit }))); return collectTriangles(g.json, g.bin); };
const end = trisOf("endCar");
const tip = Math.max(...end.flatMap((t) => t.p.map((p) => p[0])));
/** The corners of a material as [metres behind the crossing of the outlines, y, z]. */
const corners = (mat: string) => end.filter((t) => t.material === mat).flatMap((t) => t.p.map((p) => [tip - p[0] + FRONT, p[1], p[2]] as const));
const span = (v: number[]) => [Math.min(...v), Math.max(...v)] as const;

describe("the Namo Bharat's face", () => {
  it("narrows from the seam to a blunt, rounded coupler cover", () => {
    expect(CHART.point(2, JOIN)[2]).toBeCloseTo(BODY.W, 2);
    expect(CHART.point(2, 0.86)[2]).toBeLessThan(1.1);
    // the front stands steep below the lamps and lies back over them
    const top = (d: number): number => CHART.point(0, d)[1];
    expect(top(0.6) - top(FRONT)).toBeGreaterThan(0.65);
    expect((top(2.4) - top(1.2)) / 1.2).toBeLessThan(1.05);
    // the cover's joint runs round it on both sides
    const joint = corners("coverSeam").filter(([d]) => d < 1.2);
    expect(span(joint.map((p) => p[2]))[1]).toBeGreaterThan(0.95);
    expect(span(joint.map((p) => p[1]))[0]).toBeLessThan(0.65);
    expect(span(joint.map((p) => p[1]))[1]).toBeGreaterThan(1.7);
  });

  it("has a slanted lamp unit on each side, apart from the windscreen", () => {
    const rim = corners("lampRim").filter((p) => p[2] > 0), black = corners("screenBlack");
    const [low, high] = span(rim.map((p) => p[1]));
    expect(high - low).toBeGreaterThan(0.4);
    // the point toward the centre is its lowest and foremost, the rear point its outermost
    const front = rim.reduce((a, b) => (b[0] < a[0] ? b : a)), rear = rim.reduce((a, b) => (b[0] > a[0] ? b : a));
    expect(rear[2] - front[2]).toBeGreaterThan(0.4);
    expect(rear[1] - front[1]).toBeGreaterThan(0.4);
    for (const [, y, z] of rim) {
      const pane = black.filter((p) => Math.abs(p[1] - y) < 0.1).map((p) => Math.abs(p[2]));
      if (pane.length) expect(z).toBeGreaterThan(Math.max(...pane) - 0.02);
    }
  });

  it("carries an open red chevron, its point forward", () => {
    const red = end.filter((t) => t.material === "red" && t.p.every((p) => p[2] > 0 && tip - p[0] + FRONT < JOIN - 0.05));
    const inside = (d: number, y: number): boolean => red.some((t) => {
      const q = t.p.map((p) => [tip - p[0] + FRONT, p[1]] as const);
      const w = [0, 1, 2].map((i) => { const a = q[i]!, b = q[(i + 1) % 3]!; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (d - a[0]); });
      return w.every((v) => v >= 0) || w.every((v) => v <= 0);
    });
    expect(inside(1.35, 1.62)).toBe(true); // the point
    expect(inside(2.4, 2.68)).toBe(true); // the arm up to the camera
    expect(inside(2.4, 1.8)).toBe(true); // the arm back to the line under the windows
    expect(inside(2.4, 2.2)).toBe(false); // silver between them
    expect(inside(2.75, 2.4)).toBe(false);
  });

  it("gives each unit its own three doors a side, as wide apart as photographed", () => {
    for (const doors of [END_DOORS, MID_DOORS]) {
      expect(doors).toHaveLength(3);
      expect(doors[1]![0] - doors[0]![0]).toBeCloseTo(7.17, 2);
      expect(doors[2]![0] - doors[1]![0]).toBeCloseTo(7.17, 2);
    }
    expect(DOOR_Y[1] - DOOR_Y[0]).toBeCloseTo(2.2, 1);
    expect(trisOf("middleCar").some((t) => t.material === "screenGlass")).toBe(false);
  });
});
