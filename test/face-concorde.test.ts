// Concorde's recognisable features (generator/concorde.ts, docs/models/world-aircraft.md).
import { describe, expect, it } from "vitest";
import { concordeModel, concordeModelLod } from "../generator/concorde";
import { boardingDoor } from "../generator/boardingDoor";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb } from "../generator/glbPose";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const LIVERIES = ["britishAirways", "britishAirways1984", "airFrance"];
const load = (glb: Uint8Array) => { const { json, bin } = parseGlb(glb); return collectTriangles(json, bin, {}); };
type T = ReturnType<typeof load>[number];
/** Metres behind the nose. */
const d = (p: readonly number[]): number => 30.83 - p[0]!;
const models = new Map(LIVERIES.map((l) => { const m = concordeModel(l); return [l, { m, glb: m.toGlb("t"), tris: [] as T[] }]; }));
for (const v of models.values()) v.tris = load(v.glb);
const ba = models.get("britishAirways")!;
const pts = (f: (t: T) => boolean): number[][] => ba.tris.filter(f).flatMap((t) => t.p as unknown as number[][]);

describe("Concorde", () => {
  it.each(LIVERIES)("keeps %s in the published box, the budget and free of fighting faces", (l) => {
    const { glb, tris } = models.get(l)!;
    expect(tris.length).toBeLessThanOrEqual(10_000);
    const axis = (k: number): number[] => { const v = tris.flatMap((t) => t.p.map((p) => p[k]!)); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; };
    [[-30.83, 30.83], [0, 12.2], [-12.8, 12.8]].forEach((want, k) => axis(k).forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 1)));
    expect(findCoplanarOverlaps(glb)).toEqual([]);
    const far = concordeModelLod(l);
    expect(far.triangleCount()).toBeLessThanOrEqual(200);
    expect(findCoplanarOverlaps(far.toGlb("t"))).toEqual([]);
  });

  it("stands on its wheels' flats and offers the front door to the game's stairs", () => {
    expect(Math.min(...ba.tris.flatMap((t) => t.p.map((p) => p[1]!)))).toBeCloseTo(0, 3);
    const door = boardingDoor(ba.tris, 180);
    expect(door).not.toBeNull();
    expect(d(door!)).toBeCloseTo(11.8, 0);
    expect(door![1]).toBeCloseTo(4.3, 0);
  });

  it("sweeps an ogee leading edge: steep at the root, shallower outboard, steep again at the tip", () => {
    const wing = pts((t) => t.material === "white" && t.p.every((p) => p[1]! < 4.8));
    const lead = (z: number): number => Math.min(...wing.filter((p) => Math.abs(p[2]! - z) < 0.02).map(d));
    const slope = (a: number, b: number): number => (lead(b) - lead(a)) / (b - a);
    expect(slope(2.13, 3.05)).toBeGreaterThan(3);
    expect(slope(7, 9.6)).toBeLessThan(1.7);
    expect(slope(11.6, 12.4)).toBeGreaterThan(2.2);
  });

  it("pairs its engines in two dark-ended boxes under the wing, two nozzles each", () => {
    const bay = pts((t) => t.material === "nozzle");
    for (const s of [-1, 1]) {
      const z = bay.map((p) => s * p[2]!).filter((v) => v > 0);
      expect(Math.min(...z)).toBeGreaterThan(3.8);
      expect(Math.max(...z)).toBeLessThan(6.9);
    }
    expect(Math.min(...bay.map(d))).toBeCloseTo(41.4, 1);
  });

  it("glazes the visor on the nose and turns both down 12.5 degrees on the clip nose", () => {
    const visor = pts((t) => t.material === "glass" && t.p.every((p) => d(p) < 6.8 && p[1]! > 4.7));
    expect(visor.length).toBeGreaterThan(60);
    expect(ba.m.clipDrives()?.nose).toEqual({ drive: "droop" });
    const down = poseGlb(ba.glb, 8, 0);
    expect(findCoplanarOverlaps(down)).toEqual([]);
    const tip = (ts: T[]): number[] => ts.flatMap((t) => t.p as unknown as number[][]).reduce((a, b) => (b[0]! > a[0]! ? b : a));
    expect(tip(ba.tris)[1]).toBeCloseTo(3.85, 1);
    expect(tip(load(down))[1]!).toBeLessThan(2.6);
  });

  it("sinks the visor into the drooped nose, which bares the windscreen", () => {
    const { json } = parseGlb(ba.glb) as unknown as { json: { nodes: Array<{ name: string; children?: number[] }> } };
    const nose = json.nodes.find((n) => n.name === "nose")!;
    expect(nose.children?.map((k) => json.nodes[k]!.name)).toContain("visor");
    const [up, down] = [load(ba.glb), load(poseGlb(ba.glb, 8, 0))];
    // what a look straight down on the nose meets first, over the visor's length
    const seen = (ts: T[], from: number, to: number): Set<string> => {
      const out = new Set<string>();
      const near = ts.filter((t) => t.p.some((p) => d(p) < 9));
      for (let at = from; at <= to; at += 0.1) for (const z of [-0.61, -0.33, -0.11, 0.13, 0.37, 0.59]) {
        let [best, mat] = [-Infinity, ""];
        const X = 30.83 - at;
        for (const t of near) {
          const [a, b, c] = t.p as unknown as number[][];
          const det = (b![2]! - c![2]!) * (a![0]! - c![0]!) + (c![0]! - b![0]!) * (a![2]! - c![2]!);
          if (Math.abs(det) < 1e-9) continue;
          const u = ((b![2]! - c![2]!) * (X - c![0]!) + (c![0]! - b![0]!) * (z - c![2]!)) / det;
          const v = ((c![2]! - a![2]!) * (X - c![0]!) + (a![0]! - c![0]!) * (z - c![2]!)) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = u * a![1]! + v * b![1]! + (1 - u - v) * c![1]!;
          if (y > best) [best, mat] = [y, t.material];
        }
        out.add(mat);
      }
      return out;
    };
    expect(seen(up, 5.2, 5.9)).toContain("glass");
    expect([...seen(down, 4, 5.9)]).toEqual(["white"]);
    // the upright windscreen is in the light behind the deck
    expect(seen(down, 6.2, 6.8)).toContain("glass");
  });

  it("bends the outer wing's leading edge down", () => {
    const lead = (z: number): number => { const v = pts((t) => t.material === "white" && t.p.every((p) => p[1]! < 4.8)).filter((p) => Math.abs(p[2]! - z) < 0.02); return v.reduce((a, b) => (d(b) < d(a) ? b : a))[1]!; };
    expect(lead(9.6)).toBeLessThan(3.42 - 0.2);
  });

  it("paints each airline's own fin", () => {
    const fin = (l: string): string => [...new Set(models.get(l)!.tris.filter((t) => t.p.every((p) => p[1]! > 6.9)).map((t) => t.material))].sort().join();
    expect(fin("britishAirways")).toContain("baRed");
    expect(fin("britishAirways1984")).toContain("baBlue");
    expect(fin("airFrance")).toContain("afBlue");
    expect(fin("airFrance")).not.toContain("baRed");
  });
});
