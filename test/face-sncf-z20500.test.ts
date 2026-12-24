// What makes the Z 20500 recognisable (docs/models/france-trains.md, assets/sncf-z20500/SOURCES.md):
// the flat leaning face between bevelled corners, large round lamps in their housings beside the plate,
// numbers on the front, the slanted leaf, each door's own fruit on a wide white pear, two window rows,
// the sunken roof deck behind the cab and the pantograph in the well of the inner end.
import { beforeAll, describe, expect, it } from "vitest";
import { sncfZ20500, sncfZ20500Lod } from "../generator/frZ20500.ts";
import type { ParamValues } from "../generator/design.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const UNITS = ["endCar", "middleCar"], LIVERIES = ["transilien", "ileDeFrance"];

describe("Z 20500", () => {
  const cars: Record<string, LeafNode[]> = {};
  const of = (re: RegExp, from: LeafNode[], mat?: string) => from.filter((n) => re.test(n.id) && (mat === undefined || n.material === mat));
  const box = (re: RegExp, from: LeafNode[], mat?: string) => {
    const g = of(re, from, mat);
    expect(g.length, `${re} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    for (const livery of LIVERIES) for (const unit of UNITS) cars[`${livery} ${unit}`] = leaves(sncfZ20500({ unit, livery }).sourceTree("x", "x").root);
  });

  it("sets two panes under the destination box in one leaning plane", () => {
    for (const livery of LIVERIES) {
      const end = cars[`${livery} endCar`]!, right = box(/^cab-face\/windscreen\//, end, "screenGlass"), left = box(/^cab-face\/windscreen-2\//, end, "screenGlass"), blind = box(/^cab-face\/destination-box\//, end, "blindGlass");
      expect(right.min[2]! * left.min[2]!).toBeLessThan(0);
      expect(right.max[1]! - right.min[1]!).toBeGreaterThan(0.8);
      expect(blind.min[1]).toBeGreaterThan(right.max[1]!);
      expect(blind.max[2]! - blind.min[2]!).toBeGreaterThan(1.8);
      // leaning back, by the same slope on the glass and over the box
      const slope = (b: { min: number[]; max: number[] }) => (b.max[0]! - b.min[0]!) / (b.max[1]! - b.min[1]!);
      expect(slope(right)).toBeGreaterThan(0.12);
      expect(slope(blind)).toBeCloseTo(slope(right), 1);
    }
  });

  it("has large round headlamps with smaller tail lamps inside them, in housings", () => {
    for (const livery of LIVERIES) for (const part of ["lamps", "lamps-2"]) {
      const re = new RegExp(`^cab-face/${part}/`), end = cars[`${livery} endCar`]!, head = box(re, end, "lampHead"), tail = box(re, end, "lampRed"), ring = box(re, end, "lampRing"), housing = box(re, end, "lampHousing");
      const mid = (b: { min: number[]; max: number[] }) => Math.abs(b.min[2]! + b.max[2]!) / 2;
      expect(ring.max[1]! - ring.min[1]!).toBeGreaterThan(0.25);
      expect(mid(head)).toBeGreaterThan(mid(tail) + 0.2);
      expect(housing.max[2]! - housing.min[2]!).toBeGreaterThan(0.6);
      for (const i of [1, 2]) { expect(ring.min[i]).toBeGreaterThan(housing.min[i]! - 0.001); expect(ring.max[i]).toBeLessThan(housing.max[i]! + 0.001); }
    }
  });

  it("writes the numbers on the front, the leaf and logo on the Transilien plate", () => {
    const t = cars["transilien endCar"]!, numbers = box(/^cab-face\/numbers\//, t, "white");
    expect(numbers.max[2]! - numbers.min[2]!).toBeGreaterThan(1.6);
    for (const mat of ["leaf", "white", "sncfRed"]) box(/^cab-face\/plate\//, t, mat);
    const i = cars["ileDeFrance endCar"]!, unit = box(/^cab-face\/plate\//, i, "white");
    expect(unit.max[1]! - unit.min[1]!).toBeGreaterThan(0.14);
    expect(of(/^cab-face\/plate\//, i, "leaf")).toEqual([]);
  });

  it("slants the leaf back from its stalk under the cab window", () => {
    const leaf = box(/^side-paint\/right\/fruits\//, cars["transilien endCar"]!, "leaf");
    expect(leaf.max[1]! - leaf.min[1]!).toBeGreaterThan(2.2);
    expect(leaf.max[0]! - leaf.min[0]!).toBeGreaterThan(1.5);
  });

  it("paints each door its own fruit on a white pear that spreads past the doorway", () => {
    for (const [unit, mats] of [["endCar", ["raspberry", "apple"]], ["middleCar", ["orange", "sky"]]] as Array<[string, string[]]>) for (const mat of mats) for (const side of ["right", "left"]) {
      const car = cars[`transilien ${unit}`]!, fruit = box(new RegExp(`^side-paint/${side}/fruits/`), car, mat);
      expect(fruit.max[0]! - fruit.min[0]!, mat).toBeGreaterThan(2.4);
      expect(of(new RegExp(`^body/${side}-side/doors/`), car, mat).length, mat).toBeGreaterThan(0);
    }
    const pear = box(/^side-paint\/right\/fruits\//, cars["transilien middleCar"]!, "white"), fruits = [box(/^side-paint\/right\/fruits\//, cars["transilien middleCar"]!, "orange"), box(/^side-paint\/right\/fruits\//, cars["transilien middleCar"]!, "sky")];
    expect(pear.max[0]).toBeGreaterThan(Math.max(...fruits.map((b) => b.max[0]!)) + 0.15);
    expect(pear.min[0]).toBeLessThan(Math.min(...fruits.map((b) => b.min[0]!)) - 0.15);
    for (const unit of UNITS) expect(of(/fruits/, cars[`ileDeFrance ${unit}`]!)).toEqual([]);
  });

  it("glazes both decks, five windows on the motor car and ten on the trailer", () => {
    for (const livery of LIVERIES) for (const [unit, n] of [["endCar", 5], ["middleCar", 10]] as Array<[string, number]>) {
      const car = cars[`${livery} ${unit}`]!, up = box(/^side-paint\/right\/upper-windows\//, car, "glass"), low = box(/^body\/right-side\/windows-1\//, car, "glass");
      expect(up.min[1]).toBeGreaterThan(2.94);
      expect(low.max[1]).toBeLessThan(2.12);
      expect(new Set(of(/^body\/right-side\/windows-1\//, car, "glass").map((l) => l.id.split("/")[3])).size).toBe(n);
    }
  });

  it("sinks the roof behind the cab and round the pantograph", () => {
    const end = cars["transilien endCar"]!, floor = box(/^roof\/pantograph-well\//, end, "wellFloor"), deck = box(/^roof\/cab-deck\//, end, "deckSheet"), crown = box(/^body\/shell/, end, "roofG");
    expect(floor.min[1]).toBeLessThan(crown.max[1]! - 0.4);
    expect(deck.max[1]).toBeLessThan(crown.max[1]! - 0.3);
    expect(box(/^roof\/cab-ventilator\//, end).max[1]).toBeGreaterThan(4.25);
  });

  it("marks every pane as glass and nothing else, and has head and tail lamps", () => {
    for (const livery of LIVERIES) {
      const palette = (sncfZ20500({ livery }) as unknown as { palette: Record<string, { glass?: boolean; lamp?: { role: string } }> }).palette;
      for (const [name, m] of Object.entries(palette)) expect(m.glass === true, name).toBe(/glass$/i.test(name));
      expect(palette.lampHead!.lamp!.role).toBe("head");
      expect(palette.lampRed!.lamp!.role).toBe("tail");
    }
  });

  it("has no flickering surfaces and stays within the budget", () => {
    for (const livery of LIVERIES) for (const v of [...UNITS.map((unit) => ({ unit })), ...["2", "4", "5"].map((c) => ({ unit: "train", cars: c }))] as ParamValues[]) {
      const p = { ...v, livery } as ParamValues, m = sncfZ20500(p), n = v.unit === "train" ? Number(v.cars) : 1, far = sncfZ20500Lod(p), name = JSON.stringify(p);
      expect(m.exteriorTriangleCount(), name).toBeLessThanOrEqual(16000 * n);
      expect(findCoplanarOverlaps(m.toGlb("test")), name).toEqual([]);
      expect(findCoplanarOverlaps(far.toGlb("far")), name).toEqual([]);
      expect(far.triangleCount(), name).toBeLessThanOrEqual(n === 1 ? 100 : 500);
    }
  });
});
