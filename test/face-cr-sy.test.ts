import { describe, expect, it } from "vitest";
import { SY_NUMBER, sySpec } from "../generator/cnSy";
import { CYL, VALVE } from "../generator/cnSyParts";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { glbStats } from "../generator/glbStats";
import { readTriangles } from "../generator/renderGlbThumb";
import { crSy, crSyLod } from "../generator/worldSteamLocos";

// What the photographs of SY 1702 show and the earlier model did not (docs/models/china-locos.md, "The SY's body").

const ENGINE = 13.1, TENDER = 8.54;
type Tri = { mat: string; p: Array<[number, number, number]> };
/** The model's triangles in source metres from the front coupler face (x rearward), in the pose at rest. */
const trisOf = (unit: string, length: number): Tri[] =>
  readTriangles(Buffer.from(crSy({ unit }).toGlb("sy"))).map((t) => ({ mat: t.material ?? "", p: t.p.map((q): [number, number, number] => [length / 2 - q[0]!, q[1]!, q[2]!]) }));
const mid = (t: Tri): number[] => [0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3);
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string) =>
  ts.filter((t) => { const c = mid(t); return (!mat || t.mat === mat) && c[0]! > x[0] && c[0]! < x[1] && c[1]! > y[0] && c[1]! < y[1] && c[2]! > z[0] && c[2]! < z[1]; });
const side = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
const span = (ts: Tri[], k: 0 | 1 | 2): [number, number] => { const v = ts.flatMap((t) => t.p).map((p) => p[k]); return [Math.min(...v), Math.max(...v)]; };
/** Whether a ray across the engine at (x, y) meets anything between the planes |z| = a and b of side s. */
const filled = (ts: Tri[], s: number, x: number, y: number, a: number, b: number): boolean => ts.some((t) => {
  const f = (p: readonly number[], q: readonly number[]): number => (q[0]! - p[0]!) * (y - p[1]!) - (q[1]! - p[1]!) * (x - p[0]!);
  const [p, q, r] = t.p, [u, v, w] = [f(p!, q!), f(q!, r!), f(r!, p!)];
  const z = mid(t)[2]! * s;
  return z > a && z < b && ((u > 0 && v > 0 && w > 0) || (u < 0 && v < 0 && w < 0));
});

const eng = trisOf("locomotive", ENGINE), ten = trisOf("tender", TENDER);

