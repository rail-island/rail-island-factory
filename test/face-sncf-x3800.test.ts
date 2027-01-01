// What tells the SNCF X 3800 "Picasso" from other railcars (docs/models/france-trains.md): the driver's
// door behind each front corner, the short turret leaning in at both ends on the right of the roof, the
// lamps in fairings out of the corners, two different ends and bare wheels under an inside frame.

import { describe, expect, it } from "vitest";
import { collectTriangles, parseGlb, type Tri } from "../generator/glbTriangles";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { DOOR_SAMPLES } from "../generator/doors";
import { FR_UNITS } from "../generator/frUnits";
import { poseGlb } from "../generator/glbPose";

const d = FR_UNITS.find((x) => x.id === "proc-vehicle-sncf-x3800")!;
const m = d.build({});
const { json, bin } = parseGlb(m.toGlb("t"));
const ts: Tri[] = collectTriangles(json, bin);
type Node = { id: string; min?: number[]; max?: number[]; children?: Node[] };
const nodes: Node[] = [];
const walk = (n: Node) => { nodes.push(n); for (const k of n.children ?? []) walk(k); };
walk(m.sourceTree(d.id, d.title).root as Node);
const find = (re: RegExp) => nodes.filter((n) => re.test(n.id) && n.min && n.max);
/** The face's tip: the coupling plane less the buffers' reach. */
const TIP = 21.85 / 2 - 0.65;
/** The points of some materials in a box (t behind the front's tip, heights, side). */
const inBox = (mats: string[], t0: number, t1: number, y0: number, y1: number, side: (z: number) => boolean) =>
  ts.filter((t) => mats.includes(t.material) && t.p.every((p) => p[0]! <= TIP - t0 && p[0]! >= TIP - t1 && p[1]! >= y0 && p[1]! <= y1 && side(p[2]!)));

describe("the SNCF X 3800 Picasso", () => {
  it("has the driver's door with its window between each front corner and the first side window", () => {
    const doors = find(/drivers-door$/);
    expect(doors).toHaveLength(2);
    for (const side of [(z: number) => z > 1.4, (z: number) => z < -1.4]) {
      const glass = inBox(["glass"], 0.4, 1.15, 1.6, 2.5, side).flatMap((t) => t.p);
      const [lo, hi] = [Math.min(...glass.map((p) => p[1]!)), Math.max(...glass.map((p) => p[1]!))];
      const w = Math.max(...glass.map((p) => p[0]!)) - Math.min(...glass.map((p) => p[0]!));
      expect(hi - lo).toBeGreaterThan(0.7);
      expect(w).toBeLessThan(0.5);
      // plain wall between the door and the cab's window
      expect(inBox(["glass"], 1.1, 1.4, 1.6, 2.5, side)).toHaveLength(0);
    }
  });
  it("leans both ends of a short turret in toward its middle, flush with the right side", () => {
    const shell = ts.filter((t) => t.material === "cream").flatMap((t) => t.p).filter((p) => p[2]! > 0.44 && p[1]! > 3.1);
    const span = (y0: number, y1: number) => { const x = shell.filter((p) => p[1]! >= y0 && p[1]! <= y1).map((p) => p[0]!); return [Math.min(...x), Math.max(...x)] as const; };
    const [low, high] = [span(3.1, 3.4), span(3.85, 3.96)];
    expect(low[1] - high[1]).toBeGreaterThan(0.2);
    expect(high[0] - low[0]).toBeGreaterThan(0.2);
    expect(high[1] - high[0]).toBeLessThan(2);
    expect(Math.max(...shell.map((p) => p[2]!))).toBeGreaterThan(1.45);
  });
  it("carries its lamps in red fairings that stand out of the corners", () => {
    for (const f of find(/lamp(-\d+)?\/fairing$/)) {
      expect(f.max![0]! - f.min![0]!).toBeGreaterThan(0.45);
      expect(Math.max(Math.abs(f.min![0]!), Math.abs(f.max![0]!))).toBeGreaterThan(TIP + 0.05);
    }
    expect(find(/lamp(-\d+)?\/fairing$/)).toHaveLength(4);
  });
  it("has four windows under the turret, three at the saloon end and a plough only there", () => {
    expect(find(/(^|\/)cab-face\/skin\/pane-\d+$/)).toHaveLength(4);
    expect(find(/(^|\/)rear-cab-face\/skin\/pane-\d+$/)).toHaveLength(3);
    const plough = find(/plough$/);
    expect(plough).toHaveLength(1);
    expect(plough[0]!.max![0]!).toBeLessThan(0);
  });
  it("shows bare wheel faces outside the bogie frames", () => {
    for (const f of find(/(^|\/)frame$/)) expect(Math.max(...[f.min![2]!, f.max![2]!].map(Math.abs))).toBeLessThan(0.66);
    expect(ts.some((t) => t.material === "wheelFace" && t.p.every((p) => Math.abs(p[2]!) > 0.805))).toBe(true);
  });
  it("blinds the toilet's window on the left only and smokes beside the turret, ahead of it", () => {
    const z = ts.filter((t) => t.material === "frosted").flatMap((t) => t.p).map((p) => p[2]!);
    expect(z.length).toBeGreaterThan(0);
    expect(Math.max(...z)).toBeLessThan(0);
    const pipe = find(/exhaust$/)[0]!;
    expect(TIP - pipe.max![0]!).toBeLessThan(2);
    expect(pipe.max![1]!).toBeGreaterThan(3.4);
  });
  it("slides its doors outside the grab rails, never in their plane", () => {
    const doors = m.animations().map((c, i) => ({ c, i })).filter(({ c }) => c.drive.drive === "door");
    expect(doors.length).toBeGreaterThan(0);
    for (const k of [DOOR_SAMPLES / 2, DOOR_SAMPLES]) {
      let posed = m.toGlb("t");
      for (const { i } of doors) posed = poseGlb(posed, k, i);
      expect(findCoplanarOverlaps(posed, undefined, { interiors: true })).toEqual([]);
    }
  });
});
