import { describe, expect, it } from "vitest";
import { jsSpec } from "../generator/cnJs";
import type { MeshBuilder } from "../generator/meshBuilder";
import { crJs, crJsLod } from "../generator/worldSteamLocos";

// What the JS's photographs show and the earlier model did not (docs/models/china-locos.md, "The CR JS's body").

const ENGINE = 14, TENDER = 9.37;
type Tri = { mat: string; p: Array<[number, number, number]> };

/** The model's triangles in source metres from the front coupler face (x rearward), by material, in the pose at rest. */
function trisOf(m: MeshBuilder, length: number): Tri[] {
  const glb = Buffer.from(m.toGlb("js"));
  const len = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + len).toString("utf8"));
  const bin = glb.subarray(28 + len);
  const read = (i: number): number[] => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const size = a.componentType === 5126 || a.componentType === 5125 ? 4 : 2, n = a.type === "VEC3" ? 3 : 1;
    return Array.from({ length: a.count * n }, (_, k) => {
      const o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + Math.floor(k / n) * (v.byteStride ?? n * size) + (k % n) * size;
      return a.componentType === 5126 ? bin.readFloatLE(o) : size === 4 ? bin.readUInt32LE(o) : bin.readUInt16LE(o);
    });
  };
  const out: Tri[] = [];
  const walk = (i: number, at: readonly number[]): void => {
    const node = json.nodes[i];
    const o = [0, 1, 2].map((k) => at[k]! + (node.translation?.[k] ?? 0));
    if (node.mesh !== undefined) for (const pr of json.meshes[node.mesh].primitives) {
      const pos = read(pr.attributes.POSITION);
      const idx = pr.indices === undefined ? pos.slice(0, pos.length / 3).map((_, k) => k) : read(pr.indices);
      for (let k = 0; k + 2 < idx.length; k += 3) out.push({ mat: json.materials[pr.material].name, p: [0, 1, 2].map((j): [number, number, number] => { const q = idx[k + j]! * 3; return [length / 2 - pos[q]! - o[0]!, pos[q + 1]! + o[1]!, pos[q + 2]! + o[2]!]; }) });
    }
    for (const c of node.children ?? []) walk(c, o);
  };
  for (const n of json.scenes[json.scene ?? 0].nodes) walk(n, [0, 0, 0]);
  return out;
}
const mid = (t: Tri): number[] => [0, 1, 2].map((k) => (t.p[0]![k]! + t.p[1]![k]! + t.p[2]![k]!) / 3);
const within = (ts: Tri[], x: [number, number], y: [number, number], z: [number, number], mat?: string) =>
  ts.filter((t) => { const c = mid(t); return (!mat || t.mat === mat) && c[0]! > x[0] && c[0]! < x[1] && c[1]! > y[0] && c[1]! < y[1] && c[2]! > z[0] && c[2]! < z[1]; });


const eng = trisOf(crJs(), ENGINE);
const ten = trisOf(crJs({ unit: "tender" }), TENDER);
const points = (ts: Tri[]) => ts.flatMap((t) => t.p);
const side = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
const span = (ts: Tri[], k: 0 | 1 | 2): [number, number] => { const v = points(ts).map((p) => p[k]); return [Math.min(...v), Math.max(...v)]; };