describe("the CR SY's face and sides", () => {
  it("hangs the number plate on a bracket below the headlamp, clear of the door", () => {
    const rim = span(eng.filter((t) => t.mat === "lampRim" && mid(t)[1]! > 2.5), 1);
    const plate = span(eng.filter((t) => t.mat === "plate" && mid(t)[0]! < 1), 1);
    expect(rim[0] - plate[1]).toBeGreaterThan(0.05);
    expect(span(eng.filter((t) => t.mat === "plate" && mid(t)[0]! < 1), 0)[1]).toBeLessThan(1.0);
    expect(within(eng, [0.8, 0.893], plate, [-0.3, 0.3], "plateText").length).toBeGreaterThan(30);
    expect(SY_NUMBER).toBe("1702");
  });

  it("bolts the smokebox front round its rim", () => {
    const bolts = within(eng, [1.4, 1.472], [1.7, 3.6], [-0.9, 0.9], "seam").filter((t) => { const c = mid(t); return Math.hypot(c[1]! - 2.67, c[2]!) > 0.8; });
    expect(new Set(bolts.map((t) => { const c = mid(t); return Math.floor((Math.atan2(c[1]! - 2.67, c[2]!) + Math.PI) / (Math.PI / 12)); })).size).toBeGreaterThan(20);
  });

  it("carries a shallow beam with a round marker and a yellow reflector each side over a slotted pilot narrowing upward", () => {
    for (const s of [-1, 1]) {
      const [y0, y1] = span(within(eng, [0.55, 1.2], [0.6, 1.2], side(s, 1.0, 1.4), "beam"), 1);
      expect(y1 - y0).toBeLessThan(0.3);
      expect(within(eng, [0.5, 0.62], [0.8, 1.05], side(s, 0.7, 0.95), "marker").length).toBeGreaterThan(5);
      expect(within(eng, [0.55, 0.85], [0.85, 1.1], side(s, 1.15, 1.4), "yellow").length).toBeGreaterThan(3);
    }
    const bars = eng.filter((t) => t.mat === "pilot");
    const half = (a: number, b: number): number => Math.max(...bars.flatMap((t) => t.p).filter((p) => p[1] > a && p[1] < b && p[0] < 0.49).map((p) => p[2]));
    expect(half(0.05, 0.2)).toBeGreaterThan(half(0.28, 0.32) + 0.05);
    expect(within(eng, [0.2, 0.7], [0.15, 0.55], [-0.8, 0.8], "dark").length).toBeGreaterThan(10);
  });

  it("stands a valve chest over a bigger cylinder, filling the side nearly to the running board", () => {
    for (const s of [-1, 1]) {
      // the two front covers, one over the other: the piston valve's reaches up, the cylinder's further down
      const covers = span(within(eng, [1.7, 1.96], [0.3, 1.65], side(s, 0.9, 1.5), "black"), 1);
      expect(CYL.y - covers[0]).toBeGreaterThan(covers[1] - VALVE.y + 0.08);
      expect(covers[1]).toBeGreaterThan(1.55);
      for (const y of [0.5, 0.9, 1.25]) expect(filled(eng, s, 2.5, y, 1.1, 1.55), `cylinder open at ${y}`).toBe(true);
    }
  });

  it("leaves the bar frames open above and between the drivers", () => {
    // no slab under the boiler between the frames' top rail and the barrel, nor low between the wheels
    for (const s of [-1, 1]) for (const [x, y] of [[8.6, 1.5], [5.0, 1.45], [5.96, 0.2]] as const) expect(filled(eng, s, x, y, 0, 0.66), `closed at ${x}, ${y}`).toBe(false);
  });

  it("dresses the boiler with pipes, pumps and fittings, two round-topped domes on it", () => {
    for (const s of [-1, 1]) expect(within(eng, [3.2, 10.8], [2.2, 3.6], side(s, 0.3, 1.2), "pipe").length).toBeGreaterThan(100);
    expect(within(eng, [6.3, 7.3], [1.5, 2.9], [1.0, 1.5], "fitting").length).toBeGreaterThan(100);
    expect(within(eng, [3.4, 7.2], [1.94, 2.6], [-1.4, -0.9]).length).toBeGreaterThan(100);
    for (const [x, r, top] of [[5.08, 0.37, 4.23], [6.5, 0.5, 4.27]] as const) {
      const at = (y0: number, y1: number): number => Math.max(0, ...within(eng, [x - 0.6, x + 0.6], [3.5, 4.4], [-0.6, 0.6], "paint").flatMap((t) => t.p).filter((p) => p[1] > y0 && p[1] < y1).map((p) => Math.hypot(p[0] - x, p[2])));
      expect(at(top - 0.4, top - 0.15)).toBeCloseTo(r, 1);
      expect(at(top - 0.01, top + 0.01)).toBeLessThan(r * 0.6);
    }
  });

  it("slopes the tender's side tanks down behind the coal box, the rear tank narrower and higher", () => {
    const top = (x: number): number => Math.max(...ten.filter((t) => t.mat === "paint").flatMap((t) => t.p).filter((p) => Math.abs(p[2]) > 1.45 && Math.abs(p[0] - x) < 0.1).map((p) => p[1]));
    expect(top(5.0) - top(7.42)).toBeGreaterThan(0.25);
    expect(span(within(ten, [7.8, 7.9], [2.4, 2.8], [-1.5, 1.5], "paint"), 2)[1]).toBeLessThan(1.2);
  });

  it("keeps the published length over the pair and the wheelbase, centred across", () => {
    expect(ENGINE + span(ten, 0)[1] - span(eng, 0)[0]).toBeCloseTo(21.643, 1);
    const xs = sySpec("locomotive").gear.wheels.map((w) => w.x);
    expect(Math.abs(Math.max(...xs) - Math.min(...xs) - 9.55)).toBeLessThan(0.02);
    for (const ts of [eng, ten]) { const [a, b] = span(ts, 2); expect(Math.abs(a + b)).toBeLessThan(1e-5); }
  });

  it("stays inside the triangle budgets without faces on faces", () => {
    for (const unit of ["locomotive", "tender"]) {
      const m = crSy({ unit });
      expect(m.triangleCount()).toBeLessThanOrEqual(16000);
      expect(crSyLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
      expect(findCoplanarOverlaps(m.toGlb("sy"))).toEqual([]);
    }
  });

  it("turns its wheels, rods and valve gear without faces on faces, every wheel on the rail", () => {
    const glb = crSy({ unit: "locomotive" }).toGlb("sy", "vehicle");
    const n = sampleCount(glb);
    expect(n).toBeGreaterThan(24);
    for (let k = 0; k < n; k += 3) {
      const posed = poseGlb(glb, k);
      expect(findCoplanarOverlaps(posed), `sample ${k}`).toEqual([]);
      expect(glbStats(posed).min[1], `sample ${k}`).toBeGreaterThan(-0.012);
    }
  });
});
