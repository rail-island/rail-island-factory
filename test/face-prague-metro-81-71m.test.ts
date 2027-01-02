// What makes the Prague Metro 81-71M recognisable (docs/models/prague-metro-81-71m.md, assets/prague-metro-81-71m/SOURCES.md):
// the dark hood arched over the display, the silver front with its rounded pillars and curved foot, the emblem's panel
// standing ahead of the glass, paired square lamps with the red one outboard, the coupler's barrel hood, the white
// corner blocks with the number on the viewer's left, and the red doors with their tall rounded lights.
import { beforeAll, describe, expect, it } from "vitest";
import { BARREL, BLOCK, faceDepth, HOOD_LIP, HOOD_PROUD, JOIN, LAMPS, MASK_FOOT, MASK_HW, PANEL_Y, planDepth, REACH, SHELL, SILVER_FOOT } from "../generator/pragueMetro8171mNose.ts";
import { M8171_LENGTH } from "../generator/pragueMetro8171mCar.ts";
import { edgeAt } from "../generator/seriesCab.ts";
import { DESIGNS } from "../generator/generate.ts";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree.ts";

const ID = "proc-vehicle-prague-metro-81-71m";
const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
/** Model x of the emblem's plane on a lone end car. */
const TIP = M8171_LENGTH.endCar / 2 - REACH;

