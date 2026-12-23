import { describe, expect, it } from "vitest";
import { JNR_LOCOS, jnrD51, jnrSteamSpec } from "../generator/jpLocos";
import type { MeshBuilder } from "../generator/meshBuilder";

// What the D51's photographs show and the earlier model did not (docs/models/jnr-locos.md, "The D51").

const ENGINE = 12.4;
type Tri = { mat: string; p: Array<[number, number, number]> };

/** The model's triangles in source metres from the front coupler face (x rearward), by material, in the pose at rest. */
function trisOf(m: MeshBuilder, length = ENGINE): Tri[] {
  const glb = Buffer.from(m.toGlb("d51"));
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

const std = trisOf(jnrD51({ variant: "standard" }));
const nam = trisOf(jnrD51({ variant: "namekuji" }));

describe("the JNR D51's face and sides", () => {
  it("runs on cast discs pierced by eight openings, not on spokes", () => {
    for (const variant of ["standard", "namekuji"]) {
      const g = jnrSteamSpec("proc-vehicle-jnr-d51", { variant }).gear;
      for (const i of g.engines[0]!.coupled) expect(g.wheels[i]).toMatchObject({ d: 1.4, spokes: 8, box: true, ovals: expect.anything() });
    }
  });

  it("has a smokebox door bulging out of its ring, with the brass handwheel ahead of it", () => {
    for (const ts of [std, nam]) {
      const door = within(ts, [0.5, 0.85], [1.7, 3.3], [-0.76, 0.76], "door").flatMap((t) => t.p);
      const at = (lo: number, hi: number) => door.filter((p) => { const r = Math.hypot(p[1] - 2.5, p[2]); return r >= lo && r < hi; }).map((p) => p[0]);
      expect(Math.min(...at(0.7, 0.8)) - Math.min(...at(0, 0.25))).toBeGreaterThan(0.08);
      expect(within(ts, [0.5, 0.67], [2.2, 2.75], [-0.25, 0.25], "brass").length).toBeGreaterThan(60);
    }
  });

  it("slopes the treads beside the smokebox from the beam up to the running board", () => {
    for (const ts of [std, nam]) {
      const deck = within(ts, [0.5, 1.4], [1.0, 2.0], [-1.41, 1.41], "plateTread").flatMap((t) => t.p);
      expect(Math.min(...deck.filter((p) => p[0] < 0.55).map((p) => p[1]))).toBeLessThan(1.15);
      expect(Math.max(...deck.filter((p) => p[0] > 1.35).map((p) => p[1]))).toBeCloseTo(1.95, 2);
    }
  });

  it("raises the running board over the pumps alone and brings it down again before the cab", () => {
    for (const ts of [std, nam]) {
      const top = (x0: number, x1: number) => Math.max(...within(ts, [x0, x1], [1.7, 2.6], [1.3, 1.5], "lining").flatMap((t) => t.p).filter((p) => p[0] > x0 && p[0] < x1).map((p) => p[1]));
      expect(top(7.7, 8.66)).toBeGreaterThan(2.3);
      expect(top(9.05, 10.5)).toBeLessThan(2.0);
    }
  });

  it("fills the sides: cooler pipes, a reservoir and the pumps under the board, pipes along the boiler", () => {
    for (const ts of [std, nam]) for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
      expect(within(ts, [2.4, 7.1], [1.6, 1.86], z(1.29, 1.36)).length).toBeGreaterThan(30);
      expect(within(ts, [5.5, 7.25], [1.45, 1.9], z(0.85, 1.28), "black").length).toBeGreaterThan(30);
      expect(within(ts, [7.6, 8.6], [0.85, 2.3], z(1.0, 1.4), "fitting").length).toBeGreaterThan(80);
      expect(within(ts, [2.4, 7.5], [2.0, 3.4], z(0.6, 1.2), "pipe").length).toBeGreaterThan(60);
    }
  });

  it("shows the feedwater heater across the smokebox on the standard engine only", () => {
    const heater = (ts: Tri[]) => within(ts, [0.9, 1.6], [3.3, 3.9], [0.4, 0.8]).length;
    expect(heater(std)).toBeGreaterThan(40);
    expect(heater(nam)).toBe(0);
  });

  it("keeps every unit inside its triangle budget, the pair 19.73 m over the couplers", () => {
    for (const variant of ["standard", "namekuji"]) expect(jnrD51({ variant }).triangleCount()).toBeLessThanOrEqual(16000);
    expect(jnrD51({ unit: "tender" }).triangleCount()).toBeLessThanOrEqual(16000);
    const front = Math.min(...std.flatMap((t) => t.p.map((p) => p[0])));
    const tender = trisOf(jnrD51({ unit: "tender" }), 19.73 - ENGINE);
    const rear = Math.max(...tender.flatMap((t) => t.p.map((p) => p[0])));
    expect(ENGINE + rear - front).toBeCloseTo(19.73, 2);
    expect(JNR_LOCOS.find((d) => d.id === "proc-vehicle-jnr-d51")!.lodTriangles).toBe(200);
  });

  it("steps the tender's coal sides down at both ends", () => {
    const ts = trisOf(jnrD51({ unit: "tender" }), 19.73 - ENGINE);
    const top = (x0: number, x1: number) => Math.max(...ts.filter((t) => t.mat === "lining").flatMap((t) => t.p).filter((p) => p[0] > x0 && p[0] < x1 && Math.abs(p[2]) > 1.35).map((p) => p[1]));
    expect(top(1.1, 5.2)).toBeGreaterThan(3.3);
    expect(top(5.6, 6.7)).toBeLessThan(3.05);
    expect(top(0.55, 0.8)).toBeLessThan(3.1);
  });
});
