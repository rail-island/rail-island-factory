// What makes the JNR EF66 recognisable (docs/models/jnr-locos.md, "The EF66"): each livery is its own photographed locomotive.

import { describe, expect, it, vi } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { jnrEf66 } from "../generator/jnrEf66";
import { MeshBuilder } from "../generator/meshBuilder";
import type { Vec3 } from "../generator/meshCore";

const tris = (livery: string): Tri[] => { const { json, bin } = parseGlb(jnrEf66({ livery }).toGlb("t") as never); return collectTriangles(json, bin); };
const points = (ts: Tri[], ...mats: string[]) => ts.filter((t) => mats.includes(t.material)).flatMap((t) => t.p);
const maxX = (ps: ReadonlyArray<readonly number[]>): number => Math.max(...ps.map((p) => p[0]!));
const jnr = tris("jnr"), freight = tris("jrFreight");
const both = [["jnr", jnr], ["jrFreight", freight]] as const;

type V = number[];
const edgeKey = (p: V, q: V): string => [p.join(" "), q.join(" ")].sort().join(" | ");
/** The edges not used by exactly two of the triangles. */
function openEdges(skin: V[][]): Array<[V, V]> {
  const uses = new Map<string, { edge: [V, V]; n: number }>();
  for (const t of skin) for (let i = 0; i < 3; i++) {
    const edge: [V, V] = [t[i]!, t[(i + 1) % 3]!], key = edgeKey(edge[0], edge[1]);
    const u = uses.get(key);
    if (u) u.n++;
    else uses.set(key, { edge, n: 1 });
  }
  return [...uses.values()].filter((u) => u.n !== 2).map((u) => u.edge);
}