describe("the Prague Metro 81-71M's face", () => {
  let end: LeafNode[], mid: LeafNode[];
  const car = (unit: string) => leaves(DESIGNS.get(ID)!.build({ unit }).sourceTree("x", "x").root);
  const box = (part: string, from: LeafNode[], mat: string) => {
    const g = from.filter((n) => n.id.includes(part) && n.material === mat && n.min);
    expect(g.length, `${part} ${mat}`).toBeGreaterThan(0);
    return { min: [0, 1, 2].map((i) => Math.min(...g.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...g.map((n) => n.max![i]!))) };
  };
  beforeAll(() => { end = car("endCar"); mid = car("middleCar"); });

  it("bows the face and rounds its corners back to the joint instead of standing flat between square corners", () => {
    expect(planDepth(0)).toBe(0);
    expect(planDepth(MASK_HW)).toBeCloseTo(0.15, 2);
    expect(faceDepth(2) + planDepth(SHELL.W)).toBeCloseTo(JOIN, 6);
    // the pillars turn ever faster toward the side
    const at = [1.15, 1.2, 1.25, 1.3, 1.35].map(planDepth);
    for (let i = 2; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(at[i - 1]! - at[i - 2]!);
    const pillar = box("silver-pillars", end, "silver");
    expect(pillar.max[2]!).toBeGreaterThan(1.34);
    expect(TIP - pillar.min[0]!).toBeCloseTo(JOIN, 2);
  });

  it("arches a dark hood over the display, standing off the face with a shaded underside", () => {
    const hood = box("hood", end, "hoodDark"), shade = box("hood", end, "hoodShade"), glass = box("display-glass", end, "displayGlass");
    expect(edgeAt(HOOD_LIP, 0) - edgeAt(HOOD_LIP, 1.1)).toBeGreaterThan(0.09);
    // its lip ahead of the skin at the same height by nearly its own thickness, and so of the display's glass; over the roof behind by as much
    expect(hood.max[0]! - (TIP - faceDepth(edgeAt(HOOD_LIP, 0)))).toBeGreaterThan(HOOD_PROUD * 0.8);
    expect(hood.max[0]!).toBeGreaterThan(glass.max[0]!);
    expect(hood.max[1]!).toBeCloseTo(SHELL.C + HOOD_PROUD, 2);
    expect(shade.min[1]!).toBeLessThan(edgeAt(HOOD_LIP, 1.1) + 0.005);
    expect(TIP - hood.min[0]!).toBeCloseTo(JOIN, 2);
    expect(hood.max[2]! - hood.min[2]!).toBeCloseTo(2.24, 1);
  });

  it("curves the silver's and the dark panel's feet: lowest in the middle, rising to the corners", () => {
    for (const edge of [SILVER_FOOT, MASK_FOOT]) for (let i = 1; i < edge.length; i++) expect(edge[i]![1]).toBeGreaterThan(edge[i - 1]![1]);
    expect(edgeAt(SILVER_FOOT, 1.35) - edgeAt(SILVER_FOOT, 0)).toBeGreaterThan(0.25);
    const band = box("silver-band", end, "silverLow"), lamps = box("lamp-panel", end, "lampPanel");
    expect(band.min[1]!).toBeCloseTo(1.2, 2);
    expect(lamps.min[1]!).toBeCloseTo(1.41, 2);
    expect(box("emblem-panel", end, "facePanel").max[0]!).toBeGreaterThan(lamps.max[0]! + 0.03);
  });

  it("carries the winged M on the panel over the lamps, the destination under the hood and the train's order number low in the glass", () => {
    const m = box("emblem", end, "emblemWhite");
    expect(m.min[1]!).toBeGreaterThan(PANEL_Y[0]);
    expect(m.max[1]!).toBeLessThan(PANEL_Y[1]);
    expect(m.max[2]! - m.min[2]!).toBeCloseTo(0.27, 1);
    const led = end.filter((n) => n.id.includes("displays") && n.material === "led" && n.min);
    expect(Math.max(...led.map((n) => n.max![1]!))).toBeLessThan(edgeAt(HOOD_LIP, 0.7));
    expect(Math.min(...led.map((n) => n.min![1]!))).toBeLessThan(2.05);
  });

  it("pairs a white and a red square lamp a side, the red one outboard", () => {
    const head = box("lamps", end, "lampHead"), tail = box("lamps", end, "lampRed");
    expect(tail.max[2]!).toBeGreaterThan(head.max[2]! + 0.1);
    expect(tail.max[2]! + tail.min[2]!).toBeCloseTo(0, 3);
    expect((head.min[1]! + head.max[1]!) / 2).toBeCloseTo(LAMPS.y, 2);
    // as large as in the photographs, no dots
    const one = end.filter((n) => n.id.includes("lamps") && n.id.includes("right") && n.material === "lampRed" && n.min);
    expect(Math.max(...one.map((n) => n.max![1]!)) - Math.min(...one.map((n) => n.min![1]!))).toBeGreaterThan(0.11);
  });

  it("hangs the bumper's corner blocks under the body, the number on the viewer's left one, and hoods the coupler with a barrel", () => {
    const blocks = box("corner-blocks", end, "white"), ink = box("running-number", end, "ink");
    expect(blocks.min[1]!).toBeCloseTo(BLOCK.y0, 3);
    expect(blocks.max[1]!).toBeLessThan(SHELL.B);
    expect(TIP - blocks.min[0]!).toBeCloseTo(BLOCK.rear, 1);
    expect(ink.min[2]!).toBeGreaterThan(0.8);
    const barrel = box("coupler-hood", end, "barrel");
    expect(barrel.max[0]! - TIP).toBeCloseTo(-BARREL.rim, 2);
    expect(barrel.max[2]! - barrel.min[2]!).toBeCloseTo(2 * BARREL.hw, 2);
    // the coupler's face ends the car
    expect(Math.max(...end.filter((n) => n.max).map((n) => n.max![0]!))).toBeCloseTo(M8171_LENGTH.endCar / 2, 3);
  });

  it("glazes each door leaf with a wide light with rounded corners, and keeps the cab's marks off the middle car", () => {
    const g = box("light", end.filter((n) => n.id.includes("right-side") && n.id.includes("door-1")), "glass");
    expect(g.max[1]! - g.min[1]!).toBeGreaterThan(1.0);
    expect(g.max[0]! - g.min[0]!).toBeGreaterThan(0.85);
    for (const mat of ["hoodDark", "lampHead", "emblemWhite", "barrel"]) expect(mid.some((n) => n.material === mat), mat).toBe(false);
  });
});
