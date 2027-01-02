// The North American streamlined carbodies (generator/usCarbodies.ts, carbodyKit.ts).
// See docs/models/us-carbodies.md.
import { describe, expect, it } from "vitest";
import { ACELA_LENGTH, SUPERLINER_LENGTH, US_CARBODIES, acela, acelaTrain, amtrakSuperliner, emdF7 } from "../generator/usCarbodies";
import { F7_UNIT_LENGTH, f7Set } from "../generator/emdF7";
import { LOADING_GAUGES } from "../generator/loadingGauge";
import { readTriangles } from "../generator/renderGlbThumb";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

function leaves(n: TreeNode): LeafNode[] {
  return isLeaf(n) ? [n] : n.children.flatMap(leaves);
}

const ft = (feet: number, inches = 0) => feet * 0.3048 + inches * 0.0254;
const design = (id: string) => US_CARBODIES.find((d) => d.id === id)!;

/** Published length over the couplers and the number of axles. */
const LOCOS: Record<string, { length: number; axles: number; liveries: string[] }> = {
  "proc-vehicle-emd-f7": { length: ft(50, 8), axles: 4, liveries: ["santaFe", "unionPacific", "southernPacific"] },
  "proc-vehicle-ge-p42dc": { length: ft(69), axles: 4, liveries: ["phaseV", "phaseIII", "via"] },
  "proc-vehicle-emd-f40ph": { length: ft(56, 2), axles: 4, liveries: ["phaseIII", "phaseII"] },
  "proc-vehicle-siemens-alc42": { length: 21.79, axles: 4, liveries: ["phaseVII", "midwest"] },
  "proc-vehicle-prr-gg1": { length: ft(79, 6), axles: 10, liveries: ["brunswick", "tuscan", "pennCentral"] },
};

