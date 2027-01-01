// What makes the NS Mat '54 the "Hondekop" (docs/models/netherlands-trains.md, assets/ns-mat54/SOURCES.md): a broad
// blunt bonnet nearly as wide as the body, upright up to the headlights; rounded windows in light frames with divided
// opening lights; two pantographs on every cab car, one of the train's raised; and the green 766 and the yellow 790,
// its blue window bands and NS emblems, kept apart.
import { beforeAll, describe, expect, it } from "vitest";
import { MAT54, mat54Series } from "../generator/nlMat54.ts";
import { depthAt, FOOT, HALF_W, HEADLAMP, JOIN, PROFILE, REACH, SCREEN_Y } from "../generator/nlMat54Face.ts";
import { BANDS, BAND_Y, CAR_DOORS, CAR_WINDOWS, PANTO, PANTO_REAR, WINDOW_Y } from "../generator/nlMat54Car.ts";
import { lerp } from "../generator/nlMat46Face.ts";
import { DESIGNS, toGlb } from "../generator/generate.ts";
import { findCoplanarOverlaps } from "../generator/coplanar.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-ns-mat54";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the bonnet's tip on a lone car. */
const TIP = MAT54.endLength / 2 - REACH;

describe("NS Mat '54", () => {
  let green: LeafNode[], yellow: LeafNode[], train: LeafNode[];
  const car = (values: Record<string, string>) => leaves(DESIGNS.get(ID)!.build(values).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat?: string) => {
    const g = from.filter((n) => n.id.includes(part) && (!mat || n.material === mat) && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => {
    green = car({ unit: "endCar" });
    yellow = car({ unit: "endCar", livery: "yellowGrey" });
    train = car({ unit: "train", cars: "4", livery: "yellowGrey" });
  });

  it("has a broad blunt bonnet, not a pointed one", () => {
    // at the sill and at the lamps three quarters of the width stand within half a metre of the tip
    for (const y of [FOOT, HEADLAMP.y]) expect(depthAt(0.75 * HALF_W, y)).toBeLessThan(0.5);
    // and the front is upright: no more than 0.15 m back at 2.1 m, then rounding over to the windscreen's foot
    expect(lerp(PROFILE, 2.1)).toBeLessThan(0.15);
    expect(lerp(PROFILE, SCREEN_Y[0])).toBeGreaterThan(1.5);
    const face = box("cab-face/skin", green, "green");
    expect(face.max[2]! - face.min[2]!).toBeGreaterThan(2 * HALF_W - 0.05);
    expect(TIP - face.max[0]!).toBeCloseTo(0, 2);
  });

  it("stands the headlights out of the bonnet in round housings, the marker lamps on the roof's edge", () => {
    expect(box("headlamps", green, "lampRim").max[0]!).toBeGreaterThan(TIP + 0.05);
    for (const from of [green, yellow]) {
      expect(box("headlamps", from, "lampHead").min[1]!).toBeGreaterThan(1.2);
      expect(box("marker-lamps", from, "lampTail").min[1]!).toBeGreaterThan(SCREEN_Y[1]);
    }
  });

  it("carries two pantographs on every cab car, only the one behind the leading cab raised", () => {
    const front = box("pantograph", green.filter((n) => !n.id.includes("rear-pantograph")), "carbon"), rear = box("rear-pantograph", green, "carbon");
    expect(front.max[1]!).toBeCloseTo(5.88, 2);
    expect(rear.max[1]!).toBeLessThan(4.7);
    expect(PANTO_REAR - PANTO).toBeGreaterThan(16);
    // both on cones and insulators, the busbars between them along both edges of the roof
    for (const p of ["rear-pantograph/cones", "pantograph/fittings/cones"]) expect(box(p, green, "insulator").min[1]!).toBeGreaterThan(3.85);
    const bars = box("roof/busbars", green, "busbar");
    expect(bars.max[0]! - bars.min[0]!).toBeGreaterThan(14);
    expect(bars.max[2]! - bars.min[2]!).toBeGreaterThan(1.6);
    // in the whole train one collector stands at the wire
    const high = train.filter((n) => n.material === "carbon" && n.max && n.max[1]! > 5);
    expect(new Set(high.map((n) => n.id.split("/pantograph")[0])).size).toBe(1);
  });

  it("frames its rounded windows and divides their opening lights", () => {
    expect(MAT54.windowCornerR).toBeGreaterThan(0.1);
    const bars = box("opening-lights", green, "lightBar");
    expect(bars.min[1]!).toBeGreaterThan((WINDOW_Y[0] + WINDOW_Y[1]) / 2);
    expect(bars.max[1]!).toBeLessThan(WINDOW_Y[1]);
  });

  it("gives the four cars their own windows and doors", () => {
    // three and one, two and two passenger doors (the luggage door counted with the BDk's)
    expect((["BDk", "B", "A", "Bk"] as const).map((k) => CAR_DOORS[k].length)).toEqual([3, 1, 2, 2]);
    expect((["BDk", "B", "A", "Bk"] as const).map((k) => CAR_WINDOWS[k].length)).toEqual([8, 13, 9, 10]);
    for (const k of ["BDk", "B", "A", "Bk"] as const) for (const [a, e] of CAR_WINDOWS[k])
      expect(BANDS[k].some(([p, q]) => a > p && e < q), `${k} window ${a}`).toBe(true);
  });

  it("paints 790 yellow with blue bands, blue doors and the NS emblem, and keeps 766 green", () => {
    expect(mat54Series().liveries["green"]!.number).toBe("766");
    expect(mat54Series({ livery: "yellowGrey" }).liveries["yellowGrey"]!.number).toBe("790");
    const band = yellow.filter((n) => n.material === "band" && n.id.includes("body"));
    expect(band.length).toBeGreaterThan(0);
    expect(Math.min(...band.map((n) => n.min![1]!))).toBeCloseTo(BAND_Y[0], 1);
    expect(yellow.some((n) => n.material === "doorBlue")).toBe(true);
    const logo = box("fittings/marks", yellow, "logo");
    expect(logo.max[0]! - logo.min[0]!).toBeGreaterThan(0.9);
    expect(green.some((n) => n.material === "band" || n.material === "logo" || n.material === "yellow")).toBe(false);
    expect(green.some((n) => n.id.includes("ladders"))).toBe(true);
    expect(yellow.some((n) => n.id.includes("ladders"))).toBe(false);
  });

  it("hangs the chin low under the bonnet and the belly between the bogies", () => {
    expect(box("chin", green, "chinG").min[1]!).toBeLessThan(0.3);
    const skirt = box("skirt", green, "skirtG");
    expect(skirt.min[1]!).toBeLessThan(0.3);
    expect(skirt.max[0]! - skirt.min[0]!).toBeGreaterThan(12);
    expect(TIP - JOIN).toBeGreaterThan(skirt.max[0]!);
  });

  it("stands its wheels on the rails", () => {
    const tyres = box("wheelset", green, "steel");
    expect(tyres.min[1]!).toBeCloseTo(0, 4);
    expect(tyres.max[2]!).toBeGreaterThan(0.9);
  });

  it("is as wide on the left as on the right, in the budget and without overlapping faces", () => {
    for (const livery of ["green", "yellowGrey"]) for (const [unit, cars] of [["endCar", 1], ["middleCar", 1], ["train", 4]] as const) {
      const m = DESIGNS.get(ID)!.build({ unit, livery, cars: "4" });
      expect(m.exteriorTriangleCount(), `${livery} ${unit}`).toBeLessThanOrEqual(16_000 * cars);
      expect(findCoplanarOverlaps(toGlb(ID, m)), `${livery} ${unit}`).toEqual([]);
    }
    const all = box("", green);
    expect(all.max[2]! + all.min[2]!).toBeCloseTo(0, 3);
  });

  it("names no painted frame like glass", () => {
    for (const livery of ["green", "yellowGrey"]) for (const unit of ["endCar", "middleCar"]) {
      const m = DESIGNS.get(ID)!.build({ unit, livery }) as unknown as { groups: Map<string, unknown>; palette: Record<string, { glass?: boolean }> };
      expect([...m.groups.keys()].filter((k) => !m.palette[k]!.glass && /glass|windscreen|window|visor/i.test(k)), `${livery} ${unit}`).toEqual([]);
    }
  });
});
