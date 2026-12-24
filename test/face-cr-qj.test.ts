import { describe, expect, it } from "vitest";
import { qjSpec } from "../generator/cnQj";
import type { MeshBuilder } from "../generator/meshBuilder";
import { crQj, crQjLod } from "../generator/worldSteamLocos";

// What the QJ's photographs show and the earlier model did not (docs/models/china-locos.md, "The QJ's body").

const ENGINE = 16.14, TENDER = 13.04;
type Tri = { mat: string; p: Array<[number, number, number]> };

/** The model's triangles in source metres from the front coupler face (x rearward), by material, in the pose at rest. */
function trisOf(m: MeshBuilder, length: number): Tri[] {
  const glb = Buffer.from(m.toGlb("qj"));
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


const eng = trisOf(crQj(), ENGINE);
const ten = trisOf(crQj({ unit: "tender" }), TENDER);
const points = (ts: Tri[]) => ts.flatMap((t) => t.p);
const side = (s: number, a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);

describe("the CR QJ's face and sides", () => {
  it("sets the smokebox front well behind the deflectors' edge, with open gaps beside it", () => {
    const front = Math.min(...points(eng.filter((t) => t.mat === "smokebox")).map((p) => p[0]));
    const edge = Math.min(...points(eng.filter((t) => t.mat === "sheet")).map((p) => p[0]));
    expect(front - edge).toBeGreaterThan(0.7);
    const r = Math.max(...points(within(eng, [1.3, 1.5], [2, 4.2], [-1.2, 1.2], "smokebox")).map((p) => Math.abs(p[2])));
    expect(r).toBeLessThan(1.08);
  });

  it("projects the headlamp from the door with a light rim, its number plate below", () => {
    const lens = points(eng.filter((t) => t.mat === "lampHead"));
    expect(Math.max(...lens.map((p) => p[0]))).toBeLessThan(0.85);
    const rim = points(eng.filter((t) => t.mat === "lampRim"));
    expect(Math.max(...rim.map((p) => p[1])) - Math.min(...rim.map((p) => p[1]))).toBeGreaterThan(0.44);
    expect(within(eng, [0.7, 0.85], [2.9, 3.16], [-0.35, 0.35], "plateText").length).toBeGreaterThan(10);
  });

  it("leans the deflectors' tops in to a lip that stays clear of the smokebox", () => {
    for (const s of [-1, 1]) {
      const top = points(within(eng, [0.6, 3.95], [4.2, 4.6], side(s, 1.0, 1.7), "sheet"));
      const lip = Math.min(...top.map((p) => Math.abs(p[2])));
      expect(lip).toBeGreaterThan(1.1);
      expect(lip).toBeLessThan(1.3);
    }
  });

  it("carries a dark pilot of close bars, its toe ahead of its head", () => {
    const bars = within(eng, [0.2, 0.9], [0.17, 0.64], [-0.95, 0.95], "pilot");
    expect(bars.length).toBeGreaterThan(200);
    const at = (lo: number, hi: number) => Math.min(...points(bars).filter((p) => p[1] >= lo && p[1] <= hi).map((p) => p[0]));
    expect(at(0.6, 0.66) - at(0.1, 0.2)).toBeGreaterThan(0.2);
    const c = qjSpec("locomotive").palette!.pilot!.color;
    expect(parseInt(c.slice(1, 3), 16)).toBeLessThan(0x70);
  });

  it("fills the sides between the running board and the wheels", () => {
    for (const s of [-1, 1]) {
      expect(within(eng, [2.3, 3.5], [0.35, 1.7], side(s, 0.7, 1.62), "sheet").length).toBeGreaterThan(20);
      expect(within(eng, [5.9, 9.7], [1.7, 2.35], side(s, 0.95, 1.55), "sheet").length).toBeGreaterThan(40);
      expect(within(eng, [2.6, 3.3], [1.5, 2.7], side(s, 0.7, 1.6), "pipe").length).toBeGreaterThan(20);
      expect(within(eng, [11.9, 15.4], [1.2, 2.0], side(s, 1.25, 1.45), "conduit").length).toBeGreaterThan(20);
    }
    // the frames close the view across the drivers
    expect(within(eng, [3.8, 11.6], [0.6, 2.05], [-0.62, 0.62], "black").length).toBeGreaterThan(5);
  });

  it("runs the six-axle tender behind it, 29.18 m over the pair", () => {
    expect(qjSpec("tender").gear.wheels).toHaveLength(6);
    expect(within(ten, [11.5, 12.2], [3.3, 4.0], [-0.3, 0.3], "lampHead").length).toBeGreaterThan(5);
    const front = Math.min(...points(eng).map((p) => p[0]));
    const rear = Math.max(...points(ten).map((p) => p[0]));
    expect(ENGINE + rear - front).toBeCloseTo(ENGINE + TENDER, 1);
  });

  it("stays inside the triangle budgets", () => {
    for (const unit of ["locomotive", "tender"]) {
      expect(crQj({ unit }).triangleCount()).toBeLessThanOrEqual(16000);
      expect(crQjLod({ unit }).triangleCount()).toBeLessThanOrEqual(100);
    }
  });
});
