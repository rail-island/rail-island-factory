// What tells the MTR M-Train's three fronts, measured on its photographs (docs/models/mtr-m-train.md).
import { describe, expect, it } from "vitest";
import { mtrMTrain } from "../generator/mtrMTrain";
import { isLeaf, type LeafNode, type TreeNode } from "../generator/sourceTree";

const leaves = (n: TreeNode): LeafNode[] => (isLeaf(n) ? [n] : n.children.flatMap(leaves));
const build = (livery: string): LeafNode[] => leaves(mtrMTrain({ livery }).sourceTree("m", "M-Train").root);
/** The box round everything drawn under a scope. */
function box(all: LeafNode[], scope: string): { min: number[]; max: number[] } {
  const ns = all.filter((n) => n.id.startsWith(`${scope}/`));
  expect(ns.length, scope).toBeGreaterThan(0);
  return { min: [0, 1, 2].map((i) => Math.min(...ns.map((n) => n.min![i]!))), max: [0, 1, 2].map((i) => Math.max(...ns.map((n) => n.max![i]!))) };
}
const SKIN = "cab-end/face/skin";
/** The face's foot: the body's +X end of a 22.85 m car over 23.45 m of coupling planes. */
const FOOT = 23.45 / 2 - 0.35;

describe("the refurbished front", () => {
  const all = build("refurbished");
  it("spreads its mask over nearly the full width, with tall screens reaching its edge", () => {
    expect(box(all, `${SKIN}/mask`).max[2]).toBeGreaterThan(1.33);
    const screen = box(all, `${SKIN}/screen`);
    expect(screen.max[2]).toBeGreaterThan(1.28);
    expect(screen.max[1]! - screen.min[1]!).toBeGreaterThan(0.9);
    // the emergency door between them is a paint of its own
    expect(all.filter((n) => n.id.startsWith(`${SKIN}/door/`)).every((n) => n.material === "door")).toBe(true);
    expect(box(all, `${SKIN}/door`).max[2]).toBeCloseTo(0.66, 1);
  });
  it("splits the bumper at the coupler, its lamps set back behind the lip", () => {
    const right = box(all, "cab-end/bumper/right-half"), left = box(all, "cab-end/bumper/left-half");
    expect(right.min[2]).toBeGreaterThan(0.6);
    expect(left.max[2]).toBeLessThan(-0.6);
    expect(box(all, "cab-end/bumper/right-half/bumper-lamps").max[0]).toBeLessThan(box(all, "cab-end/bumper/right-half/lip").max[0]! - 0.03);
  });
});

describe("the 1979 front", () => {
  it("runs its stripes across the face and round the corners back to the cab door", () => {
    const all = build("retro");
    for (const stripe of ["wide-stripe", "thin-stripe"]) {
      const b = box(all, `${SKIN}/${stripe}`);
      expect(b.max[0]).toBeGreaterThan(FOOT - 0.05);
      expect(b.min[0]).toBeCloseTo(FOOT - 0.78, 2);
      expect(b.max[2]).toBeGreaterThan(1.46);
    }
  });
});

describe("the Disneyland front", () => {
  const all = build("disneyland");
  it("carries its navy mask up into the roof, curved glass wrapping the corners", () => {
    expect(box(all, `${SKIN}/dome`).max[1]).toBeCloseTo(3.7, 2);
    const screen = box(all, `${SKIN}/screen`);
    expect(screen.max[2]).toBeGreaterThan(1.2);
    // the glass follows the corner: its outer edge stands well behind its inner one
    expect(screen.max[0]! - screen.min[0]!).toBeGreaterThan(0.2);
  });
  it("sweeps yellow under the mask and navy from the lamps up to the side's fold", () => {
    expect(box(all, `${SKIN}/yellow-line`).min[1]).toBeLessThan(box(all, `${SKIN}/mask`).min[1]! - 0.15);
    const wings = box(all, `${SKIN}/wings`);
    expect(wings.max[1]).toBeCloseTo(1.83, 2);
    expect(wings.min[0]).toBeCloseTo(FOOT - 0.78, 2);
  });
  it("closes the bumper across the front, the coupler under it", () => {
    const cover = box(all, "cab-end/bumper/cover");
    expect(cover.max[2]).toBeCloseTo(1.47, 2);
    expect(cover.max[0]).toBeGreaterThan(FOOT + 0.3);
    expect(box(all, "cab-end/bumper/bumper-lamps").max[1]).toBeLessThan(0.95);
  });
});

describe("the doors", () => {
  it("have tall round-cornered panes", () => {
    const pane = build("refurbished").filter((n) => /^body\/right-side\/doors\/door-1\/.*glass/.test(n.id));
    expect(pane.length).toBeGreaterThan(0);
    for (const n of pane) {
      expect(n.max![1]! - n.min![1]!).toBeGreaterThan(0.8);
      // more than the two triangles of a square pane
      expect(n.tri[1]).toBeGreaterThan(8);
    }
  });
});