describe("the CR JS's face and sides", () => {
  it("hangs the number plate clear below the headlamp, nothing before its figures", () => {
    const rim = span(eng.filter((t) => t.mat === "lampRim" && mid(t)[1]! > 2.5), 1);
    const plate = eng.filter((t) => t.mat === "plate" && mid(t)[0]! < 1);
    const [y0, y1] = span(plate, 1), [z0, z1] = span(plate, 2);
    expect(rim[0] - y1).toBeGreaterThan(0.05);
    expect(z1 - z0).toBeGreaterThan(0.55);
    // JS 6500's four figures stand on it, the foremost thing at their height
    const figures = within(eng, [0.5, 0.592], [y0, y1], [-0.3, 0.3], "plateText");
    expect(figures.length).toBeGreaterThan(30);
    const face = span(figures, 0)[0];
    expect(eng.filter((t) => mid(t)[0]! < face - 0.001 && points([t]).some((p) => p[1] > y0 && p[1] < y1 && Math.abs(p[2]) < 0.3))).toHaveLength(0);
  });

  it("bolts the smokebox front round its rim and hinges it at the left", () => {
    const bolts = within(eng, [1.25, 1.31], [1.95, 4.05], [-1.02, 1.02], "black").filter((t) => { const c = mid(t); return Math.hypot(c[1]! - 2.98, c[2]!) > 0.9; });
    const at = new Set(bolts.map((t) => { const c = mid(t); return Math.floor((Math.atan2(c[1]! - 2.98, c[2]!) + Math.PI) / ((2 * Math.PI) / 26)); }));
    expect(at.size).toBeGreaterThan(22);
    for (const y of [3.42, 2.5]) {
      expect(within(eng, [1.2, 1.65], [y - 0.2, y + 0.2], [-1.25, -0.9], "black").length).toBeGreaterThan(30);
      expect(within(eng, [1.2, 1.65], [y - 0.2, y + 0.2], [1.1, 1.25], "black")).toHaveLength(0);
    }
  });

  it("spreads the pilot's bars forward and outward from the beam to the toe", () => {
    const bars = eng.filter((t) => t.mat === "pilot");
    const toe = points(bars).filter((p) => p[1] < 0.22), head = points(bars).filter((p) => p[1] > 0.69 && p[1] < 0.73);
    expect(Math.max(...toe.map((p) => p[2])) - Math.max(...head.map((p) => p[2]))).toBeGreaterThan(0.25);
    expect(Math.min(...head.map((p) => p[0])) - Math.min(...toe.map((p) => p[0]))).toBeGreaterThan(0.1);
  });

  it("dresses the boiler: steam pipes, valves, feed and sand pipes, the pumps ahead", () => {
    for (const s of [-1, 1]) {
      expect(within(eng, [2.2, 3.0], [1.6, 3.0], side(s, 0.7, 1.5), "door").length).toBeGreaterThan(40);
      expect(within(eng, [4.0, 4.7], [3.95, 4.15], side(s, 0.5, 0.8), "red").length).toBeGreaterThan(20);
      expect(within(eng, [3.9, 11.4], [2.3, 3.9], side(s, 0.5, 1.15), "pipe").length).toBeGreaterThan(100);
    }
    expect(within(eng, [0.8, 1.25], [1.17, 2.3], [0.7, 1.25], "fitting").length).toBeGreaterThan(80);
    expect(within(eng, [0.75, 1.75], [1.25, 1.75], [-1.25, -0.7], "fitting").length).toBeGreaterThan(40);
  });

  it("fills the side behind the drivers from the running board to the ash pan", () => {
    for (const s of [-1, 1]) for (const [x, y] of [[9.7, 1.9], [10.6, 1.4], [11.2, 1.9]] as const) {
      const hit = eng.some((t) => {
        const f = (a: readonly number[], b: readonly number[]): number => (b[0]! - a[0]!) * (y - a[1]!) - (b[1]! - a[1]!) * (x - a[0]!);
        const [p, q, r] = t.p, [u, v, w] = [f(p, q), f(q, r), f(r, p)];
        return mid(t)[2]! * s > 0.95 && ((u > 0 && v > 0 && w > 0) || (u < 0 && v < 0 && w < 0));
      });
      expect(hit, `open at ${x}, ${y}`).toBe(true);
    }
  });

  it("stands exactly centred across on both units", () => {
    for (const ts of [eng, ten]) { const [a, b] = span(ts, 2); expect(Math.abs(a + b)).toBeLessThan(1e-5); }
  });

  it("keeps the published length over the pair, a four-axle bogie tender lower than the cab", () => {
    expect(ENGINE + span(ten, 0)[1] - span(eng, 0)[0]).toBeCloseTo(23.37, 1);
    expect(jsSpec("tender").gear.wheels).toHaveLength(4);
    expect(span(ten.filter((t) => t.mat === "paint"), 1)[1]).toBeCloseTo(3.7, 2);
  });

  it("stays inside the triangle budgets", () => {
    for (const unit of ["locomotive", "tender"]) {
      expect(crJs({ unit }).triangleCount()).toBeLessThanOrEqual(16000);
      expect(crJsLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
