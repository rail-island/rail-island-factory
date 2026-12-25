// Concorde's recognisable features (generator/concorde.ts, docs/models/world-aircraft.md).
import { describe, expect, it } from "vitest";
import { concordeModel, concordeModelLod } from "../generator/concorde";
import { boardingDoor } from "../generator/boardingDoor";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { poseGlb } from "../generator/glbPose";
import { collectTriangles, parseGlb } from "../generator/glbTriangles";

const LIVERIES = ["britishAirways", "airFrance"];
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

  it("paints each airline's own fin", () => {
    const fin = (l: string): string => [...new Set(models.get(l)!.tris.filter((t) => t.p.every((p) => p[1]! > 6.9)).map((t) => t.material))].sort().join();
    expect(fin("britishAirways")).toContain("baRed");
    expect(fin("airFrance")).toContain("afBlue");
    expect(fin("airFrance")).not.toContain("baRed");
  });
});
