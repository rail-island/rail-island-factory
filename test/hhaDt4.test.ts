// Hamburger Hochbahn type DT4 (generator/hhaDt4.ts): its cars, liveries, budget, gauge and paint. See docs/models/hha-dt4.md.
import { describe, expect, it } from "vitest";
import { DT4, DT4_DESIGNS, DT4_END_DOORS, DT4_END_LENGTH, DT4_LENGTH, DT4_MID_DOORS, DT4_MID_LENGTH } from "../generator/hhaDt4";
import { RED_FOOT } from "../generator/hhaDt4Nose";
import { findCoplanarOverlaps } from "../generator/coplanar";
import { glbStats } from "../generator/glbStats";
import { buildLodModel } from "../generator/lodModel";
import { lodBudget } from "../generator/lod";
import { isLeaf, type TreeNode } from "../generator/sourceTree";

const d = DT4_DESIGNS[0]!;

/** Every node under the scopes whose id ends in `name`. */
function under(n: TreeNode, name: string, out: TreeNode[] = [], inside = false): TreeNode[] {
  const hit = inside || n.id.split("/").pop() === name;
  if (hit) out.push(n);
  if (!isLeaf(n)) for (const c of n.children) under(c, name, out, hit);
  return out;
}

describe("the HHA DT4 unit", () => {
  it("is the cab body by default, four bodies of 60.28 m, with the published figures", () => {
    expect(d.id).toBe("proc-vehicle-hha-dt4");
    expect(d.references).toBe("hha-dt4");
    expect(d.params!.find((p) => p.name === "unit")!.default).toBe("endCar");
    expect(d.params!.find((p) => p.name === "livery")!.values.map((v) => v.value)).toEqual(["original", "dt45"]);
    const cars = d.params!.find((p) => p.name === "cars")!;
    expect(cars.default).toBe("4");
    expect(Math.max(...cars.values.map((v) => Number(v.value)))).toBe(4);
    expect(2 * DT4_END_LENGTH + 2 * DT4_MID_LENGTH).toBeCloseTo(DT4_LENGTH, 6);
    expect(d.game).toMatchObject({ maxspeed: 80 });
    // conductor rail: no pantograph; one motor bogie a body, 1,000 kW for the unit
    expect(DT4.metro).toBe(true);
    const v = d.game!.variants!;
    expect(v.find((x) => x.params.unit === "train" && !x.params.cars && !x.params.livery)!.power).toBe(1000);
    // two double doors a side on every body
    expect(DT4_END_DOORS).toHaveLength(2);
    expect(DT4_MID_DOORS).toHaveLength(2);
  });

  it("turns the second half's inner body so that its motor bogie stands by the halves' coupling", () => {
    expect(DT4.middleCarAt!(4, 1)).toBeUndefined();
    const [a, b] = DT4.midBogies!;
    const [c, e] = DT4.middleCarAt!(4, 2)!.midBogies!;
    expect(c).toBeCloseTo(DT4_MID_LENGTH - 0.3 - b, 6);
    expect(e).toBeCloseTo(DT4_MID_LENGTH - 0.3 - a, 6);
  });

  it("draws every body in both liveries within the gauge, in budget, without z-fighting", () => {
    for (const livery of ["original", "dt45"]) {
      for (const unit of ["endCar", "middleCar"]) {
        const glb = d.build({ unit, livery }).toGlb(unit);
        const st = glbStats(glb);
        expect(st.triangles).toBeLessThanOrEqual(16000);
        expect(st.max[2] - st.min[2]).toBeLessThanOrEqual(2.66);
        expect(st.max[2] - st.min[2]).toBeGreaterThan(2.55);
        expect(st.max[1]).toBeLessThanOrEqual(3.5);
        expect(findCoplanarOverlaps(glb)).toEqual([]);
      }
    }
  });

  it("keeps every window clear of the door leaves and the roof white, one window per leaf", () => {
    for (const lay of [DT4.layout!.end!, DT4.layout!.middle!]) {
      for (const [w0, w1] of lay.windows) {
        for (const [a, e] of lay.doors) expect(w1 <= Math.min(a, e) + 1e-9 || w0 >= Math.max(a, e) - 1e-9).toBe(true);
      }
    }
    // each leaf has its own centred window, not a pair straddling the leaves' edges
    expect(DT4.doorGlassPair).toBeUndefined();
    expect(DT4.doorGlassW!).toBeLessThan(0.65);
    for (const l of Object.values(DT4.liveries)) expect((l.palette.roofG as { color: string }).color).toBe((l.palette.body as { color: string }).color);
  });

  it("keeps the grey under the red roof band, so the band runs on unbroken from the cab over the doors (feedback)", () => {
    for (const livery of ["original", "dt45"]) {
      const root = d.build({ livery }).sourceTree(d.id, d.title).root;
      const grey = under(root, "cab-sides").concat(under(root, "leaf")).filter((n) => isLeaf(n) && n.material === "grey" && n.max);
      expect(grey.length).toBeGreaterThan(4);
      for (const n of grey) expect(n.max![1]).toBeLessThanOrEqual(RED_FOOT + 0.001);
      // every leaf carries the band over its head
      expect(under(root, "leaf").filter((n) => isLeaf(n) && n.material === "red")).toHaveLength(8);
    }
  });

  it("has no gangways: a window in every inner end wall and no bellows at the joints (feedback)", () => {
    const mid = d.build({ unit: "middleCar" }).sourceTree(d.id, d.title).root;
    const ends = under(mid, "end-windows").filter((n) => isLeaf(n) && n.material === "glass");
    expect(ends).toHaveLength(2);
    expect(under(mid, "diaphragm").filter(isLeaf)).toEqual([]);
    const cab = d.build({}).sourceTree(d.id, d.title).root;
    expect(under(cab, "end-windows").filter((n) => isLeaf(n) && n.material === "glass")).toHaveLength(1);
    // in the unit every joint's rig part is only a cover round the coupling bar, below the floor
    const train = d.build({ unit: "train" }).sourceTree(d.id, d.title).root;
    const bellows = under(train, "bellows").filter((n) => isLeaf(n) && n.max);
    expect(bellows.length).toBeGreaterThan(0);
    for (const n of bellows) expect(n.max![1]).toBeLessThan(0.9);
    expect(under(train, "end-windows").filter((n) => isLeaf(n) && n.material === "glass")).toHaveLength(6);
  });

  it("lays the unit out over its couplers and keeps the distant model in its budget", () => {
    for (const n of [2, 4]) {
      const st = glbStats(d.build({ unit: "train", cars: String(n) }).toGlb("t"));
      expect(st.max[0] - st.min[0]).toBeCloseTo(2 * DT4_END_LENGTH + (n - 2) * DT4_MID_LENGTH, 0);
      expect(buildLodModel(d, { unit: "train", cars: String(n) }).triangleCount()).toBeLessThanOrEqual(lodBudget(d));
    }
  });
});
