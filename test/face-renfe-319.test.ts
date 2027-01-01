// What makes the Renfe 319 recognisable (docs/models/spain-trains.md): 319.254 and 319.310, each as photographed.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { renfe319 } from "../generator/es319";

const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(renfe319({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], mat: string) => ts.filter((t) => t.material === mat).flatMap((t) => t.p);
const span = (ps: readonly (readonly number[])[], k: number): [number, number] => [Math.min(...ps.map((p) => p[k]!)), Math.max(...ps.map((p) => p[k]!))];
const both = [["mercancias", tris("mercancias")], ["estrella", tris("estrella")]] as const;

describe("the Renfe 319", () => {
  it.each(both)("%s carries a small twin headlight in a frame that stands out over the windscreens", (_, ts) => {
    for (const e of [-1, 1]) {
      const lamps = points(ts, "lampHead").filter((p) => p[0]! * e > 9 && p[1]! > 3.95);
      const [z0, z1] = span(lamps, 2), [y0, y1] = span(lamps, 1);
      expect(z1 - z0).toBeGreaterThan(0.38);
      expect(z1 - z0).toBeLessThan(0.48);
      expect(y1 - y0).toBeLessThan(0.2);
      // the box's underside, a step out from the leaning face
      const [x0, x1] = span(points(ts, "boxShade").map((p) => [p[0]! * e]).filter((p) => p[0]! > 0), 0);
      expect(x1 - x0).toBeGreaterThan(0.07);
    }
  });
  it.each(both)("%s overhangs a deep beam plate with its yellow face", (_, ts) => {
    for (const e of [-1, 1]) {
      const face = Math.max(...points(ts, "yellow").filter((p) => p[1]! < 1.9).map((p) => p[0]! * e));
      const plate = points(ts, "lower").filter((p) => p[0]! * e > 9.1 && p[1]! < 1.4);
      expect(face - Math.max(...plate.map((p) => p[0]! * e))).toBeGreaterThan(0.25);
      expect(Math.min(...plate.map((p) => p[1]!))).toBeLessThan(0.35);
      const plough = points(ts, "plough").filter((p) => p[0]! * e > 0);
      // its peak in the middle, its keel ahead of its ends
      expect(Math.max(...plough.filter((p) => Math.abs(p[2]!) < 0.05).map((p) => p[1]!))).toBeGreaterThan(0.75);
      expect(Math.max(...plough.filter((p) => Math.abs(p[2]!) > 1.1).map((p) => p[1]!))).toBeLessThan(0.5);
    }
  });
  it.each(both)("%s breaks its mark by a slanted arrow, not by level bars", (_, ts) => {
    const mark = ts.filter((t) => t.material === "logoBlue" && t.p.every((p) => p[0]! > 9.3));
    const area = mark.reduce((s, t) => {
      const [a, b, c] = t.p as unknown as [number[], number[], number[]];
      return s + Math.abs((b[1]! - a[1]!) * (c[2]! - a[2]!) - (c[1]! - a[1]!) * (b[2]! - a[2]!)) / 2;
    }, 0);
    const r = 0.28;
    expect(area / (Math.PI * r * r)).toBeGreaterThan(0.45);
    expect(area / (Math.PI * r * r)).toBeLessThan(0.75);
    // seen from the front the upper half's blue lies to the viewer's right (-z at the +x end)
    const upper = mark.flatMap((t) => t.p).filter((p) => p[1]! > 2.35);
    expect(Math.min(...upper.map((p) => p[2]!))).toBeLessThan(-0.25);
    const ink = points(ts, "ink").filter((p) => p[0]! > 9.3);
    const [z0, z1] = span(ink, 2);
    expect(z1 - z0).toBeGreaterThan(0.95);
  });
  it("ribs 319.310's number panel and shades its windscreens; 319.254's panel is flat", () => {
    const [mercancias, estrella] = [both[0][1], both[1][1]];
    expect(points(estrella, "rib").length).toBeGreaterThan(100);
    expect(points(estrella, "sunscreen").length).toBeGreaterThan(0);
    expect(points(mercancias, "rib")).toHaveLength(0);
    expect(points(mercancias, "sunscreen")).toHaveLength(0);
  });
  it.each(both)("%s keeps the intake behind the -x cab, the louvres before the +x cab, and a tank as wide as the body", (_, ts) => {
    const fins = span(points(ts, "intakeFin"), 0), slats = span(points(ts, "slat"), 0), tank = points(ts, "tank");
    expect(fins[1]).toBeLessThan(-4);
    expect(slats[0]).toBeGreaterThan(3.5);
    expect(span(tank, 2)[1]).toBeGreaterThan(1.38);
    expect(span(tank, 1)[1] - span(tank, 1)[0]).toBeGreaterThan(0.85);
  });
});
