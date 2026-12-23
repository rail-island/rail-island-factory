// RMS Olympic (generator/rmsOlympic.ts) as the photographs of 1911 show her: white from the C deck
// up and along the forecastle to the stem, three open or windowed tiers under the boat deck, the
// curved bridge front with its wing cabs over the side, four broad funnels.

import { describe, expect, it } from "vitest";
import { shipOlympic, shipOlympicLod } from "../generator/worldShipsPassenger";
import { designGlb, toGlb } from "../generator/generate";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";

const { json, bin } = parseGlb(designGlb("proc-vehicle-ship-olympic"));
const TRIS = collectTriangles(json, bin);
const LOW = parseGlb(toGlb("lod", shipOlympicLod()));
const LOD = collectTriangles(LOW.json, LOW.bin);

type Range = readonly [number, number];
const span = (tris: readonly Tri[], k: number): Range => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [Math.min(...v), Math.max(...v)]; };

/** The first material met looking inboard from `side` at u metres from the stern and height y. */
function seen(u: number, y: number, side: number): { mat: string; z: number } {
  const x = u - 134.5;
  let best = { mat: "", z: -Infinity };
  for (const t of TRIS) {
    const [a, b, c] = t.p;
    const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(d) < 1e-9) continue;
    const v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d;
    const w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
    if (v < 0 || w < 0 || v + w > 1) continue;
    const z = side * (a[2] + v * (b[2] - a[2]) + w * (c[2] - a[2]));
    if (z > best.z) best = { mat: t.material!, z };
  }
  return best;
}
const SIDES = [1, -1] as const;

describe("RMS Olympic's looks", () => {
  it("spends most of a big ship's budget, with a distant model that keeps her colours", () => {
    const n = shipOlympic().triangleCount();
    expect(n).toBeGreaterThan(16_000);
    expect(n).toBeLessThanOrEqual(25_000);
    expect(shipOlympicLod().triangleCount()).toBeLessThanOrEqual(100);
    for (const mat of ["bottom", "hull", "house", "shade", "funnel", "black", "mast"]) expect(LOD.some((t) => t.material === mat), mat).toBe(true);
  });

  it("keeps her length and height in both levels of detail", () => {
    for (const tris of [TRIS, LOD]) {
      expect(span(tris, 0)[0]).toBeCloseTo(-134.5, 3);
      expect(span(tris, 0)[1]).toBeCloseTo(134.5, 3);
      expect(span(tris, 1)[0]).toBeCloseTo(0, 4);
      expect(span(tris, 1)[1]).toBeCloseTo(70.014, 3);
    }
  });

  it("carries the white along the forecastle to the stem and round the poop, black under it", () => {
    for (const s of SIDES) {
      for (const [u, y] of [[232.7, 24.2], [250, 25.2], [262.6, 26], [267, 26.4], [12, 24.1], [27, 23.8], [140, 23.9]] as const) expect(seen(u, y, s).mat, `white at ${u}, side ${s}`).toBe("house");
      for (const [u, y] of [[232.7, 21], [250, 20.5], [267, 22.6], [27, 19.8], [140, 18], [222, 20]] as const) expect(seen(u, y, s).mat, `black at ${u}, side ${s}`).toBe("hull");
    }
  });

  it("stacks the windowed B deck, the open A deck promenade and the boat deck over the white side", () => {
    for (const s of SIDES) {
      // the promenade: a shaded wall far inside the side, between two white bands
      for (const u of [80.6, 118, 160, 190.5]) {
        const wall = seen(u, 28, s);
        const screen = seen(u, 26.3, s);
        expect(wall.mat, `promenade at ${u}`).toBe("shade");
        expect(screen.mat, `screen at ${u}`).toBe("house");
        expect(screen.z - wall.z, `promenade at ${u}`).toBeGreaterThan(2);
      }
      // the B deck: windows amidships, open aft and at the forward corner
      const panes = Array.from({ length: 300 }, (_, k) => seen(100 + k * 0.3, 25.1, s).mat);
      expect(panes.filter((m) => m === "glass").length).toBeGreaterThan(90);
      expect(panes.filter((m) => m === "house").length).toBeGreaterThan(90);
      for (const u of [70, 85, 202.3]) expect(seen(u, 25.2, s).mat, `B deck open at ${u}`).toBe("shade");
    }
  });

  it("faces the foredeck with curved decks, a glazed bridge and wing cabs over the ship's side", () => {
    const front = (y0: number, y1: number): Tri[] => TRIS.filter((t) => t.material === "house" && t.p.every((p) => p[0] > 76 && p[0] < 79 && p[1] > y0 && p[1] < y1));
    for (const [y0, y1] of [[25.8, 27.5], [28.9, 30.8]] as const) {
      const band = front(y0, y1);
      const middle = span(band.filter((t) => t.p.every((p) => Math.abs(p[2]) < 2.5)), 0)[1];
      const corner = span(band.filter((t) => t.p.every((p) => Math.abs(p[2]) > 10)), 0)[1];
      expect(middle - corner, `band at ${y0}`).toBeGreaterThan(0.4);
    }
    expect(TRIS.some((t) => t.material === "dim" && t.p.every((p) => p[0] > 74 && p[1] > 25.6 && p[1] < 29.3))).toBe(true);
    const cabs = TRIS.filter((t) => t.material === "house" && t.p.every((p) => p[0] > 72 && p[1] > 28.7 && Math.abs(p[2]) > 11.6));
    expect(span(cabs, 2)[1]).toBeCloseTo(14.13, 2);
    expect(span(cabs, 2)[0]).toBeCloseTo(-14.13, 2);
    expect(span(cabs, 1)[1]).toBeGreaterThan(31.5);
  });

  it("stands four broad raked funnels with black tops, smoke from all but the dummy", () => {
    for (const u of [85, 122, 156, 192]) {
      const x = u - 134.5;
      const of = (mat: string): Tri[] => TRIS.filter((t) => t.material === mat && t.p.every((p) => Math.abs(p[0] - x) < 8 && p[1] > 32));
      const buff = of("funnel").filter((t) => t.p.every((p) => Math.abs(p[0] - x) < 8));
      expect(span(buff, 2)[1] - span(buff, 2)[0], `breadth at ${u}`).toBeGreaterThan(6.2);
      const top = of("black").filter((t) => t.p.some((p) => Math.abs(p[2]) > 1));
      expect(span(top, 1)[1]).toBeCloseTo(53.2, 1);
      expect(span(top, 1)[1] - span(top, 1)[0]).toBeGreaterThan(7);
    }
    expect(shipOlympic().emitters().filter((e) => e.kind === "smoke")).toHaveLength(3);
  });

  it("hangs eight boats a side and turns three screws", () => {
    for (const s of SIDES) {
      for (const u of [70.5, 80.8, 91, 101.3, 168.5, 178.5, 188.5, 198.6]) expect(["white", "cover"], `boat at ${u}`).toContain(seen(u, 30.8, s).mat);
    }
    expect(shipOlympic().rig?.water?.churn.filter((c) => c.kind === "screw")).toHaveLength(3);
  });
});
