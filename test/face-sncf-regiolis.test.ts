// What makes the Regiolis recognisable (docs/models/france-trains.md, assets/sncf-regiolis/SOURCES.md):
// the rounded dome over a deep raked windscreen, the lamp clusters low at the corners apart from the
// glass, the wide tapering coupler opening in the bumper, the flank's colour running forward to the
// lamps, and each car's own doors, windows and roof.
import { beforeAll, describe, expect, it } from "vitest";
import { REGIOLIS_SERIES, sncfRegiolis, sncfRegiolisLod } from "../generator/frRegiolis.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
/** The bumper's face; the coupler reaches 0.2 m ahead of it. */
const TIP = 20.1 / 2 - 0.2;

describe("Regiolis", () => {
  const cars: Record<string, LeafNode[]> = {};
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const nose = (part: string) => new RegExp(`^${NOSE}/${part}(-2)?/`);
  beforeAll(() => {
    for (const livery of ["ter", "grandEst"]) for (const unit of ["endCar", "middleCar"]) cars[`${livery} ${unit}`] = leaves(sncfRegiolis({ unit, livery }).sourceTree("x", "x").root);
  });

  it("closes the cab with a dome over the windscreen, higher than the roof fairings", () => {
    const end = cars["ter endCar"]!, dome = box(nose("cap"), end, "cap"), glass = box(new RegExp(`^${NOSE}/windscreen`), end, "screenGlass");
    expect(dome.max[1]).toBeGreaterThan(4.1);
    expect(dome.max[1]! - dome.min[1]!).toBeGreaterThan(0.5);
    expect(dome.max[1]).toBeGreaterThan(REGIOLIS_SERIES.S + 1.1);
    // the glass is deep and raked, its foot over the bonnet
    expect(glass.max[1]! - glass.min[1]!).toBeGreaterThan(1.0);
    expect(glass.max[0]! - glass.min[0]!).toBeGreaterThan(1.0);
    expect(glass.max[1]).toBeLessThan(dome.max[1]!);
    expect(of(new RegExp(`^${NOSE}/dome-lamp`), end, "lampHead").length).toBeGreaterThan(0);
  });

  it("sets the lamps in clusters of their own low at the corners, apart from the windscreen", () => {
    for (const livery of ["ter", "grandEst"]) {
      const end = cars[`${livery} endCar`]!, housing = box(nose("lamps"), end, "lampHousing"), glass = box(new RegExp(`^${NOSE}/windscreen`), end, "screenGlass");
      const lit = of(nose("lamps"), end, "lampHead");
      expect(housing.max[1]).toBeLessThan(glass.min[1]!);
      // a pair, each outside the middle half of the face
      expect(lit.some((n) => n.min![2]! > 0.8) && lit.some((n) => n.max![2]! < -0.8)).toBe(true);
      expect(lit.every((n) => Math.min(Math.abs(n.min![2]!), Math.abs(n.max![2]!)) > 0.8)).toBe(true);
    }
  });

  it("opens the bumper from the bonnet to its foot round the coupler", () => {
    const end = cars["ter endCar"]!, cheeks = of(new RegExp(`^${NOSE}/cheek`), end, "bumperCheek"), b = box(new RegExp(`^${NOSE}/cheek`), end, "bumperCheek");
    expect(b.max[2]! - b.min[2]!).toBeGreaterThan(1.2);
    expect(b.max[1]! - b.min[1]!).toBeGreaterThan(0.85);
    // wider above than at the foot
    const reach = (y0: number, y1: number) => Math.max(...cheeks.filter((n) => n.min![1]! >= y0 && n.max![1]! <= y1).map((n) => n.max![2]!));
    expect(reach(1.0, 1.7)).toBeGreaterThan(reach(0.4, 0.8) + 0.05);
    expect(box(new RegExp(`^${NOSE}/coupler`), end).max[0]).toBeCloseTo(TIP + 0.2, 2);
  });

  it("carries each scheme's colour over the flank to the lamps", () => {
    for (const [livery, mat] of [["ter", "cyan"], ["grandEst", "blue"]] as Array<[string, string]>) {
      const b = box(nose("flank"), cars[`${livery} endCar`]!, mat);
      expect(b.max[0], livery).toBeGreaterThan(TIP - 0.65);
      expect(b.min[0], livery).toBeLessThan(TIP - 2.4);
    }
    // the blue is a band with white over and under it; the cyan covers the flank to its seam
    const fluo = cars["grandEst endCar"]!;
    expect(box(nose("flank"), fluo, "blue").min[1]).toBeGreaterThan(box(nose("flank"), fluo, "noseWhite").min[1]! + 0.5);
    expect(of(nose("flank"), cars["ter endCar"]!, "noseWhite")).toHaveLength(0);
  });

  it("gives each car its own doors and windows", () => {
    const count = (from: LeafNode[], what: string) => new Set(of(new RegExp(`^body/right-side/${what}`), from).map((n) => n.id.split("/").slice(0, 4).join("/"))).size;
    // two leaves a doorway: one doorway a side, two in the suburban set's end cars
    expect(count(cars["ter endCar"]!, "doors/")).toBe(2);
    expect(count(cars["ter middleCar"]!, "doors/")).toBe(2);
    expect(count(cars["grandEst endCar"]!, "doors/")).toBe(4);
    expect(count(cars["grandEst middleCar"]!, "doors/")).toBe(2);
    expect(count(cars["ter endCar"]!, "windows-\\d/")).toBe(7);
    expect(count(cars["ter middleCar"]!, "windows-\\d/")).toBe(7);
  });

  it("raises one pantograph, on the second car, whose roof is its own", () => {
    const train = sncfRegiolis({ unit: "train", cars: "4", livery: "ter" }), all = leaves(train.sourceTree("x", "x").root);
    const b = box(/panto/, all, "pantograph");
    expect(b.max[0]).toBeLessThan(40.2 / 2 + 15.8 - 20.1);
    expect(b.min[0]).toBeGreaterThan(0);
    expect(REGIOLIS_SERIES.middleCarAt!(4, 1)?.fittings).toBeUndefined();
    expect(REGIOLIS_SERIES.middleCarAt!(4, 2)?.fittings).toBeDefined();
  });

  it("marks every pane as glass and nothing else", () => {
    for (const v of Object.values(REGIOLIS_SERIES.liveries)) for (const [name, m] of Object.entries(v.palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of ["ter", "grandEst"]) for (const v of [{ unit: "endCar" }, { unit: "middleCar" }, { unit: "train", cars: "3" }, { unit: "train", cars: "4" }] as ParamValues[]) {
      const p = { ...v, livery } as ParamValues, m = sncfRegiolis(p), n = v.unit === "train" ? Number(v.cars) : 1, far = sncfRegiolisLod(p);
      expect(m.exteriorTriangleCount()).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test"))).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far"))).toEqual([]);
      expect(far.triangleCount()).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
