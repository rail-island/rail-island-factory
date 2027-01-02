// What makes the two cupola cabooses recognisable (docs/models/us-freight.md, "Caboose"): the tall pipe
// hoops over the end ladders, the arched (Santa Fe) and gabled (Union Pacific) roofs carried over open
// platforms, the cupola's place and windows, open steps, and the same fittings at both ends.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { LOD_GLASS } from "../generator/lodKit";
import type { MeshBuilder } from "../generator/meshBuilder";
import { caboose, cabooseLod } from "../generator/usCaboose";

type Livery = "santaFe" | "unionPacific";
const LIVERIES: Livery[] = ["santaFe", "unionPacific"];
const read = (m: MeshBuilder) => {
  const { json, bin } = parseGlb(m.toGlb("t"));
  return collectTriangles(json, bin, {});
};
const full = new Map(LIVERIES.map((l) => [l, read(caboose({ livery: l }))]));
const far = new Map(LIVERIES.map((l) => [l, read(cabooseLod({ livery: l }))]));
type Tris = ReturnType<typeof read>;

/** What a line along axis `k` meets at the two other coordinates (in axis order), from the positive end inward. */
function along(tris: Tris, k: 0 | 1 | 2, u: number, v: number): Array<{ material: string; at: number }> {
  const a = k === 0 ? 1 : 0, b = k === 2 ? 1 : 2;
  const hits: Array<{ material: string; at: number }> = [];
  for (const t of tris) {
    const [p, q, r] = t.p;
    const den = (q[a] - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (q[b] - p[b]);
    if (Math.abs(den) < 1e-10) continue;
    const s = ((u - p[a]) * (r[b] - p[b]) - (r[a] - p[a]) * (v - p[b])) / den;
    const w = ((q[a] - p[a]) * (v - p[b]) - (u - p[a]) * (q[b] - p[b])) / den;
    if (s < 0 || w < 0 || s + w > 1) continue;
    hits.push({ material: t.material, at: p[k] + (q[k] - p[k]) * s + (r[k] - p[k]) * w });
  }
  return hits.sort((x, y) => y.at - x.at);
}
/** The separate runs of `material` seen first from the side s at height y, as [from, to]. */
function runs(tris: Tris, s: number, y: number, material: string, x0 = -4.3, x1 = 4.3): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let x = x0 + 0.003; x < x1; x += 0.01) {
    const hits = along(tris, 2, x, y);
    if ((s > 0 ? hits[0] : hits[hits.length - 1])?.material !== material) continue;
    const last = out[out.length - 1];
    if (last && x - last[1] < 0.035) last[1] = x;
    else out.push([x, x]);
  }
  return out;
}
const CAR = {
  santaFe: { body: 4.34, eave: 3.22, crown: 3.45, top: 4.53, cupola: [-3.48, -1.74], rail: "cabWhite", skin: "cabRed" },
  unionPacific: { body: 4.2, eave: 3.1, crown: 3.25, top: 4.4, cupola: [-0.86, 0.86], rail: "upRed", skin: "upYellow" },
} as const;