describe("the US carbodies", () => {
  it("are seven designs on the US loading gauge with their references", () => {
    expect(US_CARBODIES.map((d) => d.id)).toEqual([...Object.keys(LOCOS), "proc-vehicle-amtrak-superliner", "proc-vehicle-amtrak-acela"]);
    for (const d of US_CARBODIES) {
      expect(d.loadingGauge).toBe("us");
      expect(d.references).toBe(d.id.replace("proc-vehicle-", "").replace("amtrak-", "amtrak-"));
      for (const p of d.params ?? []) for (const v of p.values) expect(v.title.length, `${d.id} ${v.value}`).toBeLessThanOrEqual(16);
    }
    expect(design("proc-vehicle-prr-gg1").catalog).toMatchObject({ traction: "electric", group: "loco" });
    expect(design("proc-vehicle-emd-f7").catalog).toMatchObject({ traction: "diesel", group: "loco" });
  });

  for (const [id, f] of Object.entries(LOCOS)) {
    const d = design(id);
    it(`${id}: every livery at its published length, inside the gauge and the budget, without z-fighting`, () => {
      expect(d.params![0]!.values.map((v) => v.value)).toEqual(f.liveries);
      for (const livery of f.liveries) {
        const m = d.build({ livery });
        const glb = m.toGlb(id);
        const s = glbStats(glb);
        expect(s.triangles).toBeLessThanOrEqual(16000);
        expect(s.min[1]).toBeCloseTo(0, 2);
        expect(s.max[0] - s.min[0]).toBeCloseTo(f.length, 1);
        expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(LOADING_GAUGES.us.width);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
        const nodes = leaves(m.sourceTree(id, d.title).root);
        expect(nodes.filter((n) => /\/wheelset(-\d+)?\/sweep-1$/.test(n.id))).toHaveLength(f.axles);
        // the body and its fixed fittings under the gauge's height (a raised pantograph aside)
        const fixed = nodes.filter((n) => !n.id.includes("pantograph"));
        expect(Math.max(...fixed.map((n) => n.max![1]))).toBeLessThanOrEqual(LOADING_GAUGES.us.height);
      }
      expect(d.build().rig!.supports!.length).toBe(id === "proc-vehicle-prr-gg1" ? 4 : 2);
    });
  }

  it("draws the GG1 with two diamond pantographs, the rear one raised", () => {
    const m = design("proc-vehicle-prr-gg1").build();
    const nodes = leaves(m.sourceTree("gg1", "GG1").root);
    // the folded front one stays low on the roof; the raised rear one reaches the game's wire
    const front = nodes.filter((n) => n.id.startsWith("roof/front-pantograph/"));
    expect(front.length).toBeGreaterThan(0);
    expect(Math.max(...front.map((n) => n.max![1]))).toBeLessThan(5.0);
    expect(glbStats(m.toGlb("gg1")).max[1]).toBeGreaterThan(5.8);
  });

  it("draws the P42DC's cab end, sides and rear in each livery", () => {
    // its face, paint and lettering: test/face-ge-p42dc.test.ts
    const d = design("proc-vehicle-ge-p42dc");
    for (const livery of ["phaseV", "phaseIII", "via"]) {
      const nodes = leaves(d.build({ livery }).sourceTree("p42", d.title).root);
      const ids = nodes.map((n) => n.id);
      for (const scope of ["cab-end/windscreen/", "cab-end/skirt/", "left-side/cab-window/", "right-side/air-intakes/", "lettering/left-side/", "rear-end/gangway/"])
        expect(ids.some((i) => i.startsWith(scope)), `${livery} ${scope}`).toBe(true);
      // the windscreen stands on the raked face: its foot ahead of its head by the rake
      const ws = nodes.filter((n) => n.id.startsWith("cab-end/windscreen/"));
      expect(Math.max(...ws.map((n) => n.max![0])) - Math.min(...ws.map((n) => n.min![0]))).toBeGreaterThan(0.25);
    }
  });

  it("gives the F7 and the Acela shaped windscreens and their own nose lamps", () => {
    const scopes = (id: string, params?: Record<string, string>) => leaves(design(id).build(params).sourceTree(id, design(id).title).root).map((n) => n.id);
    // the F7: the headlight in its hood, two class lights and two number boards (housing, board and figures each); its face: test/face-emd-f7.test.ts
    const f7 = scopes("proc-vehicle-emd-f7");
    expect(f7.some((n) => n.startsWith("nose/headlights/hood/"))).toBe(true);
    expect(f7.filter((n) => n.startsWith("nose/class-lights/")).length).toBe(4);
    expect(f7.filter((n) => n.startsWith("nose/number-boards/")).length).toBe(6);
    // the Acela: one cab face - its paints, the side glazing, the windscreen's surround and two panes, wipers and four headlights (more: test/face-amtrak-acela.test.ts)
    const ac = scopes("proc-vehicle-amtrak-acela");
    for (const part of ["blue-band", "cab-roof", "side-glazing", "side-pane-1", "surround-1", "pane-1", "pane-2"]) expect(ac.filter((n) => n.startsWith(`nose/cab-face/skin/${part}/`)).length).toBeGreaterThan(0);
    expect(new Set(ac.filter((n) => n.startsWith("nose/cab-face/fittings/lamps/")).map((n) => n.split("/")[4])).size).toBe(4);
    expect(ac.filter((n) => n.startsWith("nose/cab-face/fittings/wipers/")).length).toBeGreaterThan(0);
  });

  it("forms the F7 sets A-B, A-B-A and A-B-B-A at their lengths, the rear A unit turned", () => {
    expect(f7Set(2).map((s) => s.unit)).toEqual(["aUnit", "bUnit"]);
    expect(f7Set(3).map((s) => [s.unit, s.turned])).toEqual([["aUnit", false], ["bUnit", false], ["aUnit", true]]);
    expect(f7Set(4).map((s) => s.unit)).toEqual(["aUnit", "bUnit", "bUnit", "aUnit"]);
    expect(F7_UNIT_LENGTH.bUnit).toBeCloseTo(ft(50), 2);
    for (const livery of ["santaFe", "unionPacific", "southernPacific"]) {
      const b = emdF7({ livery, unit: "bUnit" });
      const g = b.toGlb("b");
      const s = glbStats(g);
      expect(s.max[0] - s.min[0]).toBeCloseTo(ft(50), 1);
      expect(s.triangles).toBeLessThanOrEqual(16000);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(LOADING_GAUGES.us.width);
      expect(findCoplanarOverlaps(g)).toEqual([]);
      expect(b.rig!.supports).toHaveLength(2);
    }
    for (const n of [2, 3, 4]) {
      const m = emdF7({ unit: "train", cars: String(n) });
      const g = m.toGlb("set");
      const s = glbStats(g);
      const want = f7Set(n).reduce((t, u) => t + F7_UNIT_LENGTH[u.unit], 0);
      expect(s.max[0] - s.min[0]).toBeCloseTo(want, 1);
      expect(m.rig!.sections).toHaveLength(n);
      expect(m.rig!.joints).toHaveLength(n - 1);
      expect(m.rig!.supports).toHaveLength(2 * n);
      if (n === 3) expect(findCoplanarOverlaps(g)).toEqual([]);
    }
    const f7 = design("proc-vehicle-emd-f7");
    for (const params of [{ unit: "bUnit" }, { unit: "train", cars: "4" }] as Array<Record<string, string>>) {
      const low = buildLodModel(f7, params);
      expect(low.triangleCount()).toBeGreaterThan(0);
      expect(low.triangleCount()).toBeLessThanOrEqual(lodBudget(f7));
    }
  });

  it("forms the Acela with a power car at each end and first class behind the leading one", () => {
    expect(acelaTrain(4).map((s) => s.car)).toEqual(["powerCar", "firstClass", "businessClass", "powerCar"]);
    expect(acelaTrain(8).map((s) => s.car)).toEqual(["powerCar", "firstClass", "businessClass", "businessClass", "cafe", "businessClass", "businessClass", "powerCar"]);
    for (const n of [3, 4, 8]) {
      const s = glbStats(acela({ unit: "train", cars: String(n) }).toGlb("t"));
      const want = 2 * ACELA_LENGTH.powerCar + (n - 2) * ACELA_LENGTH.coach;
      expect(s.max[0] - s.min[0]).toBeCloseTo(want, 1);
      expect(acela({ unit: "train", cars: String(n) }).rig!.sections).toHaveLength(n);
    }
  });

  it("builds every Acela car on its own two trucks, in budget, without z-fighting", () => {
    for (const unit of ["powerCar", "businessClass", "firstClass", "cafe"]) {
      const m = acela({ unit });
      const glb = m.toGlb(unit);
      const s = glbStats(glb);
      expect(s.triangles).toBeLessThanOrEqual(16000);
      expect(s.max[0] - s.min[0]).toBeCloseTo(unit === "powerCar" ? ACELA_LENGTH.powerCar : ACELA_LENGTH.coach, 1);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(m.rig!.supports).toHaveLength(2);
    }
  });

  it("builds the Superliner coach and sleeper at 85 ft and 16 ft 2 in, on two trucks, with a door each side", () => {
    for (const unit of ["coach", "sleeper"]) {
      const m = amtrakSuperliner({ unit });
      const glb = m.toGlb(unit);
      const s = glbStats(glb);
      expect(s.max[0] - s.min[0]).toBeCloseTo(SUPERLINER_LENGTH, 1);
      expect(s.max[1]).toBeCloseTo(ft(16, 2), 1);
      expect(s.max[2] - s.min[2]).toBeLessThanOrEqual(LOADING_GAUGES.us.width);
      expect(s.triangles).toBeLessThanOrEqual(16000);
      expect(findCoplanarOverlaps(glb)).toEqual([]);
      expect(m.rig!.supports).toHaveLength(2);
      expect(new Set(m.animations().filter((c) => c.drive.drive === "door").map((c) => (c.drive as { side: string }).side))).toEqual(new Set(["left", "right"]));
    }
  });

  it("drops the Superliner's floor between the trucks, keeps the stripes off its ends and lays out each side by the photographs", () => {
    for (const unit of ["coach", "sleeper"]) {
      const tris = readTriangles(amtrakSuperliner({ unit }).toGlb(unit));
      const silver = tris.filter((t) => t.material === "slSilver");
      const lowest = (x0: number, x1: number) => Math.min(...silver.filter((t) => t.p.every((p) => p[0] >= x0 && p[0] <= x1 && Math.abs(p[2]) > 1.4)).flatMap((t) => t.p.map((p) => p[1])));
      // the side reaches down to 0.38 m over the low floor, ends at 1.10 m over the trucks (the corner steps aside)
      expect(lowest(-7.3, 7.4)).toBeCloseTo(0.38, 2);
      expect(lowest(-13, -7.28)).toBeGreaterThan(0.37);
      // the blue band runs along the sides only: none on the end walls
      const ends = tris.filter((t) => t.material === "slBlue" && t.p.every((p) => Math.abs(p[0]) > 12.5));
      expect(ends.every((t) => t.p.some((p) => Math.abs(p[2]) > 1.3))).toBe(true);
      // windows per side, the door's aside: the same upper count on both, the sleeper with one window more downstairs (docs/models/us-carbodies.md)
      const glass = (s: number, lo: number, hi: number) => tris.filter((t) => t.material === "glass" && t.p.every((p) => s * p[2] > 1.4 && p[1] > lo && p[1] < hi && (lo > 3 || Math.abs(p[0] - 1.85) > 0.4))).length;
      for (const s of [1, -1]) expect(glass(s, 1.2, 1.9)).toBe(glass(s, 3.3, 4.2) / 11 * (unit === "sleeper" ? 4 : 3));
      expect(glass(1, 3.3, 4.2)).toBeGreaterThan(0);
    }
  });

  it("builds the same bytes twice and keeps valid distant models", () => {
    for (const d of US_CARBODIES) {
      expect(Buffer.from(d.build().toGlb("a")).equals(Buffer.from(d.build().toGlb("a")))).toBe(true);
      const low = buildLodModel(d);
      expect(low.triangleCount()).toBeGreaterThan(0);
      expect(low.triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
