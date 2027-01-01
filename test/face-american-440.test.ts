// What makes the Golden Spike 4-4-0s recognisable, and tells Jupiter from No. 119 (docs/models/us-steam.md,
// "The 4-4-0's shape"): nothing over the cowcatcher, the lamp on an open stand, the flat numbered smokebox
// front, a cab that can be seen through, and the leading wheels clear under the cylinders.

import { describe, expect, it } from "vitest";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb, sampleCount } from "../generator/glbPose";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";
import { american440, american440Lod } from "../generator/usSteam";

type Livery = "jupiter" | "no119";
const LIVERIES: Livery[] = ["jupiter", "no119"];
const model = new Map(LIVERIES.map((livery) => {
  const { json, bin } = parseGlb(american440({ livery }).toGlb("t"));
  return [livery, collectTriangles(json, bin, {})];
}));
/** Source x (from the front) of a model X, and back: the same sum. */
const flip = (x: number) => 5.35 - x;

/** Every surface met along axis `k` (0 or 2) from its positive end at the two other coordinates, outermost first. */
function along(livery: Livery, k: 0 | 2, u: number, y: number): Array<{ material: string; at: number }> {
  const o = k === 0 ? 2 : 0;
  const hits: Array<{ material: string; at: number }> = [];
  for (const t of model.get(livery)!) {
    const [p, q, r] = t.p;
    const den = (q[o] - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (q[1] - p[1]);
    if (Math.abs(den) < 1e-9) continue;
    const a = ((u - p[o]) * (r[1] - p[1]) - (r[o] - p[o]) * (y - p[1])) / den;
    const b = ((q[o] - p[o]) * (y - p[1]) - (u - p[o]) * (q[1] - p[1])) / den;
    if (a < 0 || b < 0 || a + b > 1) continue;
    hits.push({ material: t.material, at: p[k] + (q[k] - p[k]) * a + (r[k] - p[k]) * b });
  }
  return hits.sort((a, b) => b.at - a.at);
}
const side = (l: Livery, x: number, y: number) => along(l, 2, flip(x), y);
const ahead = (l: Livery, z: number, y: number) => along(l, 0, z, y);

describe.each(LIVERIES)("the Golden Spike 4-4-0 %s", (livery) => {
  const points = (keep: (p: readonly number[]) => boolean) => model.get(livery)!.flatMap((t) => t.p).filter(keep);

  it("carries no coupler over the cowcatcher, whose slats rake down to a prow at the rail", () => {
    // ahead of the beam everything stays under the line from the beam's top to the prow
    for (const [X, y] of points((p) => flip(p[0]!) < 1)) expect(y!, `x ${flip(X!)}`).toBeLessThan(0.3 + 0.95 * flip(X!));
    expect(Math.min(...points(() => true).map((p) => flip(p[0]!)))).toBeCloseTo(0, 2);
    // daylight between the slats
    const row = [...Array(200)].map((_, i) => ahead(livery, 0.1 + i * 0.005, 0.5)[0]?.at ?? -9);
    const steps = row.filter((x, i) => i > 0 && Math.abs(x - row[i - 1]!) > 0.2).length;
    expect(steps).toBeGreaterThanOrEqual(8);
  });

  it("stands its headlamp on a flat shelf with daylight under it, not on a solid wedge", () => {
    // side-on between the shelf and the smokebox: mostly air
    const under: boolean[] = [];
    for (let x = 1.5; x < 2.25; x += 0.03) for (let y = livery === "jupiter" ? 2.3 : 2.645; y < (livery === "jupiter" ? 2.7 : 2.66); y += livery === "jupiter" ? 0.03 : 0.005) under.push(side(livery, x, y).length === 0);
    expect(under.filter(Boolean).length / under.length).toBeGreaterThan(0.5);
    expect(ahead(livery, 0.02, 3.18)[0]!.material).toBe("lampHead");
  });

  it("closes the smokebox with one flat front, the number on its disc", () => {
    const y = 1.97, out = livery === "jupiter" ? [0.3, 0.42, 0.55] : [0.34, 0.45, 0.6];
    const at = out.map((z) => ahead(livery, 0, y - z)[0]!.at);
    expect(Math.max(...at) - Math.min(...at)).toBeLessThan(0.05);
    expect(flip(at[0]!)).toBeCloseTo(livery === "jupiter" ? 2.29 : 1.63, 1);
    const disc = new Set<string>();
    for (let z = -0.15; z <= 0.15; z += 0.01) for (let v = -0.08; v <= 0.08; v += 0.01) disc.add(ahead(livery, z, y + v)[0]!.material);
    expect(disc).toContain("plateText");
    expect(disc).toContain("plate");
  });

  it("has a cab one can see through behind its glazed front light", () => {
    const rear = side(livery, livery === "jupiter" ? 9.5 : 9.45, 2.6);
    expect(rear).toEqual([]);
    expect(side(livery, 8.7, livery === "jupiter" ? 2.6 : 2.55).some((h) => h.material === "sash")).toBe(true);
  });

  it("shows the leading wheels' faces under open daylight, no block before them", () => {
    for (const axle of [2.0, 3.9]) {
      const first = [0.1, 0.2, 0.3].map((r) => side(livery, axle + r * 0.7, 0.38 - r * 0.7)[0]!);
      for (const h of first) expect(["wheel", "tyre", "tyreFace", "tread", "trim", "livery"], `${axle} ${h.material}`).toContain(h.material);
    }
  });

  it("stays free of flicker as its rods turn", () => {
    for (const unit of ["locomotive", "tender"]) {
      const glb = american440({ unit, livery }).toGlb("x") as never, n = sampleCount(glb);
      for (let k = 0; k < n; k++) expect(findCoplanarOverlaps(poseGlb(glb, k)), `${unit} sample ${k}`).toEqual([]);
    }
    expect(sampleCount(american440({ livery }).toGlb("x") as never)).toBeGreaterThan(4);
  }, 60000);
});

describe("Jupiter beside No. 119", () => {
  const top = (l: Livery, x0: number, x1: number) => Math.max(...model.get(l)!.flatMap((t) => t.p).filter((p) => flip(p[0]) > x0 && flip(p[0]) < x1).map((p) => p[1]));
  const width = (l: Livery, y: number) => 2 * Math.max(...model.get(l)!.flatMap((t) => t.p).filter((p) => p[1] > y).map((p) => Math.abs(p[2])));

  it("has the broad funnel against a slim straight stack", () => {
    expect(width("jupiter", 4.5)).toBeGreaterThan(1.5);
    expect(width("no119", 4.3)).toBeLessThan(0.62);
  });
  it("puts No. 119's steam dome, with its whistle, higher than Jupiter's", () => {
    expect(top("no119", 7.3, 7.7)).toBeGreaterThan(top("jupiter", 7.5, 7.85) + 0.2);
  });
  it("starts No. 119's long smokebox well ahead of Jupiter's", () => {
    expect(ahead("no119", 0, 1.5)[0]!.at - ahead("jupiter", 0, 1.55)[0]!.at).toBeGreaterThan(0.5);
  });
  it("keeps the stacks and the lamp apart in the distant models", () => {
    const wide = (livery: Livery) => {
      const { json, bin } = parseGlb(american440Lod({ livery }).toGlb("t"));
      return 2 * Math.max(...collectTriangles(json, bin, {}).flatMap((t) => t.p).filter((p) => p[1] > 4).map((p) => Math.abs(p[2])));
    };
    expect(wide("jupiter")).toBeGreaterThan(1.4);
    expect(wide("no119")).toBeLessThan(0.6);
  });
});
