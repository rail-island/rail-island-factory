// What makes the Regio 2N recognisable (docs/models/france-trains.md, assets/sncf-regio2n/SOURCES.md):
// the sunken windscreen in its dark surround under a dark dome with three lamps, the coloured fins beside
// it, smooth almond lamps sweeping up into the side, the open recess round the coupler, clean paint blocks,
// and double-deck cars alternating with low access cars.
import { beforeAll, describe, expect, it } from "vitest";
import { REGIO2N_LENGTHS, sncfRegio2n, sncfRegio2nLod } from "../generator/frRegio2n.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const NOSE = "cab-face/fittings/nose";
const UNITS = ["endCar", "middleCar", "singleDeckCar", "singleDeckEnd"], LIVERIES = ["ter", "transilien"];
/** The nose's tip; the coupler reaches 0.2 m ahead of it. */
const TIP = REGIO2N_LENGTHS.dEnd / 2 - 0.2;

describe("Regio 2N", () => {
  const cars: Record<string, LeafNode[]> = {};
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  const nose = (part: string) => new RegExp(`^${NOSE}/${part}(-2)?/`);
  beforeAll(() => {
    for (const livery of LIVERIES) for (const unit of UNITS) cars[`${livery} ${unit}`] = leaves(sncfRegio2n({ unit, livery }).sourceTree("x", "x").root);
  });

  it("frames the windscreen in black under a dark dome with three lamps", () => {
    for (const livery of LIVERIES) for (const unit of ["endCar", "singleDeckEnd"]) {
      const end = cars[`${livery} ${unit}`]!, glass = box(nose("windscreen"), end, "screenGlass"), mask = box(nose("windscreen"), end, "maskBlack"), dome = box(nose("dome"), end, "dome");
      for (const i of [1, 2]) { expect(mask.max[i]).toBeGreaterThan(glass.max[i]! + 0.04); expect(mask.min[i]).toBeLessThan(glass.min[i]! - 0.04); }
      expect(glass.max[1]! - glass.min[1]!).toBeGreaterThan(1.0);
      expect(dome.min[1]).toBeGreaterThanOrEqual(mask.max[1]! - 0.01);
      expect(dome.max[1]).toBeGreaterThan(4.2);
      const lamps = box(nose("dome-lamps"), end);
      expect(lamps.min[1]).toBeGreaterThan(dome.min[1]!);
      expect(of(nose("dome-lamps"), end, "lampHead").length).toBeGreaterThan(0);
      expect(of(nose("dome-lamps"), end, "lampDull").length).toBeGreaterThan(0);
    }
  });

  it("sets coloured fins beside the glass, standing out over it", () => {
    for (const livery of LIVERIES) {
      const end = cars[`${livery} endCar`]!, fin = box(nose("flank"), end, "blue"), glass = box(nose("windscreen"), end, "screenGlass");
      expect(fin.max[1]).toBeGreaterThan(glass.max[1]!);
      expect(fin.min[1]).toBeLessThan(glass.min[1]!);
      expect(fin.max[0]).toBeGreaterThan(glass.max[0]!);
    }
    // the TER mask runs back to the cab door, the Transilien's fin does not
    expect(box(nose("flank"), cars["ter endCar"]!, "blue").min[0]).toBeLessThan(TIP - 2.2);
  });

  it("glazes each lamp as one pane in a dark seal, sweeping up and back into the side", () => {
    const end = cars["ter endCar"]!;
    for (const [part, k] of [["lamps", 1], ["lamps-2", -1]] as Array<[string, number]>) {
      const re = new RegExp(`^${NOSE}/${part}/`), pane = box(re, end, "lampGlass"), seal = box(re, end, "lampSeal"), lit = box(re, end, "lampHead");
      expect(pane.max[1]! - pane.min[1]!).toBeGreaterThan(0.45);
      expect(pane.max[0]! - pane.min[0]!).toBeGreaterThan(0.6);
      for (const i of [0, 1, 2]) { expect(seal.max[i]).toBeGreaterThan(pane.max[i]!); expect(seal.min[i]).toBeLessThan(pane.min[i]!); expect(lit.max[i]).toBeLessThan(pane.max[i]!); expect(lit.min[i]).toBeGreaterThan(pane.min[i]!); }
      expect(Math.min(Math.abs(lit.min[2]!), Math.abs(lit.max[2]!)) * k * Math.sign(lit.max[2]!)).toBeGreaterThan(0.8);
      expect(of(re, end, "lampRed").length).toBeGreaterThan(0);
    }
  });

  it("opens the skirt round the coupler, which reaches the coupling plane", () => {
    const end = cars["ter endCar"]!, recess = box(nose("recess"), end, "recessDark");
    expect(recess.max[2]! - recess.min[2]!).toBeGreaterThan(1.4);
    expect(recess.max[1]! - recess.min[1]!).toBeGreaterThan(1.0);
    expect(box(nose("coupler"), end).max[0]).toBeCloseTo(TIP + 0.2, 2);
  });

  it("keeps the nose symmetric across the car", () => {
    for (const part of ["flank", "lamps", "rim", "bonnet", "skirt", "cab-door"]) {
      const b = box(nose(part), cars["transilien endCar"]!);
      expect(b.max[2]! + b.min[2]!, part).toBeCloseTo(0, 5);
    }
  });

  it("paints a green block round the first door with nothing else beside the cab door", () => {
    const end = cars["ter endCar"]!, side = /^side-paint\/right\/paint\//, join = TIP - 3.4;
    const block = box(side, end, "green"), near = of(side, end).filter((n) => n.max![0]! > join - 0.01 && n.min![1]! > 1.0 && n.max![1]! <= 2.94);
    expect(block.max[0]).toBeCloseTo(join, 2);
    expect(near.map((n) => n.material).every((mat) => mat === "green" || mat === "white")).toBe(true);
    // the Transilien's two anthracites under a light blue line
    const idf = cars["transilien endCar"]!;
    expect(box(side, idf, "anthraciteLow").max[1]).toBeCloseTo(box(side, idf, "anthracite").min[1]!, 3);
  });

  it("gives each kind of car its own doors, and glass on both decks", () => {
    const doors = (from: LeafNode[]) => new Set(of(/^body\/right-side\/doors\//, from).map((n) => n.id.split("/").slice(0, 4).join("/"))).size;
    for (const livery of LIVERIES) {
      expect(doors(cars[`${livery} endCar`]!)).toBe(2);
      expect(doors(cars[`${livery} middleCar`]!)).toBe(0);
      expect(doors(cars[`${livery} singleDeckCar`]!)).toBe(4);
      expect(doors(cars[`${livery} singleDeckEnd`]!)).toBe(2);
      for (const unit of ["endCar", "middleCar"]) {
        const b = box(/^side-paint\/right\/upper-windows\//, cars[`${livery} ${unit}`]!, "glass"), low = box(/^body\/right-side\/windows/, cars[`${livery} ${unit}`]!, "glass");
        expect(b.min[1]).toBeGreaterThan(2.9);
        expect(low.min[1]).toBeLessThan(1.0);
      }
    }
  });

  it("marks every pane as glass and nothing else, and has head and tail lamps", () => {
    for (const livery of LIVERIES) {
      const palette = (sncfRegio2n({ livery }) as unknown as { palette: Record<string, { glass?: boolean; lamp?: { role: string } }> }).palette;
      for (const [name, m] of Object.entries(palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
      expect(palette.lampHead!.lamp!.role).toBe("head");
      expect(palette.lampRed!.lamp!.role).toBe("tail");
    }
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of LIVERIES) for (const v of [...UNITS.map((unit) => ({ unit })), { unit: "train", cars: "3" }, { unit: "train", cars: "4" }, { unit: "train", cars: "8" }] as ParamValues[]) {
      const p = { ...v, livery } as ParamValues, m = sncfRegio2n(p), n = v.unit === "train" ? Number(v.cars) : 1, far = sncfRegio2nLod(p), name = JSON.stringify(p);
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test")), name).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far")), name).toEqual([]);
      expect(far.triangleCount(), name).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