describe.each(LIVERIES)("the cupola caboose %s", (livery) => {
  const tris = full.get(livery)!, c = CAR[livery];
  const points = (keep: (p: readonly number[], material: string) => boolean) => tris.flatMap((t) => t.p.filter((p) => keep(p, t.material)));

  it("carries its ladders over the roof's edge as tall pipe hoops, at both ends", () => {
    for (const e of [1, -1]) {
      // left of the middle as seen from outside
      const hoop = points((p, mat) => mat === c.rail && p[0]! * e > 4.0 && p[1]! > c.crown + 0.15);
      expect(Math.max(...hoop.map((p) => p[1]!))).toBeGreaterThan(c.crown + 0.6);
      const zs = hoop.map((p) => p[2]! * -e);
      expect(Math.min(...zs)).toBeGreaterThan(0.05);
      expect(Math.max(...zs)).toBeLessThan(0.65);
      // they curve back over the roof, not only up
      const feet = points((p, mat) => mat === c.rail && p[0]! * e > 4.0 && p[1]! > c.crown + 0.02 && p[1]! < 4 && p[2]! * -e > 0.05 && p[2]! * -e < 0.65);
      expect(Math.min(...feet.map((p) => p[0]! * e))).toBeLessThan(4.75);
      // a hoop, not a plate: daylight between its legs
      expect(along(tris, 2, e * 4.9, c.crown + 0.3)).toEqual([]);
    }
  });

  it("curves or pitches its roofs, and carries the main one over the platforms and past the sides", () => {
    const top = (z: number) => along(tris, 1, 3.5, z).filter((h) => h.at < c.crown + 0.01)[0]!.at;
    expect(top(1.45)).toBeLessThan(c.eave + 0.05);
    const half = (top(0.755) - c.eave) / (c.crown - c.eave);
    if (livery === "santaFe") expect(half).toBeGreaterThan(0.68); // an arc
    else expect(half).toBeLessThan(0.6); // a gable
    for (const e of [1, -1]) {
      // over the middle of the platform: roof above, nothing at a person's height, the deck below
      const over = along(tris, 1, e * 4.7, 0.85);
      expect(over.some((h) => h.at > c.eave - 0.25)).toBe(true);
      expect(over.some((h) => h.at > 2.2 && h.at < c.eave - 0.45)).toBe(false);
      expect(over.some((h) => Math.abs(h.at - 1.05) < 0.02)).toBe(true);
    }
    const roof = points((p) => p[1]! > c.eave - 0.25 && p[1]! < c.eave + 0.01);
    expect(Math.max(...roof.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.5);
    expect(Math.max(...roof.map((p) => Math.abs(p[0]!)))).toBeGreaterThan(c.body + 0.7);
  });

  it("stands its cupola flush with the sides at its place, its roof overhanging, one wide window a side", () => {
    const skin = tris.filter((t) => t.material === c.skin && t.p.every((p) => p[1]! > c.eave - 0.3 && Math.abs(Math.abs(p[2]!) - 1.45) < 1e-5) && t.p.some((p) => p[1]! > c.crown + 0.3)).flatMap((t) => t.p);
    expect(Math.min(...skin.map((p) => p[0]!))).toBeCloseTo(c.cupola[0], 2);
    expect(Math.max(...skin.map((p) => p[0]!))).toBeCloseTo(c.cupola[1], 2);
    const eaves = points((p) => p[1]! > c.top - 0.35 && p[1]! < c.top + 0.03);
    expect(Math.min(...eaves.map((p) => p[0]!))).toBeLessThan(c.cupola[0] - 0.05);
    expect(Math.max(...eaves.map((p) => Math.abs(p[2]!)))).toBeGreaterThan(1.49);
    for (const s of [1, -1]) {
      const panes = runs(tris, s, 3.75, "glass", c.cupola[0], c.cupola[1]);
      if (livery === "unionPacific") {
        // one opening 1.06 m wide, only a thin meeting bar in it
        expect(panes.length).toBe(1);
        expect(panes[0]![1] - panes[0]![0]).toBeGreaterThan(1);
      } else expect(panes.length).toBe(2);
    }
  });

  it("has its side windows where the photographs show them, on both sides", () => {
    const want = livery === "santaFe" ? [-1.44, 1.58] : [-2.86, -1.42, 2.75];
    for (const s of [1, -1]) {
      const at = runs(tris, s, 2.05, "glass").map(([a, b]) => (a + b) / 2);
      const expected = (livery === "unionPacific" && s < 0 ? want.map((u) => -u) : want).sort((a, b) => a - b);
      expect(at.length).toBe(expected.length);
      at.forEach((x, i) => expect(x).toBeCloseTo(expected[i]!, 1));
    }
  });

  it("hangs open steps at all four corners: three treads, daylight over the lowest", () => {
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const x = e * 4.65;
      const down = points((p) => Math.abs(p[0]! - x) < 0.4 && p[2]! * s > 1.2 && p[1]! < 0.85).map((p) => p[1]!);
      for (const y of [0.27, 0.53, 0.79]) expect(down.some((v) => Math.abs(v - y) < 0.01), `tread ${y}`).toBe(true);
      // looking in between the lowest two treads: nothing before the middle of the car
      const inward = along(tris, 2, x, 0.4).filter((h) => h.at * s > 0.45);
      expect(inward).toEqual([]);
    }
  });

  it("gives both ends a door, a spoked brake wheel, a coupler and a lamp", () => {
    for (const e of [1, -1]) {
      const first = (z: number, y: number) => {
        const h = along(tris, 0, y, z);
        return (e > 0 ? h : h.slice().reverse()).filter((q) => q.at * e < c.body + 0.02)[0]!;
      };
      // the pane in the door, set back behind the end wall
      const pane = first(0.05, 2.1);
      expect(pane.material).toBe("glass");
      expect(pane.at * e).toBeLessThan(c.body - 0.15);
      const wheel = points((p) => Math.abs(p[0]! * e - 4.795) < 0.016 && Math.hypot(p[1]! - 1.9, p[2]! - e * 0.74) < 0.26);
      expect(Math.max(...wheel.map((p) => p[1]!))).toBeCloseTo(2.15, 1);
      expect(Math.max(...points((p) => p[1]! < 1.05 && Math.abs(p[2]!) < 0.2).map((p) => p[0]! * e))).toBeCloseTo(5.55, 1);
      const lamp = points((p, mat) => mat === (e > 0 ? "lampHead" : "lampRed") && p[0]! * e > 5);
      expect(lamp.length).toBeGreaterThan(0);
    }
  });

  it("closes its couplers from outside: no inner face shows from above or below", () => {
    // straight up into the jaw, the nose and the hub: the first face met looks down, and the last up
    for (const e of [1, -1]) for (const [d, z] of [[0.44, -0.16], [0.42, 0.1], [0.3, 0.06]] as const) {
      const hits = tris.filter((t) => t.material === "knuckle").flatMap((t) => {
        const h = along([t], 1, e * (5.065 + d), e * z)[0];
        const [p, q, r] = t.p;
        return h ? [{ at: h.at, ny: (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) }] : [];
      }).sort((a, b) => a.at - b.at);
      expect(hits.length).toBeGreaterThan(1);
      expect(hits[0]!.ny).toBeLessThan(0);
      expect(hits[hits.length - 1]!.ny).toBeGreaterThan(0);
    }
  });

  it("carries its herald and its number on both sides", () => {
    for (const s of [1, -1]) {
      const painted = (mat: string) => points((p, m) => m === mat && Math.abs(p[2]! - s * 1.455) < 0.012);
      if (livery === "santaFe") {
        const ring = painted("cabYellow").filter((p) => Math.abs(p[1]! - 2.165) > 0.5);
        expect(Math.max(...ring.map((p) => p[1]!)) - Math.min(...ring.map((p) => p[1]!))).toBeCloseTo(1.81, 1);
        expect(painted("heraldRed").length).toBeGreaterThan(100);
      } else {
        expect(painted("upBlue").length).toBeGreaterThan(6);
        for (const p of painted("upBlue")) expect(Math.abs(p[0]! + s * 2.14)).toBeLessThan(0.4);
      }
      expect(painted(livery === "santaFe" ? "cabWhite" : "upRed").filter((p) => p[1]! < 1.6).length).toBeGreaterThan(50);
    }
  });

  it("keeps platforms, overhang, cupola and every side window in the distant model, without coplanar faces", () => {
    const lod = far.get(livery)!;
    expect(lod.length).toBeLessThanOrEqual(100);
    expect(findCoplanarOverlaps(cabooseLod({ livery }).toGlb("t"))).toEqual([]);
    const side = lod.filter((t) => t.material === c.skin && t.p.every((p) => Math.abs(p[2]! - 1.45) < 1e-6)).flatMap((t) => t.p);
    // the sides stand upright between the platforms
    expect(Math.max(...side.map((p) => p[0]!))).toBeCloseTo(c.body, 2);
    expect(Math.max(...side.map((p) => p[1]!))).toBeGreaterThan(2.85);
    expect(Math.max(...lod.flatMap((t) => t.p).filter((p) => p[1]! > c.eave - 0.05 && p[1]! < c.crown).map((p) => p[0]!))).toBeGreaterThan(c.body + 0.7);
    for (const s of [1, -1]) expect(runs(lod, s, 2.05, LOD_GLASS).length).toBe(livery === "santaFe" ? 2 : 3);
    for (const s of [1, -1]) expect(runs(lod, s, 3.75, LOD_GLASS).length).toBe(1);
  });
});