describe("the JNR EF66", () => {
  it("shades EF66 27's windscreens under a hood with a dark underside; EF66 20 was built without it", () => {
    const head = maxX(points(jnr, "cabGlass").filter((p) => p[1]! > 3.45));
    const over = (ts: Tri[]) => maxX(points(ts, "browShade"));
    expect(over(jnr) - head).toBeGreaterThan(0.25);
    expect(over(freight) - head).toBeLessThan(0.12);
    // it runs back along the cab's sides too, outside the wall
    expect(points(jnr, "browShade").some((p) => p[0]! < 7.3 && p[0]! > 6 && Math.abs(p[2]!) > 1.28)).toBe(true);
  });
  it.each(both)("%s folds its nose about a keel, foremost at the brow and leaning back below and above it", (_, ts) => {
    const skin = ts.flatMap((t) => (["efBlue", "efCream", "jfGrey", "jfBlue"].includes(t.material) ? t.p : []));
    const at = (y: number, z: number) => maxX(skin.filter((p) => Math.abs(p[1]! - y) < 0.011 && Math.abs(Math.abs(p[2]!) - z) < 0.02));
    expect(at(2.585, 0)).toBeCloseTo(8.55, 1);
    expect(at(2.585, 0) - at(2.585, 1)).toBeGreaterThan(0.25);
    expect(at(2.585, 0) - at(1.25, 0)).toBeGreaterThan(0.2);
    expect(at(2.585, 0) - maxX(points(ts, "frameSilver").filter((p) => p[1]! > 3.5))).toBeGreaterThan(0.7);
  });
  it.each(both)("%s has bright blades in its seven louvres and bright frames round the windows over them", (_, ts) => {
    const blades = points(ts, "louvre").filter((p) => p[2]! > 1.3);
    expect(new Set(blades.map((p) => Math.round((5.67 - p[0]!) / 1.654 - 0.43))).size).toBe(7);
    expect(Math.min(...blades.map((p) => p[1]!))).toBeGreaterThan(2.2);
    expect(points(ts, "frameSilver").some((p) => Math.abs(p[0]!) < 0.75 && p[1]! > 3.1)).toBe(true);
  });
  it.each(both)("%s fills the underframe: frames, tanks and brackets leave no gap of half a metre under the body's edge", (_, ts) => {
    const gear = ts.filter((t) => Math.min(...t.p.map((p) => p[1]!)) < 1.05 && Math.max(...t.p.map((p) => p[1]!)) > 0.9 && t.p.every((p) => Math.abs(p[0]!) < 7.5));
    const spans = gear.map((t): [number, number] => [Math.min(...t.p.map((p) => p[0]!)), Math.max(...t.p.map((p) => p[0]!))]).sort((a, b) => a[0] - b[0]);
    let reach = -7.3, gap = 0;
    for (const [a, b] of spans) { gap = Math.max(gap, a - reach); reach = Math.max(reach, b); }
    expect(gap).toBeLessThan(0.5);
    expect(reach).toBeGreaterThan(7.2);
  });
  it.each(both)("%s raises the rear pantograph only", (_, ts) => {
    const carbon = points(ts, "carbon");
    expect(Math.max(...carbon.filter((p) => p[0]! < 0).map((p) => p[1]!))).toBeCloseTo(5.88, 2);
    expect(Math.max(...carbon.filter((p) => p[0]! > 0).map((p) => p[1]!))).toBeCloseTo(4.19, 1);
  });
  it.each(["jnr", "jrFreight"])("%s paints nose and walls in one layer: every edge inside is shared exactly by two triangles", (livery) => {
    // the triangles of each end's painted skin and of the body's walls, in the place they are drawn
    const nose: Record<string, V[][]> = {}, walls: V[][] = [];
    const path: string[] = [];
    const scope = MeshBuilder.prototype.scope, tri = MeshBuilder.prototype.tri;
    const spies = [
      vi.spyOn(MeshBuilder.prototype, "scope").mockImplementation(function (this: MeshBuilder, name: string, fn: () => unknown) {
        return scope.call(this, name, () => { path.push(name); try { return fn(); } finally { path.pop(); } });
      } as never),
      vi.spyOn(MeshBuilder.prototype, "tri").mockImplementation(function (this: MeshBuilder, mat: string, a: Vec3, b: Vec3, c: Vec3) {
        const at = path.join("/");
        const t = [a, b, c].map((p) => p.map(Math.fround) as V);
        if (/^(front|rear) end\/nose$/.test(at) && mat !== "underDark") (nose[path[0]!] ??= []).push(t);
        if (at === "body/shell" && t.every((p) => p[1]! <= 3.4471 && Math.abs(Math.abs(p[2]!) - (p[1]! <= 2.8 ? 1.4 : 1.4 - (p[1]! - 2.8) * 0.205)) < 1e-5) && new Set(t.map((p) => p[1]!)).size > 1) walls.push(t);
        tri.call(this, mat, a, b, c);
      } as never),
    ];
    try { jnrEf66({ livery }); } finally { for (const spy of spies) spy.mockRestore(); }
    const both = (p: V, q: V, f: (p: V) => boolean) => f(p) && f(q);
    const near = (a: number, b: number) => Math.abs(a - b) < 2e-5;
    const onJoin: string[] = [];
    expect(Object.keys(nose)).toEqual(["front end", "rear end"]);
    for (const skin of Object.values(nose)) {
      expect(skin.length).toBeGreaterThan(200);
      const open = openEdges(skin);
      const join = open.filter(([p, q]) => both(p, q, (v) => near(v[0]!, 7.1)));
      onJoin.push(...join.map(([p, q]) => edgeKey(p.slice(1), q.slice(1))));
      // the hood's underside joins the head's fifteen nodes, with none between them
      expect(open.filter(([p, q]) => both(p, q, (v) => v[1]! > 3.44))).toHaveLength(14);
      // the outline: the join, the foot, the windscreens' head and the lamp housings' openings
      expect(open.filter((e) => !join.includes(e)).filter(([p, q]) =>
        !both(p, q, (v) => near(v[1]!, 1.25)) && !both(p, q, (v) => v[1]! > 3.44)
        && !both(p, q, (v) => v[1]! > 1.559 && v[1]! < 2.161 && Math.abs(v[2]!) > 0.999 && Math.abs(v[2]!) < 1.301))).toEqual([]);
    }
    const open = openEdges(walls);
    const join = open.filter(([p, q]) => both(p, q, (v) => near(Math.abs(v[0]!), 7.1)) && near(p[0]!, q[0]!));
    expect(open.filter((e) => !join.includes(e)).filter(([p, q]) => !both(p, q, (v) => near(v[1]!, 1.25)) && !both(p, q, (v) => v[1]! > 3.3449))).toEqual([]);
    // ... and nose and wall meet in the same vertices on the join, on both sides of both ends
    expect(join.map(([p, q]) => edgeKey(p.slice(1), q.slice(1))).sort()).toEqual(onJoin.sort());
    expect(onJoin.length).toBeGreaterThan(20);
  });
});
